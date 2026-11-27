import { BRANDS, COLLECTION, FORMATS, FORMAT_LABEL } from '../data.js';
import { toFa } from './text.js';

const TINT = { fordo: '#f3dcd3', jeeto: '#e3f0d6', rendo: '#fbe0d9', sorbon: '#dceaf6' };

export class Collection {
  constructor({ reduced, fine }) {
    this.reduced = reduced;
    this.grid = document.getElementById('grid');
    this.renderBrands();
    this.renderFormats();
    this.renderCards();
    this.bindSheet();
    if (fine && !reduced) this.bindTilt();
    this.revealCards();
    this.renderFooter();
    this.docked = null;
  }

  renderBrands() {
    const wrap = document.getElementById('brands');
    wrap.innerHTML = ['fordo', 'jeeto', 'rendo'].map((id) => {
      const b = BRANDS[id];
      const items = COLLECTION.filter((c) => c.brand === id);
      const packs = items.slice(0, 3).map((c) => `<img src="${c.img}" alt="" loading="lazy" decoding="async" />`).join('');
      return `
        <article class="brand" style="--brand:${b.color}">
          <div class="brand__top"><span>برند</span><span>${toFa(items.length)} محصول در این مجموعه</span></div>
          <div class="brand__packs" aria-hidden="true">${packs}</div>
          <div>
            <h3 class="brand__name">${b.name}</h3>
            <p class="brand__tone">${b.tone}</p>
            <p class="brand__line">${b.line}</p>
          </div>
        </article>`;
    }).join('');
  }

  renderFooter() {
    const imgs = COLLECTION.map((c) => `<img src="${c.img}" alt="" loading="lazy" decoding="async" />`).join('');
    document.getElementById('footTrack').innerHTML = imgs + imgs; // doubled for a seamless loop
    const col = document.getElementById('footFormats');
    const used = new Set(COLLECTION.map((c) => c.format));
    FORMATS.filter((f) => used.has(f.id)).forEach((f) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = f.label;
      b.addEventListener('click', () => {
        document.querySelector(`#formats [data-f="${f.id}"]`)?.click();
        document.getElementById('formats').dispatchEvent(new CustomEvent('jump', { bubbles: true }));
      });
      col.appendChild(b);
    });
  }

  renderFormats() {
    const wrap = document.getElementById('formats');
    this.formatLine = document.getElementById('formatLine');
    const used = new Set(COLLECTION.map((c) => c.format));
    wrap.innerHTML = FORMATS.filter((f) => f.id === 'all' || used.has(f.id)).map((f) =>
      `<button type="button" role="tab" data-f="${f.id}" aria-selected="${f.id === 'all'}">${f.label}</button>`).join('');
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      wrap.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: this.reduced ? 'auto' : 'smooth' });
      this.filter(b.dataset.f);
    });
  }

  filter(id) {
    const f = FORMATS.find((x) => x.id === id);
    this.formatLine.textContent = f.line || '';
    this.cards.forEach((card) => {
      const show = id === 'all' || card.dataset.format === id;
      card.hidden = !show;
      if (show) { card.classList.remove('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('is-in'))); }
    });
  }

  renderCards() {
    this.grid.innerHTML = COLLECTION.map((c, i) => `
      <li class="card" data-slug="${c.slug}" data-format="${c.format}" style="--tint:${TINT[c.brand]};--brand:${BRANDS[c.brand].color}">
        <button class="card__btn" type="button" data-i="${i}" aria-haspopup="dialog">
          <div class="card__media">
            <div class="card__slot"></div>
            <span class="card__pad" aria-hidden="true"></span>
            <img src="${c.img}" alt="${c.name}" loading="lazy" decoding="async" width="600" height="600" />
          </div>
          <div class="card__info">
            <p class="card__meta"><span>${BRANDS[c.brand].name}</span><i></i><span>${FORMAT_LABEL[c.format]}</span></p>
            <h3 class="card__name">${c.name}</h3>
            <p class="card__more">مشاهده جزئیات
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            </p>
          </div>
        </button>
      </li>`).join('');
    this.cards = [...this.grid.children];
    this.bySlug = Object.fromEntries(this.cards.map((c) => [c.dataset.slug, c]));
  }

  revealCards() {
    if (this.reduced || !('IntersectionObserver' in window)) { this.cards.forEach((c) => c.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const img = e.target.querySelector('.card__media img');
        img.style.transitionDelay = `${(n++ % 4) * 0.08}s`;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    this.cards.forEach((c) => io.observe(c));
  }

  bindTilt() {
    this.grid.addEventListener('pointermove', (e) => {
      const btn = e.target.closest('.card__btn');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      btn.style.setProperty('--ry', `${(0.5 - x) * -10}deg`);
      btn.style.setProperty('--rx', `${(y - 0.5) * -8}deg`);
      btn.style.setProperty('--mx', `${x * 100}%`);
      btn.style.setProperty('--my', `${y * 100}%`);
    });
    this.grid.addEventListener('pointerout', (e) => {
      const btn = e.target.closest('.card__btn');
      if (btn && !btn.contains(e.relatedTarget)) { btn.style.setProperty('--rx', '0deg'); btn.style.setProperty('--ry', '0deg'); }
    });
  }

  bindSheet() {
    const sheet = document.getElementById('sheet');
    const img = document.getElementById('sheetImg');
    this.grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.card__btn');
      if (!btn) return;
      const c = COLLECTION[+btn.dataset.i];
      img.src = c.img; img.alt = c.name;
      sheet.style.setProperty('--tint', TINT[c.brand]);
      document.getElementById('sheetMeta').textContent = `${BRANDS[c.brand].name} · ${FORMAT_LABEL[c.format]}`;
      document.getElementById('sheetTitle').textContent = c.name;
      const d = document.getElementById('sheetDesc');
      d.textContent = c.desc;
      d.hidden = !c.desc;
      document.getElementById('sheetLink').href = c.url;
      sheet.showModal();
    });
    document.getElementById('sheetClose').addEventListener('click', () => sheet.close());
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  }

  /** Reserve the selected product's card for the travelling 3D pack. */
  dock(slug) {
    if (this.docked) this.docked.classList.remove('is-docked');
    this.docked = this.bySlug[slug] || null;
    this.docked?.classList.add('is-docked');
  }

  /** Rect of the docked card's landing slot (null if hidden). */
  slotRect() {
    if (!this.docked || this.docked.hidden) return null;
    return this.docked.querySelector('.card__slot').getBoundingClientRect();
  }
}
