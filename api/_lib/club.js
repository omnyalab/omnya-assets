// THE 3D FUTURE, the paid monthly club of Omnya Lab (20/11, Nico). Everything api/club.js and the Stripe webhook share:
// the dates of the round, the price decision, the buyer token, the small Redis indexes and what happens when someone
// joins or leaves. Decisions of Nico on 20/11:
// - €9 a month for the first 100 members of the round, then €19. Who bought one of our guides pays €9 even after the
//   first 100. A year: €90 (for the €9 members) or €190 (for the €19 ones). Euro only.
// - Round 1 (Europe/Rome): Sat 28/11/2026 09:00 the doors open only for the waitlist (/api/optin 'waitlist-3d-future')
//   and the guide buyers, at 18:00 for everyone. Before 9:00: closed.
// - 24/11 Nico: «le porte son sempre aperte»: the doors never close. Fri 4/12/2026 23:59 ends only the founders' price
//   (€9 a month, €90 a year, for everyone who joins by then); from Sat 5/12 who joins pays €19 (€190 a year), who bought
//   one of our guides still €9 (€90).
// - The seats are the club subscriptions of round 1 that are active, trialing or past_due, read from Stripe and kept
//   60 s. Only the real number, never one written by hand.
// - The proof of a guide purchase is the Stripe receipt number (1415-7362) or the email paid with, checked here against
//   what Stripe says was paid (never an Omnya City house).
import { createHmac, timingSafeEqual, randomInt } from 'node:crypto';
import { kv } from './store.js';
import { sendMail } from './mail.js';
import { host } from './config.js';
import { fixEmail } from './mail-fix.js';
import { getProgress, getProfile } from './club-me.js';
import { signedHref, isGuideProduct, HOUSE_SKILL_FILE, FOUNDERS_GIFTS, DAY, CLUB_VAULT, CLUB_GUIDES, CLUB_COURSE_SKILL } from './learn-files.js';

export const ROUND = '1';
export const CLUB = '3d-future';
// Rome is on +01:00 for the whole round (CET), so the instants are fixed. FOUNDERS_END is the first moment after Fri 4/12 23:59.
export const EARLY = Date.parse('2026-11-28T09:00:00+01:00');
// 25/11 Nico: before the doors open people reserve their seat with the card (€0 today, the €9 month starts at EARLY, when
// Stripe charges the card by itself), and the founders' gift goes ONLY to the first 100 who reserve: who is only on the
// free list, or joins after the opening, gets no gift. RESERVE_FROM = when the reservations started (the seat count starts here).
export const RESERVE_FROM = Date.parse('2026-11-25T00:00:00+01:00');
// 20/11 (Nico): the Stripe customer portal is on (cancel at the end of the paid period, with the reason asked); its login link
export const PORTAL_URL = process.env.CLUB_PORTAL_URL || 'https://billing.stripe.com/p/login/9B66oGet7bIs3hAeyN8so00';
export const OPEN = Date.parse('2026-11-28T14:50:00+01:00'); // 28/11 Nico: «apri le porte ora» (carousel at 15:00), was 18:00
export const FOUNDERS_END = Date.parse('2026-12-05T00:00:00+01:00');
export const CHEAP_SEATS = 100;
// 23/11 Nico: in the founders' round (28/11-4/12) everyone who joins pays €9 (€90 a year), locked; the 100 are now the
// founders' gifts (three playbooks + the full 3D AI Mastery course) for the first 100.
export const FOUNDERS_ROUND = true;
/** the founders' €9 for everyone: from the doors opening until Fri 4/12 23:59 Rome */
export const foundersAt = (now = Date.now()) => FOUNDERS_ROUND && now < FOUNDERS_END;
// 5/12 Nico («fai Christmas sale per tutto il mese di dicembre»), 6/12 Nico («rimetti tutto a 9 euro»): from Sat 5/12 00:00
// to Thu 31/12 23:59 Rome who joins pays €9 a month (M9, the founders' price; it stays on their subscription); from 1/1/2027
// €19 again. Guide buyers €9. M999 (€9.99, 5/12) is kept in PRICES only so its few subscriptions still count as club.
export const XMAS_END = Date.parse('2027-01-01T00:00:00+01:00');
export const xmasAt = (now = Date.now()) => now >= FOUNDERS_END && now < XMAS_END;
const LIVE = new Set(['active', 'trialing', 'past_due']);

/** The five live Stripe prices of the product "THE 3D FUTURE" (prod_Vf8pJEQunN0guK, 20/11), written here like the funnel
    prices of api/embed-checkout.js; the env variable, when it is set on Vercel, takes its place. Never from the page. */
export const PRICES = {
  M9: { eur: 9, env: 'CLUB_PRICE_M9', id: 'price_1UdoXdATIF7pxfqf6XDiZBM9', plan: 'month' }, // €9 a month
  M19: { eur: 19, env: 'CLUB_PRICE_M19', id: 'price_1UdoXdATIF7pxfqfuAmUNY34', plan: 'month' }, // €19 a month
  M999: { eur: 9.99, env: 'CLUB_PRICE_M999', id: 'price_1UjGo3ATIF7pxfqf3DvlW8bJ', plan: 'month' }, // €9.99 a month (5/12 only, no longer sold since 6/12)
  Y90: { eur: 90, env: 'CLUB_PRICE_Y90', id: 'price_1UdoXdATIF7pxfqfrq5TEnf9', plan: 'year' }, // €90 a year
  Y190: { eur: 190, env: 'CLUB_PRICE_Y190', id: 'price_1UdoXdATIF7pxfqfa6wu7qpT', plan: 'year' }, // €190 a year
};
export const priceId = (key) => (PRICES[key] ? process.env[PRICES[key].env] || PRICES[key].id : '');
export const priceIds = () => Object.keys(PRICES).map(priceId).filter(Boolean);

/** before · early (waitlist and buyers only) · open (everyone, founders' €9) · after (everyone, €19; the doors never close) */
export function phaseAt(now = Date.now()) {
  return now < EARLY ? 'before' : now < OPEN ? 'early' : now < FOUNDERS_END ? 'open' : 'after';
}

/**
 * The price decision, with nothing around it (no Stripe, no Redis), so it can be tested on its own (scripts/club-test.mjs).
 * buyer = a proven guide buyer, waitlisted = the email is on the club waitlist (taken, the seats, is no longer part of
 * the price since 23/11 and is only accepted so the old calls still work).
 * → { ok: true, phase, key: 'M9'|'M999'|'M19'|'Y90'|'Y190', eur } or { ok: false, phase, error: 'closed'|'early' }
 */
export function decide({ now = Date.now(), taken = 0, buyer = false, waitlisted = false, plan = 'month' } = {}) {
  const phase = phaseAt(now);
  // 25/11: before the doors open it is a reservation: the founders' €9, nothing charged until EARLY
  if (phase === 'before') { if (now < RESERVE_FROM) return { ok: false, phase, error: 'closed' }; const key = plan === 'year' ? 'Y90' : 'M9'; return { ok: true, phase, key, eur: PRICES[key].eur, reserve: true }; }
  if (phase === 'early' && !buyer && !waitlisted) return { ok: false, phase, error: 'early' };
  // until 4/12 everyone pays €9; 5/12-31/12 the Christmas sale, €9 again (€90 a year); from 1/1/2027 only who bought one of our guides
  const low = foundersAt(now) || xmasAt(now) || buyer;
  const key = plan === 'year' ? (low ? 'Y90' : 'Y190') : low ? 'M9' : 'M19';
  return { ok: true, phase, key, eur: PRICES[key].eur };
}

