// GET  /api/telecomando?p=<project>              what the 3D reads every few seconds: status and prices, kept 2 s by the CDN
// GET  /api/telecomando?p=<project>&tutto=1      the remote: state, history, who you are   (Authorization: Bearer <key>)
// GET  /api/telecomando?p=demo                   a visitor's private copy                  (Authorization: Bearer <key of the QR>)
// POST /api/telecomando  { progetto, op, casa, base, s?, p?, forza? }  or  { progetto, op, annulla: <n> }
// POST /api/telecomando  { links: { cosa: 'lista' | 'crea' | 'spegni', progetto, nome, ruolo, id } }   the page of the links, master key only
import { telecomando, No } from './_lib/telecomando.js';
import { magazzino, Fermo } from './_lib/telecomando-magazzino.js';
import { progetti } from './_lib/telecomando-progetti.js';

const ipDi = (q) => (q.headers.get('x-forwarded-for') || '').split(',')[0].trim() || q.headers.get('x-real-ip') || 'local';
const chiaveDi = (q) => (/^Bearer (\S+)$/.exec(q.headers.get('authorization') || '') || [])[1];
const dai = (codice, corpo, h) => new Response(codice === 304 ? null : JSON.stringify(corpo), { status: codice, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...h } });

export function rotte(t) {
  const con = (f) => async (q) => {
    try { return await f(q, new URL(q.url)); } catch (e) {
      if (e instanceof No) return dai(e.codice, e.altro);
      if (e instanceof Fermo) { console.error('[telecomando] storage:', e.message); return dai(503, { no: 'fermo' }); }
      console.error('[telecomando]', e); return dai(500, { no: 'errore' });
    }
  };
  return {
    GET: con(async (q, u) => {
      const p = u.searchParams.get('p') || '';
      if (u.searchParams.get('tutto')) return dai(200, await t.pannello(p, chiaveDi(q), ipDi(q)));
      const s = p === 'demo' ? await t.stanza(chiaveDi(q)) : await t.vetrina(p);
      const h = p === 'demo' ? {} : { 'Cache-Control': 'public, max-age=0, s-maxage=2', ETag: `"${s.n}"` };
      return q.headers.get('if-none-match') === h.ETag && h.ETag ? dai(304, null, h) : dai(200, s, h);
    }),
    POST: con(async (q) => {
      if (Number(q.headers.get('content-length') || 0) > 2000) throw new No(413, { no: 'dati' });
      const testo = await q.text(); let r; try { r = testo.length < 2000 && JSON.parse(testo); } catch { /* below */ }
      if (!r || typeof r !== 'object') throw new No(400, { no: 'dati' });
      if (r.links && typeof r.links === 'object') return dai(200, await t.links(chiaveDi(q), ipDi(q), r.links));
      const { progetto, op, casa, base, s, p, forza, annulla, da } = r;
      return dai(200, await t.cambia(String(progetto || ''), chiaveDi(q), ipDi(q), { op, casa, base, s, p, forza, annulla, da }));
    }),
  };
}
let mio; const io = () => (mio ||= rotte(telecomando({ cmd: magazzino(), progetti, capo: (process.env.TELECOMANDO_CAPO || '').trim() })));
export const GET = (q) => io().GET(q);
export const POST = (q) => io().POST(q);
