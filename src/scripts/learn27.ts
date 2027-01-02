// Learn 2027: what the page does by itself (the cards, the book you pick from the list, the hash links) and the start.
// The opening is there at once: a short film of the 3D itself (book opens, tower grows), framed by CSS exactly where the
// 3D will draw it. The title and one white sheet stand still over the table: the sheet is the bar with the three ways, then
// it opens into the card of the stop you are at, always the same piece. The 3D (learn27-3d.ts, with three.js) loads behind it and takes over at the same instant of the
// movement. Without it (no WebGL, data saver) still pictures of the same desk take its place and the rest works the same.
import { onDestroy } from './anim';
import { lenis, reduced } from './core';
import type { Table } from './learn27-3d';

export type Rect = { x: number; y: number; w: number; h: number };
export type Frame = { plate: Rect; rects: Rect[] };
/** The film of the opening, in metres around the tower: how wide and tall it is, and where its middle is. Same in learn27.css. */
export const PLATE = { d: { w: 1.75, h: 1, left: 1.2, up: 0.5 }, m: { w: 0.9, h: 1.7, left: 0.45, up: 0.95 } };
const STOPS = ['apertura', 'libri', 'lezioni', 'club', 'domande'];
const code = () => import('./learn27-3d');

function init() {
  const root = document.querySelector<HTMLElement>('[data-l27]');
  if (!root || root.dataset.on) return;
  root.dataset.on = '1';
  // it always starts from the book that opens, also coming back with the arrow of the browser (Nico, 2/1/2027)
  if (!location.hash) { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); scrollTo({ top: 0, behavior: 'instant' }); }
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  let dead = false;
  let table: Table | null = null;
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = q('[data-l27-stage]');
  const canvas = q<HTMLCanvasElement>('[data-l27-gl]');
  const film = q('[data-l27-film]');
  const video = film.querySelector<HTMLVideoElement>('video');
  const after = q<HTMLImageElement>('[data-l27-after]');
  const ui = q('[data-l27-ui]');
  const head = q('[data-l27-head]');
  const sheet = q('[data-l27-sheet]');
  const seg = q('[data-l27-seg]');
  const panels = Array.from(sheet.querySelectorAll<HTMLElement>('[data-panel]'));
  const signs = Array.from(root.querySelectorAll<HTMLElement>('[data-l27-sign]'));
  const card = q('[data-l27-books]');
  const back = q<HTMLButtonElement>('[data-l27-back]');
  const touchHint = q('[data-l27-hint="touch"]');
  const turnHint = q('[data-l27-hint="turn"]');
  const ask = q('#faq-title');
  turnHint.addEventListener('click', () => table?.turn(), opt);
  const secs = STOPS.map((s) => q(`[data-stop="${s}"]`));
  const books = Array.from(root.querySelectorAll<HTMLDetailsElement>('[data-book]'));
  const wide = () => innerWidth >= 900;
  const top = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
  const hdr = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 64;
  const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /* ---- where the page is: 0 opening, 1 books, 2 lessons, 3 club, and everything in between ---- */
  let tops: number[] = [];
  const where = () => {
    const y = scrollY;
    if (y <= tops[0]) return 0;
    // the last list keeps the camera still until the questions are about to come up
    if (y >= tops[3]) return 3 + clamp((y - end) / (0.9 * innerHeight));
    for (let i = 0; i < 3; i++) if (y < tops[i + 1]) return i + (y - tops[i]) / (tops[i + 1] - tops[i]);
    return tops.length - 1;
  };
  /* ---- still pictures: for good without the 3D, for a moment if somebody runs down before it is there ---- */
  let flat = -1;
  const still = (i: number) => {
    if (i === flat) return;
    flat = i;
    if (i) after.src = `/learn27/vista-${i > 3 ? 'apertura' : STOPS[i]}${wide() ? '' : '-m'}.webp`;
    after.classList.toggle('is-on', i > 0);
  };
  let noGl = false, shown = false, start0 = 0;
  /* The thing holds still beside its card: the page moves the camera only a little, then it leaves for the next one. */
  let end = 0, hold = 1; // hold: the last piece of the page, where the scroll runs down the list on the phone
  const turn = (p: number) => { const r = Math.round(p), d = p - r; return clamp(r + Math.sign(d) * 0.03 * Math.pow(2 * Math.abs(d), 2), 0, 4); };
  const list = () => clamp((scrollY - tops[3]) / hold);

  /* ---- the sheet: from where it is to where it must be, the old words out, the new ones in ---- */
  let at = -1, goal = -1, morph: Animation | null = null, goalT = 0;
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const put = (i: number) => {
    if (i === at) return;
    const was = at, calm = reduced || was < 0;
    const u = ui.getBoundingClientRect(), box = () => { const r = sheet.getBoundingClientRect(); return { left: `${r.left - u.left}px`, top: `${r.top - u.top}px`, width: `${r.width}px`, height: `${r.height}px`, right: 'auto', bottom: 'auto' }; };
    const a = calm ? null : box();
    morph?.cancel();
    at = i;
    sheet.dataset.at = String(i);
    if (i > 3 || was > 3) { panels.forEach((el, k) => { el.classList.toggle('is-on', k === Math.min(i, 3)); el.inert = k !== i; }); sheet.classList.toggle('is-gone', i > 3); seg.inert = i > 3; if (i > 2) return; }
    panels.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.classList.toggle('is-new', k === i && !calm); el.inert = k !== i; });
    head.classList.toggle('is-away', i > 0);
    head.inert = i > 0;
    seg.inert = !i;
    seg.querySelectorAll('a').forEach((el, k) => (k === i - 1 ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current')));
    if (!a) return;
    panels[was].animate([{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], { duration: 170, easing: 'linear' });
    morph = sheet.animate([a, box()], { duration: 900, easing: EASE });
  };
  const arrive = () => { goal = -1; clearTimeout(goalT); };
  const onScroll = () => {
    if (goal >= 0 && Math.abs(scrollY - tops[goal]) < 3) arrive();
    const p = goal >= 0 ? goal : where();
    put(Math.round(p));
    table?.go(turn(p), Math.min(scrollY, tops[3]) - start0, list());
    if (noGl || !shown) still(at);
    // the title of the questions comes up where there is only sky behind it
    ask.classList.toggle('is-in', at > 3 && ask.getBoundingClientRect().top < innerHeight * (wide() ? 0.47 : 0.36));
    touchHint.classList.toggle('is-far', at !== 1);
    turnHint.classList.toggle('is-far', at > 0);
    if (at !== 1) closeBooks();
    // phones: the WhatsApp button would sit on «Buy» and «Book»: it comes back with the questions
    document.documentElement.classList.toggle('fab-away', !wide() && root.getBoundingClientRect().bottom > innerHeight * 0.5);
  };
  // a link of the bar or of the sheet goes straight there, without opening the cards it passes by. The page is there at
  // once and the camera flies by itself (learn27-3d.ts, pS): nothing is scrolling, so the next tap always works too.
  // On a phone it answers when the finger lifts: waiting for the click lost the taps made while something still moved (Nico, 1/1/2027)
  const stopOf = (t: EventTarget | null) => { const a = (t as Element | null)?.closest?.<HTMLAnchorElement>('a[data-scroll-to]'); return a ? secs.findIndex((x) => '#' + x.id === a.getAttribute('href')) : -1; };
  const jump = (i: number) => {
    closeBooks();
    tops = secs.map(top);
    goal = i;
    clearTimeout(goalT);
    goalT = window.setTimeout(() => { arrive(); onScroll(); }, 400);
    if (lenis) lenis.scrollTo(tops[i], { immediate: true, force: true }); else scrollTo({ top: tops[i], behavior: 'instant' });
    onScroll();
    setTimeout(() => panels[i].focus({ preventScroll: true }), 0);
  };
  let tap: { i: number; x: number; y: number; t: number } | null = null, tapped = 0;
  root.addEventListener('touchstart', (e) => { const i = stopOf(e.target), f = e.touches[0]; tap = i > 0 && i < 4 && e.touches.length === 1 ? { i, x: f.clientX, y: f.clientY, t: e.timeStamp } : null; }, { ...opt, passive: true });
  root.addEventListener('touchend', (e) => {
    const f = e.changedTouches[0], k = tap;
    tap = null;
    if (!k || Math.hypot(f.clientX - k.x, f.clientY - k.y) > 18 || e.timeStamp - k.t > 900) return;
    if (e.cancelable) e.preventDefault(); // no click after it
    tapped = e.timeStamp;
    jump(k.i);
  }, { ...opt, passive: false });
  root.addEventListener('click', (e) => {
    const i = stopOf(e.target);
    if (i < 1 || i > 3) return; // the questions: the page scrolls there as everywhere else (ui.ts)
    e.preventDefault();
    e.stopPropagation();
    if (e.timeStamp - tapped > 600) jump(i);
  }, opt);
  for (const e of ['wheel', 'touchmove', 'keydown']) addEventListener(e, () => { if (goal >= 0 && !tap) arrive(); }, { ...opt, passive: true });

  /* ---- where things are: the film's frame, the free part of the screen beside (phones: over) each card ---- */
  const probe = q('[data-l27-svh]');
  const frame = (): Frame => {
    const W = stage.clientWidth, H = innerHeight, h = hdr(), s0 = stage.getBoundingClientRect(), b = film.getBoundingClientRect(), U = ui.clientHeight;
    const side = probe.offsetWidth; // the margin of the page
    const full = { x: 0, y: 0, w: W, h: H };
    return {
      plate: { x: b.left - s0.left, y: b.top - s0.top, w: b.width, h: b.height },
      rects: panels.map((el, i) => {
        if (!i) return { x: 0, y: 0, w: W, h: H };
        if (!wide()) { const y = h * 0.62; return { x: 0, y, w: W, h: Math.max(90, U - 10 - el.offsetHeight - 30 - y) }; }
        const w = el.offsetWidth, gap = W * 0.02;
        return { x: i === 2 ? gap : side + w + gap, y: h * 0.8, w: W - side - w - gap * 2, h: H - h * 0.8 - 20 };
      }).concat(full),
    };
  };
  const measure = () => {
    tops = secs.map(top);
    end = tops[4] - 0.9 * innerHeight;
    start0 = top(root);
    hold = Math.max(1, end - tops[3]);
    ui.style.setProperty('--card', `${panels[1].offsetHeight}px`);
    table?.layout(frame());
    onScroll();
  };

  /* ---- a book: the line in the list and the book in the 3D are the same thing ---- */
  const open = () => books.find((d) => d.open);
  const closeBooks = () => { const d = open(); if (d) d.open = false; };
  const sync = () => {
    const d = open();
    const was = card.classList.contains('is-book');
    card.classList.toggle('is-book', !!d);
    back.hidden = !d;
    table?.pick(d?.dataset.book ?? null);
    if (d) hint('touch', false);
    else if (!d && !was) return;
    if (d && !was) {
      // the book comes up on the free side of the screen: bring its stop in place if the page was about to leave it
      const y = top(secs[1]);
      if (Math.abs(scrollY - y) > innerHeight * 0.3) {
        if (lenis) lenis.scrollTo(y, { duration: 0.9 });
        else scrollTo({ top: y });
      }
    }
  };
  books.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) books.forEach((x) => { if (x !== d) x.open = false; }); // browsers without <details name>
    sync();
  }, opt));
  back.addEventListener('click', () => { const d = open(); closeBooks(); d?.querySelector<HTMLElement>('summary')!.focus({ preventScroll: true }); }, opt);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open() && !document.querySelector('dialog[open]')) back.click();
  }, opt);
  const fromTable = (id: string | null) => {
    if (!id) return closeBooks();
    const d = books.find((x) => x.dataset.book === id);
    if (d) d.open = true;
  };

  addEventListener('scroll', onScroll, { ...opt, passive: true });
  // phones: the bar of the browser comes and goes while you scroll, nothing must move for that
  let lastW = innerWidth;
  addEventListener('resize', () => { if (innerWidth === lastW && matchMedia('(hover: none)').matches) return; lastW = innerWidth; measure(); }, opt);
  const ro = new ResizeObserver(measure);
  panels.forEach((el) => ro.observe(el));
  ro.observe(root);
  measure();

  /* ---- the mouse on the phone: it drags the list, which is the page itself going down, so nothing ever gets stuck ---- */
  let y0 = 0, rate = 1, vy = 0, lastY = 0, lastT = 0;
  const onPhone = (k: 'down' | 'move' | 'up', dy: number) => {
    const go = (y: number, soft = false) => { y = clamp(y, tops[3], end); if (lenis) lenis.scrollTo(y, soft ? { duration: 1.1 } : { immediate: true }); else scrollTo({ top: y }); };
    const now = performance.now();
    if (k === 'down') { y0 = scrollY; rate = hold / Math.max(1, table!.list()); vy = lastY = 0; lastT = now; }
    else if (k === 'move') { const dt = Math.max(8, now - lastT); vy += ((dy - lastY) / dt - vy) * 0.4; lastY = dy; lastT = now; go(y0 - dy * rate); }
    else if (now - lastT < 90 && Math.abs(vy) > 0.15) go(scrollY - vy * 260 * rate, true);
  };

  /* ---- the button that turns the tower, and a short hint for the books, gone for good after the first time ---- */
  const hint = (k: 'turn' | 'touch', on: boolean) => {
    const h = root.querySelector<HTMLElement>(`[data-l27-hint="${k}"]`);
    h?.classList.toggle('is-on', on);
    if (!on) h?.removeAttribute('data-l27-hint');
  };

  /* ---- the opening: the film plays, the 3D comes in behind it ---- */
  const conn = (navigator as any).connection;
  // without the film (battery saver) the 3D opens the book itself, from the start
  const played = () => (video && video.currentTime > 0 ? (video.ended ? 99 : video.currentTime) : 0);
  if (video && !reduced) (window as any).__l27film?.(video);
  // from another page of the site: everything starts as the curtain lifts, so nobody misses the book
  const late = !!video?.dataset.late;
  const lifted = late ? new Promise<void>((ok) => setTimeout(() => { video!.play().catch(() => {}); ok(); }, 560)) : Promise.resolve();
  const start = async () => {
    if (dead) return;
    try {
      const m = await code();
      if (dead) return;
      const made = await m.makeTable(canvas, { lang: root.dataset.lang === 'it' ? 'it' : 'en', reduced, badges: signs, onPick: fromTable, onHand: (k, on) => { if (k === 'touch' || on) hint(k, on); /* the button that turns the tower stays */ }, onPhone, onLost: fallback });
      if (dead) return made.destroy();
      table = made;
      if (import.meta.env.DEV) (window as any).__l27 = made; // for the film and the still pictures
      made.layout(frame());
      made.go(turn(where()), Math.min(scrollY, tops[3]) - start0, list(), true);
      if (open()) made.pick(open()!.dataset.book!);
      await lifted;
      if (dead) return;
      await made.show(played);
      if (dead) return;
      shown = true;
      canvas.classList.add('is-on');
      if (!open()) hint('touch', true);
      setTimeout(() => { if (dead || noGl) return; film.hidden = true; video?.pause(); after.classList.remove('is-on'); flat = -1; }, 320);
    } catch (e) {
      console.warn('learn27: still pictures instead of the 3D', (e as Error)?.stack ?? e);
      fallback();
    }
  };
  const fallback = () => {
    if (dead) return;
    table?.destroy();
    table = null;
    hint('turn', false);
    hint('touch', false);
    film.hidden = false;
    canvas.classList.remove('is-on');
    noGl = true;
    flat = -1;
    still(at);
  };
  if (conn?.saveData) fallback();
  else if (!video || reduced || video.readyState >= 4 || video.dataset.no) start();
  else {
    // the film first: on a slow line the 3D waits until the film has all it needs, never more than a moment
    let go = () => { go = () => {}; start(); };
    video.addEventListener('canplaythrough', () => go(), { ...opt, once: true });
    video.addEventListener('no', () => go(), { ...opt, once: true }); // battery saver: no film, the 3D opens the book
    setTimeout(() => go(), 2500);
  }

  onDestroy(() => { dead = true; clearTimeout(goalT); document.documentElement.classList.remove('fab-away'); ac.abort(); ro.disconnect(); table?.destroy(); table = null; });
}

document.addEventListener('astro:page-load', init);
