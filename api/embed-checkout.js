// POST /api/embed-checkout {p} — the real Stripe Checkout inside our funnel page (13/11, Nico: "the same
// Stripe checkout, with our mask on top"). It opens a Checkout Session in embedded mode with the very same prices
// as the product's payment link, so the webhook, the PDFs and the thanks page
// work exactly as with the links: same products, same names, return to /learn/thanks/<id>?session_id=….
// Needs STRIPE_PUBLISHABLE_KEY on Vercel (pk_live_…, Stripe > Developers > API keys). Without it, or if anything
// fails, it answers 503 and the page sends the buyer to the payment link, with the email filled in.
import Stripe from 'stripe';

const SITE = 'https://www.omnyalab.com';
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
// 10/12 (Nico, euro per reel): the reel's code that brought the buyer (?reel=<code> in the Instant DM link), kept 30 days by
// Base.astro in the cookie omnya_ig. It goes on the session (metadata.reel, client_reference_id ig_<code> like /go/<product>),
// so the Pagella in Tana puts each sale on its reel
const reelDi = (request) => ((request.headers.get('cookie') || '').match(/(?:^|;\s*)omnya_ig=([A-Za-z0-9_-]{1,60})/) || [])[1] || '';
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// product -> the prices of its live payment link (src/lib/learn.ts), copied from the Stripe dashboard on 13/11: the
// live secret key may not read payment links ("permission denied"), so the prices are written here. If a payment
// link changes price, change it here too. The thanks page it returns to is the same as the link's.
const P = {
  'full-towers': { items: ['price_1UZz2fATIF7pxfqfRyPDkrrS'], back: 'full-towers' }, // buy.stripe.com/28E00i2Kp4g04lEbmB8so0E · 5,99
  'full-towers-scene': { items: ['price_1UZz2fATIF7pxfqfRyPDkrrS', 'price_1UaAr6ATIF7pxfqfbRzsrio6'], back: 'full-towers' }, // 7sY3cu2KpbIsaK2duJ8so0H · 5,99 + scene 12
  'full-build': { items: ['price_1UZs1KATIF7pxfqfhu30zYy6'], back: 'full-build' }, // 5kQ3cuacR3bW2dwgGV8so0D · 5,99
  'full-build-9': { items: ['price_1Ud6DgATIF7pxfqfyM7lgRQA'], back: 'full-build' }, // 6oUdR83Ot3bW9FY4Yd8so0V · 9,99 from Monday 23/11 (18/11)
  // 18/11: House Builder Skill + The Full Build Blueprint, €14.99 (8x2fZg84J3bW4lEgGV8so0Z) and €19.99 from Monday 23/11 (3cI28q2Kp9Ak6tMfCR8so10)
  'skill-build': { items: ['price_1Ud6ezATIF7pxfqf4fuX14NZ'], back: 'full-build' },
  'skill-build-19': { items: ['price_1Ud6gFATIF7pxfqfXU504pqH'], back: 'full-build' },
  'full-tower': { items: ['price_1UZTEcATIF7pxfqfwl2Vl0eu'], back: 'full-tower' }, // cNi9AS1GlfYI5pI4Yd8so0z · 5,99
  'full-3d': { items: ['price_1UZTNRATIF7pxfqfL1MLpQtJ'], back: 'full-3d' }, // 28EcN4dp34g0bO6fCR8so0A · 5,99 (13/11)
  'full-city': { items: ['price_1UZTeWATIF7pxfqfeOIS3Qit'], back: 'full-city' }, // bJecN4gBfcMwf0icqF8so0B · 5,99 (13/11)
  'full-stadium': { items: ['price_1Uc7IMATIF7pxfqfXY17WvAy'], back: 'full-stadium', save: true }, // https://buy.stripe.com/28EaEW3Ot7scdWeeyN8so0M · 5,99 (15/11)
  // 29/11 (Nico: «tutti i pack a 69»): Everything is the Christmas offer «Christmas · Everything we teach» €69 (was price_1UZlPGATIF7pxfqf9vf0kJhG, 5kQcN4bgVbIs6tMeyN8so0C · 59)
  everything: { items: ['price_1UhBkTATIF7pxfqfGSKIrNIk'], back: 'everything' }, // 28EaEWdp38wg8BU3U98so1k · 69
  // 16/11 (Nico): the Full Stadium Blueprint + the Stadium Builder skill, €9.99 (prod_VdaamfuFvksbaw), back to the stadium thanks page
  'skill-stadium': { items: ['price_1UcJOtATIF7pxfqfVgfJrHi2'], back: 'full-stadium', save: true },
  // 18/11 (Nico): the stadium in the Build format: Stadium Builder skill + Full at €14.99 (8x2fZg84J13O2dw3U98so11), from Monday
  // 23/11 €19.99 (4gMcN44SxdQA5pI3U98so12), and the Full at €9.99 from Monday (00w4gyckZfYI8BU76l8so13)
  'skill-stadium-14': { items: ['price_1Ud7QjATIF7pxfqfU2jLZPH5'], back: 'full-stadium' },
  'skill-stadium-19': { items: ['price_1Ud7S3ATIF7pxfqfAfOHsZxB'], back: 'full-stadium' },
  'full-stadium-9': { items: ['price_1Ud7StATIF7pxfqfTwB2zdvG'], back: 'full-stadium' },
  // 16/11 (Nico, GTA reels): the Full Miami Blueprint €5.99 and Miami Builder Skill + Full €9.99, card kept for the one-tap offer (prod_Vdm0H9ykCVnpbg, prod_Vdm1I3xPuTwCIh, created 16/11 19:16)
  'full-miami': { items: ['price_1UcUSRATIF7pxfqfNQ4U48bG'], back: 'full-miami', save: true },
  'skill-miami': { items: ['price_1UcUT0ATIF7pxfqfur9NIkHm'], back: 'full-miami', save: true },
  // 17/11 (Nico, Burj reels): the Full Riyadh Blueprint €5.99 (prod_Ve3aldbdVukeNB) and Riyadh Remote Kit + Full €14.99 (prod_Ve3bQmQ1NCFhph)
  'full-riyadh': { items: ['price_1UclTNATIF7pxfqfIw38rgiT'], back: 'full-riyadh' },
  'kit-riyadh': { items: ['price_1UclU0ATIF7pxfqfiOnyiMi4'], back: 'full-riyadh' },
  // 17/11 (Nico, D2): the price after the launch day, for who comes back the next day (prod_Ve5nDNSX1umOSN €9.99, prod_Ve5oKjIVH0d5Yp €19.99)
  'full-riyadh-9': { items: ['price_1UcnbnATIF7pxfqfuqxTzniw'], back: 'full-riyadh' },
  'kit-riyadh-19': { items: ['price_1Ucnd4ATIF7pxfqfgdbnpSfM'], back: 'full-riyadh' },
  // 18/11 (Nico, plane reels): the Full Plane Blueprint €5.99 (14AaEWgBfdQAg4maix8so14) and 3D Plane Kit + Full €14.99 (cNi4gyacReUE4lEfCR8so15),
  // from Monday 23/11 €9.99 (dRm00i5WBdQA9FY0HX8so16) and €19.99 (6oUdR83OtcMw3hAeyN8so17)
  'full-plane': { items: ['price_1UdCdPATIF7pxfqfXgy7kpAj'], back: 'full-plane' },
  // 19/11 (Nico): The Plane Builder Skill €5.99 (the skill only) (prod_VerjXM6BW7I8KQ, https://buy.stripe.com/5kQaEW1Gl3bW05oduJ8so18)
  'skill-plane': { items: ['price_1UdY06ATIF7pxfqfNNUm5fUQ'], back: 'full-plane' },
  // 20/11 (Nico): The Plane Builder Skill at €1.99 for the Black Friday week, until 27/11 (prod_Vf8FNVbXVfQiyN, https://buy.stripe.com/8x228q4Sx7sc9FYbmB8so19)
  'skill-plane-1': { items: ['price_1Udnz5ATIF7pxfqf6Qa3BiYS'], back: 'full-plane' },
  // 24/11 (Nico): the skill at €3.99 instead of €1.99 until 27/11 (same product prod_Vf8FNVbXVfQiyN, https://buy.stripe.com/fZudR83Ot8wg2dweyN8so1e)
  'skill-plane-3': { items: ['price_1UfRbkATIF7pxfqf4rFrlm0J'], back: 'full-plane' },
  'kit-plane': { items: ['price_1UdCePATIF7pxfqfeNtWSkX1'], back: 'full-plane' },
  'full-plane-9': { items: ['price_1UdCfWATIF7pxfqfGqJ241Bn'], back: 'full-plane' },
  'kit-plane-19': { items: ['price_1UdCgEATIF7pxfqfby6001RM'], back: 'full-plane' },
  // 22/11 (Nico, 3D AI Mastery funnel, made by scripts/new-funnel): 3D AI Mastery €5.99, 3D AI Mastery €9.99
  'full-mastery': { items: ['price_1UeewgATIF7pxfqfUirsouDT'], back: 'full-mastery' }, // 4gM5kCckZ3bW7xQ8ap8so1a · 5,99
  'full-mastery-9': { items: ['price_1Ueey2ATIF7pxfqfzouZDTb6'], back: 'full-mastery' }, // 00w7sK84J8wg2dw62h8so1b · 9,99
  // 3/12 (Nico: «butta tutto online»): the Full 3D AI Mastery with the 3D Builder skill, €5.99 + €4 = €9.99, one product
  // «3D AI Mastery + The 3D Builder skill» (prod_Vk7LHoUbMVK8Dv, https://buy.stripe.com/14A14m70FfYIcSaaix8so1l). The page
  // offers it in the purple pop-up when the buyer taps Pay on the Full, and swaps the open session to this price (UPGRADE below)
  'full-mastery-skill': { items: ['price_1Uid6jATIF7pxfqfHdedcjQI'], back: 'full-mastery' },
  // 17/12 (Nico, /jet): «The Full 3D Plane Guide» €5.99 (prod_VpMNQngH2H2Evn, https://buy.stripe.com/8x26oG2Kp27SbO662h8so1x) and
  // «The Full 3D Plane Guide + The 3D Builder skill» €9.99 (prod_VpMOS2ejDtOnON, https://buy.stripe.com/dRm28q5WB5k47xQgGV8so1y), same thanks page as the Mastery
  'full-jet': { items: ['price_1UnhenATIF7pxfqfQLSaJELb'], back: 'full-mastery' },
  'full-jet-skill': { items: ['price_1Unhg3ATIF7pxfqfVilyMh5i'], back: 'full-mastery' },
  // 23/12 (Nico, /alpina): «The Full Train Guide» €5.99. No product in the Stripe dashboard: the price is written here (price_data, like the wheel in
  // api/gift.js) and learn-files.js delivers by this name; it has its own thanks page
  'full-train': { items: [{ currency: 'eur', unit_amount: 599, product_data: { name: 'The Full Train Guide' } }], url: '/alpina/thanks/' },
  // 27/12 (Nico, /opus): «The Full Opus 5.6 Mastery» €5.99, made like the train above: the price is written here, learn-files.js delivers by this exact name
  'full-opus': { items: ['price_1UrKezATIF7pxfqfO9078SY6'], url: '/opus/thanks/' }, // prod_Vt6sBicWAEy0WW, https://buy.stripe.com/5kQ7sK84J9Ak19s0HX8so1E · 5,99
  // 27/12 (Nico): the pop-up on Pay of /opus/watch, the Mastery with the 3D Builder skill, €9.99 (+4)
  // 28/12 (Nico, /nayra, word VILLA): the same two prices of /opus, sold from the villa pages; edition 'villa' delivers the PDF with the villa cover
  'full-nayra': { items: ['price_1UrKezATIF7pxfqfO9078SY6'], url: '/nayra/thanks/', edition: 'villa' },
  'full-nayra-skill': { items: ['price_1UrKt7ATIF7pxfqfLORc3cot'], url: '/nayra/thanks/', edition: 'villa' },
  // 29/12 (Nico, /pandora, word OPUS): the same prices of /opus, sold from the Pandora pages; edition 'pandora' delivers the PDF with the Pandora tower on the cover
  'full-pandora': { items: ['price_1UrKezATIF7pxfqfO9078SY6'], url: '/pandora/thanks/', edition: 'pandora' },
  'full-pandora-skill': { items: ['price_1UrKt7ATIF7pxfqfLORc3cot'], url: '/pandora/thanks/', edition: 'pandora' },
  'everything-pandora': { items: ['price_1UhBkTATIF7pxfqfGSKIrNIk'], back: 'everything', edition: 'pandora' },
  // 30/12 (Nico, /villa-jumeirah, word VILLA): the same prices, sold from the Jumeirah villa pages; edition 'jumeirah' delivers the PDF with that villa on the cover
  'full-jumeirah': { items: ['price_1UrKezATIF7pxfqfO9078SY6'], url: '/villa-jumeirah/thanks/', edition: 'jumeirah' },
  'full-jumeirah-skill': { items: ['price_1UrKt7ATIF7pxfqfLORc3cot'], url: '/villa-jumeirah/thanks/', edition: 'jumeirah' },
  'everything-jumeirah': { items: ['price_1UhBkTATIF7pxfqfGSKIrNIk'], back: 'everything', edition: 'jumeirah' },
  // 28/12 (Nico): on /nayra/watch «Get everything» is €59 until midnight of 31 December (Rome), the «Everything we teach» price
  // of 9/11 with the villa edition of the Opus guide; after that the page asks for 'everything' (€69)
  'everything-nayra': { items: ['price_1UZlPGATIF7pxfqf9vf0kJhG'], back: 'everything', edition: 'villa', until: Date.parse('2027-01-01T00:00:00+01:00') },
  'full-opus-skill': { items: ['price_1UrKt7ATIF7pxfqfLORc3cot'], url: '/opus/thanks/' }, // https://buy.stripe.com/aFabJ03Ot27S19s76l8so1F · 9,99
  // 21/12 (Nico, /steal-our-tower): «The Full Steal Our Tower Method» €5.99 (prod_Vqr8h4zwYrgtiD, https://buy.stripe.com/5kQeVc4Sx4g0g4m4Yd8so1z) and
  // «The Full Steal Our Tower Method + The 3D Builder skill» €9.99 (prod_Vqr9W618Z1LQdK, https://buy.stripe.com/9B65kCdp33bW2dw2Q58so1A), same thanks page as the Mastery
  'full-tower': { items: ['price_1Up9QTATIF7pxfqfGGNiA2QL'], back: 'full-mastery' },
  'full-tower-skill': { items: ['price_1Up9RfATIF7pxfqf0BqyqXVC'], back: 'full-mastery' },
  // 3/12 (Nico, Z59): on the Mastery page «Get everything» is €59, the «Everything we teach» price of 9/11, back on sale
  // (its old link 5kQcN4bgVbIs6tMeyN8so0C was off, the new one is https://buy.stripe.com/cNidR8et75k419sduJ8so1m)
  'everything-59': { items: ['price_1UZlPGATIF7pxfqf9vf0kJhG'], back: 'everything' },
  // 22/11 (Nico): the Black Friday bundle of the 3D AI Mastery funnel only, "The 3 playbooks + 3D AI Mastery" €59 (prod_Vg117C0bAq1lGQ), until 27/11
  'pack-mastery': { items: ['price_1Ueez6ATIF7pxfqfgnssWzyu'], back: 'full-mastery', until: Date.parse('2026-11-27T23:59:59+01:00') }, // cNieVcgBf13OcSa4Yd8so1c · 59
  // 25/11 (Nico, Dubai Villa funnel, made by scripts/new-funnel): The Full Dubai Villa Blueprint €5.99, The Full Dubai Villa Blueprint €9.99
  'full-villa': { items: ['price_1Ufj2UATIF7pxfqfQMpKuITy'], back: 'full-villa' }, // 00wdR82Kp3bW2dwgGV8so1f · 5,99
  'full-villa-9': { items: ['price_1Ufj3zATIF7pxfqfsyfQJ0OU'], back: 'full-villa' }, // 8x29ASgBfbIs5pI9et8so1g · 9,99
  // 25/11 (Nico, Rome funnel, made by scripts/new-funnel): The Full Rome Blueprint €5.99
  'full-rome': { items: ['price_1UfmyBATIF7pxfqfCQWApr92'], back: 'full-rome' }, // 00wbJ070F6o8dWe9et8so1h · 5,99
  // 29/11 (Nico, Burj Al Waha funnel): the Christmas offer «Christmas · Everything we teach» €69 (prod_Vid0s45ZyRgFb2), the pack + the Tower Builder skill, until 25/12
  'christmas-pack': { items: ['price_1UhBkTATIF7pxfqfGSKIrNIk'], back: 'everything', until: Date.parse('2026-12-25T23:59:59+01:00') }, // 28EaEWdp38wg8BU3U98so1k · 69
  // 29/11 (Nico, Burj Al Waha funnel, made by scripts/new-funnel): The Full Burj Al Waha Blueprint €5.99
  'full-waha': { items: ['price_1UhBdOATIF7pxfqfRqBnCr1h'], back: 'full-waha' }, // bJebJ070F5k48BUfCR8so1j · 5,99
  // 16/11 (Nico): Black Friday, Everything we teach for €39 until Friday 27 November (prod_Vdaact6ADqm1W3), same delivery as the pack
  'black-friday': { items: ['price_1UcJPLATIF7pxfqf6pLZSXoy'], back: 'everything', until: Date.parse('2026-11-27T23:59:59+01:00') },
};

