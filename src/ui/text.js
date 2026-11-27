const FA = '۰۱۲۳۴۵۶۷۸۹';
export const toFa = (v) => String(v).replace(/\d/g, (d) => FA[d]);
export const pad2 = (n) => toFa(String(n).padStart(2, '0'));

/** Wrap each word in a mask so it can slide up from below (RTL safe: words, never letters). */
export function splitWords(el, text) {
  el.textContent = '';
  const words = text.split(/\s+/).filter(Boolean);
  words.forEach((w, i) => {
    const m = document.createElement('span');
    m.className = 'wm';
    const s = document.createElement('span');
    s.textContent = w;
    s.style.setProperty('--i', i);
    m.appendChild(s);
    el.appendChild(m);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return el.querySelectorAll('.wm > span');
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;

export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
  const [r1, g1, b1] = ch(pa), [r2, g2, b2] = ch(pb);
  const r = Math.round(lerp(r1, r2, t)), g = Math.round(lerp(g1, g2, t)), bl = Math.round(lerp(b1, b2, t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}
