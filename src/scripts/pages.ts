import { gsap, ScrollTrigger, reduced, fine, isMobile, lenis } from './core';
import { onDestroy, inPage } from './anim';
import { hero } from './hero';

/* ---------- Project cards on touch screens ----------
   No cursor to say "View": the same circle appears on the picture while the
   card crosses the middle of the screen, and goes when it leaves. */
function cardHints() {
  if (fine) return;
  const cards = document.querySelectorAll<HTMLElement>('.pcard');
  if (!cards.length) return;
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('is-center', e.isIntersecting)),
    { rootMargin: '-45% 0px -45% 0px' }
  );
  cards.forEach((c) => io.observe(c));
  onDestroy(() => io.disconnect());
}

/* ---------- [data-hbar]: under a carousel that scrolls sideways (phones), a hairline with a
   terracotta capsule that shows how much you see and where you are ---------- */
export function hbars() {
  document.querySelectorAll<HTMLElement>('[data-hbar]').forEach((list) => {
    const bar = document.createElement('div');
    bar.className = 'hbar';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>';
    list.after(bar);
    const cap = bar.firstElementChild as HTMLElement;
    const upd = () => {
      const max = list.scrollWidth - list.clientWidth;
      bar.classList.toggle('is-off', max < 4);
      const w = list.clientWidth / Math.max(1, list.scrollWidth);
      cap.style.width = `${w * 100}%`;
      cap.style.transform = `translateX(${(max > 0 ? list.scrollLeft / max : 0) * ((1 - w) / w) * 100}%)`;
    };
    list.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    onDestroy(() => window.removeEventListener('resize', upd));
  });
}

/* ---------- [data-play]: plays once by itself when it comes into view (not tied to the scroll) ---------- */
export function playOnView() {
  const els = document.querySelectorAll<HTMLElement>('[data-play]');
  if (!els.length) return;
  if (reduced) { els.forEach((el) => el.classList.add('is-play')); return; }
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-play'); io.unobserve(e.target); } }),
    { threshold: 0.45 }
  );
  els.forEach((el) => io.observe(el));
  onDestroy(() => io.disconnect());
}

/* ---------- Home ---------- */
export function home(intro: Promise<void>) {
  seeAll();
  cardHints();
  hero(intro);
}

/* "See all the work": two rows of gallery shots slide in opposite directions.
   Each row repeats its own set as many times as the screen needs and moves by
   exactly one set per loop, so there is never a gap. Runs only while visible. */
function seeAll() {
  const card = document.querySelector<HTMLElement>('[data-seeall]');
  if (!card) return;
  const tracks = Array.from(card.querySelectorAll<HTMLElement>('[data-track]'));
  let anims: Animation[] = [];
  let visible = false;

  const build = () => {
    anims.forEach((a) => a.cancel());
    anims = [];
    tracks.forEach((track) => {
      const n = Number(track.dataset.n || track.children.length);
      track.dataset.n = String(n);
      while (track.children.length > n) track.lastElementChild!.remove();
      const set = Array.from(track.children) as HTMLElement[];
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const setW = set.reduce((w, el) => w + el.getBoundingClientRect().width + gap, 0);
      if (!setW) return;
      const copies = Math.ceil(window.innerWidth / setW) + 1;
      for (let c = 0; c < copies; c++) set.forEach((el) => track.append(el.cloneNode(true)));
      if (reduced) return;
      const right = track.parentElement!.dataset.dir === 'right';
      const speed = isMobile() ? 28 : 42; // px per second, same feel on any screen
      const a = track.animate(
        [{ transform: `translate3d(${right ? -setW : 0}px,0,0)` }, { transform: `translate3d(${right ? 0 : -setW}px,0,0)` }],
        { duration: (setW / speed) * 1000, iterations: Infinity }
      );
      if (!visible) a.pause();
      anims.push(a);
    });
  };
  build();

  // Load every picture (copies included) when the card gets close
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    card.querySelectorAll<HTMLImageElement>('img[data-seeall-src]').forEach((img) => {
      img.src = img.dataset.seeallSrc!;
      img.removeAttribute('data-seeall-src');
    });
  }, { rootMargin: '100% 0px' });
  near.observe(card);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    anims.forEach((a) => (visible ? a.play() : a.pause()));
  });
  io.observe(card);

  // Rebuild only when the width changes: on iPhone the Safari bar changes the
  // height while scrolling, and that must never restart the rows.
  let t = 0;
  let lastW = window.innerWidth;
  const onResize = () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(t);
    t = window.setTimeout(build, 200);
  };
  window.addEventListener('resize', onResize);
  onDestroy(() => {
    near.disconnect();
    io.disconnect();
    window.removeEventListener('resize', onResize);
    anims.forEach((a) => a.cancel());
  });
}

