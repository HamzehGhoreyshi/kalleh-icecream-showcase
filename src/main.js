import './style.css';
import gsap from 'gsap';
import Lenis from 'lenis';
import { HERO, COLLECTION } from './data.js';
import { Hero } from './ui/hero.js';
import { Story } from './ui/story.js';
import { Collection } from './ui/collection.js';
import { toFa } from './ui/text.js';
import { Stage, supportsWebGL } from './three/stage.js';
import { Journey } from './journey.js';

// Always open on the hero with the default product centred.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) window.scrollTo(0, 0);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => window.innerWidth <= 820;
const fine = matchMedia('(pointer: fine)').matches;

// ---------- loader ----------
const loader = document.getElementById('loader');
const bar = loader.querySelector('.loader__bar span');
const pct = loader.querySelector('.loader__pct');
const setLoad = (v) => {
  bar.style.width = `${Math.round(v * 100)}%`;
  pct.textContent = `${toFa(Math.round(v * 100))}٪`;
};

// ---------- smooth scroll ----------
let lenis = null;
if (!reduced) {
  // syncTouch: on touch screens Lenis drives the scroll too, so the DOM and the
  // WebGL canvas move in the same frame. With native momentum scrolling, iOS
  // Safari moves the page first and the 3D packs a frame or two later, which
  // reads as heavy lag in the hero.
  lenis = new Lenis({
    lerp: 0.12, smoothWheel: true, wheelMultiplier: 1,
    syncTouch: !fine, syncTouchLerp: 0.085, touchInertiaExponent: 1.6, touchMultiplier: 1,
  });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToHash = (hash) => {
  const el = document.querySelector(hash);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: (t) => 1 - (1 - t) ** 4 });
  else el.scrollIntoView();
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  closeMenu();
  scrollToHash(a.getAttribute('href'));
});

document.addEventListener('jump', () => scrollToHash('#formats'));

// ---------- sections ----------
let journey = null;
const collection = new Collection({ reduced, fine });
const story = new Story();
const hero = new Hero({
  products: HERO,
  reduced,
  onSelect: (i) => {
    story.setProduct(HERO[i]);
    collection.dock(HERO[i].slug);
    journey?.setProduct(i);
  },
});

// ---------- navigation ----------
const nav = document.getElementById('nav');
const toggle = document.getElementById('navToggle');
const menu = document.getElementById('menu');
function closeMenu() {
  if (menu.hidden) return;
  menu.classList.remove('is-open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'باز کردن منو');
  setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 700);
  lenis?.start();
  nav.classList.remove('is-menu');
}
toggle.addEventListener('click', () => {
  if (menu.classList.contains('is-open')) { closeMenu(); return; }
  menu.hidden = false;
  requestAnimationFrame(() => menu.classList.add('is-open'));
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-label', 'بستن منو');
  lenis?.stop();
  nav.classList.add('is-menu');
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

const sections = [...document.querySelectorAll('main > section')];
const links = [...document.querySelectorAll('.nav__links a')];
let navKey = '';
function updateNav() {
  const probe = 34;
  let cur = sections[0];
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= probe && r.bottom > probe) cur = s; }
  nav.classList.toggle('is-scrolled', window.scrollY > 12);
  if (cur.id !== navKey) {
    navKey = cur.id;
    links.forEach((a) => a.classList.toggle('is-active', a.dataset.link === cur.id));
  }
}

// ---------- WebGL ----------
async function boot() {
  try { await Promise.all([document.fonts.load('900 40px Ravi'), document.fonts.load('400 16px Ravi')]); } catch { /* system font fallback */ }

  let stage = null;
  if (supportsWebGL()) {
    try {
      stage = new Stage(document.getElementById('gl'), { mobile: isMobile() });
      journey = new Journey({ stage, hero, story, collection, products: HERO, mobile: isMobile(), reduced });
      await journey.init(setLoad);
      journey.setProduct(hero.selected);
    } catch (err) {
      console.warn('WebGL unavailable, using image fallback', err);
      stage = null; journey = null;
    }
  }
  if (!stage) {
    document.documentElement.classList.add('no-webgl');
    document.getElementById('gl').remove();
    setLoad(1);
  }

  // finale packs are only built when the visitor approaches them
  if (journey) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { journey.buildFinale(COLLECTION); io.disconnect(); }
    }, { rootMargin: '0px 0px 120% 0px' });
    io.observe(document.getElementById('collection'));
  }

  let lastDraw = 0;
  gsap.ticker.add((time, deltaMs) => {
    const dt = Math.min(0.05, deltaMs / 1000);
    hero.locked = window.scrollY > window.innerHeight * 0.35;
    hero.update(dt);
    story.update(window.innerHeight);
    updateNav();
    if (journey) {
      stage.adapt(deltaMs);
      const visible = journey.frame(dt);
      // render on demand: skip frames when nothing 3D is on screen
      if (visible || time - lastDraw > 1) { stage.render(); lastDraw = time; }
    }
  });

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (!stage) return;
      stage.mobile = isMobile();
      journey.mobile = isMobile();
      stage.resize();
    }, 80);
  });

  requestAnimationFrame(() => {
    loader.classList.add('is-done');
    document.body.classList.add('is-ready');
    if (!reduced) intro();
  });
}

function intro() {
  gsap.from('.nav > *', { y: -20, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.2 });
  gsap.from('#heroTitle .wm > span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.07, delay: 0.35 });
  gsap.from(['#heroBrand', '#heroDesc', '#heroCta', '.hero__controls', '.hero__list', '.hero__hint'], { y: 24, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.5 });
  gsap.from('#heroWord', { scale: 1.15, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: 0.2 });
}

// finale + collection copy reveal
if (!reduced) {
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-revealed');
      io.unobserve(e.target);
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.collection__head, .brand, .finale__copy').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.collection__head, .brand, .finale__copy').forEach((el) => el.classList.add('is-revealed'));
}

boot();
