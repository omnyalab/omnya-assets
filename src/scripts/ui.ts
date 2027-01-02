// Persistent UI: cursor, free-sample sheet, mobile menu, header behaviour,
// WhatsApp button, live clocks. Everything uses delegation so it survives
// page swaps.
import { gsap, fine, reduced, lenis, stopScroll, startScroll } from './core';
import { onDestroy } from './anim';

const html = document.documentElement;

/* ---------- Cursor (desktop only) ---------- */
export function initCursor() {
  if (!fine) return;
  const root = document.querySelector<HTMLElement>('[data-cursor-el]');
  if (!root) return;
  const dot = root.querySelector<HTMLElement>('.cursor__dot')!;
  const bub = root.querySelector<HTMLElement>('.cursor__bub')!;
  const label = root.querySelector<HTMLElement>('[data-cursor-label]')!;
  // The dot replaces the system arrow (see .has-dot in global.css), so it follows almost at once
  html.classList.add('has-dot');
  const qx = [gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3' }), gsap.quickTo(bub, 'x', { duration: 0.55, ease: 'power3' })];
  const qy = [gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3' }), gsap.quickTo(bub, 'y', { duration: 0.55, ease: 'power3' })];
  let shown = false;
  let mx = -1, my = -1;
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!shown) {
      shown = true;
      gsap.set([dot, bub], { x: e.clientX, y: e.clientY });
      root.classList.remove('is-hidden');
    }
    qx.forEach((q) => q(e.clientX));
    qy.forEach((q) => q(e.clientY));
  });
  // Content moves under a still mouse while scrolling: re-check what is below it
  window.addEventListener('scroll', () => {
    if (mx < 0) return;
    const t = document.elementFromPoint(mx, my);
    if (t) setState(t);
  }, { passive: true });
  document.addEventListener('mouseover', (e) => setState(e.target as Element));
  function setState(t: Element) {
    const view = t.closest<HTMLElement>('[data-cursor]');
    if (view) {
      label.textContent = view.dataset.cursor || 'View';
      root.classList.add('is-view');
      root.classList.remove('is-link');
      return;
    }
    root.classList.remove('is-view');
    root.classList.toggle('is-link', !!t.closest('a, button'));
    // on a terracotta button the terracotta dot would vanish: there it turns white
    root.classList.toggle('is-cta', !!t.closest('.btn--fill, .btn--white, .btn[data-sample]'));
  }
  document.documentElement.addEventListener('mouseleave', () => { root.classList.add('is-hidden'); shown = false; });
  document.addEventListener('astro:after-swap', () => root.classList.remove('is-view', 'is-link', 'is-cta'));
}

/* ---------- In-page links that scroll smoothly ([data-scroll-to], e.g. the home "Scroll" cue) ---------- */
export function initScrollLinks() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-scroll-to]');
    if (!a) return;
    const target = document.querySelector<HTMLElement>(a.getAttribute('href') || '');
    if (!target) return;
    e.preventDefault();
    if (lenis && !reduced) lenis.scrollTo(target, { duration: 1.2 });
    else target.scrollIntoView({ behavior: 'auto' });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

/* ---------- Free-sample sheet ---------- */
let sheetTl: gsap.core.Timeline | null = null;
let lastFocus: HTMLElement | null = null;

export function initSheet() {
  const desktop = () => window.matchMedia('(min-width: 900px)').matches;
  // The sheet is persisted per language, so look it up each time it opens
  let sheet: HTMLElement | null = null;

  const open = () => {
    sheet = document.querySelector<HTMLElement>('[data-sheet]');
    if (!sheet) return;
    const panel = sheet.querySelector<HTMLElement>('[data-sheet-panel]')!;
    const bg = sheet.querySelector<HTMLElement>('.sheet__bg')!;
    const items = sheet.querySelectorAll<HTMLElement>('[data-s]');
    lastFocus = document.activeElement as HTMLElement;
    sheetTl?.kill();
    sheetTl = gsap.timeline({ paused: true })
      .set(sheet, { visibility: 'visible' })
      .to(bg, { opacity: 1, duration: 0.6, ease: 'expo.out' }, 0)
      .fromTo(panel, desktop() ? { xPercent: 100, yPercent: 0 } : { yPercent: 100, xPercent: 0 }, { xPercent: 0, yPercent: 0, duration: 0.8, ease: 'expo.out' }, 0)
      .fromTo(items, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, 0.12);
    html.classList.add('sheet-open');
    sheet.setAttribute('aria-hidden', 'false');
    stopScroll();
    if (reduced) sheetTl.progress(1);
    else sheetTl.play(0);
    (sheet.querySelector('.sheet__opt') as HTMLElement)?.focus({ preventScroll: true });
  };
  const close = () => {
    if (!html.classList.contains('sheet-open')) return;
    html.classList.remove('sheet-open');
    sheet?.setAttribute('aria-hidden', 'true');
    if (!html.classList.contains('menu-open')) startScroll();
    if (sheetTl) {
      if (reduced) sheetTl.progress(0);
      else sheetTl.timeScale(1.6).reverse();
    }
    lastFocus?.focus({ preventScroll: true });
  };
  closeSheet = close;

  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    // 10/11: the site's buttons with data-sample are links to the live demo now; only a real button would open the sheet
    if (t.closest('button[data-sample]')) { e.preventDefault(); open(); return; }
    if (t.closest('[data-sheet-close]')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { close(); closeMenu?.(); }
  });
}
export let closeSheet: (() => void) | null = null;

