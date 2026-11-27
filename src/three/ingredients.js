// Floating ingredients. Each type is one InstancedMesh (one draw call),
// geometry and material are created once and shared.
// Only ingredients named in a product's official description are used.
import {
  InstancedMesh, SphereGeometry, IcosahedronGeometry, CylinderGeometry, TubeGeometry,
  CatmullRomCurve3, Vector3, Quaternion, Euler, Matrix4, Color, MeshStandardMaterial,
  MeshPhysicalMaterial, CanvasTexture, SRGBColorSpace, DynamicDrawUsage, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const rand = MathUtils.seededRandom;
let seed = 7;
const r = () => rand(seed++);

function jitter(geo, amt) {
  const p = geo.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(key)) map.set(key, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]);
    const [dx, dy, dz] = map.get(key);
    p.setXYZ(i, p.getX(i) + dx, p.getY(i) + dy, p.getZ(i) + dz);
  }
  geo.computeVertexNormals();
  return geo;
}

function almondGeo() {
  const g = new SphereGeometry(1, 22, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const taper = 1 - 0.5 * Math.max(0, y) ** 1.4;
    p.setXYZ(i, p.getX(i) * 0.58 * taper, y, p.getZ(i) * 0.34 * taper);
  }
  g.computeVertexNormals();
  return g;
}

/** Mulberry: an elongated cluster of glossy drupelets. */
function mulberryGeo() {
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const y = (i / 25 - 0.5) * 1.9;
    const ring = Math.sqrt(Math.max(0.05, 1 - (y / 1.05) ** 2)) * 0.5;
    const a = i * 2.4;
    const g = new SphereGeometry(0.24, 10, 8);
    g.translate(Math.cos(a) * ring, y, Math.sin(a) * ring);
    parts.push(g);
  }
  return mergeGeometries(parts, false);
}

function orangeSliceTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#f7a21b'; x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff1d6'; x.beginPath(); x.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2); x.fill();
  const seg = 10;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2 + 0.05;
    const a1 = ((i + 1) / seg) * Math.PI * 2 - 0.05;
    const g = x.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.42);
    g.addColorStop(0, '#ffc04a'); g.addColorStop(1, '#f58a0b');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(S / 2, S / 2); x.arc(S / 2, S / 2, S * 0.41, a0, a1); x.closePath(); x.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function coconutGeo() {
  const shell = new SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const flesh = new CylinderGeometry(0.94, 0.94, 0.02, 24);
  flesh.translate(0, 0.01, 0);
  const g = mergeGeometries([shell, flesh], true);
  g.rotateX(Math.PI);
  return g;
}

function kadayifGeo() {
  const pts = [];
  for (let i = 0; i < 7; i++) pts.push(new Vector3((r() - 0.5) * 1.6, (i / 6 - 0.5) * 2.4, (r() - 0.5) * 0.8));
  return new TubeGeometry(new CatmullRomCurve3(pts), 48, 0.045, 6, false);
}

// type → [geometry factory, material(s), colour palette, count, base scale]
function defs() {
  const std = (color, rough = 0.55, extra = {}) => new MeshStandardMaterial({ color, roughness: rough, ...extra });
  return {
    almond: [almondGeo, std(0xb06a3a, 0.62), ['#a8622f', '#bd7a45', '#9a5428'], 14, 0.085],
    chocolate: [() => new RoundedBoxGeometry(1, 0.8, 0.5, 3, 0.12), std(0x3a1c10, 0.32), ['#3a1c10', '#4a2616', '#2c140b'], 12, 0.08],
    cereal: [() => jitter(new SphereGeometry(1, 10, 6).scale(1, 0.16, 0.8), 0.25), std(0xd9a04a, 0.7), ['#e3ad57', '#cf9240', '#f0c378'], 16, 0.07],
    pistachio: [() => new SphereGeometry(1, 20, 14).scale(0.56, 1, 0.5), std(0x8eb048, 0.5), ['#8eb048', '#a3c25a', '#b9a26e'], 14, 0.075],
    kadayif: [kadayifGeo, std(0xe2b25a, 0.6), ['#e8bc66', '#d9a14a', '#f1cf86'], 10, 0.12],
    caramel: [() => jitter(new IcosahedronGeometry(1, 0).scale(1, 0.4, 0.75), 0.2), new MeshPhysicalMaterial({ color: 0xd9822b, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.92 }), ['#e08a2c', '#c96f1c', '#f0a447'], 14, 0.08],
    cream: [() => new SphereGeometry(1, 24, 16), std(0xfff4e2, 0.45), ['#fff6e8', '#fdebd0', '#ffffff'], 12, 0.07],
    pineapple: [() => new RoundedBoxGeometry(0.9, 0.7, 0.6, 2, 0.1), std(0xf6c94a, 0.45), ['#f6c94a', '#ffd968', '#f0b833'], 12, 0.085],
    coconut: [coconutGeo, [std(0x6b3f23, 0.9), std(0xfbf6ec, 0.6)], ['#ffffff'], 8, 0.09],
    orange: [() => new CylinderGeometry(1, 1, 0.16, 32), [std(0xf28c1b, 0.55), std(0xffffff, 0.4, { map: orangeSliceTexture() }), std(0xffffff, 0.4, { map: orangeSliceTexture() })], ['#ffffff'], 9, 0.12],
    ice: [() => new IcosahedronGeometry(1, 1), new MeshPhysicalMaterial({ color: 0xeaf7ff, roughness: 0.05, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, flatShading: true, envMapIntensity: 1.6 }), ['#ffffff', '#e6f6ff', '#d9f0ff'], 16, 0.06],
    mulberry: [mulberryGeo, std(0x4a0f35, 0.28), ['#4a0f35', '#5e1444', '#3a0b2a', '#7a1d52'], 14, 0.08],
    blueberry: [() => new SphereGeometry(1, 22, 16), std(0x2d3f8c, 0.38), ['#2d3f8c', '#3a4fa6', '#26306f'], 16, 0.065],
    marshmallow: [() => new RoundedBoxGeometry(1, 1.1, 1, 3, 0.3), std(0xffffff, 0.85), ['#ffffff', '#ffd6e6', '#d9ecff', '#fff3c9'], 12, 0.075],
  };
}

