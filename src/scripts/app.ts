import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { gsap, ScrollTrigger, fine, initLenis, lenis, preloaderExit, startScroll, stopScroll, wait } from './core';
import { initPage, destroyPage } from './anim';
import { leave, enter, type Mode } from './transition';
import { initCursor, initSheet, initMenu, initHeaderLoop, initScrollbar, initScrollLinks, collectHeaderZones, headerBack, initClocks, closeSheet, closeMenu } from './ui';
import { home, work, project, contactPage, playOnView, hbars, lazyVideos, priceInfo, priceZone, fabAway, bfClock, applySale } from './pages';
import { studio } from './studio';
import { learn, thanksPage } from './learn';
import { booker } from './booker';

(window as any).__omApp = true;
// Dev only: lets the browser console inspect live triggers and tweens
if (import.meta.env.DEV) (window as any).__om = { gsap, ScrollTrigger };
const html = document.documentElement;

// Non-critical images that must still be ready before the preloader lifts
function releaseEarly() {
  document.querySelectorAll<HTMLImageElement>('.logo__img--light[data-src], img[data-early][data-src]').forEach((img) => {
    img.src = img.dataset.src!;
    img.removeAttribute('data-src');
  });
}

initLenis();
initCursor();
initSheet();
initHeaderLoop();
initScrollbar();
initScrollLinks();

let booted = false;
let mode: Mode = 'none';
let navType = 'push';

/* 2/1/2027 (Nico: «se entro in un 3D e poi torno indietro su Work sparisce il titolo, All, Images and films e l'header»).
   Going back from a 3D, Safari does not load the page again: it takes out the one it had frozen, at the top instead of where
   you were and sometimes without the pieces that had moved. So the page is put in order by us: title, filters and header are
   there and drawn again, the curtain is away, and you are at the card you came from. The same check runs once after every
   start: whatever happens to the entrance, nothing stays hidden. */
function settle(force: boolean) {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-split="intro"], [data-fade][data-intro]'));
  const lost = els.filter((el) => { const c = getComputedStyle(el), l = el.querySelector<HTMLElement>('.line'); return force || c.visibility === 'hidden' || +c.opacity < 0.5 || (!!l && getComputedStyle(l).transform !== 'none'); });
  lost.forEach((el) => {
    gsap.killTweensOf([el, ...Array.from(el.querySelectorAll('.line'))]);
    if (el.hasAttribute('data-split')) { el.classList.add('is-split'); el.dataset.played = '1'; gsap.set(el.querySelectorAll('.line'), { yPercent: 0, clearProps: 'transform' }); }
    if (el.hasAttribute('data-fade')) gsap.set(el, { opacity: 1, y: 0, clearProps: 'transform' });
  });
  return lost;
}
let leftAt = 0;
window.addEventListener('pagehide', () => { leftAt = window.scrollY; });
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  // Studio and Learn always start again from the beginning
  if (html.dataset.page === 'studio' || html.dataset.page === 'learn') return location.reload();
  const again = () => {
    html.classList.remove('is-veiled');
    const c = document.querySelector<HTMLElement>('[data-curtain]');
    if (c) gsap.set(c, { yPercent: 100 });
    startScroll();
    const hdr = document.querySelector<HTMLElement>('[data-hdr]');
    [...settle(true), ...(hdr ? [hdr] : [])].forEach((el) => { const d = el.style.display; el.style.display = 'none'; void el.offsetHeight; el.style.display = d; }); // drawn again
    lenis?.resize();
    if (Math.abs(window.scrollY - leftAt) > 2) { if (lenis) lenis.scrollTo(leftAt, { immediate: true, force: true }); window.scrollTo(0, leftAt); }
    headerBack();
    ScrollTrigger.refresh();
  };
  again();
  requestAnimationFrame(() => requestAnimationFrame(again));
});

document.addEventListener('astro:before-preparation', (e) => {
  const ev = e as TransitionBeforePreparationEvent;
  navType = ev.navigationType;
  closeSheet?.();
  closeMenu?.();
  const out = leave(ev.sourceElement, ev.to);
  mode = out.mode;
  const load = ev.loader;
  ev.loader = async () => {
    await Promise.all([load(), out.done]);
  };
});

document.addEventListener('astro:before-swap', (e) => {
  const ev = e as TransitionBeforeSwapEvent;
  // We run our own transitions: skip the browser's one and swallow its expected AbortErrors
  const vt = ev.viewTransition as ViewTransition;
  vt.ready?.catch(() => {});
  vt.finished?.catch(() => {});
  vt.updateCallbackDone?.catch(() => {});
  try { vt.skipTransition(); } catch {}
  destroyPage();
});

document.addEventListener('astro:after-swap', () => {
  html.classList.add('js');
  html.classList.toggle('is-veiled', mode === 'curtain'); // the new page waits, switched off, until the curtain lifts
  applySale(html);
  if (lenis) html.classList.add('lenis', 'lenis-smooth');
  if (lenis && fine) html.classList.add('has-sbar');
  if (fine && document.querySelector('[data-cursor-el]')) html.classList.add('has-dot');
  if (navType !== 'traverse') {
    window.scrollTo(0, 0);
    lenis?.scrollTo(0, { immediate: true, force: true });
  }
  lenis?.resize();
});

document.addEventListener('astro:page-load', () => {
  // First visit: let the first paint happen before these start downloading
  if (booted) releaseEarly();
  else setTimeout(releaseEarly, 300);
  let intro: Promise<void>;
  if (!booted) {
    booted = true;
    if ((window as any).__omPre === 'running') {
      stopScroll();
      intro = preloaderExit().then(() => wait(80));
    } else intro = wait(60);
  } else {
    intro = enter(mode);
  }
  if (mode !== 'curtain') html.classList.remove('is-veiled');
  mode = 'none';
  intro.then(startScroll);
  const here = location.pathname;
  intro.then(() => wait(2600)).then(() => { if (here === location.pathname && !html.classList.contains('is-veiled')) settle(false); });

  initPage(intro);
  initMenu();
  initClocks();
  collectHeaderZones();
  playOnView();
  hbars();

  const page = html.dataset.page;
  if (page === 'home') home(intro);
  if (page === 'work') work();
  if (page === 'project') project();
  if (page === 'contact') contactPage();
  if (page === 'studio') studio(intro);
  if (page === 'learn') learn();
  if (page === 'thanks') thanksPage();
  lazyVideos();
  priceInfo();
  priceZone();
  bfClock();
  fabAway();
  booker();
});
