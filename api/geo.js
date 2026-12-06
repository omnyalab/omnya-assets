// GET /api/geo — which price zone the visitor is in, for the price list on /pricing (10/11, Nico).
// Vercel writes the visitor's country on every request (header x-vercel-ip-country); this function only reads it and
// answers { country, zone }. Nothing is stored and nothing else is read. The page (src/scripts/pages.ts, priceZone)
// shows today's prices and changes them only when the zone says so:
//   zone "gulf" (United Arab Emirates, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman): Choose your floor €4,900 and
//                Full tower launch €7,900 instead of €3,900 and €5,900, and the single image €190
//   zone "west" (Europe and North America): the single image €190 instead of €90
//   zone ""     (India, Central Asia, everywhere else, or a country Vercel could not tell): the prices as written
// The prices themselves are in src/i18n (pricing) and src/views/Pricing.astro, not here: this file only names the zones.
const GULF = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM'];
const WEST = [
  // European Union
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  // the rest of Europe
  'GB', 'CH', 'NO', 'IS', 'LI', 'MC', 'SM', 'VA', 'AD', 'AL', 'BA', 'ME', 'MK', 'RS', 'XK', 'MD', 'UA', 'GI', 'JE', 'GG', 'IM', 'FO',
  // North America
  'US', 'CA',
];

export function zoneOf(country) {
  const c = String(country || '').toUpperCase();
  if (GULF.includes(c)) return 'gulf';
  if (WEST.includes(c)) return 'west';
  return '';
}

// 6/12 (Nico): the prices are also shown in the visitor's own currency, worked out from the euro price at today's
// rate (pages.ts, applyFx). The rates are the European Central Bank's daily reference rates, read at most every 6 hours;
// the Gulf currencies are fixed to the dollar, so they come from the dollar rate. Euro countries, and any country or
// currency not listed here, keep euros. If the rates cannot be read, the answer is euros: never a guessed rate.
const CURRENCY = {
  GB: 'GBP', JE: 'GBP', GG: 'GBP', IM: 'GBP', GI: 'GBP', CH: 'CHF', LI: 'CHF', NO: 'NOK', SE: 'SEK', DK: 'DKK', FO: 'DKK', IS: 'ISK',
  PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', TR: 'TRY', US: 'USD', CA: 'CAD', MX: 'MXN', BR: 'BRL', AU: 'AUD', NZ: 'NZD',
  JP: 'JPY', KR: 'KRW', CN: 'CNY', HK: 'HKD', SG: 'SGD', MY: 'MYR', TH: 'THB', ID: 'IDR', PH: 'PHP', IN: 'INR', IL: 'ILS', ZA: 'ZAR',
  AE: 'AED', SA: 'SAR', QA: 'QAR', BH: 'BHD', OM: 'OMR',
};
const PER_DOLLAR = { AED: 3.6725, SAR: 3.75, QAR: 3.64, BHD: 0.376, OMR: 0.3845 };
let fx = { at: 0, date: '', rates: null };
async function rates() {
  if (fx.rates && Date.now() - fx.at < 6 * 3600e3) return fx;
  try {
    const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { signal: AbortSignal.timeout(1500) });
    const xml = r.ok ? await r.text() : '';
    const list = Object.fromEntries([...xml.matchAll(/currency='([A-Z]{3})' rate='([\d.]+)'/g)].map((m) => [m[1], Number(m[2])]));
    if (list.USD) {
      for (const [c, k] of Object.entries(PER_DOLLAR)) list[c] = list.USD * k;
      fx = { at: Date.now(), date: (xml.match(/time='(\d{4}-\d\d-\d\d)'/) || [])[1] || '', rates: list };
    }
  } catch {}
  return fx;
}

export async function GET(request) {
  const raw = (request.headers.get('x-vercel-ip-country') || '').toUpperCase();
  let country = /^[A-Z]{2}$/.test(raw) ? raw : '';
  // preview on the local dev server only: /api/geo?cc=AE answers as if the visitor were in the Emirates
  const url = new URL(request.url);
  const cc = (url.searchParams.get('cc') || '').toUpperCase();
  if (url.hostname === 'localhost' && /^[A-Z]{2}$/.test(cc)) country = cc;
  const want = CURRENCY[country] || 'EUR';
  const { date, rates: list } = want === 'EUR' ? { date: '', rates: null } : await rates();
  const rate = list && list[want] ? Math.round(list[want] * 1e4) / 1e4 : 0;
  const money = rate ? { currency: want, rate, date } : { currency: 'EUR', rate: 1, date: '' };
  return new Response(JSON.stringify({ country, zone: zoneOf(country), ...money }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
}
