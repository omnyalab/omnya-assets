// The two sheets: what is included in the choice on screen, and the message to send, already written from what they touched.
import { S, calc, suMisura, PA, $, diff, PROVA, HOSTING, OFFLINE } from './conti.js';
import { t, valuta } from './lingua.js';
import { prezzo } from './dentro.js';

const SI = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 10.500l3.800 3.800 7.200-8.300"/></svg>';
const X = (a) => `<button type="button" ${a} aria-label="Close"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>`;
const E = (ti, b, c = '') => `<section class="iq ${c}"><h3>${ti}</h3>${b}</section>`, ul = (a, c = '') => `<ul class="${c}">${a.map((x) => `<li>${c === 'ok' ? SI : ''}<span>${x}</span></li>`).join('')}</ul>`;
const NEED = ['Logo and location', 'The list of homes with prices, for a tower'];
const FILE = 'Your 3D file: Revit, IFC, FBX or GLB', PDF = 'The floor plans, PDF or DWG';
// how the price is made. In another currency every line is rounded on its own, so the 20% closes the sum exactly
const linee = (r) => { const q = r.lines.slice(0, -1).map((x) => x[1]); return `<ul class="ln">${r.lines.map((x, i) => `<li class="${x[1] ? '' : 'x'}"><span>${x[0]}</span><b>${i === q.length ? `−€[${q.map(Math.round).join('+')}-${r.total}]` : x[1] ? $(Math.round(x[1])) : '€0, you have it'}</b></li>`).join('')}</ul>`; };

export const compreso = () => {
  const r = calc(), tw = S.d === '3d' || S.d === 'all', casa = tw && S.k === 'house', al = suMisura();
  const giri = r.inc.some((x) => /^2 rounds/.test(x)), inc = r.inc.filter((x) => !/^2 rounds/.test(x));
  const serve = al ? ['The plans, or a 3D model', 'Photos or renders, if you have them', 'Logo and location'] : tw ? [...[[PDF], [PDF, 'Photos of the look you want'], [FILE, 'The floor plans, if they are not in it'], [FILE, 'The renders, and the plans if they are not in the 3D']][S.s], ...NEED.slice(0, casa ? 1 : 2)] : S.d === 'web' ? ['Texts, photos and logo', 'The 3D or the plans of the building'] : ['Floor plans, a 3D model or renders', 'The look you want, with reference photos'];
  const p = r.pay, paga = p && [['To start', $(p[0]), p[1] ? 20 : 50], ...(p[1] ? [[tw || S.d === 'web' ? 'When you see it in 3D' : 'When you see the first version', $(p[1]), 30]] : []), ['On delivery', diff(r.payT, p[0], p[1]), 50]];
  const mese = `€${HOSTING} a month`;
  const righe = [['Ready in', r.ready === 'We confirm the date first' ? 'Date agreed first' : r.ready === 'We confirm the date with the price' ? 'Date with the price' : r.ready], ...(giri ? [['Changes', '2 rounds']] : []), ...(r.host ? [['Hosting', r.three ? `${mese} each` : mese]] : []), ['VAT', 'Not added']];
  const v = valuta();
  const note = [...(giri ? ['A round means you send us all your notes together, and you can do it twice'] : []), ...(r.host ? ['Hosting keeps your link online and fast, with technical support, and changes to the 3D are quoted apart'] : []), ...(tw ? [`To run it offline or on your own server it is €${OFFLINE} once`] : []), ...(tw && !casa && !al ? [`You can try one floor first for €${PROVA}, ready in as little as 2 days, and it comes off the final price`] : []), ...(r.pay2 ? [r.pay2] : []), ...(S.d === 'web' ? [S.w ? 'The week starts when your texts and photos are with us' : 'The week starts when the interactive 3D is ready and your texts are with us'] : []), 'We confirm the date before you pay', ...(v?.mostra && !r.ask ? ['You pay in euro, here the prices are at today’s exchange rate'] : [])];
  return `<div class="bk2" data-close></div><section class="fog" role="dialog" aria-modal="true" aria-label="What’s included"><header><div><small>What’s included</small><h2>${r.name}</h2></div>${X('data-close')}</header><div class="bd" data-lenis-prevent>${E(r.three ? 'You get, for each tower' : 'You get', ul(inc, 'ok'))}<dl class="iq qu">${righe.map((x) => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>${paga ? E(r.pay1 ? 'How you pay the first tower' : 'How you pay', `<ol class="pg">${paga.map((x) => `<li style="flex:${x[2]}"><b>${x[1]}</b><i></i><small>${x[0]}</small></li>`).join('')}</ol>`) : ''}${E('What we need from you', ul(serve))}${r.lines.length ? E('How the price is made', linee(r)) : ''}${E('Good to know', ul(note), 'nt')}</div><footer>${r.ask ? '<b class="ak">Price on your plans</b>' : `<p class="pr">${prezzo(r)}</p>`}<button type="button" class="btn" data-wa>Send us your plans</button></footer></section>`;
};

