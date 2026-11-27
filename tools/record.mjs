// Deterministic frame-by-frame recorder.
// JS time, requestAnimationFrame and every CSS animation/transition run on a
// virtual clock that advances exactly 1/FPS per captured frame, so the video
// is perfectly smooth no matter how slow each WebGL frame is to render.
import { chromium } from 'playwright-core';
import { spawn } from 'child_process';

const URL = process.env.URL || 'http://localhost:5190/';
const OUT = process.argv[2] || 'master.mp4';
const FPS = 60;
const DSF = 1.5;
const W = 1440, H = 900;
const LIMIT = process.env.LIMIT ? +process.env.LIMIT : Infinity; // seconds, for tests

const initClock = () => {
  let vt = 0;
  const base = Date.now();
  performance.now = () => vt;
  Date.now = () => base + vt;
  let q = [], id = 0;
  window.requestAnimationFrame = (cb) => { q.push([++id, cb]); return id; };
  window.cancelAnimationFrame = (i) => { q = q.filter(([k]) => k !== i); };
  const start = new WeakMap();
  window.__rec = {
    step(dt) {
      vt += dt;
      const run = q; q = [];
      for (const [, cb] of run) { try { cb(vt); } catch (e) { console.error(e); } }
      for (const a of document.getAnimations()) {
        if (!start.has(a)) start.set(a, vt - (a.currentTime || 0));
        a.pause();
        const ct = vt - start.get(a);
        const end = a.effect?.getComputedTiming().endTime;
        if (Number.isFinite(end) && ct >= end) a.finish();
        else a.currentTime = ct;
      }
    },
  };
};

