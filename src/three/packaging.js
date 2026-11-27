// Builds real 3D packaging from an official product PNG.
//
// How it works:
//  1. The PNG's alpha channel is sampled onto a vertex grid.
//  2. A distance transform gives every vertex its distance to the silhouette.
//  3. A profile turns that distance into height: a puffed pillow for stick
//     wrappers, a cylinder for cups, a bevelled slab for cartons.
//  4. The grid is mirrored into a back half, so front + back form one closed,
//     lit, shadow-casting object. The front carries the official artwork; the
//     back carries a generated panel (blurred pack colours + Kalleh logo).
import {
  BoxGeometry,
  BufferGeometry, Float32BufferAttribute, Mesh, Group, MeshPhysicalMaterial, MeshDepthMaterial,
  CanvasTexture, SRGBColorSpace, RGBADepthPacking, LinearMipmapLinearFilter,
} from 'three';

const imageCache = new Map();
export function loadImage(src) {
  if (!imageCache.has(src)) {
    imageCache.set(src, new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    }));
  }
  return imageCache.get(src);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Crop the image to its opaque bounds (ignores faint reflections). */
function cropToContent(img, maxTex) {
  const S = 256;
  const k = S / Math.max(img.naturalWidth, img.naturalHeight);
  const sw = Math.round(img.naturalWidth * k);
  const sh = Math.round(img.naturalHeight * k);
  const sc = canvas(sw, sh);
  const sx = sc.getContext('2d', { willReadFrequently: true });
  sx.drawImage(img, 0, 0, sw, sh);
  const a = sx.getImageData(0, 0, sw, sh).data;
  let x0 = sw, y0 = sh, x1 = 0, y1 = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (a[(y * sw + x) * 4 + 3] > 140) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 <= x0 || y1 <= y0) { x0 = 0; y0 = 0; x1 = sw - 1; y1 = sh - 1; }
  const pad = 2;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(sw - 1, x1 + pad); y1 = Math.min(sh - 1, y1 + pad);
  const cx = x0 / k, cy = y0 / k, cw = (x1 - x0 + 1) / k, ch = (y1 - y0 + 1) / k;
  const t = Math.min(1, maxTex / Math.max(cw, ch));
  const out = canvas(cw * t, ch * t);
  out.getContext('2d').drawImage(img, cx, cy, cw, ch, 0, 0, out.width, out.height);
  return out;
}

/** Sample alpha (0..1) at each grid vertex. */
function sampleAlpha(src, nx, ny) {
  const c = canvas(nx + 1, ny + 1);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const a = new Float32Array(c.width * c.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
  return a;
}

/** Two-pass chamfer distance (world units) from each inside vertex to the outside. */
function distanceField(mask, cols, rows, cw, ch) {
  const INF = 1e9;
  const d = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const edge = i === 0 || j === 0 || i === cols - 1 || j === rows - 1;
      d[k] = mask[k] && !edge ? INF : 0;
    }
  }
  const cd = Math.hypot(cw, ch);
  const relax = (k, n, w) => { if (d[n] + w < d[k]) d[k] = d[n] + w; };
  for (let j = 1; j < rows; j++) {
    for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i;
      if (!d[k]) continue;
      relax(k, k - 1, cw); relax(k, k - cols, ch);
      relax(k, k - cols - 1, cd); relax(k, k - cols + 1, cd);
    }
  }
  for (let j = rows - 2; j >= 0; j--) {
    for (let i = cols - 2; i > 0; i--) {
      const k = j * cols + i;
      if (!d[k]) continue;
      relax(k, k + 1, cw); relax(k, k + cols, ch);
      relax(k, k + cols + 1, cd); relax(k, k + cols - 1, cd);
    }
  }
  return d;
}

// Edge profiles. Both start with a finite slope at 0, so the front and back
// halves meet exactly on the silhouette (a vertical-tangent curve left a
// visible gap along the seam when the pack was seen edge-on).
const easeOut2 = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 2; };
const easeOut3 = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 3; };

