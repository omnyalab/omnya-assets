// 27/11 (QA: the course films of THE 3D FUTURE were public): Vercel Routing Middleware in front of /club/course/v/ only.
// A piece of a film is served only with the cookie t3f_v that /api/club/inside gives to a member whose club is open
// (api/_lib/club.js, hlsCookie: exp.sig, HMAC with the same key as the member links). Everything else on the site never
// passes through here (matcher).
import { next } from '@vercel/functions';

export const config = { matcher: '/club/course/v/:path*' };

const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(msg));
}
async function tokenKey() {   // the same as tokenKey() in api/_lib/club.js
  if (process.env.CLUB_SECRET) return process.env.CLUB_SECRET;
  const base = process.env.STRIPE_WEBHOOK_SECRET || '';
  return base ? hex(await hmac(base, 'omnya-club-token')) : '';
}
export async function allowed(cookie, now = Date.now(), name = 't3f_v', tag = 'hls') {
  const m = new RegExp(`(?:^|;\\s*)${name}=(\\d{9,11})\\.([A-Za-z0-9_-]{22})(?:;|$)`).exec(cookie || '');
  if (!m || Number(m[1]) * 1000 < now) return false;
  const key = await tokenKey(); if (!key) return false;
  const want = b64url(await hmac(key, `${tag}|${m[1]}`)).slice(0, 22);
  let diff = 0; for (let i = 0; i < 22; i++) diff |= want.charCodeAt(i) ^ m[2].charCodeAt(i);
  return diff === 0;
}
// 3/12 (Nico: «tutti i membri la vedono loccata? 100%?»): the Stadium films (…/stNN/…) open for members at 9:00 Rome on
// Friday 4 December, like the page; before then only Nico's preview cookie t3f_vp (api/_lib/club.js, hlsPreviewCookie)
export const STADIUM_OPENS = Date.parse('2026-12-04T08:00:00Z');
export const stLocked = async (path, cookie, now = Date.now()) => /\/st\d{2}\//.test(path) && now < STADIUM_OPENS && !(await allowed(cookie, now, 't3f_vp', 'hlsp'));
export default async function middleware(request) {
  const cookie = request.headers.get('cookie');
  if (await stLocked(new URL(request.url).pathname, cookie)) return new Response('This step opens on Friday 4 December at 9:00 (Rome).', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  if (await allowed(cookie)) return next();
  return new Response('Open the course from your link to THE 3D FUTURE.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
