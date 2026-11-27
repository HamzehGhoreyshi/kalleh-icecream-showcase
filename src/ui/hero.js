// Hero carousel controller: owns the continuous carousel position (`pos`),
// drag / swipe with inertia + snapping, and the DOM copy + colour transition.
// The 3D meshes read `pos` every frame (see journey.js).
import gsap from 'gsap';
import { BRANDS, FORMAT_LABEL } from '../data.js';
import { pad2, splitWords } from './text.js';

const $ = (id) => document.getElementById(id);

export class Hero {
  constructor({ products, reduced, onSelect }) {
    this.products = products;
    this.n = products.length;
    this.reduced = reduced;
    this.onSelect = onSelect;
    this.pos = 0;
    this.target = 0;
    this.vel = 0;
    this.selected = -1;
    this.locked = false;
    this.pick = null; // (x, y) => offset | null, injected by the 3D layer

    this.el = document.getElementById('flavors');
    this.bg = $('heroBg');
    this.word = $('heroWord');
    this.title = $('heroTitle');
    this.brand = $('heroBrand');
    this.desc = $('heroDesc');
    this.index = $('heroIndex');
    this.anchor = $('heroAnchor');
    this.fallback = $('heroFallback');
    $('heroTotal').textContent = pad2(this.n);

    const list = $('heroList');
    this.listBtns = products.map((p, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.short;
      b.addEventListener('click', () => this.goTo(i));
      li.appendChild(b);
      list.appendChild(li);
      return b;
    });

    $('heroPrev').addEventListener('click', () => this.step(-1));
    $('heroNext').addEventListener('click', () => this.step(1));
    window.addEventListener('keydown', (e) => {
      if (this.locked || e.target.closest?.('input, textarea, dialog[open]')) return;
      if (e.key === 'ArrowLeft') this.step(1);
      if (e.key === 'ArrowRight') this.step(-1);
    });

    this.bindDrag();
    this.select(0, true);
  }

  spacingPx() { return window.innerWidth * (window.innerWidth <= 820 ? 0.55 : 0.3); }

  bindDrag() {
    let x0 = 0, y0 = 0, p0 = 0, lastX = 0, lastT = 0, active = false, horizontal = null, moved = 0;
    const down = (e) => {
      if (this.locked || e.button > 0 || e.target.closest('a, button')) return;
      active = true; horizontal = null; moved = 0;
      x0 = lastX = e.clientX; y0 = e.clientY; p0 = this.pos; lastT = performance.now();
      this.vel = 0;
    };
    const move = (e) => {
      if (!active) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (horizontal === null && Math.hypot(dx, dy) > 6) {
        horizontal = Math.abs(dx) > Math.abs(dy);
        if (horizontal) { this.dragging = true; this.el.classList.add('is-dragging'); this.el.setPointerCapture?.(e.pointerId); }
      }
      if (!horizontal) return;
      moved = Math.abs(dx);
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      const v = (e.clientX - lastX) / this.spacingPx() / dt;
      this.vel = this.vel * 0.6 + v * 0.4;
      lastX = e.clientX; lastT = now;
      this.pos = p0 + dx / this.spacingPx();
      this.target = this.pos;
    };
    const up = (e) => {
      if (!active) return;
      active = false;
      if (this.dragging) {
        this.dragging = false;
        this.el.classList.remove('is-dragging');
        // inertia: project the release velocity, then snap
        const projected = this.pos + this.vel * 0.22;
        const lim = Math.round(this.pos);
        this.target = Math.max(lim - 2, Math.min(lim + 2, Math.round(projected)));
      } else if (moved < 6 && this.pick) {
        const off = this.pick(e.clientX, e.clientY);
        if (off) this.target = Math.round(this.pos) + off;
      }
    };
    this.el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  step(d) { this.target = Math.round(this.target) + d; }

  goTo(i) {
    const cur = Math.round(this.target);
    let d = ((i - cur) % this.n + this.n) % this.n;
    if (d > this.n / 2) d -= this.n;
    this.target = cur + d;
  }

  update(dt) {
    if (!this.dragging) {
      const k = 1 - Math.exp(-dt * (this.reduced ? 14 : 6.5));
      this.pos += (this.target - this.pos) * k;
      if (Math.abs(this.target - this.pos) < 1e-4) this.pos = this.target;
    }
    const sel = ((Math.round(this.pos) % this.n) + this.n) % this.n;
    if (sel !== this.selected) this.select(sel);
  }

  select(i, first = false) {
    const prev = this.selected;
    this.selected = i;
    const p = this.products[i];
    const root = document.documentElement.style;
    root.setProperty('--hero-ink', p.ink);
    root.setProperty('--hero-deep', p.deep);
    root.setProperty('--hero-accent', p.accent);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', p.bg);

    this.colorWipe(p.bg, first);

    this.brand.textContent = `${BRANDS[p.brand].name} · ${FORMAT_LABEL[p.format]}`;
    const words = splitWords(this.title, p.short);
    this.desc.textContent = p.desc;
    this.index.textContent = pad2(i + 1);
    this.listBtns.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    this.fallback.src = p.img;
    this.fallback.alt = p.name;
    this.el.setAttribute('aria-label', p.name);

    const wordEl = this.word;
    if (!this.reduced && !first) {
      gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 });
      gsap.fromTo([this.brand, this.desc], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, delay: 0.1 });
      gsap.timeline()
        .to(wordEl, { autoAlpha: 0, scale: 0.94, duration: 0.25, ease: 'power2.in' })
        .add(() => { wordEl.textContent = p.word; })
        .fromTo(wordEl, { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 0.4, scale: 1, duration: 0.9, ease: 'expo.out' });
    } else {
      wordEl.textContent = p.word;
    }
    if (prev !== -1 || first) this.onSelect?.(i, prev);
  }

  /** Expanding circle of the new flavour colour, born behind the product. */
  colorWipe(color, instant) {
    const r = this.anchor.getBoundingClientRect();
    const h = this.el.getBoundingClientRect();
    const cx = r.left + r.width / 2 - h.left;
    const cy = r.top + r.height / 2 - h.top;
    const layer = document.createElement('i');
    layer.style.background = color;
    this.bg.appendChild(layer);
    const done = () => {
      this.bg.style.background = color;
      document.documentElement.style.setProperty('--hero-bg', color);
      while (this.bg.children.length > 1) this.bg.firstChild.remove();
      layer.remove();
    };
    if (instant || this.reduced) { done(); return; }
    document.documentElement.style.setProperty('--hero-bg', color);
    const R = Math.hypot(Math.max(cx, h.width - cx), Math.max(cy, h.height - cy));
    gsap.fromTo(layer,
      { clipPath: `circle(0px at ${cx}px ${cy}px)` },
      { clipPath: `circle(${R}px at ${cx}px ${cy}px)`, duration: 1.15, ease: 'expo.inOut', onComplete: done });
  }
}