/* ---------- Mobile menu (per page, lives in the header) ---------- */
export let closeMenu: (() => void) | null = null;

export function initMenu() {
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (!btn || !menu) return;
  const items = menu.querySelectorAll<HTMLElement>('[data-m]');
  const tl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'expo.out' })
    .fromTo(items, { yPercent: 50, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out' }, 0.15);

  const set = (on: boolean) => {
    html.classList.toggle('menu-open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', (on ? btn.dataset.labelClose : btn.dataset.labelOpen) || '');
    menu.setAttribute('aria-hidden', String(!on));
    if (on) { stopScroll(); reduced ? tl.progress(1) : tl.timeScale(1).play(); }
    else { startScroll(); reduced ? tl.progress(0) : tl.timeScale(1.5).reverse(); }
  };
  const toggle = () => set(!html.classList.contains('menu-open'));
  btn.addEventListener('click', toggle);
  closeMenu = () => { if (html.classList.contains('menu-open')) set(false); };
  onDestroy(() => { tl.kill(); closeMenu = null; });
}

/* ---------- Header: hide on scroll down, light over dark sections ---------- */
let lightEls: HTMLElement[] = [];
export function collectHeaderZones() {
  lightEls = Array.from(document.querySelectorAll<HTMLElement>('[data-header="light"]'));
  updateHeader(true);
}

/** Is the point at viewport height y over a dark section? A sticky section
    (the desktop reel) stops counting where the content sliding over it begins. */
/** The dark section under viewport height y, if any. A sticky section (the
    desktop reel) stops counting where the content sliding over it begins. */
function darkAt(y: number): HTMLElement | null {
  for (const el of lightEls) {
    if (el.hasAttribute('data-header-off')) continue; // dark only at times: the end of Studio
    const r = el.getBoundingClientRect();
    let bottom = r.bottom;
    const until = el.dataset.headerUntil && document.querySelector(el.dataset.headerUntil);
    if (until) bottom = Math.min(bottom, until.getBoundingClientRect().top);
    if (r.top <= y && bottom >= y) return el;
  }
  return null;
}
const isDarkAt = (y: number) => !!darkAt(y);

let lastY = 0;
let fabDown = false;
let fabResting = true;
let restTimer = 0;
function updateHeader(force = false) {
  const hdr = document.querySelector<HTMLElement>('[data-hdr]');
  if (!hdr) return;
  const y = lenis ? lenis.scroll : window.scrollY;
  const dy = y - lastY;
  if (!html.classList.contains('menu-open')) {
    if (y > 140 && dy > 3) hdr.classList.add('is-hidden');
    else if (dy < -3 || y <= 140) hdr.classList.remove('is-hidden');
  }
  lastY = y;
  const zone = darkAt(hdr.offsetHeight / 2);
  if (zone?.hasAttribute('data-header-keep')) hdr.classList.remove('is-hidden'); // a last page shows the menu by itself (Nico, 2/1/2027)
  const set = (cls: string, on: boolean) => {
    if (force || hdr.classList.contains(cls) !== on) hdr.classList.toggle(cls, on);
  };
  set('is-light', !!zone);
  // over the reel or a project cover: soft shadow so it reads on any frame
  set('is-media', !!zone && zone.hasAttribute('data-header-media'));
  // on paper, once the page moves: a solid bar (mobile, see CSS)
  set('is-solid', !zone && y > 8);

  // WhatsApp button: out of the way while scrolling down, back when scrolling up
  // or after a short stop; never over the footer
  const fab = document.querySelector<HTMLElement>('[data-fab]');
  if (fab && getComputedStyle(fab).display !== 'none') {
    if (dy > 2) fabDown = true;
    else if (dy < -2) fabDown = false;
    const ftr = document.querySelector('.ftr');
    const overFooter = !!ftr && ftr.getBoundingClientRect().top < window.innerHeight - 8;
    const on = y > 40 && !overFooter && (!fabDown || fabResting);
    if (fab.classList.contains('is-on') !== on) fab.classList.toggle('is-on', on);
  }
}

/* Runs only when something moves: one passive scroll listener, at most one
   update per frame, and a last one shortly after the scroll stops. */
export function initHeaderLoop() {
  let queued = false;
  const run = () => { queued = false; updateHeader(); };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  const onScroll = () => {
    fabResting = false;
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => { fabResting = true; request(); }, 700);
    request();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  document.addEventListener('astro:page-load', request);
  window.addEventListener('om:header', request);
}
/** A page brought back by the browser: the header forgets the scroll of before. */
export function headerBack() { lastY = window.scrollY; document.querySelector('[data-hdr]')?.classList.remove('is-hidden'); updateHeader(true); }

/* ---------- Clocks in the footer ---------- */
export function initClocks() {
  const spans = document.querySelectorAll<HTMLElement>('[data-tz]');
  if (!spans.length) return;
  const run = () =>
    spans.forEach((s) => {
      const tz = s.dataset.tz!;
      const t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date());
      s.textContent = `${s.dataset.city} ${t}`;
    });
  run();
  const id = window.setInterval(run, 15000);
  onDestroy(() => clearInterval(id));
}

