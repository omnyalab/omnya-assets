#!/usr/bin/env python3
# 29/11/2026 (Nico: «aggiorna tutti i pack a 69 con stile natale anche»): every Everything pack of every funnel becomes the
# Christmas offer at €69 (Stripe «Christmas · Everything we teach», prod_Vid0s45ZyRgFb2, the pack + the Tower Builder skill,
# until 25/12 23:59 Rome), in the red velvet and gold of the site in December with the soft snow cap and the snow falling.
# Thanks pages (RiyadhBlackFriday, used by every funnel), the video pages (the €69 card under the Full like Burj Al Waha),
# the old pages (price and link), learn.ts and the embedded checkout. Run once from the repo root.
import importlib.util, re, sys
XL = 'https://buy.stripe.com/28EaEWdp38wg8BU3U98so1k'; OLD = 'https://buy.stripe.com/5kQcN4bgVbIs6tMeyN8so0C'
END_OLD, END = '2026-11-27T23:59:59+01:00', '2026-12-25T23:59:59+01:00'
spec = importlib.util.spec_from_file_location('wp', 'scripts/waha-post.py'); wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
XCSS = re.search(r"'/\* 29/11 \(Nico\): the Christmas card of the site.*?'@media \(max-width:620px\)\{\.bfc59 \.fan\.fan7\{zoom:\.78\}\}@media \(max-width:380px\)\{\.bfc59 \.fan\.fan7\{zoom:\.7\}\}'", open('scripts/waha-post.py').read(), re.S)
XCSS = eval('(' + XCSS.group(0) + ')') + '\n'   # the Christmas rules of the Burj Al Waha card, as one string
log = []
def rd(p): return open(p).read()
def wr(p, t, why): open(p, 'w').write(t); log.append(f'{p}: {why}')

# ---------- 1) thanks pages: the shared card becomes the Christmas card ----------
p = 'src/components/RiyadhBlackFriday.astro'; t = rd(p)
t = t.replace(f"Date.parse('{END_OLD}')", f"Date.parse('{END}')").replace('BLACK FRIDAY OFFER', 'CHRISTMAS OFFER').replace('a Black Friday offer on everything', 'a Christmas offer on everything')
t = t.replace('<div class="bfc bft" data-bft>', '<div class="bfc bft" data-bft><span class="snow"></span><span class="fall"></span>', 1)
t = re.sub(r'€59(?!\d)', '€69', t).replace('-77%', '-73%').replace(OLD, XL)
t = re.sub(r'const CREDIT0 = \{.*?\n', "const CREDIT0 = {}   // 29/11 (Nico): Christmas €69 for everyone, no «what you paid comes off» (those links were for the €59 pack)\n", t, count=1, flags=re.S)
t = t.replace('d.paid >= 5900', 'd.paid >= 6900')
css = ('/* 29/11 (Nico): Christmas €69, the card of the site in December: red velvet and gold, soft snow cap, snow falling, every book bright */\n'
       '.rybf .bfc.bft{background:radial-gradient(120% 140% at 15% 0%,#a51a27 0%,#730f19 55%,#4e0a11 100%)!important;border:2px solid #f6d58a!important;box-shadow:0 0 0 5px #f6d58a22,0 30px 60px -28px rgba(80,6,14,.75)!important;padding-top:22px!important}\n'
       '.rybf .bfc .snow{position:absolute;z-index:3;left:0;right:0;top:-6px;height:24px;background:#fff;-webkit-mask:url(/xmas/snow-mask.svg) repeat-x 0 0/120px 24px;mask:url(/xmas/snow-mask.svg) repeat-x 0 0/120px 24px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.16));pointer-events:none}\n'
       '.rybf .bfc .fall{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(1.8px 1.8px at 10% 20%,rgba(255,255,255,.9) 50%,transparent 55%),radial-gradient(1.3px 1.3px at 32% 64%,rgba(255,255,255,.75) 50%,transparent 55%),radial-gradient(2.2px 2.2px at 56% 30%,rgba(255,255,255,.85) 50%,transparent 55%),radial-gradient(1.4px 1.4px at 78% 76%,rgba(255,255,255,.7) 50%,transparent 55%),radial-gradient(1.7px 1.7px at 90% 12%,rgba(255,255,255,.8) 50%,transparent 55%),radial-gradient(1.2px 1.2px at 44% 92%,rgba(255,255,255,.7) 50%,transparent 55%);background-size:220px 160px;animation:xm-fall2 9s linear infinite}\n'
       '@keyframes xm-fall2{from{background-position:0 0}to{background-position:30px 160px}}@media (prefers-reduced-motion:reduce){.rybf .bfc .fall{animation:none}}\n'
       '.rybf .bfc.bft>*:not(.snow):not(.fall){position:relative;z-index:2}\n'
       '.rybf .bfc .rib{background:#f6d58a!important;color:#3b0a0f!important}.rybf .bfc .rib i{background:#a51a27!important;box-shadow:0 0 0 3px #a51a2744!important}\n'
       '.rybf .bfc .fan img{filter:none!important}.rybf .bfc .fan img:nth-child(3),.rybf .bfc .fan.fan--front img:nth-child(4){box-shadow:0 0 0 1.5px #f6d58a,0 0 26px #f6d58a88!important}\n'
       '.rybf .bfc .inc{color:#ffe3e3!important}.rybf .bfc .pz s{color:#d9a3a6!important}.rybf .bfc .pz b{color:#f6d58a!important;text-shadow:0 0 26px #f6d58a55!important}\n'
       '.rybf .bfc .pz span{background:linear-gradient(180deg,#f8de9a,#d9a94a)!important;color:#3b0a0f!important}.rybf .bfc .end,.rybf .bcd small{color:#f6d58a!important}\n'
       '.rybf .bcd .bx span{background:#3b050a!important;border-color:#f6d58a55!important}.rybf .bcd .bx .sc b{color:#f6d58a!important}\n'
       '.rybf .bfc .go{background:linear-gradient(180deg,#f8de9a,#d9a94a)!important;color:#3b0a0f!important;box-shadow:0 14px 34px -12px #d9a94acc!important}\n'
       '.rybf .bridge p,.rybf .bridge .ar{color:#f6d58a!important}\n')
