// The travelling product.
//
// Every hero product is a real 3D pack. Whichever one is selected becomes
// THE traveller: the same mesh leaves the carousel, flies into the pinned
// story, flips through four stages, pulls its ingredients into a vortex,
// waits beside the collection, and lands on its own product card.
//
// Poses are computed each frame from DOM rectangles (hero anchor, story
// sticky frame, card slot), so 3D and DOM stay locked on every viewport.
import { Vector3, Raycaster, Vector2, Group } from 'three';
import { buildPack, loadImage } from './three/packaging.js';
import { Ingredients } from './three/ingredients.js';
import { storyPhase, OUTRO } from './ui/story.js';
import { clamp, lerp, smooth, easeInOut, easeOut } from './ui/text.js';
import { FINALE, SHAPE_OF } from './data.js';

const TAU = Math.PI * 2;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// Story keyframes. fx/fy: position in the sticky frame, fs: pack height as a
// share of the frame height, r*: rotation. Rotations are cumulative so each
// stage change is a full spin or flip that lands front-facing again.
const KD = [
  { fx: 0.28, fy: 0.54, fs: 0.62, rx: 0.06, ry: -0.38, rz: -0.06 },
  { fx: 0.72, fy: 0.52, fs: 0.64, rx: 0.0, ry: 0.32 + TAU, rz: 0.08 },
  { fx: 0.7, fy: 0.5, fs: 0.6, rx: -0.22 + TAU, ry: 0.42 + TAU, rz: -0.2 },
  { fx: 0.3, fy: 0.52, fs: 0.66, rx: 0.04 + TAU, ry: -0.24, rz: 0.05 },
  { fx: 0.5, fy: 0.44, fs: 0.46, rx: TAU, ry: 0.0, rz: 0.0 },
];
const KM = [
  { fx: 0.5, fy: 0.34, fs: 0.36, rx: 0.05, ry: -0.3, rz: -0.05 },
  { fx: 0.52, fy: 0.32, fs: 0.36, rx: 0, ry: 0.28 + TAU, rz: 0.06 },
  { fx: 0.48, fy: 0.32, fs: 0.34, rx: -0.2 + TAU, ry: 0.3 + TAU, rz: -0.16 },
  { fx: 0.5, fy: 0.33, fs: 0.36, rx: 0.04 + TAU, ry: -0.2, rz: 0.04 },
  { fx: 0.5, fy: 0.36, fs: 0.3, rx: TAU, ry: 0, rz: 0 },
];
// ingredient spread / visibility per story stage (+ outro)
const ING = [
  { spread: 0.7, vis: 0.4 },
  { spread: 1.2, vis: 1 },
  { spread: 1.0, vis: 1 },
  { spread: 0.8, vis: 0.6 },
  { spread: 0.75, vis: 1 },
];
// mobile: two small rows above and below the copy, never into the footer
const FIN_M = [
  { fx: -0.3, fy: -0.4, z: -0.6, fs: 0.14, rz: -0.2 },
  { fx: 0.02, fy: -0.43, z: -2.2, fs: 0.12, rz: 0.15 },
  { fx: 0.32, fy: -0.39, z: -0.3, fs: 0.14, rz: 0.18 },
  { fx: -0.32, fy: 0.41, z: -0.4, fs: 0.13, rz: 0.22 },
  { fx: 0.04, fy: 0.44, z: -2, fs: 0.11, rz: -0.12 },
  { fx: 0.3, fy: 0.42, z: -0.5, fs: 0.13, rz: -0.2 },
];
// finale composition around the closing statement
const FIN = [
  { fx: -0.36, fy: -0.27, z: -0.8, fs: 0.3, rz: -0.18 },
  { fx: 0.37, fy: -0.29, z: -0.4, fs: 0.27, rz: 0.12 },
  { fx: -0.39, fy: 0.27, z: 0.2, fs: 0.3, rz: 0.1 },
  { fx: 0.36, fy: 0.27, z: 0.1, fs: 0.3, rz: -0.14 },
  { fx: -0.12, fy: -0.42, z: -2.4, fs: 0.2, rz: 0.3 },
  { fx: 0.13, fy: 0.43, z: -2.2, fs: 0.2, rz: -0.3 },
  { fx: -0.47, fy: 0.0, z: 0.6, fs: 0.22, rz: 0.5 },
  { fx: 0.47, fy: 0.01, z: 0.5, fs: 0.23, rz: -0.45 },
];

