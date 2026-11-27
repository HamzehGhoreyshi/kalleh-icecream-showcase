// Pinned storytelling section. One scroll progress value (0..1) drives
// the stage copy, the background colour and (in journey.js) the 3D pose.
import { BRANDS, FORMATS } from '../data.js';
import { clamp, mixHex, smooth, splitWords, toFa } from './text.js';

export const SEG = 0.22;       // each of the 4 stages
export const HOLD = 0.6;       // share of a segment the pose holds still
export const OUTRO = SEG * 4;  // 0.88 → 1: ingredient vortex + exit

/** Where are we in the story? k = stage index, t = transition (0..1) to k+1. */
export function storyPhase(p) {
  if (p >= OUTRO) return { k: 4, t: 0, u: (p - OUTRO) / (1 - OUTRO) };
  const k = Math.min(3, Math.floor(p / SEG));
  const u = (p - k * SEG) / SEG;
  const t = u < HOLD ? 0 : smooth((u - HOLD) / (1 - HOLD));
  return { k, t, u };
}

const $ = (id) => document.getElementById(id);

export class Story {
  constructor() {
    this.el = document.getElementById('story');
    this.sticky = $('storySticky');
    this.stages = [...this.el.querySelectorAll('.stage')];
    this.rail = [...this.el.querySelectorAll('.story__rail li')];
    this.outro = $('storyOutro');
    this.bgEl = $('storyBg');
    this.ink = '#1f1410';
    this.fallback = $('storyFallback');
    this.progress = 0;
    this.active = -1;
    // split the static stage-1 title once
    const t0 = this.stages[0].querySelector('.stage__title');
    splitWords(t0, t0.textContent.replace(/\s+/g, ' ').trim());
  }

  setProduct(p) {
    this.product = p;
    const brand = BRANDS[p.brand];
    const fmt = FORMATS.find((f) => f.id === p.format);
    $('storyProduct').textContent = p.name;
    $('stageParts').innerHTML = p.parts.map((x, i) => `<li><span>${x}</span><i>${toFa(String(i + 1).padStart(2, '0'))}</i></li>`).join('');
    [...$('stageParts').children].forEach((li, i) => { li.style.transitionDelay = `${0.2 + i * 0.07}s`; });
    splitWords($('stageFlavor'), p.flavor);
    $('stageBlend').textContent = p.desc;
    splitWords($('stageTexture'), p.texture);
    $('stageTextureBody').textContent = p.textureBody;
    $('stageBrand').textContent = brand.name;
    splitWords($('stageTone'), `${brand.name}؛ ${brand.tone}`);
    $('stageBrandLine').textContent = brand.line;
    $('stageFormat').innerHTML = `<b>${fmt.label}</b><span>${fmt.line}</span>`;
    this.fallback.src = p.img;
    this.fallback.alt = p.name;
    this.palette = [
      ['#f8efe0', '#1f1410'],
      [p.bg, p.ink],
      [p.deep, '#fbf3e6'],
      ['#f8efe0', '#1f1410'],
      ['#f8efe0', '#1f1410'],
    ];
    this.lastBg = null;
  }

  /** Called every frame with the current scroll. */
  update(vh) {
    const r = this.el.getBoundingClientRect();
    const range = Math.max(1, r.height - vh);
    this.progress = clamp(-r.top / range);
    this.inView = r.top < vh && r.bottom > 0;
    if (!this.inView || !this.palette) return;

    const { k, t } = storyPhase(this.progress);
    const a = this.palette[k], b = this.palette[Math.min(4, k + 1)];
    const bg = mixHex(a[0], b[0], t);
    const ink = t < 0.5 ? a[1] : b[1];
    if (bg !== this.lastBg) { this.bgEl.style.background = bg; this.lastBg = bg; }
    if (ink !== this.ink) { this.el.style.setProperty('--s-ink', ink); this.ink = ink; }
    // stage copy swaps half-way through each transition
    const active = this.progress >= OUTRO ? -1 : k + (t > 0.5 ? 1 : 0);
    if (active !== this.active) {
      this.active = active;
      this.stages.forEach((s, i) => s.classList.toggle('is-active', i === active));
      this.rail.forEach((li, i) => li.classList.toggle('is-active', i === Math.min(3, active < 0 ? 3 : active)));
    }
    this.outro.classList.toggle('is-active', this.progress > OUTRO + 0.02 && this.progress < 0.995);
  }
}