// ---- small helpers ----
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const cleanEmail = (e) => String(fixEmail(String(e || '').trim()) || '').toLowerCase().slice(0, 120);
/** "#1415-7362", " 1415 7362 " → "1415-7362"; anything else → '' */
export function cleanReceipt(r) {
  const s = String(r || '').trim().replace(/^#\s*/, '').replace(/\s+/g, '-');
  return /^\d{3,5}(-\d{3,5}){1,2}$/.test(s) ? s : '';
}
export const firstName = (n) => String(n || '').trim().split(/\s+/)[0].slice(0, 40) || 'there';

// ---- Redis keys ----
const K = {
  members: 'omnya:club:members', // hash email → member (JSON)
  todo: 'omnya:club:skool:todo', // list: to approve on Skool (Nico)
  remove: 'omnya:club:skool:remove', // list: to take off Skool (Nico)
  withdrawals: 'omnya:club:withdrawals', // list: withdrawals from a contract (Nico handles the refund)
  buyers: 'omnya:club:buyers', // set: emails that paid for a guide
  receipts: 'omnya:club:receipts', // hash: Stripe receipt number → email
  proofs: 'omnya:club:proofs', // hash: proof of purchase → the first member email it got the €9 price for
  waitlist: 'omnya:club:waitlist', // set: emails on the club waitlist
  waitFilled: 'omnya:club:waitlist:filled', // set once the old opt-in rows have been read into the set
  seats: 'omnya:club:seats', // the count of the seats, kept 60 s
  pi: (pi) => `omnya:club:pi:${pi}`,
  byCustomer: 'omnya:club:customers', // hash: Stripe customer id → member email (the Saturday charge finds the reservation)
  reserved: 'omnya:club:reserved:n', // INCR: the order of the reservations (the first 100 get the founders' gift)
  rank: 'omnya:club:rank', // hash: checkout session → its place among the reservations
  builds: 'omnya:club:builds', // list: the builds the members sent from the inside page (Nico answers by email) // a guide payment whose receipt number was not there yet → email
  posters: 'omnya:club:feed:posters', // set: who posted at least one build in the feed (the «First build» badge)
  notifyOff: 'omnya:club:notify:off', // set: who turned off the email of Friday's new course
  once: (what, id) => `omnya:club:once:${what}:${id}`,
};
export { K as KEYS };

// ---- the buyer token: a short signed proof that verify said yes, used by checkout (24 hours) ----
// CLUB_SECRET if it is set on Vercel; otherwise one made from the Stripe webhook secret (as api/_lib/learn-files.js does)
const tokenKey = () => {
  if (process.env.CLUB_SECRET) return process.env.CLUB_SECRET;
  const base = process.env.STRIPE_WEBHOOK_SECRET || '';
  return base ? createHmac('sha256', base).update('omnya-club-token').digest('hex') : '';
};
const mac = (key, s) => createHmac('sha256', key).update(s).digest('base64url').slice(0, 22);
/** 27/11 (critic: the course streams were public): the course films are served only with this cookie, given by
    /api/club/inside to a member whose club is open; middleware.js checks it in front of /club/course/v/. exp.sig, 8 days. */
export const HLS_COOKIE = 't3f_v';
export function hlsCookie(now = Date.now()) {
  const key = tokenKey(); if (!key) return '';
  const exp = Math.floor(now / 1000) + 8 * 86400;
  return `${HLS_COOKIE}=${exp}.${mac(key, `hls|${exp}`)}; Path=/club/course/v/; Max-Age=${8 * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
/** 3/12 (Nico: «sei sicuro che tutti i membri la vedono loccata? 100%?»): the Stadium films (stNN) are also locked on the
    server until STADIUM_OPENS; before then only Nico's preview page gets this second cookie (middleware.js checks it). */
export const HLS_PREVIEW = 't3f_vp';
export function hlsPreviewCookie(now = Date.now()) {
  const key = tokenKey(); if (!key) return '';
  const exp = Math.floor(now / 1000) + 8 * 86400;
  return `${HLS_PREVIEW}=${exp}.${mac(key, `hlsp|${exp}`)}; Path=/club/course/v/; Max-Age=${8 * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
/** proof = 'r:<receipt>' or 'e:<email>'. '' when there is no key to sign with. */
export function signToken(proof, ttl = DAY) {
  const key = tokenKey();
  if (!key) return '';
  const exp = Math.floor(Date.now() / 1000) + ttl;
  return `${exp.toString(36)}.${Buffer.from(proof).toString('base64url')}.${mac(key, `${exp}|${proof}`)}`;
}
/** The proof inside a token that is ours and not expired, or null. */
export function readToken(token) {
  const key = tokenKey();
  const m = /^([0-9a-z]{4,8})\.([A-Za-z0-9_-]{4,200})\.([A-Za-z0-9_-]{22})$/.exec(String(token || ''));
  if (!key || !m) return null;
  const exp = parseInt(m[1], 36);
  if (!exp || exp * 1000 < Date.now()) return null;
  const proof = Buffer.from(m[2], 'base64url').toString();
  const a = Buffer.from(mac(key, `${exp}|${proof}`)), b = Buffer.from(m[3]);
  return a.length === b.length && timingSafeEqual(a, b) && /^[re]:/.test(proof) ? proof : null;
}

// ---- 25/11 (Nico: «tutto nel sito», no Skool): the member's own link to /the-3d-future/inside ----
// <email in base64url>.<signature>: no end date, because what the page shows is decided at every visit by the member in
// Redis (reserved, active, left). Signed with the same key as the buyer token, with its own word so the two never mix.
const SITE_URL = 'https://www.omnyalab.com';
export function memberToken(email) {
  const key = tokenKey(), e = cleanEmail(email);
  return key && e ? `${Buffer.from(e).toString('base64url')}.${mac(key, `inside|${e}`)}` : '';
}
/** The email inside a member link that is ours, or null. */
export function readMember(token) {
  const key = tokenKey();
  const m = /^([A-Za-z0-9_-]{4,240})\.([A-Za-z0-9_-]{22})$/.exec(String(token || ''));
  if (!key || !m) return null;
  const email = Buffer.from(m[1], 'base64url').toString();
  const a = Buffer.from(mac(key, `inside|${email}`)), b = Buffer.from(m[2]);
  return a.length === b.length && timingSafeEqual(a, b) && EMAIL.test(email) ? email : null;
}
export const insideUrl = (email) => `${SITE_URL}/the-3d-future/inside?m=${memberToken(email)}`;

/** The first course, SAMAR in eleven steps (25/11, titles and intros from the course scripts, «Corso SAMAR - copioni degli
    11 step.md»). k = the word in azure and s = the short line, both from the approved step covers; img = the cover photo,
    blurred, under the card (Nico, B3). aff = the Higgsfield affiliate line under the video (26/11, Nico: step 2 says «it's right
    here on screen and under this video»). src = the video once it is online; until then the page shows the step locked, opening on Saturday 28/11.
    27/11: poster and thumb = the cover frame of each rendered film (0.6 s), len = the real length of the film. */
/** 26/11 (Nico: «prepara tutto su Vercel»): the films as HLS streams (1080p + 720p, 6 s pieces, scripts made by
    corso-step/v3/hls.sh) in a folder with a random name, given only to members; src = its master playlist, '' = not online yet */
const COURSE_V = '/club/course/v/c9fbc31edcc1ce9e/';
const hls = (n) => `${COURSE_V}${String(n).padStart(2, '0')}/master.m3u8`;
/** 27/11: the Choose Your Floor kit the SAMAR course is built on (step 2 opens it), 66 MB, members only (middleware.js) */
export const KIT = { name: 'The Choose Your Floor kit', href: `${COURSE_V}kit-choose-your-floor.zip`, size: '66 MB', note: 'everything the SAMAR course uses: the engine, the prompts, SAMAR as a finished example. Unzip it and double click Start (step 2 shows how).' };
export const LESSONS = [
  { n: 1, t: "What you'll build", p: "The tower we're building together, why developers pay over $6,000 for a page like this, and everything you need before you start.", k: "build", s: "The tower we build together, and why developers pay for it.", img: '/club/course/step-01.webp', src: hls(1), poster: '/club/course/poster-01.webp', thumb: '/club/course/thumb-01.webp', len: '2:38' },
  { n: 2, t: 'Set up your kit', p: "What's inside the kit, how to open it on Mac or Windows with one double click, and your first test run.", k: "kit", s: "What's in the kit, and your first run with one double click.", img: '/club/course/step-02.webp', src: hls(2), poster: '/club/course/poster-02.webp', thumb: '/club/course/thumb-02.webp', len: '4:31', aff: true },
  { n: 3, t: 'Inside the engine', p: 'A tour of the engine piece by piece, so you know exactly what every part does and how to drive it.', k: "engine", s: "Every part of the engine, and how to drive it.", img: '/club/course/step-03.webp', src: hls(3), poster: '/club/course/poster-03.webp', thumb: '/club/course/thumb-03.webp', len: '3:12' },
  { n: 4, t: 'References and real measures', p: 'How to collect the real photos from every side, pick your main photo, and give every number a source.', k: "real measures", s: "Real photos from every side, and a source for every number.", img: '/club/course/step-04.webp', src: hls(4), poster: '/club/course/poster-04.webp', thumb: '/club/course/thumb-04.webp', len: '2:20' },
  { n: 5, t: 'The tower in 3D', p: 'Your tower built from the main photo and checked with numbers, not with hope: overlay, silhouette score and an honest critic.', k: "in 3D", s: "Your tower in 3D, checked with numbers, not with hope.", img: '/club/course/step-05.webp', src: hls(5), poster: '/club/course/poster-05.webp', thumb: '/club/course/thumb-05.webp', len: '4:12' },
  { n: 6, t: 'The apartment inside', p: 'The home at real size, laid out like the real photos, full of life and clean before any AI touches it.', k: "inside", s: "The home at real size, full of life, clean before any AI.", img: '/club/course/step-06.webp', src: hls(6), poster: '/club/course/poster-06.webp', thumb: '/club/course/thumb-06.webp', len: '3:57' },
  { n: 7, t: 'The camera', p: 'The tour written like a story, one straight move per shot, and the judge that tells you when a move is ready.', k: "camera", s: "The tour written as a story, one straight move per shot.", img: '/club/course/step-07.webp', src: hls(7), poster: '/club/course/poster-07.webp', thumb: '/club/course/thumb-07.webp', len: '3:05' },
  { n: 8, t: 'The photos', p: 'The cover that makes people ask «is that real?», and every room made in a chain so it all stays the same.', k: "photos", s: "The cover that makes people ask «wait, is that real?»", img: '/club/course/step-08.webp', src: hls(8), poster: '/club/course/poster-08.webp', thumb: '/club/course/thumb-08.webp', len: '4:08' },
  { n: 9, t: 'The clips', p: 'From one photo to the next with Kling, one clip at a time, with the trick that cuts your credits almost in half.', k: "clips", s: "One clip at a time, and the trick that halves your credits.", img: '/club/course/step-09.webp', src: hls(9), poster: '/club/course/poster-09.webp', thumb: '/club/course/thumb-09.webp', len: '3:26' },
  { n: 10, t: 'The real page', p: 'Photos and clips inside the real page, a name for every floor, online with Netlify and tested on the phone.', k: "real page", s: "Your tower online, with a name and a light for every floor.", img: '/club/course/step-10.webp', src: hls(10), poster: '/club/course/poster-10.webp', thumb: '/club/course/thumb-10.webp', len: '2:37' },
  { n: 11, t: 'The reel and the sale', p: 'The reel that gets the views, the caption that gets the comments, and how to sell your tower to a developer.', k: "the sale", s: "The reel that gets the views, and how to sell your tower.", img: '/club/course/step-11.webp', src: hls(11), poster: '/club/course/poster-11.webp', thumb: '/club/course/thumb-11.webp', len: '2:32' },
];
/** 3/12 (Nico: «p2 e da domani è online alle 9:00 di mattina»): the second course, The Stadium, eleven steps like SAMAR,
    online Friday 4/12 at 9:00 Rome. Its steps are numbered 101-111 in the same progress record, so SAMAR's 1-11 never move;
    each step opens at 90% of the one before (P2), step 101 is open from the start. Films: corso-stadio in VideoHub, HLS like
    SAMAR in the same members-only folder; FILES = the course's prompts (stadium-course-files.zip), shown under step 1. */
export const STADIUM_OPENS = Date.parse('2026-12-04T08:00:00Z');
const stHls = (n) => `${COURSE_V}st${String(n).padStart(2, '0')}/master.m3u8`;
const stImg = (n, k) => `/club/course/stadium/${k}-${String(n).padStart(2, '0')}.webp`;
export const STADIUM_FILES = { name: 'The course files', href: `${COURSE_V}stadium-course-files.zip`, size: '6 KB', note: 'every message of the course, ready to copy, in the folder prompts. Unzip it on your Desktop.' };
const ST = [
  [1, 'Start here: set up from zero', 'Never used Claude Code? A computer, Chrome, a Claude plan, and ten minutes: everything installed from zero, one click at a time.', 'from zero', "Never used Claude Code? Ten minutes and you're ready."],
  [2, "What you'll build", 'A real website where people choose their seat in 3D, from the stand to the view from their seat, and who buys it.', 'build', 'A stadium where people pick their seat in 3D, from one message.'],
  [3, 'Get the Stadium skill', 'What a skill is, where to download the Stadium Builder from the Vault, and how Claude installs it for you.', 'skill', 'The skill from the Vault, installed in Claude in two minutes.'],
  [4, 'Inside the skill', 'The instructions Claude follows, the template, the config, the guides, and the shortcuts to test any step.', 'inside', 'What Claude reads, and the settings that shape your stadium.'],
  [5, 'Plan your stadium', 'Name, city, sport, size, colours, prices and language: the seven answers, and how we chose ours.', 'plan', 'Seven answers that decide how good your stadium looks.'],
  [6, 'The first message', 'One message, and Claude copies the template, fills the config, measures every seat and checks every screen.', 'first message', 'One message, and Claude builds the stadium and counts every seat.'],
  [7, 'Walk through it like a buyer', 'From the stadium above to the view from your seat, the VIP upgrade and the ticket, and why each screen sells.', 'buyer', 'Every screen, what it does, and why it sells.'],
  [8, 'Make it yours', 'Night and floodlights, sold out stands, club colours, another language, VIP boxes and LED boards, one message each.', 'yours', 'Night, sold out, colours, language: one message, one change.'],
  [9, 'Check it like a pro', 'Fourteen screenshots on phone and desktop, what to look at in each one, and how to ask Claude for a fix.', 'check', 'Fourteen screenshots and a checklist before anyone sees it.'],
  [10, 'Online for free', 'Your folder on Netlify Drop, a free account, a good name for the link, and the test on your phone.', 'online', 'A real link in one minute, that works on every phone.'],
  [11, 'The reel and the sale', 'How our stadium reel was made, from the 3D frames to photos, clips and the hook, and how to sell a stadium to a club.', 'the sale', 'The reel that got 2.5 million views, and how to sell your stadium.'],
];
/** len = the real length of each rendered film, written by corso-stadio/pubblica/pubblica.py when its stream is in place (a step
    with a length is online, one without stays locked as «coming soon») */
const ST_LEN = {"1": "4:20", "10": "2:01", "11": "2:54", "2": "2:29", "3": "2:54", "4": "2:41", "5": "3:00", "6": "2:53", "7": "2:46", "8": "2:40", "9": "2:07"};
export const STADIUM = ST.map(([n, t, p, k, s]) => ({ n: 100 + n, t, p, k, s, img: stImg(n, 'poster'), poster: stImg(n, 'poster'), thumb: stImg(n, 'thumb'), src: ST_LEN[n] ? stHls(n) : '', len: ST_LEN[n] || '' }));
/** The courses of the members' page: SAMAR first, then The Stadium (its films only from 9:00 on 4/12, or for Nico's preview) */
export const courses = (preview = false) => {
  const open = preview || Date.now() >= STADIUM_OPENS;
  return [
    { id: 'samar', t: 'SAMAR, floor by floor', k: 'floor by floor', p: 'Eleven steps, from an empty folder to a tower online where buyers choose their floor, built the real way we build them for our clients.', lessons: LESSONS, opens: '2026-11-28T08:00:00Z' },
    { id: 'stadium', t: 'The Stadium, seat by seat', k: 'seat by seat', p: 'Eleven steps, from an empty computer to a stadium online where fans pick their seat in 3D, built with one message and the Stadium skill.', lessons: open ? STADIUM : STADIUM.map((l) => ({ ...l, src: '' })), opens: new Date(STADIUM_OPENS).toISOString(), files: open ? STADIUM_FILES : null },
  ];
};
/** every step number a member may save progress on right now (api/club.js) */
export const progressSteps = () => [...LESSONS.map((l) => l.n), ...(Date.now() >= STADIUM_OPENS ? STADIUM.filter((l) => l.src).map((l) => l.n) : [])];
const fileLink = (f, ttl) => ({ name: f.name, href: `${SITE_URL}${signedHref(f.file, ttl)}`, zip: f.kind === 'zip', note: f.note || '' });
/** 26/11 (Nico, G2): the cover of each founders' gift, the real covers of the files, on the page «Your gifts» */
const GIFT_COVERS = { 'en/playbook-01-from-a-3d-to-a-photo-clients-pay-for.pdf': '/learn/pk_pb01.webp', 'en/playbook-02-how-to-go-viral-in-days-not-years.pdf': '/learn/pk_pb02.webp', 'en/playbook-03-the-launch-kit-that-sells-a-tower.pdf': '/learn/pk_pb03.webp', 'en/3d-ai-mastery.pdf': '/learn/3d_cover_full.webp' };
export const giftCover = (file) => GIFT_COVERS[file] || '';
/** 25/11 (Nico): his own look at the members' page before anyone is inside. A signed link like a member's, for this
    address only, made by GET /api/club/preview with the admin key; it shows the page open, with the founders' gift. */
export const PREVIEW_EMAIL = 'preview@omnyalab.com';
/**
 * What /the-3d-future/inside shows to this member (GET /api/club/inside). state: 'none' (no such member), 'ended' (left),
 * 'waiting' (reserved, the first payment has not gone through yet: the page opens on Saturday), 'open'. The file links
 * are good for one day: the page makes new ones at every visit.
 */
export async function insideData(email) {
  // since: the day the membership starts (a reservation starts with the doors, Sat 28/11 9:00 Rome), for the profile card
  // 27/11: everyone's own progress in the course and profile (api/_lib/club-me.js); Nico's preview has every step open
  const mine = async (e) => { const [progress, profile] = await Promise.all([getProgress(e).catch(() => ({ d: [], t: {} })), getProfile(e).catch(() => ({}))]); return { progress, profile }; };
  if (cleanEmail(email) === PREVIEW_EMAIL) return openData({ name: 'Nico', fullName: 'Nico', email: PREVIEW_EMAIL, portal: PORTAL_URL, since: new Date(EARLY).toISOString(), ...(await feedFlags(PREVIEW_EMAIL)), ...(await mine(PREVIEW_EMAIL)), allOpen: true }, true);
  let m = null; try { m = JSON.parse((await kv('HGET', K.members, cleanEmail(email))) || 'null'); } catch {}
  if (!m) return { state: 'none' };
  const at = Date.parse(m.at || '') || 0;
  const me = await mine(cleanEmail(email));
  const base = { name: me.profile.name || m.name, fullName: m.name || '', email: m.email, portal: PORTAL_URL, since: new Date(m.reserved ? Math.max(EARLY, at) : at || Date.now()).toISOString(), ...(await feedFlags(cleanEmail(email))), ...me };
  if (m.status === 'canceled') return { ...base, state: 'ended' };
  if (m.unpaid) return { ...base, state: 'unpaid', payUrl: m.payUrl || PORTAL_URL }; // 28/11: the payment failed, the page is paused until it goes through
  const founder = m.reserved && Number(m.rank) > 0 && Number(m.rank) <= CHEAP_SEATS ? Number(m.rank) : 0;
  // 25/11: the course shows, locked; 26/11: a founder sees the gift waiting for them (no files until the card is charged)
  // 28/11 9:00 (Nico: «non addebita ora, ho già gente che scrive»): Stripe charges the reservations about an hour after the
  // doors open, so from 9:00 a reservation is in right away; the welcome email still leaves with the charge
  if (m.reserved && !m.welcomed && Date.now() < EARLY) return { ...base, state: 'waiting', opens: new Date(EARLY).toISOString(), lessons: LESSONS.map((l) => ({ ...l, src: '' })), /* no stream before the doors open */ counts: { guides: CLUB_GUIDES.length, vault: CLUB_VAULT.length }, founder: !!founder, giftNames: founder ? FOUNDERS_GIFTS.map((g) => g.name) : [], giftList: founder ? FOUNDERS_GIFTS.map((g) => ({ name: g.name, cover: giftCover(g.file) })) : [] };
  return { ...openData(base, !!founder), founder: !!founder }; // 26/11 (Nico): yes or no, never the number
}
function openData(base, gift) {
  return {
    ...base, state: 'open',
    lessons: LESSONS,
    courses: courses(!!base.allOpen),
    kit: KIT,
    skill: fileLink(CLUB_COURSE_SKILL, DAY),
    house: fileLink({ name: 'The House Builder skill', file: HOUSE_SKILL_FILE, kind: 'zip' }, DAY),
    vault: CLUB_VAULT.map((b) => ({ t: b.t, type: b.type, img: b.img, files: b.files.map((f) => fileLink(f, DAY)) })),
    guides: CLUB_GUIDES.map((f) => fileLink(f, DAY)),
    gifts: gift ? FOUNDERS_GIFTS.map((g) => ({ ...fileLink(g, DAY), cover: giftCover(g.file) })) : [],
  };
}
/** 26/11: posted = the «First build» badge (one post in the feed), remind = Friday's course email is on (on unless turned off). Two
    commands; if the store does not answer the page still opens. */
async function feedFlags(email) {
  try { return { posted: Number(await kv('SISMEMBER', K.posters, email)) === 1, remind: Number(await kv('SISMEMBER', K.notifyOff, email)) !== 1 }; }
  catch { return {}; }
}
/** «Send me your build» from the inside page: Nico gets it by email and in a Redis list (GET /api/club/admin). */
export async function noteBuild(email, link, note) {
  let m = null; try { m = JSON.parse((await kv('HGET', K.members, email)) || 'null'); } catch {}
  const row = { at: new Date().toISOString(), email, name: m?.name || '', link, note };
  await kv('RPUSH', K.builds, JSON.stringify(row));
  await sendMail({ to: host.email, replyTo: email, subject: `[club] build from ${row.name || email}`, text: `${row.name} <${email}> sent a build:\n${link}\n\n${note || '(no note)'}\n\nReply to this email to answer them.` });
  return row;
}
/** «Lost your link?»: the link goes again to the member's email, never on the page. */
export async function sendInsideLink(email) {
  let m = null; try { m = JSON.parse((await kv('HGET', K.members, email)) || 'null'); } catch {}
  if (!m || m.status === 'canceled') return false;
  const text = `Here's your link to THE 3D FUTURE, ${m.name}. It's yours, keep it:\n${insideUrl(email)}\n\nOmnya Lab · Client Care`; // 6/12 N2: service mails signed by the team, not Nico
  await sendMail({ to: `${m.name} <${email}>`, replyTo: host.email, subject: 'your link to THE 3D FUTURE', text });
  return true;
}

// ---- rate limit: the INCR + EXPIRE of the other routes (api/contract.js), per address ----
export const ipOf = (req) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
/** true when this address has asked `action` more than max times in the last `secs` seconds */
export async function limited(req, action, max, secs) {
  try {
    const key = `omnya:club:rl:${action}:${ipOf(req)}`;
    const n = Number(await kv('INCR', key));
    if (n === 1) await kv('EXPIRE', key, secs);
    return n > max;
  } catch (e) {
    console.error('[club] rate', e.message);
    return false; // the store is down: better a few more tries than nobody getting in
  }
}

// ---- seats: the subscriptions of round 1, from Stripe, kept 60 s: one of the four prices, created from Sat 28/11/2026
// 09:00 Rome (EARLY), active, trialing or past_due (20/11, Nico) ----
let memo = null;
export async function seats(stripe) {
  if (memo && Date.now() - memo.at < 60_000) return memo.taken;
  try {
    const c = JSON.parse((await kv('GET', K.seats)) || 'null');
    if (c && Date.now() - c.at < 60_000) return (memo = c).taken;
  } catch {}
  let taken;
  try {
    if (!stripe) throw Object.assign(new Error('not configured'), { code: 'not_configured' });
    const subs = new Set(); // by id: a subscription with two of the prices is one seat
    for (const price of new Set(priceIds())) {
      // status 'all' and the filter here: active, trialing and past_due are the three that hold a seat
      for await (const s of stripe.subscriptions.list({ price, status: 'all', limit: 100, created: { gte: Math.floor(RESERVE_FROM / 1000) } })) {
        if (LIVE.has(s.status)) subs.add(s.id);
      }
    }
    taken = subs.size;
  } catch (e) {
    // 20/11: the site's Stripe key may not read subscriptions (restricted key): then the seats are the members of this
    // round the webhook wrote in Redis (clubJoined), minus the ones who left (clubLeft). Still a real count, never a typed one
    console.error('[club] seats from Stripe failed, counting the members in Redis:', e.message);
    taken = await seatsFromMembers();
  }
  memo = { taken, at: Date.now() };
  await kv('SET', K.seats, JSON.stringify(memo), 'EX', 60).catch(() => {});
  return memo.taken;
}
const forgetSeats = () => { memo = null; return kv('DEL', K.seats).catch(() => {}); };

/** The members of this round written by the webhook, without the ones who left: the seat count when Stripe can't be read. */
async function seatsFromMembers() {
  const all = (await kv('HGETALL', K.members)) || [];
  let n = 0;
  for (let i = 1; i < all.length; i += 2) {
    try {
      const m = JSON.parse(all[i]);
      if ((m.round || ROUND) === ROUND && m.status !== 'canceled' && Date.parse(m.at) >= RESERVE_FROM) n++;
    } catch {}
  }
  return n;
}

// ---- who is a guide buyer ----
/** A paid one-time Checkout Session of ours with at least one guide in it (line item descriptions are the product names). */
const guideSession = (s) =>
  s && s.mode === 'payment' && s.payment_status === 'paid' && (s.amount_total || 0) > 0 && !s.metadata?.club && !s.metadata?.buy && !s.metadata?.auction &&
  (s.line_items?.data || []).some((it) => isGuideProduct(it.price?.product?.name || it.description || ''));

/** The email on the receipt index, or '' */
export async function receiptEmail(receipt) {
  return receipt ? (await kv('HGET', K.receipts, receipt)) || '' : '';
}

/** Is this email a guide buyer? The index first, then Stripe itself (the email as typed and in small letters: Stripe
    keeps it as the buyer wrote it). */
export async function isBuyerEmail(stripe, email) {
  if (!email) return false;
  if (Number(await kv('SISMEMBER', K.buyers, cleanEmail(email))) === 1) return true;
  if (!stripe) throw Object.assign(new Error('not configured'), { code: 'not_configured' });
  for (const e of new Set([email, email.toLowerCase()])) {
    const page = await stripe.checkout.sessions.list({ customer_details: { email: e }, status: 'complete', limit: 30, expand: ['data.line_items'] });
    if (page.data.some(guideSession)) {
      await kv('SADD', K.buyers, cleanEmail(email)).catch(() => {});
      return true;
    }
  }
  return false;
}

/** Is this email on the club waitlist? The set first; the first time, the old opt-in rows are read into the set. */
export async function isWaitlisted(email) {
  if (!email) return false;
  if (Number(await kv('SISMEMBER', K.waitlist, email)) === 1) return true;
  if (!(await kv('GET', K.waitFilled))) {
    await fillWaitlist();
    return Number(await kv('SISMEMBER', K.waitlist, email)) === 1;
  }
  return false;
}

/** Reads every 'waitlist-3d-future' row of the opt-in list (api/optin.js, omnya:optin) into the set. Safe to run again. */
export async function fillWaitlist() {
  let n = 0;
  for (let i = 0; ; i += 500) {
    const rows = await kv('LRANGE', 'omnya:optin', i, i + 499);
    if (!rows || !rows.length) break;
    const emails = rows.map((r) => { try { const o = JSON.parse(r); return o.free === 'waitlist-3d-future' ? String(o.email || '').toLowerCase() : ''; } catch { return ''; } }).filter(Boolean);
    if (emails.length) n += Number(await kv('SADD', K.waitlist, ...emails));
    if (rows.length < 500) break;
  }
  await kv('SET', K.waitFilled, String(Date.now()));
  return n;
}

/** The webhook, after a guide is paid: the email into the buyers, and the receipt number when Stripe has it already. */
export async function noteBuyer(stripe, session, productNames) {
  if (!productNames.some(isGuideProduct) || (session.amount_total || 0) <= 0) return;
  const email = cleanEmail(session.customer_details?.email);
  if (!email) return;
  await kv('SADD', K.buyers, email);
  const pi = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  if (!pi || !stripe) return;
  const intent = await stripe.paymentIntents.retrieve(pi, { expand: ['latest_charge'] });
  const receipt = cleanReceipt(intent.latest_charge?.receipt_number);
  if (receipt) await kv('HSET', K.receipts, receipt, email);
  else await kv('SET', K.pi(pi), email, 'EX', 7 * DAY); // the number comes with the receipt email: charge.updated
}

/** The webhook, charge.updated / charge.succeeded: a receipt number that came after the checkout. */
export async function noteReceipt(charge) {
  const receipt = cleanReceipt(charge?.receipt_number);
  const pi = typeof charge?.payment_intent === 'string' ? charge.payment_intent : charge?.payment_intent?.id;
  if (!receipt || !pi) return;
  const email = await kv('GET', K.pi(pi));
  if (email) { await kv('HSET', K.receipts, receipt, email); await kv('DEL', K.pi(pi)); }
}

/**
 * The admin backfill: the checkout sessions already paid, one page of 100 after another, until about 40 s have gone.
 * Returns where to start next time (after), so a loop can call it until done. The upsell charges (one tap on the
 * thanks page, api/upsell.js, no checkout session) are read on the first call only.
 */
export async function backfill(stripe, after = '') {
  const t0 = Date.now();
  let sessions = 0, buyers = 0, receipts = 0, next = after || '';
  if (!next) {
    for await (const ch of stripe.charges.search({ query: "metadata['from']:'thanks-upsell' AND status:'succeeded'", limit: 100 })) {
      const email = cleanEmail(ch.billing_details?.email || ch.receipt_email), receipt = cleanReceipt(ch.receipt_number);
      if (!email || ch.refunded) continue;
      buyers += Number(await kv('SADD', K.buyers, email));
      if (receipt) { await kv('HSET', K.receipts, receipt, email); receipts++; }
    }
  }
  for (;;) {
    const page = await stripe.checkout.sessions.list({ status: 'complete', limit: 100, expand: ['data.line_items', 'data.payment_intent.latest_charge'], ...(next ? { starting_after: next } : {}) });
    for (const s of page.data) {
      sessions++;
      const ch = s.payment_intent?.latest_charge;
      if (!guideSession(s) || ch?.refunded) continue;
      const email = cleanEmail(s.customer_details?.email);
      if (!email) continue;
      buyers += Number(await kv('SADD', K.buyers, email));
      const receipt = cleanReceipt(ch?.receipt_number);
      if (receipt) { await kv('HSET', K.receipts, receipt, email); receipts++; }
    }
    next = page.data.length ? page.data[page.data.length - 1].id : next;
    if (!page.has_more) return { done: true, sessions, buyers, receipts };
    if (Date.now() - t0 > 40_000) return { done: false, next, sessions, buyers, receipts };
  }
}

// ---- joining and leaving (the webhook) ----
const SKILL_TTL = 5 * 365 * DAY; // the skill is a bonus they keep: a link good for five years
const WITHDRAW = 'omnyalab.com/withdraw';

/** W1, the welcome email: the text approved by Nico on 20/11, word for word, with the withdrawal line added. While the
    customer portal link (CLUB_PORTAL_URL) is not there, the cancel line says to reply (the reply goes to info@). */
export const CANCEL_REPLY = 'Reply to this email to cancel.';
export function welcomeText({ name, inside, skill, portal, founder }) {
  const cancel = portal ? `If you ever want to cancel, it's one tap here: ${portal}` : CANCEL_REPLY;
  // 23/11: the first 100 of the founders' round also get the founders' gift, theirs to keep. 26/11 (Nico: «i regali si
  // sbloccano solo da dentro la pagina quando uno è founder»): no gift links in the email any more (a link in an email can
  // be forwarded to anyone), only the line that says where they are: the members' page shows them to the founder alone
  const gift = founder ? `\n\nAnd because you saved your seat before the doors opened, you're one of our founders, so your founders' gift is already waiting inside your club page, only for you: our three playbooks and the full 3D AI Mastery course, yours to keep.` : '';
  // 25/11 (Nico: «tutto nel sito»): the club is our own page, the link below is the member's own (no Skool).
  // 28/11 (Nico: «che cazzo c'entra» the House Builder skill): no skill link any more, the text rewritten alla Hormozi
  return `You're in, ${name}, and from today you're not just watching our reels, you're building them with us.\n\nThis is your own link to the club and it works like a key, so keep it and don't share it: your courses, the Vault with the files of every build, the Full guides and the Feed are all behind it, and if you open it on your phone and add it to your Home Screen, the club is one tap away like an app:\n${inside}${gift}\n\nStart with the first course, 11 short steps where you see every click and build your own tower, the kind where buyers choose their floor, and when it's live send it to me from the club page, because I look at every first build myself.\n\n${cancel}\n\nTo withdraw within 14 days: ${WITHDRAW}\n\nNico`;
}
/** R1 (25/11), the reservation email: the card is saved, nothing is charged until the doors open on Saturday 28/11 at
    9:00 Rome; the first 100 who reserve get the founders' gift, unlocked inside their club page once the card is charged. */
export function reservedText({ name, rank, portal }) {
  const gift = rank && rank <= CHEAP_SEATS
    ? `You're one of the first 100 who reserved, so the founders' gift is yours: our three playbooks and the full 3D AI Mastery course, yours to keep. It unlocks on Saturday inside your club page, only for you, and your welcome email brings you the link to it, together with your House Builder skill.`
    : `The 100 founders' gifts were all taken before you reserved, but your €9 price is yours, locked for as long as you stay. On Saturday your welcome email brings your link to the club and your House Builder skill.`;
  const cancel = portal ? `If you change your mind before Saturday, cancel here and you pay nothing: ${portal}` : `If you change your mind before Saturday, reply to this email and you pay nothing.`;
  return `Your seat is reserved, ${name}.\n\nNothing was charged today. On Saturday 28 November at 9:00 (Rome) the doors of THE 3D FUTURE open, your first month starts and your card is charged €9, the founders' price that stays locked for as long as you stay.\n\n${gift}\n\n${cancel}\n\nTo withdraw within 14 days: ${WITHDRAW}\n\nNico`;
}
const noteHtml = (text) => `<!doctype html><html><body><div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222">\n${text.split('\n\n').map((x) => `<p>${x.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1">$1</a>').replace(WITHDRAW, `<a href="https://www.${WITHDRAW}">${WITHDRAW}</a>`).replace(/\n/g, '<br>')}</p>`).join('\n')}\n</div></body></html>`;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The same words as a plain note (no design, links written out), like the free blueprint email. */
export function welcomeHtml(v) {
  const link = (u) => `<a href="${esc(u)}">${esc(u)}</a>`;
  const p = welcomeText({ name: esc(v.name), inside: link(v.inside), skill: link(v.skill), portal: v.portal ? link(v.portal) : '', founder: Number(v.founder) || 0 })
    .replace(WITHDRAW, `<a href="https://www.${WITHDRAW}">${WITHDRAW}</a>`)
    .split('\n\n').map((x) => `<p>${x.replace(/\n/g, '<br>')}</p>`).join('\n');
  return `<!doctype html><html><body><div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222">\n${p}\n</div></body></html>`;
}

/** SET NX: true only the first time this (what, id) is seen, so a retry of the webhook does nothing twice. */
const first = async (what, id) => (await kv('SET', K.once(what, id), '1', 'NX', 'EX', 30 * DAY)) === 'OK';

/** checkout.session.completed with metadata.club: the member, the Skool list for Nico, the welcome email. Throws to
    make Stripe retry (missing links, mail down): every step is safe to run again. */
export async function clubJoined(stripe, session) {
  const md = session.metadata || {};
  const email = cleanEmail(session.customer_details?.email || session.customer_email);
  const name = firstName(md.name || session.customer_details?.name);
  const portal = PORTAL_URL;
  if (!email) throw new Error('club: no email on the session');
  const member = {
    email, name, ig: md.ig || '', v: md.v || '', buyer: md.buyer === 'yes', plan: md.plan || '', price: Number(md.price) || null, round: md.round || ROUND,
    customer: typeof session.customer === 'string' ? session.customer : session.customer?.id || '',
    subscription: typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || '',
    session: session.id, at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(), status: 'active',
    reserved: md.reserve === '1',
  };
  await kv('HSET', K.members, email, JSON.stringify(member));
  if (member.customer) await kv('HSET', K.byCustomer, member.customer, email);
  if (md.proof && !(await kv('HGET', K.proofs, md.proof))) await kv('HSET', K.proofs, md.proof, email);
  if (await first('todo', session.id)) await kv('RPUSH', K.todo, JSON.stringify({ at: member.at, email, name, ig: member.ig, plan: member.plan, price: member.price, ...(member.reserved ? { reserved: true } : {}) }));
  await forgetSeats();
  // 25/11: a reservation gets R1 now (its place among the reservations decides the founders' gift); W1 with Skool, the
  // skill and the gift leaves when Stripe charges the card on Saturday (clubCharged)
  if (member.reserved) {
    let rank = Number(await kv('HGET', K.rank, session.id)) || 0;
    if (!rank) { rank = Number(await kv('INCR', K.reserved)); await kv('HSET', K.rank, session.id, String(rank)); }
    await kv('HSET', K.members, email, JSON.stringify({ ...member, rank })).catch(() => {});
    if (!(await first('r1', session.id))) return member;
    const text = reservedText({ name, rank, portal });
    try {
      await sendMail({ to: `${name} <${email}>`, bcc: host.email, replyTo: host.email, subject: 'your seat is reserved', text, html: noteHtml(text) });
    } catch (e) { await kv('DEL', K.once('r1', session.id)).catch(() => {}); throw e; }
    return member;
  }
  // 25/11: no Skool, the club is /the-3d-future/inside with the member's own link (without the key to sign it Stripe retries)
  if (!memberToken(email)) throw new Error('club: no key to sign the member link');
  if (!(await first('w1', session.id))) return member;
  // 25/11: who joins after the opening (no reservation) gets no founders' gift: the gift is only for the first 100 reservations
  const v = { name, inside: insideUrl(email), portal, founder: 0, skill: `https://www.omnyalab.com${signedHref(HOUSE_SKILL_FILE, SKILL_TTL)}` };
  try {
    await sendMail({ to: `${name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "you're in", text: welcomeText(v), html: welcomeHtml(v) });
  } catch (e) {
    await kv('DEL', K.once('w1', session.id)).catch(() => {});
    throw e;
  }
  return member;
}

/** 25/11, charge.succeeded: the Saturday charge of a reservation (€9 or €90, a customer we wrote at the reservation): the
    welcome email W1 with the club link and the skill (26/11: the founders' gift opens inside the club page, not in the email). Throws to make Stripe
    retry (missing Skool link, mail down); safe to repeat. */
export async function clubCharged(stripe, charge) {
  if (!charge || charge.status !== 'succeeded' || !(charge.amount > 0)) return null;
  // 27/11: with Adaptive Pricing (26/11, «paga in qualsiasi valuta») the Saturday charge can be in dollars, pounds…: in euro it
  // must be the €9 / €90 of the club; in another currency it must be the invoice of a subscription (the club's, checked below
  // through the member: a reserved, not yet welcomed member of this Stripe customer)
  if (charge.currency === 'eur' ? ![900, 9000].includes(charge.amount) : !charge.invoice) return null;
  const cus = typeof charge.customer === 'string' ? charge.customer : charge.customer?.id;
  const email = cus ? await kv('HGET', K.byCustomer, cus) : null;
  if (!email) return null;
  let m = null; try { m = JSON.parse((await kv('HGET', K.members, email)) || 'null'); } catch {}
  if (m && m.unpaid) { const was = m; const { unpaid, payUrl, payStatus, ...rest } = m; m = rest; await kv('HSET', K.members, email, JSON.stringify(m)); await sendBackIn(email, was); } // 28/11: a payment that goes through opens the page again, with the «you're back in» email
  if (!m || !m.reserved || m.welcomed) return null;
  const portal = PORTAL_URL;
  if (!memberToken(email)) throw new Error('club: no key to sign the member link');
  if (!(await first('w1', `r:${m.session}`))) return m;
  const rank = Number(m.rank) || Number(await kv('HGET', K.rank, m.session)) || 0;
  const founder = rank && rank <= CHEAP_SEATS ? rank : 0; // 26/11: the gift is in the club page (insideData), the email only says so
  const v = { name: m.name, inside: insideUrl(email), portal, founder, skill: `https://www.omnyalab.com${signedHref(HOUSE_SKILL_FILE, SKILL_TTL)}` };
  try {
    await sendMail({ to: `${m.name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "you're in", text: welcomeText(v), html: welcomeHtml(v) });
  } catch (e) { await kv('DEL', K.once('w1', `r:${m.session}`)).catch(() => {}); throw e; }
  await kv('HSET', K.members, email, JSON.stringify({ ...m, welcomed: new Date().toISOString(), ...(founder ? { gift: rank } : {}) })).catch(() => {});
  return m;
}

/** customer.subscription.deleted of a club subscription (our metadata, or one of the four prices): the member goes on
    the list to take off Skool. */
export async function clubLeft(stripe, sub) {
  const ours = sub?.metadata?.club === CLUB || (sub?.items?.data || []).some((it) => priceIds().includes(it.price?.id));
  if (!ours || !(await first('left', sub.id))) return;
  let email = '';
  try { email = cleanEmail((await stripe.customers.retrieve(sub.customer))?.email); } catch {}
  let member = null;
  if (email) try { member = JSON.parse((await kv('HGET', K.members, email)) || 'null'); } catch {}
  if (!member) {
    // the customer has no email any more: the member with this subscription
    const all = await kv('HGETALL', K.members);
    for (let i = 1; i < all.length; i += 2) { try { const m = JSON.parse(all[i]); if (m.subscription === sub.id) { member = m; email = m.email; break; } } catch {} }
  }
  const at = new Date().toISOString();
  if (member) await kv('HSET', K.members, email, JSON.stringify({ ...member, status: 'canceled', left: at }));
  await kv('RPUSH', K.remove, JSON.stringify({ at, email, name: member?.name || '', ig: member?.ig || sub.metadata?.ig || '', subscription: sub.id }));
  await forgetSeats();
}

/** The withdrawals and the two Skool lists, newest last, for Nico (GET /api/club/admin). */
export async function lists() {
  const parse = (rows) => (rows || []).map((r) => { try { return JSON.parse(r); } catch { return null; } }).filter(Boolean);
  const all = await kv('HGETALL', K.members);
  const members = [];
  for (let i = 1; i < all.length; i += 2) { try { members.push(JSON.parse(all[i])); } catch {} }
  return {
    members,
    skoolTodo: parse(await kv('LRANGE', K.todo, 0, -1)),
    skoolRemove: parse(await kv('LRANGE', K.remove, 0, -1)),
    withdrawals: parse(await kv('LRANGE', K.withdrawals, 0, -1)),
    builds: parse(await kv('LRANGE', K.builds, 0, -1)),
    counts: { buyers: Number(await kv('SCARD', K.buyers)), receipts: Number(await kv('HLEN', K.receipts)), waitlist: Number(await kv('SCARD', K.waitlist)) },
  };
}

// ---- 28/11 (Nico: «l'accesso si fa ora»): log in with a 6-digit code sent to the member's email, then a 1-year cookie
// remembers that phone or computer (a cookie the server sets, so Safari does not drop it after 7 days like localStorage).
// The member links ?m= of the welcome email keep working and set the same cookie.
export const SESSION_COOKIE = 't3f_s';
export const SESSION_DAYS = 365;
const CODE_TTL = 600, CODE_TRIES = 5;
const codeKey = (email) => `omnya:club:code:${email}`;
const codeHash = (email, code) => createHmac('sha256', String(tokenKey() || '')).update(`code|${email}|${code}`).digest('base64url');
// 28/11 (Nico: «falla arrivare anche alla mia gmail, così vedo se va tutto»): Nico's own addresses that log in to his preview
// page with a code, kept in Redis because the repo is public (GET /api/club/tester?key=IG_ADMIN_KEY&email=…[&off=1])
const TESTERS = 'omnya:club:testers';
export const isTester = async (email) => Number(await kv('SISMEMBER', TESTERS, email).catch(() => 0)) === 1;
export const setTester = (email, on = true) => kv(on ? 'SADD' : 'SREM', TESTERS, email);
/** Sends the code to a member (or, for the preview address, to Nico's own box; a tester gets it at their own address).
    False when the email is not in the club. */
/** 12/12 (Nico: «solo a quelli che mancavano»): the login code only goes to members from before Skool who are still in. The
    Stripe subscription must be active (or trialing), not unpaid and not cancelled, «at the end of the period»
    included. A member without a subscription, or Stripe not answering, works as before (a real member is never locked out). */
const CODE_OK = ['active', 'trialing']; // 12/12: a failed payment (past_due, «Scaduto» on Stripe) is not in either
export async function codeAllowed(m, stripe) {
  if (!m || m.status === 'canceled') return { ok: false, why: 'none' };
  if (!m.subscription || !stripe) return { ok: true, why: m.subscription ? 'no_stripe' : 'no_sub' };
  let sub = null;
  try { sub = await stripe.subscriptions.retrieve(m.subscription); } catch (e) { console.error('[club] code sub', e.message); return { ok: true, why: 'stripe_error' }; }
  if (!CODE_OK.includes(sub.status)) return { ok: false, why: sub.status };
  if (sub.cancel_at_period_end || sub.cancel_at) return { ok: false, why: 'cancelling' };
  return { ok: true, why: sub.status };
}
export async function sendLoginCode(email, stripe = null) {
  let name = '', to = email;
  if (email === PREVIEW_EMAIL) { name = 'Nico'; to = host.email; }
  else if (await isTester(email)) name = 'Nico';
  else {
    let m = null; try { m = JSON.parse((await kv('HGET', K.members, email)) || 'null'); } catch {}
    if (!(await codeAllowed(m, stripe)).ok) return false;
    name = firstName(m.name);
  }
  if (!tokenKey()) throw new Error('club: no key for the login code');
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  await kv('SET', codeKey(email), codeHash(email, code), 'EX', CODE_TTL);
  await kv('DEL', `${codeKey(email)}:n`);
  const text = `Hey ${name}, your code for THE 3D FUTURE is ${code}\n\nType it on the page and you're in, it works for the next 10 minutes, and after that this phone or computer remembers you, so next time you go straight in.\n\nIf you didn't ask for it, just ignore this email.\n\nOmnya Lab · Client Care`;
  await sendMail({ to: `${name} <${to}>`, replyTo: host.email, subject: `${code} is your code for THE 3D FUTURE`, text });
  return true;
}
/** The member link (?m=) when the code is right, null otherwise; five wrong tries burn the code. */
export async function checkLoginCode(email, code) {
  const c = String(code || '').replace(/\D/g, '');
  if (c.length !== 6) return null;
  const want = await kv('GET', codeKey(email));
  if (!want) return null;
  const n = Number(await kv('INCR', `${codeKey(email)}:n`));
  if (n === 1) await kv('EXPIRE', `${codeKey(email)}:n`, CODE_TTL);
  if (n > CODE_TRIES) { await kv('DEL', codeKey(email)); return null; }
  const got = codeHash(email, c);
  if (got.length !== String(want).length || !timingSafeEqual(Buffer.from(got), Buffer.from(String(want)))) return null;
  await kv('DEL', codeKey(email));
  await kv('DEL', `${codeKey(email)}:n`);
  return memberToken(email !== PREVIEW_EMAIL && (await isTester(email)) ? PREVIEW_EMAIL : email); // a tester opens Nico's preview page
}
/** Set-Cookie of the remembered device: the member link itself, HttpOnly, one year */
export const sessionCookie = (m) => `${SESSION_COOKIE}=${encodeURIComponent(m)}; Path=/; Max-Age=${SESSION_DAYS * 86400}; Secure; HttpOnly; SameSite=Lax`;
export const sessionOf = (req) => { const c = (req.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith(`${SESSION_COOKIE}=`)); return c ? decodeURIComponent(c.slice(SESSION_COOKIE.length + 1)) : ''; };

/** 28/11 9:05 (Nico: «mandala tu a mano»): the welcome email W1 to every reservation not welcomed yet, without waiting for
    Stripe's charge (about an hour after the doors open). Same once key as clubCharged, so the charge never sends it again. */
export async function welcomeReserved({ dry = false } = {}) {
  const all = (await kv('HGETALL', K.members)) || [];
  const out = { todo: 0, sent: 0, skipped: 0, errors: 0 };
  for (let i = 0; i < all.length; i += 2) {
    const email = all[i]; let m = null; try { m = JSON.parse(all[i + 1]); } catch {}
    if (!m || !m.reserved || m.welcomed || m.status === 'canceled') continue;
    out.todo++;
    if (dry) continue;
    if (!(await first('w1', `r:${m.session}`))) { out.skipped++; continue; }
    const rank = Number(m.rank) || Number(await kv('HGET', K.rank, m.session)) || 0;
    const founder = rank && rank <= CHEAP_SEATS ? rank : 0;
    const v = { name: m.name, inside: insideUrl(email), portal: PORTAL_URL, founder, skill: '' };
    try {
      await sendMail({ to: `${m.name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "you're in", text: welcomeText(v), html: welcomeHtml(v) });
    } catch (e) { console.error('[club] welcome now', e.message); await kv('DEL', K.once('w1', `r:${m.session}`)).catch(() => {}); out.errors++; continue; }
    await kv('HSET', K.members, email, JSON.stringify({ ...m, welcomed: new Date().toISOString(), ...(founder ? { gift: rank } : {}) })).catch(() => {});
    out.sent++;
  }
  return out;
}

// ---- 28/11 10:05 (Nico: «tanti pagamenti non vanno: blocca l'accesso subito, anche se sono dentro, e mandagli una mail») ----
// A member whose Stripe subscription is past_due/unpaid/incomplete is paused (m.unpaid): the club page shows only how to pay,
// one email with the link to pay; the next successful charge (clubCharged, or this check) opens the page again.
const UNPAID = ['past_due', 'unpaid', 'incomplete', 'incomplete_expired'];
export function pendingText({ name, link }) {
  return `Hey ${name}, your payment for THE 3D FUTURE hasn't gone through yet, so your club page is paused for now, and everything is still there waiting for you: your course, the Vault and your place in the Feed.\n\nSometimes the bank just wants you to confirm it: open this link, confirm the payment or pay with any card you like, and your page opens again straight away:\n${link}\n\nIf you think it's a mistake, just reply to this email and we'll look at it straight away.\n\nOmnya Lab · Accounts`;
}
export function unpaidText({ name, link, invoice }) {
  const how = invoice
    ? `It takes a minute to fix: open this link, pay with any card you like, and your page opens again straight away:\n${link}`
    : `It takes a minute to fix: open this link, log in with this email, put in a card that works, and your page opens again as soon as the payment goes through:\n${link}`;
  return `Hey ${name}, your payment for THE 3D FUTURE didn't go through, so your club page is paused for now, and everything is still there waiting for you: your course, the Vault and your place in the Feed.\n\n${how}\n\nIf you think it's a mistake, just reply to this email and we'll look at it straight away.\n\nOmnya Lab · Accounts`;
}
/** Checks every reservation/member against Stripe. dry: only counts. Returns first names only. */
export async function checkPayments(stripe, { dry = false } = {}) {
  if (!stripe) throw new Error('club: no Stripe key');
  const all = (await kv('HGETALL', K.members)) || [];
  const out = { checked: 0, paid: 0, blocked: [], pending: [], reopened: [], mailed: 0, errors: 0 };
  const since = Math.floor(EARLY / 1000) - 3600;
  for (let i = 0; i < all.length; i += 2) {
    const email = all[i]; let m = null; try { m = JSON.parse(all[i + 1]); } catch {}
    if (!m || !m.subscription || m.status === 'canceled') continue;
    out.checked++;
    let sub = null; try { sub = await stripe.subscriptions.retrieve(m.subscription); } catch (e) { console.error('[club] paycheck sub', e.message); out.errors++; continue; }
    const first1 = String(m.name || '').split(/\s+/)[0];
    if (UNPAID.includes(sub.status)) {
      let payUrl = '', invoice = false;
      try { const inv = sub.latest_invoice ? await stripe.invoices.retrieve(typeof sub.latest_invoice === 'string' ? sub.latest_invoice : sub.latest_invoice.id) : null; if (inv?.hosted_invoice_url && inv.status === 'open') { payUrl = inv.hosted_invoice_url; invoice = true; } } catch (e) { console.error('[club] paycheck invoice', e.message); }
      if (m.unpaid) { // 28/11: already paused; the page button goes straight to the invoice once the key can read it (no second email)
        out.blocked.push(first1);
        if (invoice && m.payUrl !== payUrl && !dry) { await kv('HSET', K.members, email, JSON.stringify({ ...m, payUrl })); out.linked = (out.linked || 0) + 1; }
        continue;
      }
      if (!payUrl) payUrl = PORTAL_URL;
      out.blocked.push(first1);
      if (dry) continue;
      await kv('HSET', K.members, email, JSON.stringify({ ...m, unpaid: new Date().toISOString(), payUrl, payStatus: sub.status }));
      if (await first('unpaid', `${m.subscription}:${sub.latest_invoice?.id || sub.latest_invoice || ''}`)) {
        try {
          await sendMail({ to: `${m.name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "your payment didn't go through", text: unpaidText({ name: firstName(m.name), link: payUrl, invoice }) });
          out.mailed++;
        } catch (e) { console.error('[club] paycheck mail', e.message); out.errors++; }
      }
      continue;
    }
    if (sub.status === 'active' || sub.status === 'trialing') {
      let paid = false;
      try { const ch = await stripe.charges.list({ customer: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id, created: { gte: since }, limit: 10 }); paid = ch.data.some((c) => c.status === 'succeeded' && c.amount > 0); } catch (e) { console.error('[club] paycheck charges', e.message); }
      if (paid) out.paid++;
      if (m.unpaid && paid) {
        out.reopened.push(first1);
        if (!dry) { const { unpaid, payUrl, payStatus, ...rest } = m; await kv('HSET', K.members, email, JSON.stringify(rest)); if (await sendBackIn(email, m)) out.mailed++; }
      }
      if (!paid) { // 28/11 10:30 (Nico: «ferma anche le persone in pending»): no payment yet → paused too, one email to pay or confirm
        let inv = null; try { inv = sub.latest_invoice ? await stripe.invoices.retrieve(typeof sub.latest_invoice === 'string' ? sub.latest_invoice : sub.latest_invoice.id, { expand: ['payment_intent'] }) : null; } catch (e) { console.error('[club] paycheck pending invoice', e.message); }
        if (inv && inv.status === 'paid') { out.paid++; continue; }
        const pi = inv && typeof inv.payment_intent === 'object' ? inv.payment_intent : null;
        out.pending = out.pending || [];
        out.pending.push({ name: first1, invoice: inv?.status || '?', payment: pi?.status || '?' });
        const payUrl = inv?.status === 'open' && inv.hosted_invoice_url ? inv.hosted_invoice_url : PORTAL_URL;
        if (dry) continue;
        if (!m.unpaid || m.payUrl !== payUrl) await kv('HSET', K.members, email, JSON.stringify({ ...m, unpaid: m.unpaid || new Date().toISOString(), payUrl, payStatus: `pending:${inv?.status || ''}:${pi?.status || ''}` }));
        if (!m.unpaid && (await first('unpaid', `${m.subscription}:${inv?.id || ''}`))) {
          try { await sendMail({ to: `${m.name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "your payment isn't through yet", text: pendingText({ name: firstName(m.name), link: payUrl }) }); out.mailed++; }
          catch (e) { console.error('[club] paycheck pending mail', e.message); out.errors++; }
        }
      }
    }
  }
  return out;
}

/** 28/11: true when the member's page is paused for a payment (m.unpaid): the club's other routes refuse them too */
export async function isPaused(email) {
  try { const m = JSON.parse((await kv('HGET', K.members, cleanEmail(email))) || 'null'); return !!(m && m.unpaid); } catch { return false; }
}

/** 28/11 (Nico: «appena il pagamento va, gli rigiri un'altra mail che può rientrare»): once per pause, when it opens again */
export function backInText({ name, link }) {
  return `Hey ${name}, your payment went through, so your club page is open again, with everything right where you left it: your course, the Vault and the Feed.\n\nHere's your link, the same as before:\n${link}\n\nPick up where you stopped, and when your tower is live send it from the club page: Nico looks at every first build himself.\n\nOmnya Lab · Client Care`;
}
export async function sendBackIn(email, m) {
  if (!(await first('backin', `${email}:${m.unpaid || ''}`))) return false;
  try { await sendMail({ to: `${m.name} <${email}>`, bcc: host.email, replyTo: host.email, subject: "you're back in", text: backInText({ name: firstName(m.name), link: insideUrl(email) }) }); return true; }
  catch (e) { console.error('[club] back in mail', e.message); await kv('DEL', K.once('backin', `${email}:${m.unpaid || ''}`)).catch(() => {}); return false; }
}