const pose = () => ({ x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0, rz: 0, vis: 1 });
function mix(a, b, t, o = pose()) {
  for (const k of ['x', 'y', 'z', 's', 'rx', 'ry', 'rz', 'vis']) o[k] = lerp(a[k], b[k], t);
  return o;
}
function apply(obj, p) {
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.set(p.rx, p.ry, p.rz);
  obj.scale.setScalar(Math.max(1e-4, p.s * p.vis));
  obj.visible = p.vis > 0.01;
}
const wide = (g) => g.userData.w / g.userData.h > 1.6;
/** Toggle shadow casting on a pack (only touches the meshes when it changes). */
function cast(g, on) {
  if (g.userData.cast === on) return;
  g.userData.cast = on;
  g.traverse((m) => { if (m.isMesh) m.castShadow = on; });
}

export class Journey {
  constructor({ stage, hero, story, collection, products, mobile, reduced }) {
    Object.assign(this, { stage, hero, story, collection, products, mobile, reduced });
    this.packs = [];
    this.finale = [];
    this.pointer = new Vector2();
    this.t = 0;
    this.bounce = 0;
    this.landed = false;
    this.tmp = new Vector3();
    this.center = new Vector3();
    this.ing = new Ingredients(stage.scene, { mobile, reduced });
    this.raycaster = new Raycaster();
    this.els = {
      heroAnchor: document.getElementById('heroAnchor'),
      heroSection: document.getElementById('flavors'),
      sticky: document.getElementById('storySticky'),
      finaleCopy: document.querySelector('.finale__copy'),
      finale: document.getElementById('world'),
    };
    window.addEventListener('pointermove', (e) => {
      this.pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    }, { passive: true });
    hero.pick = (x, y) => this.pick(x, y);
  }

  async init(onProgress) {
    // start every download at once, then build the packs one at a time —
    // the selected product and its neighbours first — yielding a frame between
    // builds so the loader keeps animating instead of freezing on one long task.
    const imgs = this.products.map((p) => loadImage(p.img));
    const logo = await loadImage('/brand/logo-fa.png');
    this.logo = logo;
    let done = 0;
    const seg = this.mobile ? 110 : 180;
    const n = this.products.length;
    const sel = Math.max(0, this.hero.selected);
    const ring = (d) => Math.min(((d % n) + n) % n, ((-d % n) + n) % n);
    const order = [...Array(n).keys()].sort((a, b) => ring(a - sel) - ring(b - sel));
    for (const i of order) {
      const p = this.products[i];
      const img = await imgs[i];
      const g = buildPack(img, { shape: p.shape, label: p.short, logo, renderer: this.stage.renderer, seg, maxTex: this.mobile ? 768 : 1024 });
      const holder = new Group();
      holder.add(g);
      holder.userData = { ...g.userData, index: i };
      this.stage.scene.add(holder);
      this.packs[i] = holder;
      onProgress?.((++done / n) * 0.94);
      await nextFrame();
    }
    // compile every shader before the loader lifts (Safari compiles slowly
    // and would otherwise stall the first frames of the intro)
    const r = this.stage.renderer;
    try { await (r.compileAsync ? r.compileAsync(this.stage.scene, this.stage.camera) : r.compile(this.stage.scene, this.stage.camera)); } catch { /* compiled lazily */ }
    onProgress?.(1);
  }

