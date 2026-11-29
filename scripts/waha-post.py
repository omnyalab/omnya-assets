#!/usr/bin/env python3
# The Rome watch page after `scripts/new-funnel make rome` (25/11/2026), copied from scripts/villa-post.py: the Rome gold
# #f5b83d is light like the villa yellow, so the same fix (near-black text on the gold) and the same blue €59 card under the Full.
# (from the villa:) The Build page has white text on its green buttons
# and badges; on the bright yellow #ffd60a white text cannot be read, so every CSS rule (and inline style) that paints a
# yellow background and white text gets near-black text instead (#111, like the yellow Black Friday button).
# The generator runs it by itself (funnels/rome.json → "post_script").
import colorsys
import re

HEX = re.compile(r'#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?\b')
WHITE = re.compile(r'(?<![-\w])color:\s*#(?:fff|ffffff)\b(\s*!important)?', re.I)


def yellow(h):   # 29/11 Waha: the sand gold #e6c27a and its shades
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    return 0.09 <= hh <= 0.17 and s > 0.45 and 0.45 <= l <= 0.85


def has_yellow_bg(decls):
    for m in re.finditer(r'background(?:-color|-image)?\s*:([^;]*)', decls, re.I):
        # only solid yellow: a see-through glow (#ffd60a22 on the free guide card) is not the ground under the text
        if any(yellow(x) and (not a or int(a, 16) >= 0xaa) for x, a in HEX.findall(m.group(1))):
            return True
    return False


def fix(decls):
    if has_yellow_bg(decls) and WHITE.search(decls):
        return WHITE.sub(lambda m: 'color:#111' + (m.group(1) or ''), decls), 1
    return decls, 0


def post(text, C):
    if 'waha-post.py' in text:
        return text
    text = natale69(text)
    f = '<img src="/learn/wa_cover_book.webp" alt="" width="44" height="60"><span class="fgt">'
    if text.count(f) != 1:
        raise SystemExit('FERMO waha-post.py: libro dello step 1 non trovato')
    text = text.replace(f, '<img class="fb3" src="/learn/wa_free_book_tight.webp" alt="" width="44" height="60"><span class="fgt">')
    text = re.sub(r"'bf': 'everything'", "'bf': 'christmas-pack'", text)
    text = re.sub(r"'all': 'everything'", "'all': 'christmas-pack'", text)
    text = text.replace("'bf': 'https://buy.stripe.com/5kQcN4bgVbIs6tMeyN8so0C'", "'bf': 'https://buy.stripe.com/28EaEWdp38wg8BU3U98so1k'").replace("'all': 'https://buy.stripe.com/5kQcN4bgVbIs6tMeyN8so0C'", "'all': 'https://buy.stripe.com/28EaEWdp38wg8BU3U98so1k'")
    text = sempre599(text)
    n = 0

    def rule(m):
        nonlocal n
        d, k = fix(m.group(2))
        n += k
        return m.group(1) + '{' + d + '}'

    def style_block(m):
        return m.group(1) + re.sub(r'([^{}]+)\{([^{}]*)\}', rule, m.group(2)) + m.group(3)
    text = re.sub(r'(<style[^>]*>)(.*?)(</style>)', style_block, text, flags=re.S)

    def inline(m):
        nonlocal n
        d, k = fix(m.group(2))
        n += k
        return m.group(1) + d + m.group(3)
    text = re.sub(r'(style=")([^"]*)(")', inline, text)
    # «Your video is playing / Tap to unmute»: white text on the dark yellow glass (#ccaa00cc) is hard to read, so the glass
    # goes black with a yellow edge and the text stays white
    old = 'background:#ccaa00cc;backdrop-filter:blur(8px);border:1.5px solid #ffffff66'
    for c in re.findall(r'background:#[0-9a-f]{6}cc;backdrop-filter:blur\(8px\);border:1\.5px solid #ffffff66', text):
        text = text.replace(c, 'background:#040c08d9;backdrop-filter:blur(8px);border:1.5px solid #e6c27aaa'); n += 1
    if n == 0:
        raise SystemExit('FERMO: waha-post.py non trova testi bianchi su fondo giallo (è cambiata la pagina del Build?)')
    note = f'/* waha-post.py (29/11, giallo sabbia del Burj Al Waha): {n} testi bianchi su fondo giallo portati a #111 */\n'
    return text.replace('</style></head><body>', note + '</style></head><body>', 1)