/* ---------- Work: the filters ---------- */
export function work() {
  cardHints();
  const grid = document.querySelector<HTMLElement>('[data-wgrid]');
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
  if (!grid || !buttons.length) return;
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-cat]'));

  const relayout = () => {
    let i = 0;
    cards.forEach((c) => {
      if (c.classList.contains('is-hidden')) return;
      c.dataset.slot = String(i % 4);
      const shape = c.dataset.o === 'vertical' || i % 4 === 1 || i % 4 === 2 ? 'tall' : i % 4 === 3 ? 'wide' : '';
      c.dataset.shape = shape;
      c.querySelector<HTMLElement>('.frame')?.style.setProperty('--ar', shape === 'tall' ? '4 / 5' : shape === 'wide' ? '3 / 2' : '16 / 10');
      i++;
    });
  };

  // 1/1/2027 (Nico: «si caricano tutte sopra»): Flip took the cards out of the grid while they moved, so going back to
  // "All" they piled up at the top for two seconds. Now they never leave their place: the wall fades out, changes, comes back.
  let turn: gsap.core.Timeline | null = null;
  let now = 'all';
  const frames = grid.querySelectorAll<HTMLElement>('[data-reveal]');
  const swap = (f: string) => {
    cards.forEach((c) => c.classList.toggle('is-hidden', f !== 'all' && !c.dataset.cat!.split(' ').includes(f)));
    relayout();
    // pictures are simply there after a choice: the opening mask of the first visit must not start again on top of it
    ScrollTrigger.getAll().filter((t) => t.trigger && grid.contains(t.trigger)).forEach((t) => t.kill());
    gsap.killTweensOf(frames);
    gsap.set(frames, { clipPath: 'inset(0% 0% 0% 0%)' });
    ScrollTrigger.refresh();
  };
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const f = b.dataset.filter!;
      if (f === now) return;
      now = f;
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      turn?.kill();
      if (reduced) { swap(f); return; }
      turn = gsap.timeline()
        .to(grid, { opacity: 0, duration: 0.16, ease: 'power1.out' })
        .add(() => swap(f))
        .fromTo(grid, { y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', clearProps: 'opacity,transform', immediateRender: false });
    })
  );
  onDestroy(() => turn?.kill());
}

/* ---------- Project ---------- */
export function project() {
  const hero = document.querySelector<HTMLElement>('[data-phero]');
  // The cover stays still; on desktop only the title drifts away as you scroll
  if (!hero || reduced || !fine) return;
  inPage(() => {
    gsap.to(hero.querySelector('.phero__txt'), {
      yPercent: -30, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true },
    });
  });
}