const cursorCSS = `
#__cur{position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:26px;height:26px;
transform:translate(-3px,-2px);transition:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
#__cur.down{transform:translate(-3px,-2px) scale(.86)}`;
const cursorSVG = `<svg viewBox="0 0 26 26" width="26" height="26"><path d="M4 2.5v18.2l4.6-4.4 3 7 3.3-1.4-3-6.9h6.4z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

// ---------- timeline helpers ----------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (t) => t * t * (3 - 2 * t);
function track(keys, t, fn = ease) {
  // keys: [[time, value], ...] — eased between, held outside
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) return v0 + (v1 - v0) * fn((t - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
}

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: process.env.HEADED ? false : true,
  args: ['--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--force-color-profile=srgb'],
});
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, reducedMotion: 'no-preference' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('page error:', m.text()); });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await ctx.addInitScript(initClock);
await page.goto(URL, { waitUntil: 'networkidle' });
await page.addStyleTag({ content: cursorCSS + ' html{scrollbar-width:none}' });
await page.evaluate((svg) => { const d = document.createElement('div'); d.id = '__cur'; d.innerHTML = svg; document.body.appendChild(d); }, cursorSVG);

// let the page boot: build packs (real async work) while stepping the clock
for (let i = 0; i < 400; i++) {
  await page.evaluate(() => window.__rec.step(1000 / 60));
  const ready = await page.evaluate(() => document.getElementById('loader').classList.contains('is-done') && !!document.querySelector('canvas.gl'));
  if (ready && i > 60) break;
  await page.waitForTimeout(10);
}
// finish the loader fade + intro before frame 0
for (let i = 0; i < 150; i++) await page.evaluate(() => window.__rec.step(1000 / 60));

const M = await page.evaluate(() => {
  const st = document.getElementById('story');
  const abs = (el) => el.getBoundingClientRect().top + scrollY;
  const card = document.querySelector('.card.is-docked .card__slot');
  const c = card.getBoundingClientRect();
  const cards = [...document.querySelectorAll('.card__btn')].slice(1, 4).map((b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, abs(b) + r.height * 0.42]; });
  const next = document.getElementById('heroNext').getBoundingClientRect();
  const listFirst = document.querySelector('#heroList button').getBoundingClientRect();
  return {
    vh: innerHeight,
    storyTop: st.offsetTop,
    storyRange: st.offsetHeight - innerHeight,
    land: c.top + scrollY + c.height / 2 - innerHeight * 0.5,
    finale: abs(document.getElementById('world')),
    next: [next.left + next.width / 2, next.top + next.height / 2],
    list0: [listFirst.left + listFirst.width / 2, listFirst.top + listFirst.height / 2],
    cards,
  };
});
console.log('metrics', JSON.stringify(M));

const S = (p) => M.storyTop + p * M.storyRange;
// scroll keyframes [time s, scrollY]
const SCROLL = [
  [0, 0], [8.6, 0],
  [10.8, S(0.0)],
  [12.6, S(0.1)],
  [14.4, S(0.255)], [15.8, S(0.31)],
  [17.6, S(0.475)], [18.9, S(0.53)],
  [20.7, S(0.695)], [22.0, S(0.75)],
  [24.2, S(0.955)], [24.9, S(1.0)],
  [28.4, M.land], [31.6, M.land],
  [34.6, M.finale], [38.4, M.finale],
];
const END = 38.4;

// cursor path [time, x, y] (page coords for hero; viewport coords otherwise)
const CUR = [
  [0, 1180, 760], [1.0, 640, 470], [1.25, 640, 470],
  [1.95, 1010, 470], // drag
  [2.6, 1060, 520],
  [3.6, M.next[0], M.next[1]], [5.3, M.next[0], M.next[1]],
  [6.4, M.list0[0], M.list0[1]], [8.4, M.list0[0], M.list0[1]],
  [9.6, 1300, 820], [26.5, 1300, 820],
];
const DRAG = [1.25, 1.95];
const CLICKS = [3.95, 5.15, 6.85];
const HOVERS = [[28.8, 0], [29.8, 1], [30.8, 2]];

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', '-r', String(FPS), OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const cdp = await ctx.newCDPSession(page);

const total = Math.min(END, LIMIT);
const frames = Math.round(total * FPS);
let down = false, clicked = new Set();
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  const t = f / FPS;
  // cursor
  let cx, cy;
  if (t < 26.5) { cx = track(CUR.map(([a, x]) => [a, x]), t, smooth); cy = track(CUR.map(([a, , y]) => [a, y]), t, smooth); }
  if (t >= 28.4 && t < 31.6) {
    const h = HOVERS.filter(([ht]) => t >= ht - 0.6).pop() || HOVERS[0];
    const prev = HOVERS[Math.max(0, HOVERS.indexOf(h) - 1)];
    const k = smooth(Math.min(1, Math.max(0, (t - (h[0] - 0.6)) / 0.6)));
    const scroll = M.land;
    const [px, py] = M.cards[prev[1]], [hx, hy] = M.cards[h[1]];
    cx = px + (hx - px) * k; cy = (py + (hy - py) * k) - scroll + Math.sin(t * 3) * 6;
  } else if (t >= 26.5 && t < 28.4) { cx = 1300 + (M.cards[0][0] - 1300) * smooth((t - 26.5) / 1.9); cy = 820 + (M.cards[0][1] - M.land - 820) * smooth((t - 26.5) / 1.9); }
  else if (t >= 31.6) { cx = 1300; cy = 840; }
  await page.mouse.move(cx, cy);
  if (t >= DRAG[0] && t < DRAG[1] && !down) { await page.mouse.down(); down = true; }
  if (t >= DRAG[1] && down) { await page.mouse.up(); down = false; }
  for (const c of CLICKS) if (t >= c && !clicked.has(c)) { clicked.add(c); await page.mouse.down(); await page.mouse.up(); }
  const pressed = down || CLICKS.some((c) => t >= c && t < c + 0.12);
  // cursor only while interacting; hidden during scroll passages
  const vis = (a, b) => Math.min(1, Math.max(0, Math.min((t - a) / 0.3, (b - t) / 0.3)));
  const alpha = Math.max(vis(-1, 9.9), vis(26.6, 31.8));
  await page.evaluate(([x, y, p, sy, al]) => {
    const el = document.getElementById('__cur');
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.classList.toggle('down', p);
    el.style.opacity = al;
    window.scrollTo(0, sy);
    window.__rec.step(1000 / 60);
  }, [cx, cy, pressed, track(SCROLL, t), alpha]);
  const buf = await page.screenshot({ type: 'jpeg', quality: 95, scale: 'device', animations: 'allow', caret: 'initial' });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 120 === 0) console.log(`frame ${f}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
console.log('done', OUT, ((Date.now() - t0) / 1000).toFixed(0) + 's');