def club(text):
    """27/11 (Nico: «nessuno ha comprato, mettiamo il funnel per entrare nella community… lasci solo il pdf gratis», board H2,
    «più attaccato… non così staccato dal pdf gratis», «senza join for 9 month»): the page keeps only the free guide, then the
    hook «You got the guide / now learn to build it» and the THE 3D FUTURE card, whose button opens the club page (no price on
    the button: the club page says it at the end). The video, the reel, the Full, the €59 card, Stripe and the timer are hidden
    with CSS and left in the HTML, so the page script keeps finding its pieces."""
    def rep(t, old, new):
        if t.count(old) != 1:
            raise SystemExit(f'FERMO rome-post.py (club): «{old[:80]}» trovato {t.count(old)} volte invece di 1')
        return t.replace(old, new)
    if not text.startswith('---\n'):
        raise SystemExit('FERMO rome-post.py (club): la pagina non inizia col frontmatter')
    text = text.replace('---\n', "---\nimport RiyadhFuture from '../../components/RiyadhFuture.astro';\n", 1)
    m = re.search(r'<div class="steps">.*?</div>', text)
    if not m:
        raise SystemExit('FERMO rome-post.py (club): riga degli step non trovata')
    text = text.replace(m.group(0), '<div class="steps"><span class="ok"><em>✓</em>Free blueprint</span><hr class="ok"><span class="now"><em>2</em>Join THE 3D FUTURE</span></div>', 1)
    text = rep(text, '  <section class="big c1">', '  <section class="big c1 hook"><p class="b2h"><b class="hb">You got the guide</b>now learn to build it</p><p class="sub">Every step of Rome on video, inside THE 3D FUTURE</p><span class="ar">↓</span></section>\n'
               '  <div class="clubw" id="club" data-clubw><RiyadhFuture kind="rome" bg="stadium" href="/the-3d-future?ig=rome" cta="Join THE 3D FUTURE →" /></div>\n'
               '  <section class="big c1 oldreel">')
    css = ('/* rome-post.py club (27/11, Nico): only the free guide, the hook and the club */\n'
           '.offer,.join,.cta,.ctop,.csub,.bar .lbl,.bar .tm,.bar a,.hero h1,.hero .watch,.hero .vsl,.big.oldreel,.rov{display:none!important}'
           '.hero{padding-bottom:0!important}.clubw{margin:0 auto 10px;max-width:980px}'
           '.big.c1.hook{padding-top:6px!important;margin-top:0!important;text-align:center}.hook .b2h{margin:0}'
           '.hook .sub{margin:12px auto 0;max-width:30ch;font:600 clamp(15px,2.2vw,18px)/1.4 Inter,sans-serif;color:#c9d2e3}'
           '.hook .ar{display:block;margin:10px auto 0;font:800 30px/1 Inter,sans-serif;color:#f5b83d;animation:hkb 1.4s ease-in-out infinite}@keyframes hkb{50%{transform:translateY(6px)}}'
           '.hook+.clubw .ryfw{padding-top:12px;margin-bottom:24px}\n')
    return rep(text, '</style></head><body>', css + '</style></head><body>')