  /** Lazily build the finale composition (only once the visitor gets close). */
  async buildFinale(collection) {
    if (this.finaleBuilding) return;
    this.finaleBuilding = true;
    const items = FINALE.map((slug) => collection.find((c) => c.slug === slug)).filter(Boolean);
    for (const c of items) {
      const img = await loadImage(c.img);
      const g = buildPack(img, { shape: SHAPE_OF[c.slug] || 'pillow', label: c.name.split(' ').slice(-2).join(' '), logo: this.logo, renderer: this.stage.renderer, seg: this.mobile ? 64 : 90, maxTex: 640 });
      const holder = new Group();
      holder.add(g);
      holder.userData = { ...g.userData };
      holder.visible = false;
      this.stage.scene.add(holder);
      this.finale.push(holder);
      await new Promise((r) => setTimeout(r, 0)); // keep the main thread responsive
    }
  }

  setProduct(i) {
    this.ing.setActive(this.products[i].ing);
    this.collection.dock(this.products[i].slug);
  }

  pick(x, y) {
    const ndc = new Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.stage.camera);
    const hits = this.raycaster.intersectObjects(this.packs.filter((p) => p.visible), true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && o.userData.index === undefined) o = o.parent;
    if (!o) return null;
    const n = this.products.length;
    let d = ((o.userData.index - Math.round(this.hero.pos)) % n + n) % n;
    if (d > n / 2) d -= n;
    return d || null;
  }

  /** Fit a pack into a box (world units) and return the uniform scale. */
  fit(g, boxH, boxW) {
    return Math.min(boxH / g.userData.h, boxW / g.userData.w);
  }

  screenPose(g, cx, cy, hPx, wPx, z = 0, o = pose()) {
    this.stage.toWorld(cx, cy, z, this.tmp);
    o.x = this.tmp.x; o.y = this.tmp.y; o.z = z;
    const k = (this.stage.camera.position.z - z) / this.stage.camera.position.z;
    o.s = this.fit(g, this.stage.px(hPx) * k, this.stage.px(wPx) * k);
    o.vis = 1;
    return o;
  }

  heroPose(i, g) {
    const n = this.products.length;
    let d = ((i - this.hero.pos) % n + n) % n;
    if (d >= n / 2) d -= n;
    const ad = Math.abs(d);
    const r = this.heroRect;
    const isWide = wide(g);
    const o = this.screenPose(g, r.left + r.width / 2, r.top + r.height / 2, r.height, r.width * (isWide ? 1.35 : 1));
    const sp = this.stage.visW * (this.mobile ? 0.56 : 0.31);
    const off = ad <= 1 ? ad : 1 + (ad - 1) * 0.55;
    o.x -= Math.sign(d) * off * sp;
    // neighbours sit higher and further back, leaving the copy corners clear
    o.y += this.stage.px(r.height) * (this.mobile ? 0.05 : 0.2) * Math.min(ad, 2);
    o.z = -Math.min(ad, 3) * 3;
    o.s *= 1 - 0.36 * Math.min(ad, 1) - 0.1 * Math.max(0, Math.min(ad, 3) - 1);
    o.ry = d * 0.55;
    o.rz = isWide ? 0.42 : 0;
    o.rx = 0;
    o.vis = clamp((2.8 - ad) / 0.6);
    // idle life
    const T = this.t;
    o.y += Math.sin(T * 0.9 + i * 1.3) * 0.04 * o.s;
    if (ad < 0.5) {
      const f = 1 - ad * 2;
      o.ry += (Math.sin(T * 0.6) * 0.14 + (this.reduced ? 0 : this.pointer.x * 0.5)) * f;
      o.rx += (Math.sin(T * 0.8) * 0.05 + (this.reduced ? 0 : this.pointer.y * 0.25)) * f;
    }
    return o;
  }

  storyPose(g, p) {
    const r = this.stickyRect;
    const K = this.mobile ? KM : KD;
    const ph = storyPhase(p);
    const a = K[ph.k], b = K[Math.min(4, ph.k + 1)];
    const t = ph.t;
    const f = { fx: lerp(a.fx, b.fx, t), fy: lerp(a.fy, b.fy, t), fs: lerp(a.fs, b.fs, t) };
    const isWide = wide(g);
    const hPx = f.fs * r.height;
    const o = this.screenPose(g, r.left + f.fx * r.width, r.top + f.fy * r.height, hPx, hPx * (isWide ? 1.5 : 0.85));
    o.rx = lerp(a.rx, b.rx, t);
    o.ry = lerp(a.ry, b.ry, t);
    o.rz = lerp(a.rz, b.rz, t) + (isWide ? 0.38 : 0);
    // lift towards the camera mid-transition, drift while holding
    o.z += Math.sin(Math.PI * t) * 1.4;
    if (ph.k < 4) o.ry += (ph.u - 0.3) * 0.3 * (1 - t);
    else o.ry += Math.sin(this.t * 0.8) * 0.2;
    o.y += Math.sin(this.t * 1.1) * 0.03 * o.s;
    return { o, ph };
  }

  waitPose(g) {
    const W = this.stage.w, H = this.stage.h;
    const o = this.mobile
      ? this.screenPose(g, W * 0.16, H * 0.82, H * 0.13, W * 0.24)
      : this.screenPose(g, W * 0.06, H * 0.8, H * 0.2, W * 0.09);
    o.ry = this.t * 0.7;
    o.rx = 0.1;
    o.rz = wide(g) ? 0.5 : 0.12;
    o.y += Math.sin(this.t * 1.3) * 0.05 * o.s;
    return o;
  }

  cardPose(g, rect) {
    const o = this.screenPose(g, rect.left + rect.width / 2, rect.top + rect.height / 2, rect.height * 0.98, rect.width * 0.98);
    o.rx = 0; o.ry = 0; o.rz = 0;
    return o;
  }

  frame(dt) {
    this.t += dt;
    const vh = this.stage.h;
    this.heroRect = this.els.heroAnchor.getBoundingClientRect();
    this.stickyRect = this.els.sticky.getBoundingClientRect();
    const heroSec = this.els.heroSection.getBoundingClientRect();
    const storyRect = this.story.el.getBoundingClientRect();
    const sel = this.hero.selected;
    let anyVisible = false;

    // 1 — carousel (everything except the traveller)
    const heroOn = heroSec.bottom > -vh * 0.2;
    this.packs.forEach((g, i) => {
      if (i === sel || !g) return;
      // phones: only the traveller casts a shadow — halves the shadow pass
      cast(g, !this.mobile);
      if (!heroOn) { g.visible = false; return; }
      const o = this.heroPose(i, g);
      // carousel neighbours sink and fade as the hero scrolls away
      const leave = clamp(-heroSec.top / (vh * 0.8));
      o.vis *= 1 - leave;
      apply(g, o);
      anyVisible ||= g.visible;
    });

    // 2 — the traveller
    const g = this.packs[sel];
    if (!g) return false;
    cast(g, true);
    let o;
    let ingSpread = 0.56, ingVis = 0.8, swirl = 0;

    const tIn = clamp(1 - storyRect.top / vh);          // hero → story
    const { o: so, ph } = this.storyPose(g, this.story.progress);
    if (tIn < 1) {
      const hp = this.heroPose(sel, g);
      const e = easeInOut(tIn);
      o = mix(hp, so, e);
      o.ry = lerp(hp.ry, so.ry - TAU, e) ;               // one full spin on the way in
      o.z += Math.sin(Math.PI * e) * 1.1;
      ingSpread = lerp(0.56, ING[0].spread, e);
      ingVis = lerp(0.8, ING[0].vis, e);
    } else {
      o = so;
      const a = ING[ph.k], b = ING[Math.min(4, ph.k + 1)];
      ingSpread = lerp(a.spread, b.spread, ph.t);
      ingVis = lerp(a.vis, b.vis, ph.t);
      if (ph.k === 4) {
        // vortex: ingredients spiral into the pack
        const u = easeInOut(clamp(ph.u / 0.85));
        ingSpread = lerp(0.75, 0.0, u);
        swirl = u * 6;
        ingVis = 1 - smooth(clamp((ph.u - 0.7) / 0.3));
        o.s *= 1 + Math.sin(Math.PI * clamp((ph.u - 0.55) / 0.45)) * 0.08;
      }
    }
    // ingredient burst when stage 2 begins
    const stageNow = tIn >= 1 ? ph.k + (ph.t > 0.5 ? 1 : 0) : -1;
    if (stageNow === 1 && this.lastStage === 0 && !this.reduced) this.ing.kick();
    this.lastStage = stageNow;

    // story → wait → card
    const afterStory = storyRect.bottom - vh;              // px until the pin releases
    const tA = clamp(-afterStory / (vh * 0.6));
    const slot = this.collection.slotRect();
    if (tA > 0) {
      const wp = this.waitPose(g);
      const eA = easeInOut(tA);
      o = mix(o, wp, eA);
      o.ry = lerp(so.ry, wp.ry, eA);
      ingVis *= 1 - tA;
      let tB = 0;
      if (slot) {
        const dLand = slot.top + slot.height / 2 - vh * 0.55;
        tB = clamp(1 - dLand / (vh * 1.05));
        if (tB > 0) {
          const cp = this.cardPose(g, slot);
          const eB = easeInOut(tB);
          const spin = (1 - eB) * Math.round(wp.ry / TAU) * TAU;
          o = mix(wp, cp, eB);
          o.ry = lerp(wp.ry, spin, eB);
          o.z += Math.sin(Math.PI * eB) * 1.6;
        }
      } else {
        o.vis = 1 - tA;   // card filtered out → bow out gracefully
      }
      const nowLanded = tB >= 1;
      if (nowLanded && !this.landed && !this.reduced) this.bounce = 1;
      this.landed = nowLanded;
    } else {
      this.landed = false;
    }
    this.bounce = Math.max(0, this.bounce - dt * 2.2);
    if (this.bounce > 0) {
      o.s *= 1 + Math.sin((1 - this.bounce) * Math.PI * 2.5) * 0.06 * this.bounce;
      o.rz += Math.sin((1 - this.bounce) * Math.PI * 3) * 0.05 * this.bounce;
    }
    apply(g, o);
    // shadow catcher sits just behind the traveller, so its shadow hugs it
    // (a far-away catcher threw a detached grey slab under docked cards)
    this.stage.shadowPlane.position.z = o.z - 0.35 * Math.max(0.6, o.s);
    const onScreen = o.y < this.stage.visH * 0.75 && o.y > -this.stage.visH * 0.75;
    anyVisible ||= g.visible && onScreen;

    // 3 — ingredients follow the traveller
    this.center.set(o.x, o.y, o.z);
    const ingSize = o.s * (g.userData.h);
    this.ing.update(dt, {
      center: this.center,
      size: Math.max(ingSize, this.stage.visH * 0.25),
      spread: ingSpread,
      swirl,
      visible: ingVis,
      aspect: this.mobile ? 0.8 : 1.25,
    });
    anyVisible ||= ingVis > 0.01;

    // 4 — finale composition
    if (this.finale.length) {
      const fr = this.els.finale.getBoundingClientRect();
      const on = fr.top < vh && fr.bottom > 0;
      if (on) {
        const c = this.els.finaleCopy.getBoundingClientRect();
        const fp = clamp((vh - fr.top) / (fr.height));
        this.finale.forEach((m, i) => {
          const s = this.mobile ? FIN_M[i] : FIN[i % FIN.length];
          if (!s) { m.visible = false; return; }
          const hPx = s.fs * c.height;
          const po = this.screenPose(m, c.left + c.width * (0.5 + s.fx), c.top + c.height * (0.5 + s.fy), hPx, hPx * 0.9, s.z);
          const e = easeOut(clamp((fp - 0.06 - i * 0.025) / 0.32));
          po.y -= (1 - e) * this.stage.visH * 0.9;
          po.rz = s.rz + (1 - e) * 1.6 + Math.sin(this.t * 0.5 + i) * 0.06;
          po.ry = Math.sin(this.t * 0.4 + i * 0.7) * 0.35 + (1 - e) * 2;
          po.rx = Math.sin(this.t * 0.35 + i) * 0.08;
          po.y += Math.sin(this.t * 0.8 + i * 1.7) * 0.05 * po.s;
          po.vis = e;
          apply(m, po);
        });
        this.stage.shadowPlane.position.z = -3;
        anyVisible = true;
      } else {
        this.finale.forEach((m) => { m.visible = false; });
      }
    }
    return anyVisible;
  }
}