/* ---------- Contact: the booking box stays closed until "Book a call" opens it ---------- */
export function contactPage() {
  const box = document.querySelector<HTMLElement>('[data-book-box]');
  if (!box) return;
  const open = (scroll: boolean) => {
    box.classList.remove('is-closed');
    ScrollTrigger.refresh();
    lenis?.resize();
    if (!scroll) return;
    if (lenis && !reduced) lenis.scrollTo(box, { duration: 1.2, offset: -80 });
    else box.scrollIntoView({ behavior: 'auto' });
  };
  const btns = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-book-open]'));
  const onClick = (e: Event) => { e.preventDefault(); e.stopPropagation(); open(true); };
  btns.forEach((b) => b.addEventListener('click', onClick));
  if (location.hash === '#book') open(false);
  onDestroy(() => btns.forEach((b) => b.removeEventListener('click', onClick)));
}

/* ---------- [data-lazyvideo]: a muted preview that loads and plays only while it is on screen ---------- */
export function lazyVideos() {
  // phones go straight to the tower's phone page, without the redirect the computer page makes (one trip less)
  if (matchMedia('(max-width: 820px)').matches || /iPhone|Android.+Mobile/i.test(navigator.userAgent)) {
    document.querySelectorAll<HTMLAnchorElement>('a[href="/demo/choose-your-floor/"], a[href="/it/demo/choose-your-floor/"]').forEach((a) => (a.href = a.getAttribute('href') + 'm/'));
  }
  // 1/1/2027 (Nico: everything there at once): pictures start two screens before you reach them, phones wait too long by themselves
  const pics = document.querySelectorAll<HTMLImageElement>('#main img[loading="lazy"]');
  if (pics.length && !(navigator as any).connection?.saveData) {
    const ip = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; (e.target as HTMLImageElement).loading = 'eager'; ip.unobserve(e.target); }), { rootMargin: '220% 0px' });
    pics.forEach((i) => ip.observe(i));
    onDestroy(() => ip.disconnect());
  }
  const vids = document.querySelectorAll<HTMLVideoElement>('video[data-lazyvideo]');
  if (!vids.length) return;
  if (reduced) return;
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
      if (!v.dataset.on) { v.dataset.on = '1'; v.addEventListener('playing', () => v.classList.add('is-on'), { once: true }); }
    }),
    { rootMargin: '90% 0px' }   /* 9/12: starts a little more than half a screen before the card, so it is already moving when you get there */
  );
  vids.forEach((v) => io.observe(v));
  onDestroy(() => io.disconnect());
}

/* ---------- Prices, the "i" next to a name: a small card with the description and a preview.
   Next to the button on desktop (hover or click), a sheet from the bottom on phones. ---------- */
/* ---------- Prices by zone (10/11, Nico). The page is built with today's prices. /api/geo reads the country Vercel
   gives and answers a zone: "gulf" (Choose your floor €4,900, Full tower launch €7,900, single image €190), "west"
   (Europe and North America: single image €190) or nothing (the prices as written). Only then the marked texts change:
   data-geo-gulf="…" in the Gulf, data-geo-190="…" in both zones, data-geo-off="gulf" hides. If the country is not
   known, or the call fails, nothing changes. The zone is kept for the visit (sessionStorage). ---------- */
let zone: string | null = null;
export function applyZone(root: ParentNode) {
  if (!zone) return;
  root.querySelectorAll<HTMLElement>('[data-geo-gulf], [data-geo-190], [data-geo-off]').forEach((el) => {
    const off = el.getAttribute('data-geo-off');
    if (off && off.split(' ').includes(zone!)) { el.remove(); return; }
    const text = (zone === 'gulf' && el.getAttribute('data-geo-gulf')) || el.getAttribute('data-geo-190');
    if (text) el.textContent = text;
  });
}
/* ---------- 6/12 (Nico): the prices in the visitor's own currency. /api/geo also answers the currency of the country
   and today's rate (European Central Bank); the euro prices in the price tables (.ptable on /pricing, .dxb-table on the
   Dubai page) and in the info cards are shown converted and rounded (AED 16,600, £3,250), each "You save" is worked out
   from the two converted prices so the sums add up, and a line under the first table says the rate is today's and that
   you pay in euro, with a button to see the euro prices. Euro countries, unknown countries and a failed call: euros.
   The original euro text stays in fxOrig, so painting again never converts twice. ?cc=AE previews a country on localhost. ---------- */