assert t.count('</style>') >= 1
t = t.replace('</style>', css + '</style>', 1); wr(p, t, 'card di grazie Natale 69')

p = 'src/components/DubaiVillaBlueBF.astro'; t = rd(p)
t2 = '\n'.join(l for l in t.split('\n') if not l.strip().startswith('.rybf'))
wr(p, t2, 'tolto il blu della card (resta il Natale)')

p = 'src/views/Thanks.astro'; t = rd(p)
t = t.replace('Our Black Friday offer comes once a year', 'Our Christmas offer comes once a year')
m = re.search(r"(\{Astro\.props\.id === 'full-mastery' && <RiyadhBlackFriday [^\n]*?) offer=\{\{.*?\}\}( */>\})", t, re.S)
if m: t = t.replace(m.group(0), m.group(1) + m.group(2), 1)
wr(p, t, 'grazie: Christmas, mastery col pack normale')

# ---------- 2) checkout and products: the pack is €69 everywhere ----------
p = 'api/embed-checkout.js'; t = rd(p)
k = "  everything: { items: ['price_1UZlPGATIF7pxfqf9vf0kJhG'], back: 'everything' }, // 5kQcN4bgVbIs6tMeyN8so0C · 59\n"
assert t.count(k) == 1
t = t.replace(k, "  // 29/11 (Nico: «tutti i pack a 69»): Everything is the Christmas offer «Christmas · Everything we teach» €69 (was price_1UZlPGATIF7pxfqf9vf0kJhG, 5kQcN4bgVbIs6tMeyN8so0C · 59)\n  everything: { items: ['price_1UhBkTATIF7pxfqfGSKIrNIk'], back: 'everything' }, // 28EaEWdp38wg8BU3U98so1k · 69\n")
wr(p, t, 'everything = 69')
p = 'src/lib/learn.ts'; t = rd(p)
t = t.replace("{ id: 'everything', checkout: 'https://buy.stripe.com/5kQcN4bgVbIs6tMeyN8so0C' }", "{ id: 'everything', checkout: '" + XL + "' } // 29/11 (Nico): the Christmas offer €69 (was 5kQcN4bgVbIs6tMeyN8so0C · 59)")
t = t.replace('everything: 59,', 'everything: 69,')
wr(p, t, 'learn.ts everything 69')

# ---------- 3) video pages ----------
NAMES = {'the-riyadh-blueprint': ('Riyadh', 'ry_book_tight.webp'), 'the-plane-blueprint': ('Plane', 'pl_book_tight.webp'), 'the-stadium-blueprint': ('Stadium', 'sd_book_tight.webp'),
         'the-build-blueprint': ('Build', 'bd_book_tight.webp')}