// 3/12 (Nico): the only swaps an open session may make, and only from the page that opened it: the Full Mastery (€5.99)
// becomes the Full + the 3D Builder skill (€9.99) when the buyer says yes in the pop-up after tapping Pay. Stripe changes
// the amount of the same session, so the card they already typed stays where it is (actions.runServerUpdate on the page)
const UPGRADE = { 'full-jumeirah-skill': 'full-jumeirah', 'full-pandora-skill': 'full-pandora', 'full-nayra-skill': 'full-nayra', 'full-mastery-skill': 'full-mastery', 'full-jet-skill': 'full-jet', 'full-tower-skill': 'full-tower', 'full-opus-skill': 'full-opus' };

async function upgrade(body) {
  const to = String(body.p || ''), from = UPGRADE[to];
  const id = String(body.update || '').split('_secret_')[0];
  if (!from || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(id)) return json({ error: 'bad upgrade' }, 400);
  try {
    const ses = await stripe.checkout.sessions.retrieve(id, { expand: ['line_items'] });
    const items = ses.line_items?.data || [];
    if (ses.status !== 'open') return json({ error: 'session closed' }, 409);
    const have = items.map((it) => it.price?.id), want = P[to].items;
    if (have.join() === want.join()) return json({ ok: true, same: true });
    if (have.join() !== P[from].items.join()) return json({ error: 'not this product' }, 409);
    // the old line is left out of the list, so Stripe removes it and keeps only the new one
    await stripe.checkout.sessions.update(id, { line_items: want.map((price) => ({ price, quantity: 1 })), metadata: { from: 'watch-funnel', upgrade: to } });
    return json({ ok: true });
  } catch (e) {
    console.error('[embed-checkout upgrade]', e.message);
    return json({ error: 'could not update' }, 503);
  }
}

