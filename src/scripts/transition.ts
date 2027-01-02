// Page transitions on top of Astro's ClientRouter.
// - Project links: the clicked image grows to full screen and becomes the cover.
// - Everything else: a paper curtain (with the site grain) rises from the bottom,
//   the destination name enters word by word, the page swaps, the curtain lifts.
//   Nobody waits (Nico, 2/1/2027: from 3 seconds to about 1): the words come with the curtain, stay as long as it takes
//   to read a short question, and leave with it. All on cubic-bezier(0.16, 1, 0.3, 1).
import { gsap, SplitText, reduced, stopScroll, wait } from './core';
import { projects, slug } from '../lib/data';
import { t, langFromPath, stripLang } from '../i18n';

export type Mode = 'none' | 'curtain' | 'project';

const keys: Record<string, string> = { '/': 'home', '/work': 'work', '/studio': 'studio', '/pricing': 'pricing', '/learn': 'learn', '/the-blueprint': 'blueprint', '/the-tower-blueprint': 'towerBlueprint', '/casa-cresta-blueprint': 'crestaBlueprint', '/contact': 'contact', '/privacy-policy': 'privacy' };
const bySlug = new Map(projects.map((p) => [`/work/${slug(p)}`, p]));

/** Two tones [ink, grey], in the language of the destination page. */
function labelFor(url: URL): [string, string] {
  const T = t(langFromPath(url.pathname));
  const path = stripLang(url.pathname).replace(/\/$/, '') || '/';
  const p = bySlug.get(path);
  if (p) return [p.title, T.categories[p.category]];
  return T.transitions[keys[path]] ?? ['Omnya', 'Lab'];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let labelSplit: SplitText | null = null;

const layer = () => document.querySelector<HTMLElement>('[data-tlayer]')!;
const curtain = () => document.querySelector<HTMLElement>('[data-curtain]')!;

/* ---------- Out ---------- */
export function leave(source: Element | undefined, to: URL): { mode: Mode; done: Promise<void> } {
  stopScroll();
  if (reduced) return { mode: 'none', done: Promise.resolve() };
  const link = source?.closest?.('[data-plink]') as HTMLElement | null;
  const frame = link?.querySelector<HTMLElement>('[data-cover]');
  if (frame) return { mode: 'project', done: expand(frame) };
  document.documentElement.classList.add('is-veiled'); // styles/global.css: nothing of the old page under Safari's bar
  return { mode: 'curtain', done: curtainIn(labelFor(to)) };
}

function expand(frame: HTMLElement) {
  const img = frame.querySelector('img')!;
  const r = frame.getBoundingClientRect();
  // a second tap starts a second transition: never leave the first picture behind
  layer().querySelectorAll('.tclone').forEach((c) => c.remove());
  const clone = document.createElement('div');
  clone.className = 'tclone';
  const ci = new Image();
  ci.src = img.currentSrc || img.src;
  ci.alt = '';
  clone.append(ci);
  layer().append(clone);
  gsap.set(clone, { left: r.left, top: r.top, width: r.width, height: r.height });
  document.querySelector('[data-hdr]')?.classList.add('is-light');
  gsap.to(document.querySelectorAll('#main, .ftr'), { opacity: 0, duration: 0.6, ease: 'om' });
  // The box grows, the picture inside stays object-fit: cover, so it never stretches
  return gsap
    .to(clone, { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, duration: 0.9, ease: 'om' })
    .then(() => undefined);
}

function curtainIn([ink, grey]: [string, string]) {
  const c = curtain();
  const t = c.querySelector<HTMLElement>('[data-curtain-label]')!;
  const line = c.querySelector<HTMLElement>('[data-curtain-line]')!;
  labelSplit?.revert();
  t.innerHTML = `${esc(ink)} <span class="mute">${esc(grey)}</span>`;
  labelSplit = SplitText.create(t, { type: 'words', mask: 'words', wordsClass: 'cw' });
  gsap.set([t, line], { yPercent: 0, opacity: 1 });
  // a short question: in with the curtain, still for a moment, then the page that answers it
  const tl = gsap.timeline();
  tl.fromTo(c, { y: 0, yPercent: 100 }, { y: 0, yPercent: 0, duration: 0.42, ease: 'om' }, 0)
    .to('#main', { y: -30, duration: 0.42, ease: 'om' }, 0)
    .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'om' }, 0.06)
    .fromTo(labelSplit.words, { yPercent: 140 }, { yPercent: 0, duration: 0.45, stagger: 0.035, ease: 'om' }, 0.1)
    .to({}, { duration: 0.12 }); // hold: readable, nothing moves
  return tl.then(() => undefined);
}

/* ---------- In ---------- */
/** Resolves when the new page should start its own intro. */
export function enter(mode: Mode): Promise<void> {
  // a picture left from an interrupted project transition never stays fixed over the page
  if (mode !== 'project') layer().querySelectorAll('.tclone').forEach((c) => c.remove());
  if (mode === 'curtain') return curtainOut();
  if (mode === 'project') return dropClone();
  return Promise.resolve();
}

function curtainOut() {
  const c = curtain();
  const t = c.querySelector<HTMLElement>('[data-curtain-label]')!;
  const line = c.querySelector<HTMLElement>('[data-curtain-line]')!;
  gsap.timeline({ onComplete: () => gsap.set(c, { yPercent: 100 }) })
    .to([t, line], { yPercent: -20, opacity: 0, duration: 0.34, ease: 'om' }, 0.06)
    .to(c, { yPercent: -100, duration: 0.5, ease: 'om' }, 0.2);
  setTimeout(() => document.documentElement.classList.remove('is-veiled'), 170);
  // The new page starts its own entrance while the curtain is lifting
  return wait(280);
}

async function dropClone() {
  const clones = layer().querySelectorAll<HTMLElement>('.tclone');
  const hero = document.querySelector<HTMLImageElement>('[data-hero-img]');
  if (hero) {
    try {
      await Promise.race([hero.decode(), wait(1400)]);
    } catch {}
  }
  clones.forEach((clone) => {
    gsap.to(clone, { opacity: 0, duration: 0.6, ease: 'om', onComplete: () => clone.remove() });
  });
  return wait(80);
}