const COSA = () => {
  const p = S.d === 'all' ? 'the complete 3D pack' : 'an interactive 3D';
  if (suMisura()) return [p, `for ${['a hotel or resort', 'villas and a masterplan', 'a stadium or arena', 'something different'][S.x]}`];
  if (S.d === '3d' || S.d === 'all') return [p, S.k === 'house' ? 'for a house' : { one: 'for a tower', twin: 'for two twin towers', three: 'for three different towers' }[S.b]];
  if (S.d === 'web') return [['a website around my interactive 3D', 'a website that starts in 3D', 'a website all in 3D'][S.w], ''];
  return [{ img: ['one image', '10 images', '20 images', '30 images', '12 images every month'][S.img], film: ['a 30-second film', 'a 60-second film', 'a 90 to 120 second film'][S.film], pack: `the ${PA[S.pack][0]} pack, images and film,` }[S.t], 'for my project'];
};
/** Subject and lines of the message; a line with two parts is a label and its value. */
export const messaggio = () => {
  if (!S.d) return { t: t('A new project'), m: [t('Hi! I’d like a price for my project'), '', t('Here are my plans')] };
  const r = calc(), w = COSA().map((x) => x && t(x)), tw = S.d === '3d' || S.d === 'all', oth = suMisura(), R = [];
  if (tw && !oth) { R.push(['What I have', ['Floor plans only', 'Floor plans and photos of the style I like', 'A 3D model', 'A 3D model and renders'][S.s]]); R.push(S.k === 'house' ? ['Rooms to walk through', S.nh] : ['Apartments to walk through', S.d === 'all' ? S.na : S.nf]); if (S.d === 'all') R.push(['Website', S.site ? 'Yes' : 'No']); }
  if (S.d === 'img' && S.t === 'pack') R.push(['Inside', PA[S.pack][2]]);
  if (!r.ask) R.push(['Price on your page', `${r.from}${$(r.total)}${r.mo}`]);
  const qui = oth ? 'Here are my plans, can you send me the price?' : tw ? ['Here are my floor plans', 'Here are my floor plans and the photos', 'Here is my 3D file', 'Here are my 3D file and the renders'][S.s] : S.d === 'web' ? 'Here are my texts and photos' : 'Here are my plans and photos';
  const cosa = w.filter(Boolean).join(' ');
  return { t: cosa[0].toUpperCase() + cosa.slice(1), m: [`${t('Hi! I’d like')} ${cosa}`, '', ...R.map((x) => [t(x[0]), t(String(x[1]), 1)]), ...(R.length ? [''] : []), t(qui)] };
};
const IW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.200a9.700 9.700 0 00-8.300 14.700L2.400 21.700l4.900-1.300A9.700 9.700 0 1012 2.200zm0 17.700c-1.500 0-2.900-.4-4.100-1.100l-.3-.2-2.900.8.8-2.800-.2-.3A8 8 0 1112 19.900zm4.400-6c-.2-.1-1.400-.7-1.600-.8-.2-.1-.4-.1-.6.100l-.7.9c-.1.200-.3.200-.5.100-.7-.3-1.300-.7-1.900-1.200-.5-.5-1-1.100-1.300-1.700-.1-.2 0-.4.1-.5l.4-.5.200-.4v-.4l-.7-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.300-.2.300-.9.900-.9 2.200s1 2.600 1.100 2.800c.1.200 1.900 2.900 4.600 4 .6.300 1.100.400 1.500.600.6.200 1.200.200 1.700.100.5-.1 1.600-.7 1.800-1.300.2-.6.200-1.200.2-1.300-.1-.1-.3-.2-.6-.3z"/></svg>', IE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.500l8 6 8-6"/></svg>';
/** The sheet to send. The bubble is filled apart: its words are already in the visitor's language. */
export const invio = () => {
  const g = messaggio(), q = encodeURIComponent, m = g.m.map((x) => (Array.isArray(x) ? `${x[0]}: ${x[1]}` : x)).join('\n');
  return { html: `<div class="bk2" data-chiudi></div><section class="fog" role="dialog" aria-modal="true" aria-label="Send us your plans"><header><h2>Send us your plans</h2>${X('data-chiudi')}</header><div class="due"><a class="vw1" target="_blank" rel="noopener" href="https://wa.me/393792220465?text=${q(m)}">${IW}WhatsApp</a><a class="ve1" target="_blank" rel="noopener" href="mailto:info@omnyalab.com?subject=${q(g.t)}&amp;body=${q(m)}">${IE}Email</a></div><p class="gia">The message is already written, just send it</p><div class="bol"></div></section>`,
    bolla: g.m.map((x) => (Array.isArray(x) ? `<p><span>${x[0]}</span><b>${x[1]}</b></p>` : x ? `<p>${x}</p>` : '<i></i>')).join('') };
};