export async function POST(request) {
  const pk = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!stripe || !pk) return json({ error: 'not configured' }, 503);
  let body = {};
  try { body = await request.json(); } catch (e) {}
  if (body.update) return upgrade(body);
  const p = P[body.p];
  if (!p) return json({ error: 'unknown product' }, 400);
  if (p.until && Date.now() > p.until) return json({ error: 'offer ended' }, 410);
  // 26/11: the funnel page they pay from (the watch page sends its address as Referer). Who leaves Satispay, Klarna or
  // Amazon Pay halfway is sent back to the thanks page all the same, and that page uses it to say the payment did not
  // go through, with a button back to this page
  let from = '';
  try { const u = new URL(request.headers.get('referer') || ''); if (/^\/(it\/)?[a-z0-9-]+\/watch$/.test(u.pathname)) from = u.pathname; } catch (e) {}
  const reel = reelDi(request);
  try {
    const session = await stripe.checkout.sessions.create({
      // 13/11 (Nico): "elements" = Stripe's card fields inside OUR checkout (black and blue), not Stripe's white page
      ui_mode: 'elements',
      mode: 'payment',
      // 26/11 (Nico: «fai che puoi pagare in dollari, in qualsiasi valuta»): who pays from abroad can pay in their own
      // currency (Stripe's Adaptive Pricing, the 2-4% exchange fee is paid by the buyer, nothing by us). The watch pages
      // show Stripe's currency selector (adaptivePricing.allowed in initCheckoutElementsSdk)
      adaptive_pricing: { enabled: true },
      line_items: p.items.map((x) => (typeof x === 'string' ? { price: x, quantity: 1 } : { price_data: x, quantity: 1 })),
      return_url: `${SITE}${p.url || `/learn/thanks/${p.back}`}?session_id={CHECKOUT_SESSION_ID}${from ? `&from=${encodeURIComponent(from)}` : ''}`,
      // 13/11 (Nico): the cardholder's name. 26/11 (Nico: «metti tutto, più c'è roba più comprano»): no more card only,
      // every method switched on in Stripe (card, Apple Pay, Google Pay, Klarna, Satispay, Amazon Pay…), Stripe shows
      // the ones that fit each buyer
      ...(body.card ? { name_collection: { individual: { enabled: true, optional: true } } } : {}),
      // 16/11 (Nico, T1/T2): on the stadium the card is kept for the one-tap offer on the thanks page (api/upsell.js).
      // Stripe writes the line that says so under the card fields
      ...(p.save ? { customer_creation: 'always', payment_intent_data: { setup_future_usage: 'off_session' } } : {}),
      ...(reel ? { client_reference_id: `ig_${reel}` } : {}),
      metadata: { from: 'watch-funnel', ...(p.edition ? { edition: p.edition } : {}), ...(reel ? { reel } : {}) },
    });
    return json({ cs: session.client_secret, pk });
  } catch (e) {
    console.error('[embed-checkout]', e.message);
    return json({ error: 'could not open' }, 503);
  }
}