type Fx = { cur: string; rate: number; date: string };
let fx: Fx | null = null;
const fxOrig = new WeakMap<Text, string>();
const FX_SEL = '.ptable, .dxb-table, .pinfo-pop__name, [data-fx]';
const fxIt = () => document.documentElement.lang.startsWith('it');
const fxOff = () => { try { return sessionStorage.getItem('omnya-fx-off') === '1'; } catch { return false; } };
const fxOn = () => !!fx && fx.cur !== 'EUR' && fx.rate > 0 && !fxOff();
const eurOf = (t: string) => Number((fxIt() ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')) || 0);
// rounded to a step that reads as a price: 77, 385, 3,250, 16,600, 4,10,000 → 410,000
const fxNice = (x: number) => {
  const step = x < 100 ? 1 : x < 1e3 ? 5 : x < 1e4 ? 10 : x < 1e5 ? 100 : x < 1e6 ? 1e3 : 10 ** (Math.floor(Math.log10(x)) - 2);
  return Math.round(x / step) * step;
};
const fxLocal = (eur: number) => fxNice(eur * fx!.rate);
const fxSym = (cur: string) => {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).formatToParts(0).find((p) => p.type === 'currency')?.value || cur; } catch { return cur; }
};
const fxFmt = (n: number) => {
  const g = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, fxIt() ? '.' : ',');
  const sym = fxSym(fx!.cur);
  return fxIt() ? `${g} ${sym}` : /^[A-Z]{2,}$/.test(sym) ? `${sym} ${g}` : `${sym}${g}`;
};
const FX_RE = /€\s?(\d[\d.,]*\d|\d)|(\d[\d.,]*\d|\d)\s?€/g;
const fxScopes = (root: ParentNode) => {
  const list = [...root.querySelectorAll<HTMLElement>(FX_SEL)];
  if (root instanceof HTMLElement && root.matches(FX_SEL)) list.unshift(root);
  return list;
};
const fxTexts = (el: Node) => {
  const out: Text[] = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) out.push(w.currentNode as Text);
  return out;
};
/** The euro text of an element as it was written, even after it has been converted (for the WhatsApp message). */
export const fxPlain = (el: Element) => fxTexts(el).map((n) => fxOrig.get(n) ?? n.data).join('');
const fxFirstEur = (el: Element | null) => {
  if (!el) return 0;
  FX_RE.lastIndex = 0;
  const m = FX_RE.exec(fxPlain(el));
  return m ? eurOf(m[1] ?? m[2]) : 0;
};
/** "AED 13,600 (€3,430)" when the price is shown converted, "€3,430" when it is in euro. */
const fxBoth = (el?: Element) => {
  if (!el) return '';
  const seen = (el.textContent || '').trim();
  const eur = fxPlain(el).trim();
  return seen === eur ? eur : `${seen} (${eur})`;
};
export function applyFx(root: ParentNode) {
  const on = fxOn();
  fxScopes(root).forEach((scope) => {
    fxTexts(scope).forEach((n) => {
      const src = fxOrig.get(n) ?? n.data;
      if (!src.includes('€')) return;
      fxOrig.set(n, src);
      const next = on ? src.replace(FX_RE, (_m, a, b) => fxFmt(fxLocal(eurOf(a ?? b)))) : src;
      if (n.data !== next) n.data = next;
    });
    if (!on) return;
    // "You save": the struck price minus the new one, both as shown, so the three numbers add up
    scope.querySelectorAll<HTMLElement>('.ptable__save').forEach((el) => {
      const cell = el.parentElement;
      const sale = el.classList.contains('bf-on') ? '.bf-on' : '.bf-off';
      const was = fxFirstEur(cell?.querySelector(`.ptable__was${sale}`) ?? null);
      const now = fxFirstEur(cell?.querySelector(`.ptable__now${sale}`) ?? null);
      if (!was || !now) return;
      fxTexts(el).forEach((n) => {
        const src = fxOrig.get(n);
        if (src) n.data = src.replace(FX_RE, () => fxFmt(fxLocal(was) - fxLocal(now)));
      });
    });
  });
  document.documentElement.toggleAttribute('data-fx', on); // global.css: on phones the longer prices get a little smaller
  fxNote();
}
function fxNote() {
  const it = fxIt();
  document.querySelectorAll<HTMLElement>('[data-fx-note]').forEach((p) => {
    if (!fx || fx.cur === 'EUR' || !(fx.rate > 0)) { p.hidden = true; return; }
    const on = fxOn();
    const ar = document.documentElement.lang === 'ar';
    const line = on
      ? (ar ? `الأسعار بـ ${fx.cur} حسب سعر الصرف اليوم، والدفع باليورو.` : it ? `Prezzi in ${fx.cur} al cambio di oggi: si paga in euro.` : `Prices in ${fx.cur} at today's exchange rate: you pay in euro.`)
      : (ar ? 'الأسعار باليورو.' : it ? 'Prezzi in euro.' : 'Prices in euro.');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fx-switch';
    btn.textContent = on ? (ar ? 'اعرضها باليورو' : it ? 'Mostra in euro' : 'Show in euro') : (ar ? `اعرضها بـ ${fx.cur}` : it ? `Mostra in ${fx.cur}` : `Show in ${fx.cur}`);
    btn.addEventListener('click', () => {
      try { on ? sessionStorage.setItem('omnya-fx-off', '1') : sessionStorage.removeItem('omnya-fx-off'); } catch {}
      applyFx(document);
    });
    p.replaceChildren(`${line} `, btn);
    p.hidden = false;
  });
}
export function priceZone() {
  if (!document.querySelector('[data-geo-gulf], [data-geo-190], [data-geo-off]') && !document.querySelector('template[id^="info-"]') && !document.querySelector(FX_SEL)) return;
  const paint = () => {
    applyZone(document);
    document.querySelectorAll<HTMLTemplateElement>('template[id^="info-"]').forEach((t) => applyZone(t.content));
    document.documentElement.dataset.zone = zone || '';
    applyFx(document);
  };
  if (zone !== null) return paint();
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const cc = local ? (new URLSearchParams(location.search).get('cc') || '').toUpperCase() : '';
  try {
    const kept = cc ? null : sessionStorage.getItem('omnya-geo');
    if (kept) { const g = JSON.parse(kept); zone = g.zone; fx = g.fx; return paint(); }
  } catch {}
  fetch(`/api/geo${/^[A-Z]{2}$/.test(cc) ? `?cc=${cc}` : ''}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((g) => {
      zone = g && (g.zone === 'gulf' || g.zone === 'west') ? g.zone : '';
      fx = g && typeof g.currency === 'string' && g.rate > 0 ? { cur: g.currency, rate: g.rate, date: g.date || '' } : null;
      try { if (!cc) sessionStorage.setItem('omnya-geo', JSON.stringify({ zone, fx })); } catch {}
      paint();
    })
    .catch(() => {});
}

/* ---------- Sale prices on the prices page (20/11, Nico): Black Friday until Sunday 29/11 at 23:59 Rome, normal on
   Monday 30/11, the same prices with a Christmas look from 1/12 to 31/12. Base.astro sets the classes on the first load,
   app.ts calls applySale after every swap, bfClock keeps "Ends in" moving and turns the sale off at its end, so the
   page goes back to the launch prices without a new deploy. ?xs=X1…X6 (sessionStorage omnya-xs) previews Christmas. ---------- */
export const BF_END = Date.parse('2026-11-29T23:59:59+01:00');
export const XM_START = Date.parse('2026-12-01T00:00:00+01:00');
export const XM_END = Date.parse('2026-12-31T23:59:59+01:00');
const xsPreview = () => { try { return sessionStorage.getItem('omnya-xs') || ''; } catch { return ''; } };
export function saleMode(): '' | 'bf' | 'xmas' {
  const n = Date.now();
  if (xsPreview() || (n >= XM_START && n < XM_END)) return 'xmas';
  return n < BF_END ? 'bf' : '';
}
export function applySale(h: HTMLElement) {
  const m = saleMode(), xs = xsPreview();
  h.classList.toggle('px-bf', !!m);
  h.classList.toggle('px-xmas', m === 'xmas');
  if (xs) h.setAttribute('data-xs', xs);
}
export function bfClock() {
  const els = document.querySelectorAll<HTMLElement>('[data-bf-clock]');
  if (!els.length) return;
  const u = (els[0].dataset.u || 'd,h,m,s').split(',');
  const p2 = (n: number) => String(n).padStart(2, '0');
  const end = saleMode() === 'xmas' ? XM_END : BF_END;
  let id = 0;
  const tick = () => {
    const x = Math.max(0, Math.floor((end - Date.now()) / 1000));
    if (!x) { document.documentElement.classList.remove('px-bf', 'px-xmas'); clearInterval(id); return; }
    const t = `${Math.floor(x / 86400)}${u[0]} ${p2(Math.floor((x % 86400) / 3600))}${u[1]} ${p2(Math.floor((x % 3600) / 60))}${u[2]} ${p2(x % 60)}${u[3]}`;
    els.forEach((el) => (el.textContent = t));
  };
  id = window.setInterval(tick, 1000);
  tick();
  onDestroy(() => clearInterval(id));
}

export function priceInfo() {
  const pop = document.querySelector<HTMLElement>('[data-info-pop]');
  const btns = document.querySelectorAll<HTMLButtonElement>('[data-info]');
  if (!pop || !btns.length) return;
  const body = pop.querySelector<HTMLElement>('[data-info-body]')!;
  // 20/11 (Nico): the card opens in the middle of the screen over the page blurred and darker; only a tap opens it
  let dim = document.querySelector<HTMLElement>('.pinfo-dim');
  if (!dim) { dim = document.createElement('div'); dim.className = 'pinfo-dim'; dim.setAttribute('aria-hidden', 'true'); document.body.appendChild(dim); }
  const veil = dim;
  veil.onclick = (e) => { e.stopPropagation(); close(); };
  let open: HTMLButtonElement | null = null;
  let timer = 0;
  // 9/11: each preview is made once and kept, so opening it again is instant, and only the open one plays;
  // the clips start loading (just their first part) as soon as the price tables come into view
  const cache = new Map<string, Node[]>();
  const nodes = (id: string) => {
    if (!cache.has(id)) {
      const tpl = document.getElementById(`info-${id}`) as HTMLTemplateElement | null;
      // importNode, not cloneNode: the copy must belong to the page, or a video made in the template's inert document never loads
      cache.set(id, tpl ? Array.from(document.importNode(tpl.content, true).childNodes) : []);
    }
    return cache.get(id)!;
  };
  const stopAll = () => body.querySelectorAll('video').forEach((v) => v.pause());
  const band = document.querySelector('.pband');
  const warm = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    warm.disconnect();
    btns.forEach((b) => nodes(b.dataset.info!).forEach((n) => { if (n instanceof HTMLElement) n.querySelectorAll('video').forEach((v) => { v.preload = fine ? 'auto' : 'metadata'; v.load(); }); }));
  }, { rootMargin: '300px 0px' });
  if (band) warm.observe(band);
  const place = (_b: HTMLButtonElement) => { pop.style.left = ''; pop.style.top = ''; };
  // 20/11 bug fix (Nico, iPhone): closing always clears the veil and the lock, even if nothing is marked open, so the
  // page can never stay blurred; and nothing closes the card any more because the page "scrolled" (on iPhone the
  // Safari bar moves when the card opens, which used to close it half-way and leave the blur on with no way out)
  const clear = () => {
    pop.classList.remove('is-open');
    veil.classList.remove('is-open');
    document.documentElement.classList.remove('pinfo-lock');
    lenis?.start();
  };
  const close = () => {
    if (open) open.setAttribute('aria-expanded', 'false');
    open = null;
    clear();
    window.clearTimeout(timer);
    stopAll();
    timer = window.setTimeout(() => { if (!open) { pop.hidden = true; body.replaceChildren(); } }, 350);
  };
  const show = (b: HTMLButtonElement) => {
    if (open === b) return;
    if (open) open.setAttribute('aria-expanded', 'false');
    const content = nodes(b.dataset.info!);
    if (!content.length) return;
    window.clearTimeout(timer);
    stopAll();
    body.replaceChildren(...content);
    applyZone(body); // a card made before the zone was known gets its price here
    applyFx(body); // 6/12: and in the visitor's currency
    // 20/11 (Nico): the WhatsApp button carries a message written for this card, with the price the visitor sees now
    const wa = body.querySelector<HTMLAnchorElement>('[data-wa-name]');
    if (wa) {
      const shown = [...body.querySelectorAll<HTMLElement>('.pinfo-pop__name > span:not(:first-child)')].find((e) => getComputedStyle(e).display !== 'none');
      const msg = (pop.dataset.waMsg || '').replace('{name}', wa.dataset.waName || '').replace('{price}', fxBoth(shown)); // 6/12: what they saw, and the euro price we invoice
      wa.href = `https://wa.me/393792220465?text=${encodeURIComponent(msg)}`;
    }
    pop.setAttribute('aria-label', b.getAttribute('aria-label') || '');
    pop.hidden = false;
    open = b;
    b.setAttribute('aria-expanded', 'true');
    place(b);
    body.querySelector('video')?.play().catch(() => {});
    lenis?.stop();
    document.documentElement.classList.add('pinfo-lock');
    // the classes go on only if this card is still the open one when the frame comes
    requestAnimationFrame(() => { if (open !== b) return; pop.classList.add('is-open'); veil.classList.add('is-open'); });
  };
  btns.forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', (e) => { e.stopPropagation(); open === b ? close() : show(b); });
    // 20/11 (Nico): the whole card opens its info too, on phones as on desktop
    const row = b.closest('tr');
    if (row) {
      row.classList.add('has-info');
      row.addEventListener('click', (e) => { if ((e.target as Element).closest('a, button')) return; e.stopPropagation(); open === b ? close() : show(b); });
    }
  });
  pop.querySelector('[data-info-close]')?.addEventListener('click', close);
  const outside = (e: Event) => { if (open && !pop.contains(e.target as Node)) close(); };
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { const b = open; close(); b?.focus(); } };
  document.addEventListener('click', outside);
  document.addEventListener('keydown', esc);
  onDestroy(() => {
    document.removeEventListener('click', outside);
    document.removeEventListener('keydown', esc);
    warm.disconnect();
    stopAll();
    open = null;
    clear();
    pop.hidden = true;
  });
}

/* ---------- Phones (9/11): the WhatsApp button steps aside while a price row passes under it,
   so it never covers a price or its green saving. ---------- */
export function fabAway() {
  const rows = document.querySelectorAll('.pband .ptable tbody tr');
  if (!rows.length || window.matchMedia('(min-width: 900px)').matches) return;
  const under = new Set<Element>();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? under.add(e.target) : under.delete(e.target)));
    document.documentElement.classList.toggle('fab-away', under.size > 0);
  }, { rootMargin: `-${Math.max(0, window.innerHeight - 110)}px 0px 0px 0px` });
  rows.forEach((r) => io.observe(r));
  onDestroy(() => { io.disconnect(); document.documentElement.classList.remove('fab-away'); });
}