const _m = new Matrix4();
const _q = new Quaternion();
const _e = new Euler();
const _p = new Vector3();
const _s = new Vector3();
const _c = new Color();

export class Ingredients {
  constructor(scene, { mobile, reduced }) {
    this.reduced = reduced;
    this.types = {};
    this.time = 0;
    this.burst = 0;
    const D = defs();
    for (const [name, [geoF, mat, palette, count, scale]] of Object.entries(D)) {
      const n = Math.round(count * (mobile ? 0.5 : 0.7));
      const mesh = new InstancedMesh(geoF(), mat, n);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = false;
      mesh.frustumCulled = false;
      mesh.visible = false;
      const items = [];
      for (let i = 0; i < n; i++) {
        const ang = r() * Math.PI * 2;
        items.push({
          ang,
          rad: 0.5 + r() * 0.55,
          z: (r() - 0.35) * 1.6,
          y: (r() - 0.5) * 0.5,
          phase: r() * Math.PI * 2,
          speed: 0.4 + r() * 0.6,
          rot: new Vector3(r() * 6, r() * 6, r() * 6),
          spin: new Vector3((r() - 0.5) * 1.2, (r() - 0.5) * 1.2, (r() - 0.5) * 1.2),
          scale: scale * (0.75 + r() * 0.5),
          burst: 0.6 + r() * 0.9,
        });
        _c.set(palette[i % palette.length]);
        mesh.setColorAt(i, _c);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      this.types[name] = { mesh, items, w: 0, target: 0 };
    }
  }

  setActive(list) {
    for (const [name, t] of Object.entries(this.types)) t.target = list.includes(name) ? 1 : 0;
  }

  kick() { this.burst = 1; }

  /**
   * @param {object} s  center (Vector3), size (world height of product),
   *   spread, swirl, visible (0..1), aspect (x stretch)
   */
  update(dt, s) {
    this.time += dt * (this.reduced ? 0.25 : 1);
    this.burst = Math.max(0, this.burst - dt * 0.9);
    const bk = this.burst * this.burst * (3 - 2 * this.burst);
    const T = this.time;
    for (const t of Object.values(this.types)) {
      t.w += (t.target - t.w) * Math.min(1, dt * 3.2);
      const vis = t.w * s.visible;
      if (vis < 0.002) { t.mesh.visible = false; continue; }
      t.mesh.visible = true;
      for (let i = 0; i < t.items.length; i++) {
        const it = t.items[i];
        const a = it.ang + s.swirl * (1.2 + it.rad) + T * 0.05 * it.speed;
        const R = it.rad * s.spread * s.size + bk * it.burst * s.size * 0.9;
        const bob = Math.sin(T * it.speed + it.phase) * 0.05 * s.size;
        _p.set(
          s.center.x + Math.cos(a) * R * s.aspect,
          s.center.y + Math.sin(a) * R * 0.72 + it.y * s.size * 0.3 + bob,
          s.center.z + it.z * s.size * Math.min(1, s.spread) * 0.8,
        );
        _e.set(it.rot.x + T * it.spin.x, it.rot.y + T * it.spin.y, it.rot.z + T * it.spin.z);
        _q.setFromEuler(_e);
        const k = it.scale * s.size * vis * (1 + bk * 0.25);
        _s.set(k, k, k);
        _m.compose(_p, _q, _s);
        t.mesh.setMatrixAt(i, _m);
      }
      t.mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