import glob
for p in sorted(glob.glob('src/pages/*/watch.astro')):
    slug = p.split('/')[2]
    if slug in ('the-burj-al-waha-blueprint',): continue
    t = rd(p); why = []
    if slug in NAMES:   # the Riyadh-format pages get the €69 card under the Full, like Burj Al Waha
        name, bk = NAMES[slug]
        try:
            t2 = wp.natale69(t)
        except SystemExit as e:
            print('card non inserita (pagina diversa):', slug, e); t2 = None
        if t2: t2 = t2.replace('/learn/wa_book_tight.webp', '/learn/' + bk).replace('the Burj Al Waha one too', f'the {name} one too').replace('The Full Burj Al Waha Guide', f'The Full {name} Guide')
        if t2: t = t2; why.append('card Natale')
    if 'class="opt bfc bfc59"' in t and 'CHRISTMAS OFFER' not in t:   # villa (blue card): becomes the Christmas card in place
        t = t.replace('<label class="opt bfc bfc59" data-o="bf"><span class="rib"><i></i>BLACK FRIDAY OFFER</span>', '<label class="opt bfc bfc59" data-o="bf"><span class="snow"></span><span class="fall"></span><span class="rib"><i></i>CHRISTMAS OFFER</span>')
        t = t.replace('<span class="fan fan--front"><img src="/learn/pk_pb01.webp" alt=""><img src="/learn/pk_pb02.webp" alt=""><img src="/learn/pk_pb03.webp" alt=""><img src="/learn/dv_book_tight.webp" alt=""></span>',
                      '<span class="fan fan--front fan7"><img src="/learn/ro_book_tight.webp" alt=""><img src="/learn/wa_book_tight.webp" alt=""><img src="/learn/pk_pb01.webp" alt=""><img src="/learn/pk_pb02.webp" alt="How to go viral"><img src="/learn/pk_pb03.webp" alt=""><img src="/learn/dv_book_tight.webp" alt=""></span>', 1)
        t = t.replace('</style></head><body>', XCSS + '</style></head><body>', 1); why.append('card villa Natale')
    if 'class="opt bfc"' in t and 'CHRISTMAS OFFER' not in t:   # 3D AI Mastery
        t = re.sub(r'(<label class="opt bfc"[^>]*>)(<span class="rib"><i></i>)[^<]*(</span>)', r'\1<span class="snow"></span><span class="fall"></span>\2CHRISTMAS OFFER\3', t, count=1)
        t = t.replace('</style></head><body>', XCSS.replace('.bfc59', '.opt.bfc') + '</style></head><body>', 1); why.append('card mastery Natale')
    n0 = t
    t = re.sub(r"'(all|bf)': '(everything|pack-mastery|black-friday)'", r"'\1': 'christmas-pack'", t)
    t = re.sub(r"'(all|bf)': 'https://buy\.stripe\.com/[A-Za-z0-9]+'", lambda m: f"'{m.group(1)}': '{XL}'", t)
    t = re.sub(r"(all|bf): \['€59', '-7[57]%'", r"\1: ['€69', '-73%'", t)
    t = t.replace(f"Date.parse('{END_OLD}'), bfCard", f"Date.parse('{END}'), bfCard")
    t = re.sub(r'€59(?!\d)', '€69', t).replace("'-77%'", "'-73%'").replace('>-77%<', '>-73%<').replace("textContent = 'BLACK FRIDAY'", "textContent = 'CHRISTMAS'")
    t = t.replace('Ends Friday 27 November at 23:59', 'Christmas offer · ends 25 December at 23:59').replace('BLACK FRIDAY OFFER', 'CHRISTMAS OFFER')
    if t != n0: why.append('prezzi e link 69')
    if why: wr(p, t, ', '.join(why))

# ---------- 4) old pages: price and link ----------
for p in glob.glob('src/views/sent/*.html') + glob.glob('src/pages/*/sent.astro') + ['src/views/direct/tower.html', 'src/pages/the-full-tower.astro', 'src/pages/city/house.astro', 'src/components/AllSetOffer.astro']:
    t = rd(p); n0 = t
    t = re.sub(r'€59(?!\d)', '€69', t).replace('59 €', '69 €').replace(OLD, XL)
    if t != n0: wr(p, t, 'prezzo 69')
print('\n'.join(log))