/* ---------- Custom scrollbar (desktop) ----------
   2/11, like seralba.it: a short hairline in the middle of the right edge and a terracotta dot
   that follows the page, driven by Lenis. Drag the dot or click the line to jump; on hover the
   dot grows to be easier to grab; it dims when you stop scrolling. Touch keeps the native one. */
export function initScrollbar() {
  if (!fine || !lenis) return;
  const bar = document.querySelector<HTMLElement>('[data-sbar]');
  const thumb = bar?.querySelector<HTMLElement>('[data-sbar-thumb]');
  if (!bar || !thumb) return;
  html.classList.add('has-sbar');
  const l = lenis;
  let th = 48;
  let idle = 0;
  let drag: { y: number; scroll: number } | null = null;

  const wake = () => {
    bar.classList.remove('is-idle');
    clearTimeout(idle);
    idle = window.setTimeout(() => { if (!drag) bar.classList.add('is-idle'); }, 1200);
  };

  // 7/12: it used to run on every frame, even with the page still, reading the layout right after moving the dot
  // (a forced layout each frame). Now it runs only when the page scrolls or changes size, at most once a frame,
  // and it reads everything first and writes after.
  let queued = false;
  const update = () => {
    queued = false;
    const limit = l.limit;
    const off = limit < 4;
    let y = 0, light = false;
    if (!off) {
      const trackH = bar.clientHeight;
      th = thumb.offsetHeight; // the dot (2/11): its size comes from the CSS, it never stretches
      y = (trackH - th) * Math.min(1, Math.max(0, l.scroll / limit));
      // light pill over dark sections (reel, covers, footer)
      light = isDarkAt(bar.getBoundingClientRect().top + y + th / 2);
    }
    bar.classList.toggle('is-off', off);
    if (off) return;
    thumb.style.transform = `translate3d(0, ${y}px, 0)`;
    bar.classList.toggle('is-light', light);
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  l.on('scroll', () => { wake(); request(); });
  window.addEventListener('resize', request, { passive: true });
  document.addEventListener('astro:page-load', request);
  new ResizeObserver(request).observe(document.documentElement);
  request();

  thumb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    drag = { y: e.clientY, scroll: l.scroll };
    thumb.setPointerCapture(e.pointerId);
    bar.classList.add('is-drag');
    wake();
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const ratio = l.limit / Math.max(1, bar.clientHeight - th);
    l.scrollTo(drag.scroll + (e.clientY - drag.y) * ratio, { immediate: true });
  });
  const end = () => { drag = null; bar.classList.remove('is-drag'); wake(); };
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);
  bar.addEventListener('pointerdown', (e) => {
    if (e.target === thumb) return;
    const r = bar.getBoundingClientRect();
    const p = (e.clientY - r.top - th / 2) / Math.max(1, r.height - th);
    l.scrollTo(Math.min(1, Math.max(0, p)) * l.limit);
  });
  wake();
}