def natale69(text):
    """25/11 (Nico: «manca sotto la full guide in blu bello il pack da 59 euro… mettilo con card bella grande»): under the Full
    Guide, in the choice column, a big blue card of the €59 pack (the Everything we teach link, with the Rome guide and
    its skill inside; 25/11 Nico: «skill in the 59», the ★ pill like the villa), like the €59 card under the course on 3D AI Mastery (scripts/mastery-post.py). A tap chooses it and the
    payment becomes the €59 pack; the Full stays the one already chosen. Shown until Friday 27/11 23:59 like the other cards."""
    def rep(t, old, new):
        if t.count(old) != 1:
            raise SystemExit(f'FERMO waha-post.py: «{old[:80]}» trovato {t.count(old)} volte invece di 1')
        return t.replace(old, new)
    m = re.search(r'<label class="opt opt-fu on" data-o="full">.*?</label>', text)
    if not m:
        raise SystemExit('FERMO waha-post.py: riga del Full non trovata')
    card = ('<label class="opt bfc bfc59" data-o="bf"><span class="snow"></span><span class="fall"></span><span class="rib"><i></i>CHRISTMAS OFFER</span>'
            '<span class="fan fan--front fan7"><img src="/learn/dv_book_tight.webp" alt=""><img src="/learn/ro_book_tight.webp" alt=""><img src="/learn/pk_pb01.webp" alt=""><img src="/learn/pk_pb02.webp" alt="How to go viral"><img src="/learn/pk_pb03.webp" alt=""><img src="/learn/wa_book_tight.webp" alt=""></span>'
            '<span class="bh">Get everything</span><span class="skp"><b>★</b><span><strong>The Tower Builder skill included</strong><em>Claude builds your own choose-your-floor tower, step by step</em></span></span><span class="inc">Every Full guide, the Burj Al Waha one too, the Tower Builder skill and the 3 playbooks</span>'
            '<span class="pz"><s>€260</s><b>€69</b><span>-73%</span></span><span class="go" data-bfgo>Get everything · €69</span><span class="end">Christmas offer · ends 25 December at 23:59</span></label>')
    text = text.replace(m.group(0), m.group(0) + card, 1)
    # the pane on the left when the pack is chosen: the Dubai Villa book first and its line on top
    text = rep(text, '<div class="fbr"><img src="/learn/3d_book.webp" alt="The Full 3D Guide">', '<div class="fbr"><img src="/learn/wa_book_tight.webp" alt="The Full Burj Al Waha Guide">')
    text = rep(text, '<ul><li>The Full Towers Guide</li><li>The Full Tower Guide</li><li>The Full 3D Guide</li>', '<ul><li>The Full Burj Al Waha Guide + the Tower Builder skill</li><li>The Full Towers Guide</li><li>The Full Tower Guide</li><li>The Full 3D Guide</li>')
    # the script: the card is the new one, its button chooses it and goes to the email (no countdown boxes on this card)
    old = re.search(r"\{ const bfEnd = Date\.parse\('2026-11-27T23:59:59\+01:00'\), bfCard = document\.querySelector\('\[data-bft\]'\).*?bt\(\); setInterval\(bt, 1000\) \}\n", text, re.S)
    if not old:
        raise SystemExit('FERMO waha-post.py: script del Black Friday non trovato')
    new = ("{ const bfEnd = Date.parse('2026-12-25T23:59:59+01:00'), bfCard = document.querySelector('.opt.bfc59')\n"
           "  if (bfCard && Date.now() < bfEnd) { document.documentElement.classList.add('bf')\n"
           "    document.querySelectorAll('.p-all .pr b').forEach(b => b.textContent = '€69'); document.querySelectorAll('.p-all .fanstk b').forEach(b => b.textContent = '-73%'); document.querySelectorAll('.p-all .fanstk small').forEach(b => b.textContent = 'CHRISTMAS')\n"
           "    const go = bfCard.querySelector('[data-bfgo]'); if (go) go.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); bfCard.click(); setTimeout(() => { const t = document.querySelector('[data-em]') || document.querySelector('[data-pay]'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, 50) }) }\n")
    text = text.replace(old.group(0), new, 1)
    # blue and big (Nico), on the yellow page: the light, the ribbon, the price and the button in the blue of the €59 card
    css = ('.opt.bfc59{margin:18px 0 18px;padding:22px 18px 18px;border-radius:22px;background:radial-gradient(120% 80% at 50% 0%,#7a0d16 0%,#3b050a 55%,#140204 100%)!important;border:2px solid #e11d2e!important;box-shadow:0 0 0 6px #e11d2e22,0 28px 70px -22px #e11d2ecc!important}'
           '.opt.bfc59.on{box-shadow:0 0 0 6px #ff5a5f55,0 28px 70px -16px #e11d2eee!important}'
           '.bfc59 .rib{background:linear-gradient(180deg,#e11d2e,#b3121f)!important;color:#fff!important;font-size:12.5px!important;padding:7px 14px!important}'
           '.bfc59 .fan.fan--front{height:190px;width:300px;margin:14px auto 8px}'
           '.bfc59 .fan.fan--front img{bottom:8px;width:70px;filter:brightness(.72)!important;box-shadow:0 10px 20px #000c,0 0 0 1px #ffffff14!important}'
           '.bfc59 .fan.fan--front img:nth-child(1){left:30px;transform:rotate(-18deg) translateY(2px);z-index:1}'
           '.bfc59 .fan.fan--front img:nth-child(2){left:115px;transform:translateY(-70px);z-index:0}'
           '.bfc59 .fan.fan--front img:nth-child(3){left:200px;transform:rotate(18deg) translateY(2px);z-index:1}'
           '.bfc59 .fan.fan--front img:nth-child(4){left:102px;width:96px;bottom:0;z-index:3;filter:none!important;transform:none;box-shadow:0 0 0 2px #ff5a5f,0 0 34px #e11d2eaa,0 14px 26px #000c!important}'
           '.bfc59 .bh{font-size:34px!important;margin-top:10px!important}'
           '.bfc59 .inc{font-size:14px!important;color:#ffe3e3!important;max-width:330px;margin-left:auto!important;margin-right:auto!important}'
           '.bfc59 .pz{margin-top:12px!important}.bfc59 .pz s{color:#d9a3a6!important;font-size:22px!important}'
           '.bfc59 .pz b{color:#ff5a5f!important;font-size:60px!important;text-shadow:0 0 30px #e11d2e88!important}'
           '.bfc59 .go{height:62px!important;font-size:18px!important;color:#fff!important;background:linear-gradient(180deg,#e11d2e,#b3121f)!important;box-shadow:inset 0 0 0 1px #ffd1d140,0 16px 36px -12px #e11d2ecc!important}'
           '.bfc59 .end{color:#ffd1d1!important;font-size:12.5px!important}'
           '.bfc59 .ck{display:none}'
           '/* 29/11 (Nico): the Christmas card of the site in December (global.css html.px-xmas): red velvet and gold, the soft snow cap of /xmas/snow-mask.svg, snow falling slowly */'
           '.opt.bfc59{position:relative;overflow:hidden;background:radial-gradient(120% 140% at 15% 0%,#a51a27 0%,#730f19 55%,#4e0a11 100%)!important;border:2px solid #f6d58a!important;box-shadow:0 0 0 6px #f6d58a22,0 30px 60px -28px rgba(80,6,14,.75)!important}'
           '.opt.bfc59.on{box-shadow:0 0 0 6px #f6d58a55,0 30px 60px -22px rgba(120,10,20,.85)!important}'
           '.bfc59 .snow{position:absolute;z-index:3;left:0;right:0;top:-6px;height:24px;background:#fff;-webkit-mask:url(/xmas/snow-mask.svg) repeat-x 0 0/120px 24px;mask:url(/xmas/snow-mask.svg) repeat-x 0 0/120px 24px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.16));pointer-events:none}'
           '.bfc59 .fall{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(1.8px 1.8px at 10% 20%,rgba(255,255,255,.9) 50%,transparent 55%),radial-gradient(1.3px 1.3px at 32% 64%,rgba(255,255,255,.75) 50%,transparent 55%),radial-gradient(2.2px 2.2px at 56% 30%,rgba(255,255,255,.85) 50%,transparent 55%),radial-gradient(1.4px 1.4px at 78% 76%,rgba(255,255,255,.7) 50%,transparent 55%),radial-gradient(1.7px 1.7px at 90% 12%,rgba(255,255,255,.8) 50%,transparent 55%),radial-gradient(1.2px 1.2px at 44% 92%,rgba(255,255,255,.7) 50%,transparent 55%);background-size:220px 160px;animation:wa-fall 9s linear infinite}'
           '@keyframes wa-fall{from{background-position:0 0}to{background-position:30px 160px}}@media (prefers-reduced-motion:reduce){.bfc59 .fall{animation:none}}'
           '.bfc59>*:not(.snow):not(.fall){position:relative;z-index:2}.bfc59 .fan.fan--front{position:relative}'
           '.bfc59 .rib{margin-top:16px!important;background:#f6d58a!important;color:#3b0a0f!important}'
           '.bfc59 .pz b{color:#f6d58a!important;text-shadow:0 0 26px #f6d58a55!important}.bfc59 .pz span{background:linear-gradient(180deg,#f8de9a,#d9a94a)!important;color:#3b0a0f!important}'
           '.bfc59 .go{background:linear-gradient(180deg,#f8de9a,#d9a94a)!important;color:#3b0a0f!important;box-shadow:0 16px 36px -12px #d9a94acc!important}'
           '.bfc59 .end{color:#f6d58a!important}.bfc59 .skp{border-color:#f6d58a!important;background:#f6d58a1a!important}.bfc59 .skp b{background:#f6d58a!important;color:#3b0a0f!important}.bfc59 .skp strong{color:#f6d58a!important}'
           '.bfc59 .fan.fan--front img:nth-child(4){box-shadow:0 0 0 2px #f6d58a,0 0 34px #f6d58a88,0 14px 26px #000c!important}'
           '/* 29/11 (Nico: «metti anche gli altri libri dietro per riempire… si deve vedere bene HOW TO GO VIRAL»): six books, none darkened, How to go viral in front on the left */'
           '.bfc59 .fan.fan7{height:236px!important;width:360px!important}'
           '.bfc59 .fan.fan7 img{filter:none!important;bottom:6px;box-shadow:0 10px 22px #000c,0 0 0 1px #ffffff1f!important}'
           '.bfc59 .fan.fan7 img:nth-child(1){left:6px;width:76px;transform:rotate(-26deg) translateY(16px);z-index:1}'
           '.bfc59 .fan.fan7 img:nth-child(2){left:278px;width:76px;transform:rotate(26deg) translateY(16px);z-index:1}'
           '.bfc59 .fan.fan7 img:nth-child(3){left:138px;width:84px;transform:translateY(-92px);z-index:1}'
           '.bfc59 .fan.fan7 img:nth-child(4){left:44px;width:100px;transform:rotate(-12deg) translateY(-4px);z-index:2}'
           '.bfc59 .fan.fan7 img:nth-child(5){left:216px;width:100px;transform:rotate(12deg) translateY(-4px);z-index:2}'
           '.bfc59 .fan.fan7 img:nth-child(6){left:124px;width:112px;bottom:0;transform:none;z-index:3;box-shadow:0 0 0 2px #f6d58a,0 0 34px #f6d58a88,0 14px 26px #000c!important}'
           '@media (max-width:620px){.bfc59 .fan.fan7{zoom:.78}}@media (max-width:380px){.bfc59 .fan.fan7{zoom:.7}}'
           '/* 29/11 (Nico: «il libro in 2d… è sempre tutto un libro»): the free guide in step 1 as a real book */'
           '.fg img.fb3{object-fit:contain!important;border-radius:0!important;box-shadow:none!important;filter:drop-shadow(6px 10px 10px #000b)}'
           # 25/11 (Nico: «attento che quello sopra sborda fuori a destra in alto»): the -80% badge of the Full row inside the column
           '.right .opt .off{right:6px!important}'
           # 25/11 (Nico: «metti che c'è anche skill included… con una pill e tipo stellina prima»)
           '.bfc59 .skp{display:inline-flex;align-items:center;gap:8px;margin:12px auto 2px;padding:8px 14px 8px 11px;border-radius:999px;background:#ffffff1a;border:1.5px solid #ffffff;color:#fff;font:800 13.5px/1.25 Inter,sans-serif;text-align:left;box-shadow:0 0 22px -6px #ffffff66}'
           '.bfc59 .skp b{display:grid;place-items:center;width:22px;height:22px;flex:none;border-radius:50%;background:#fff;color:#b3121f;font:900 13px/1 Inter,sans-serif}'
           # 25/11 (Nico: «si deve capire meglio cosa fa la skill», scelta P2): the name in yellow and what it does under it
           '.bfc59 .skp{border-radius:18px;padding:11px 16px 11px 12px}'
           '.bfc59 .skp strong{display:block;font:900 15.5px/1.2 Inter,sans-serif;color:#fff;letter-spacing:.01em}'
           '.bfc59 .skp em{display:block;margin-top:3px;font:600 13px/1.3 Inter,sans-serif;font-style:normal;color:#fff}'
           '@media (min-width:821px){.bfc59 .fan.fan--front{transform:scale(1.1);transform-origin:50% 100%}}\n')
    return rep(text, '</style></head><body>', css + '</style></head><body>')