function heights(shape, mask, dist, cols, rows, cw, ch, w) {
  const n = cols * rows;
  const z = new Float32Array(n);
  // the first inside vertex sits on the alpha outline → give it height 0
  const cell = Math.max(cw, ch);
  const d = (k) => Math.max(0, dist[k] - cell);
  let maxD = 0;
  for (let k = 0; k < n; k++) if (dist[k] > maxD) maxD = dist[k];

  if (shape === 'cup') {
    // Each row is a slice of a cylinder: radius = half the row's opaque width.
    for (let j = 0; j < rows; j++) {
      let l = -1, r = -1;
      for (let i = 0; i < cols; i++) if (mask[j * cols + i]) { if (l < 0) l = i; r = i; }
      if (l < 0) continue;
      const rad = ((r - l) / 2) * cw;
      const xc = ((l + r) / 2) * cw;
      for (let i = l; i <= r; i++) {
        const k = j * cols + i;
        const u = (i * cw - xc) / Math.max(rad, 1e-4);
        const cyl = Math.sqrt(Math.max(0, 1 - u * u));
        z[k] = rad * 0.82 * Math.max(cyl, 0.12) * easeOut2(d(k) / 0.035);
      }
    }
    return z;
  }

  if (shape === 'box') {
    const D = Math.min(0.11, w * 0.12);
    for (let k = 0; k < n; k++) z[k] = D * easeOut2(d(k) / 0.03);
    return z;
  }

  // pillow — sealed wrapper: smooth dome, thin flat seam at the outline
  const R = Math.max(1e-4, (maxD - cell) * 0.95);
  const D = Math.min(0.085, maxD * 0.6);
  for (let k = 0; k < n; k++) z[k] = D * easeOut3(d(k) / R);
  return z;
}

function makeGeometry(cols, rows, w, h, z, mask, back) {
  const pos = new Float32Array(cols * rows * 3);
  const uv = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      const u = i / (cols - 1);
      const v = j / (rows - 1);
      pos[k * 3] = (u - 0.5) * w;
      pos[k * 3 + 1] = (0.5 - v) * h;
      pos[k * 3 + 2] = back ? -z[k] : z[k];
      uv[k * 2] = back ? 1 - u : u;
      uv[k * 2 + 1] = 1 - v;
    }
  }
  const idx = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      if (!(mask[a] || mask[b] || mask[c] || mask[d])) continue;
      if (back) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Generated back panel: the pack's own colours, blurred, with the Kalleh logo. */
function backPanel(front, logo, label) {
  const W = front.width, H = front.height;
  const c = canvas(W, H);
  const x = c.getContext('2d');
  x.filter = `blur(${Math.round(Math.max(W, H) * 0.06)}px) saturate(1.15)`;
  x.drawImage(front, -W * 0.15, -H * 0.15, W * 1.3, H * 1.3);
  x.filter = 'none';
  // average luminance decides the ink colour
  const p = x.getImageData(Math.floor(W * 0.3), Math.floor(H * 0.3), Math.ceil(W * 0.4), Math.ceil(H * 0.4)).data;
  let L = 0, n = 0;
  for (let i = 0; i < p.length; i += 16) { L += 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]; n++; }
  const light = L / n < 150;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,.18)');
  g.addColorStop(1, 'rgba(0,0,0,.14)');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  const minS = Math.min(W, H);
  if (logo) {
    const lw = Math.min(W * 0.5, minS * 0.62);
    const lh = lw * (logo.naturalHeight / logo.naturalWidth);
    x.drawImage(logo, (W - lw) / 2, H * 0.5 - lh - minS * 0.04, lw, lh);
  }
  let fs = minS * 0.15;
  x.font = `900 ${fs}px Ravi, sans-serif`;
  while (x.measureText(label).width > W * 0.82 && fs > 8) {
    fs -= 1;
    x.font = `900 ${fs}px Ravi, sans-serif`;
  }
  x.direction = 'rtl';
  x.textAlign = 'center';
  x.textBaseline = 'top';
  x.fillStyle = light ? '#fff8ee' : '#2a1a14';
  x.fillText(label, W / 2, H * 0.5 + minS * 0.04);

  // clip to the pack silhouette
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(front, 0, 0);
  return c;
}

function texture(c, renderer) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.minFilter = LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

function material(map, shape) {
  return new MeshPhysicalMaterial({
    map,
    alphaTest: 0.5,
    alphaToCoverage: true, // smooth cut-out edges under MSAA
    roughness: shape === 'cup' ? 0.38 : shape === 'box' ? 0.5 : 0.3,
    metalness: 0,
    clearcoat: shape === 'pillow' ? 0.9 : 0.45,
    clearcoatRoughness: shape === 'pillow' ? 0.18 : 0.3,
    specularIntensity: 0.6,
  });
}

/**
 * @returns {Group} a closed 3D pack, centred, whose larger side is 1 unit.
 */