def sempre599(text):
    """25/11 (Nico: «lascialo sempre a 5,99 ok? non fare il 9,99»): the Full Rome stays €5.99 for good, there is no €9.99
    product on Stripe. So the page never switches to the day-after price, and every countdown of the launch price goes,
    because a timer on a price that never ends would be a lie: the big timer at the top with «Then the Full Guide goes back
    to €29», «Launch price ends in» in the bar and in the choice column, the line «Launch price · from Sunday €9.99».
    The Black Friday card keeps its own real end (Friday 27/11)."""
    import re as _re
    m = _re.search(r"window\.__ry2 = Date\.now\(\) > Date\.parse\('[^']+'\)[^\n]*", text)
    if not m:
        raise SystemExit('FERMO rome-post.py: riga del prezzo del giorno dopo (__ry2) non trovata')
    text = text.replace(m.group(0), "window.__ry2 = false // 25/11 (Nico): «lascialo sempre a 5,99», no €9.99", 1)
    m = _re.search(r"\nif \(window\.__ry2\) \{ LINK\.full = [^\n]*", text)
    if not m:
        raise SystemExit('FERMO rome-post.py: riga dei link del giorno dopo non trovata')
    text = text.replace(m.group(0), '', 1)
    m = _re.search(r'\s*<p class="rvl">.*?</p>', text)
    if not m or 'Launch price' not in m.group(0):
        raise SystemExit('FERMO rome-post.py: riga «Launch price · from …» non trovata')
    text = text.replace(m.group(0), '', 1)
    css = ('/* waha-post.py (29/11, Nico: sempre 5,99): no launch countdown anywhere */\n'
           '.hero .ctop,.hero .csub,.right .tml,.right [data-t3],.bar .lbl,.bar .tm{display:none!important}\n')
    return text.replace('</style></head><body>', css + '</style></head><body>', 1)