export function buildPack(img, { shape = 'pillow', label = '', logo, renderer, seg = 120, maxTex = 1024 }) {
  const crop = cropToContent(img, maxTex);
  if (shape === 'box') return buildBox(crop, { label, logo, renderer });
  const aspect = crop.width / crop.height;
  const w = aspect >= 1 ? 1 : aspect;
  const h = aspect >= 1 ? 1 / aspect : 1;
  const cols = Math.max(24, Math.round((aspect >= 1 ? seg : seg * aspect))) + 1;
  const rows = Math.max(24, Math.round((aspect >= 1 ? seg / aspect : seg))) + 1;

  const alpha = sampleAlpha(crop, cols - 1, rows - 1);
  const mask = new Uint8Array(alpha.length);
  for (let i = 0; i < alpha.length; i++) mask[i] = alpha[i] > 0.45 ? 1 : 0;
  const cw = w / (cols - 1);
  const ch = h / (rows - 1);
  const dist = distanceField(mask, cols, rows, cw, ch);
  const z = heights(shape, mask, dist, cols, rows, cw, ch, w);

  const frontMap = texture(crop, renderer);
  const backMap = texture(backPanel(crop, logo, label), renderer);

  const group = new Group();
  const parts = [
    [makeGeometry(cols, rows, w, h, z, mask, false), frontMap],
    [makeGeometry(cols, rows, w, h, z, mask, true), backMap],
  ];
  for (const [geo, map] of parts) {
    const m = new Mesh(geo, material(map, shape));
    m.castShadow = true;
    m.customDepthMaterial = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map, alphaTest: 0.5 });
    group.add(m);
  }
  group.userData = { w, h, shape };
  return group;
}

export function disposePack(group) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); });
    o.customDepthMaterial?.dispose();
  });
}

/** Largest rectangle that is (almost) fully opaque — drops soft flaps / shadows. */
function opaqueRect(c) {
  const W = c.width, H = c.height;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const a = (x, y) => d[(y * W + x) * 4 + 3];
  const rowFull = (y, x0, x1) => { let n = 0; for (let x = x0; x <= x1; x += 2) if (a(x, y) > 235) n++; return n / ((x1 - x0) / 2 + 1) > 0.92; };
  const colFull = (x, y0, y1) => { let n = 0; for (let y = y0; y <= y1; y += 2) if (a(x, y) > 235) n++; return n / ((y1 - y0) / 2 + 1) > 0.92; };
  let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1;
  for (let i = 0; i < 400; i++) {
    let moved = false;
    if (!rowFull(y0, x0, x1) && y0 < y1 - 4) { y0++; moved = true; }
    if (!rowFull(y1, x0, x1) && y1 > y0 + 4) { y1--; moved = true; }
    if (!colFull(x0, y0, y1) && x0 < x1 - 4) { x0++; moved = true; }
    if (!colFull(x1, y0, y1) && x1 > x0 + 4) { x1--; moved = true; }
    if (!moved) break;
  }
  const inset = 2;
  return { x: x0 + inset, y: y0 + inset, w: x1 - x0 - inset * 2, h: y1 - y0 - inset * 2 };
}

/** Real carton: six faces. Front = official art, back = generated panel,
 *  sides continue the edge print of the front. */
function buildBox(crop, { label, logo, renderer }) {
  const r = opaqueRect(crop);
  const front = canvas(r.w, r.h);
  front.getContext('2d').drawImage(crop, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  const aspect = r.w / r.h;
  const w = aspect >= 1 ? 1 : aspect;
  const h = aspect >= 1 ? 1 / aspect : 1;
  const depth = Math.min(w * 0.42, h * 0.9);
  const dPx = Math.max(8, Math.round((depth / w) * r.w));

  const edge = (sx, sy, sw, sh, cw, ch) => {
    const c = canvas(cw, ch);
    const x = c.getContext('2d');
    x.drawImage(front, sx, sy, sw, sh, 0, 0, cw, ch);
    x.fillStyle = 'rgba(0,0,0,.06)';
    x.fillRect(0, 0, cw, ch);
    return texture(c, renderer);
  };
  const right = edge(r.w - 3, 0, 2, r.h, dPx, r.h);
  const left = edge(1, 0, 2, r.h, dPx, r.h);
  const top = edge(0, 1, r.w, 2, r.w, dPx);
  const bottom = edge(0, r.h - 3, r.w, 2, r.w, dPx);
  const fm = texture(front, renderer);
  const bm = texture(backPanel(front, logo, label), renderer);
  const mat = (map) => new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25, specularIntensity: 0.6 });
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
  const mesh = new Mesh(new BoxGeometry(w, h, depth, 1, 1, 1), [mat(right), mat(left), mat(top), mat(bottom), mat(fm), mat(bm)]);
  mesh.castShadow = true;
  const group = new Group();
  group.add(mesh);
  group.userData = { w, h, shape: 'box' };
  return group;
}
