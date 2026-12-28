#!/usr/bin/env python3
"""Copia per progetto del funnel 3D AI Mastery (Nico 2-3/12 e 6/12, regola fissa).

Ogni reel nuovo porta a una COPIA della Mastery di oggi: stessa pagina, stesso VSL generale (copertine neutre M3),
stesso Stripe, stessa grazie e consegna (lo slug resta the-3d-ai-mastery). Cambiano solo:
  - lo sfondo dell'opt-in e le copertine dei libri (gratis, Full, libro dritto del ventaglio) = una scena del reel;
  - l'immagine di condivisione og/<id>.jpg;
  - «Our reel» = i primi 10 s del reel del progetto e «Comment “PAROLA”»;
  - ?k=<id> segna le mail di questa pagina.
Si riparte SEMPRE dalla Mastery di oggi: rilanciare lo script dopo ogni modifica alla Mastery rifà tutte le copie.

Uso:  scripts/mastery-copia.py <id> --prefix xx --word PAROLA --reel <video.mp4> [--data 6dic]
      scripts/mastery-copia.py --tutte        (rifà tutte le copie scritte in COPIE qui sotto)
Immagini (public/learn/<prefix>_cover_book, _free_book_tight, _book_tight, _flat, _hero, _hero_mobile .webp e public/og/<id>.jpg):
  ~/Desktop/Studio Assets/06 Documents/Blueprint/Omnya 3D AI Mastery/cover/progetti-6dic (fai.py, sito.py).
"""
import argparse, colorsys, os, re, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_OPT = os.path.join(R, 'src/pages/the-3d-ai-mastery.astro')
SRC_WATCH = os.path.join(R, 'src/pages/the-3d-ai-mastery/watch.astro')
SP = os.path.expanduser('~/Desktop/Social Posts/Settimana 5-9 dic/TUTTO 7-9 dic/')
# id: (prefisso, parola, reel, data, nome del progetto per i commenti, gancio messo sopra al reel finché non è uscito)
# Dopo che il reel esce: rimettere i primi 10 s del reel vero preso da Instagram (r_<id>_<data>.mp4), come per Manta e Waha.
COPIE = {
    # /manta (2/12): copertine blu già approvate (manta-2dic) e il reel vero già preso da Instagram
    'manta': ('mt', 'RESORT', '/learn/watch/r_manta_2dic.mp4', '2dic', 'Manta Retreat', None),
    'f1': ('f1', 'F1', SP + '04 Dom 6 - 13.00 e 18.30 TRIAL F1/video.mp4', '6dic', 'F1 Yas Marina choose your seat', SP + '04 Dom 6 - 13.00 e 18.30 TRIAL F1/13.00 gancio A normale.png'),
    'marina': ('mw', 'DUBAI', SP + '09 Lun 13.00 TRIAL - Marina Wave/09 video.mp4', '6dic', 'Marina Wave', SP + '09 Lun 13.00 TRIAL - Marina Wave/09 M1 gancio A normale.png'),
    'clouds': ('cl', 'CLOUDS', SP + '12 Mar 18.00 REEL NORMALE - Alta Selva/12 video.mp4', '6dic', 'Alta Selva, the tower above the clouds', SP + '12 Mar 18.00 REEL NORMALE - Alta Selva/12 R2 gancio A normale.png'),
    # 11/12 Burj Al Waha v2 quadrato (reel «Floor plans are dead», trial X1, terzo): parola TOWER
    'tennis': ('te', 'TENNIS', '/learn/watch/r_tennis_preview.mp4', 'preview', 'Omnya Invitational, choose your seat', None),
    'floorplans': ('wh', 'TOWER', '/learn/watch/r_floorplans_11dic.mp4', '11dic', 'Burj Al Waha, choose your floor', None),
    # 14/12 Palm Villas (reel «Floor plans are dead» + trial «This combo is crazy»): parola PALM; «Our reel» = primi 10 s del reel N1 col gancio già dentro
    'palm': ('pv', 'PALM', '/learn/watch/r_palm_14dic.mp4', '14dic', 'Palm Villas, choose your villa', None),
    # /afterlight (16/12): 32 Afterlight, concerto choose your seat, parola TICKET; reel = primi 10 s del film col gancio «The future of concert ticketing» finché non esce il reel vero
    'afterlight': ('al', 'TICKET', '/learn/watch/r_afterlight_1612ig.mp4', '1612ig', 'Afterlight, choose your seat', None),   # 16/12 sera: reel vero DhBKQGGNoT2
    # /jet (17/12): 36 Private Jet, choose your jet, parola PLANE (/plane è il funnel vecchio dell'aereo); reel = clip Kling C3+C4 (decollo e fusoliera, 10 s, senza card) col gancio S4
    # (loghi ChatGPT + Higgsfield + Kling) finché non esce il reel vero
    # 17/12 sera (Nico): /jet vende la sua guida, la 3D Plane Guide (gratis + Full 5,99 + skill 4 €): libri jp_* e i testi di TESTI['jet'] qui sotto
    'jet': ('jp', 'PLANE', '/Volumes/LaCie/In corso/Private Jet - Scegli il tuo jet (17-12)/Film/anteprima_reel_jet_10s.mp4', '1712', 'Private Jet, choose your jet', '/Volumes/LaCie/36 Private Jet Choose your jet/Jet 5 post PLANE/1 S4 REEL - GPT Higgsfield Kling 4.5/gancio.png'),
    # /sky (18/12): Burj Al Waha, il video nuovo che scende dalle nuvole, parola SKY (trial → questa guida col pop-up community;
    # reel normali → /sky/club). Copertine wh_ del Burj Al Waha; reel = primi 10 s del 9:16 col gancio B1 finché non esce il reel vero
    'sky': ('wh', 'SKY', '/Volumes/LaCie/29 Burj Al Waha v2 · reel come Alta Selva/Video nuovo · nuvole e retro/Social/Burj Al Waha · dalle nuvole · 9x16 senza gancio (60 fps).mp4', '1812', 'Burj Al Waha, from the clouds', '/Volumes/LaCie/29 Burj Al Waha v2 · reel come Alta Selva/Video nuovo · nuvole e retro/Social/6 post SKY/3 Trial · Real estate agents learn this before 2027 🤓/gancio · Real estate agents learn this before 2027 🤓.png'),
    # /steal-our-tower (21/12, Nico): guida nuova «Steal Our Tower Method» (torre L2 Dubai, foto madre centrale all'alba), parola TOWER, pop-up community come /jet.
    # Reel = 10 s della foto eroe finché non esce il reel vero. Solo il PDF gratis è nuovo (free-tower-method); Full e Stripe restano quelli della Mastery
    # finché Nico non dice di fare i prodotti della guida.
    'steal-our-tower': ('st', '3D', '/Volumes/LaCie/In corso/Lusso architettura (20-12)/funnel-steal-our-tower/anteprima_reel_tower_10s.mp4', '2112', 'Steal Our Tower Method', None),
    # /opus (27/12, Nico): only the video page (/opus/watch), the opt-in stays the static /opus. Word OPUS, orange, its own Full (Opus 5.6 Mastery 5,99),
    # «Everything we teach» at 69 € and then Skool, the windows of /opus/guide (public/opus/a/offerte.js and paga.js)
    'opus': ('om', 'OPUS', '/learn/watch/r_opus_2712.mp4', '2712', 'Engadina chalet, choose your chalet', None),
    # /nayra (28/12, Nico: «copia quello dello chalet ma coi colori, le copertine e le foto della villa»): the same as /opus with the Dubai Hills villa,
    # lagoon and gold, word VILLA; same Stripe prices of /opus, the PDF with the villa cover (edition 'villa' in api/embed-checkout.js)
    'nayra': ('nv', 'VILLA', '/learn/watch/r_nayra_2812.mp4', '2812', 'Nayra Lagoons, choose your villa', None),
    'train': ('tn', 'TRAIN', SP + '06 Mer 13.00 TRIAL - treno tre strati/06 video con pills.mp4', '6dic', 'Dream of the Desert train', SP + '06 Mer 13.00 TRIAL - treno tre strati/06 gancio A normale.png'),
}

# 16/12 (Nico): solo per /afterlight l'accento blu diventa il viola-rosa del video (gli altri progetti restano blu).
# Cambia solo i colori scritti nelle due pagine; card Skool e componenti condivisi restano come sono.
SOLO_VIDEO = {'opus', 'nayra'}
ACCENTI = {
    'opus': [('2f7bff', 'e0703f'), ('176bff', 'cf5a2a'), ('4081f3', 'ee8a5c'), ('0055eb', 'b0441b'), ('97bdfe', 'ffc7ad'), ('cfe0ff', 'ffe3d5'), ('040914', '0f0a08'),
             ('47,123,255', '224,112,63'), ('47, 123, 255', '224, 112, 63'), ('64,129,243', '238,138,92'), ('3d8bff', 'f59a70'), ('1f5bff', 'cf5a2a'), ('9fd8ff', 'ffd9c4'),
             ('5fb4ff', 'f8ab85'), ('2071ff', 'e0703f'), ('70a4ff', 'f8ab85'), ('0a84ff', 'ee8a5c'), ('2997ff', 'f59a70'), ('050914', '100a08'), ('040c21', '1a0d07'),
             ('0a1021', '1a100b'), ('95,180,255', '248,171,133'), ('273048', '4a3024'),
             ('242b40', '3a261c'), ('c9d2e3', 'e6d6cd'), ('0a0d16', '140c08'), ('e6ebf5', 'f5ebe6'), ('080b13', '120a07'), ('0b1226', '1d1009'), ('eef2fa', 'faf3ef'), ('cfd8e6', 'e6d8cf'), ('090d1a', '160d09'), ('0c1733', '2a150b'), ('0c142c', '24130b'), ('eff5ff', 'fff4ee'), ('0b1530', '28140b'), ('090d17', '150c08'), ('beceeb', 'ebcfbe'), ('071d57', '5a2814'), ('08122c', '2a130a'), ('0b101d', '140b08'), ('dfe6f1', 'f1e6df'), ('172d67', '6b3018'), ('353c50', '50392d'), ('c3d8ff', 'ffd6c3'), ('9bbffd', 'fdbf9b'), ('71a5ff', 'ffa571'), ('070d1d', '1a0d07'), ('0a1022', '1c0f09'), ('d5dbe7', 'e7dbd5'),
             # the pop-up of the skill in orange too (Nico 27/12: «non viola ma arancione»)
             ('05010f', '0c0604'), ('070214', '100805'), ('0b0618', '160c07'), ('0e0621', '1c0f09'), ('140a2b', '26140d'), ('150a2e', '28160d'), ('1d0f3d', '371d12'), ('6d28d9', 'd25425'), ('7029f0', 'e55c29'), ('7c3aed', 'e66535'), ('8b5cf6', 'eb815a'), ('9d5cff', 'ec8762'), ('a974ff', 'ee9676'), ('b794ff', 'f1ab91'), ('bfb3dc', 'd7b5a8'), ('c4a6ff', 'f5c3b0'), ('c9b2ff', 'f7cbba'), ('e2d1ff', 'fae0d6'), ('e6dcfa', 'fae4dc'), ('e9ddff', 'fbe8e1'), ('f4efff', 'fdf4f1')],
    'afterlight': [('2f7bff', '8b3cf0'), ('176bff', '7a2be6'), ('4081f3', '9a4cf5'), ('0055eb', '6a1fd0'), ('97bdfe', 'd2a8ff'),
                   ('cfe0ff', 'efdcff'), ('040914', '0c0614'), ('47,123,255', '139,60,240'), ('47, 123, 255', '139, 60, 240'),
                   ('64,129,243', '154,76,245'), ('3d8bff', 'a052ff'), ('1f5bff', '7a2be6'), ('9fd8ff', 'e3b8ff'), ('5fb4ff', 'c77dff'),
                   ('2071ff', '8b3cf0'), ('70a4ff', 'c58bff'), ('0a84ff', '9a4cf5'), ('2997ff', 'c58bff'), ('050914', '0d0614'),
                   ('040c21', '12061f'), ('0a1021', '120a1c'), ('95,180,255', '199,125,255')],
}

# 16/12 (Nico, riga PA J1 T1): solo su queste pagine video, dopo 10 s esce la card della community Skool senza prezzo
# (foglio che sale dal basso); «Join» apre in un pop-up il funnel community /palm/club da scorrere, con la X.
POPUP = {'afterlight', 'palm', 'floorplans', 'jet', 'sky', 'steal-our-tower'}   # 17/12 Nico: anche /jet («usa il nuovo funnel quello col popup»)
#   # 16/12 sera Nico: anche su Palm e sul Burj Al Waha (TOWER) che va tanto

# 16/12 sera (Nico: «la copertina nei DM è schiacciata»): anteprima del link LARGA 1200x630 come dichiara Base.astro, nome nuovo così
# Instagram non riusa quella quadrata già vista.
OG = {'afterlight': '/og/afterlight-v2.jpg', 'palm': '/og/palm-v2.jpg', 'jet': '/og/jet-v4.jpg', 'steal-our-tower': '/og/steal-our-tower.jpg'}   # 17/12 sera: jet-v4 = il libro 3D Plane Guide   # palm: la larga del 14/12 (cover/progetti-6dic/palm/og_palm_largo.jpg) al posto della quadrata

# 17/12 sera (Nico: «facciamo la guida per il jet plane, ormai tutti i follower hanno la 3D AI Mastery… steal our plane method…
# fai quella gratis solita e quella per full guide a 5,99 più 4 euro di skill, la skill è sempre la solita»): SOLO su /jet la guida
# venduta e regalata è la 3D Plane Guide (nome scelto da Nico). Cambiano: «Steal our 3D Plane Guide», il PDF gratis (free-jet), i nomi e le righe della guida,
# i due prodotti Stripe (full-jet 5,99 e full-jet-skill 9,99, pop-up della skill +4 € come la Mastery). VSL, pop-up Skool, grazie e
# Get everything restano quelli della Mastery. Ogni riga deve trovare il suo testo una volta sola, o lo script si FERMA.
JET_RIGHE = ('<li>Build the three jets with Claude Code in real metres, from the makers\' brochures</li>'
             '<li>The Global 7500 cabin in Blender: four rooms, baked light, ready for the web</li>'
             '<li>Every photo from the 3D with Seedream 5.5, our exact prompts</li>'
             '<li>Four rooms in 360 you turn around in, and how we hide the seams</li>'
             '<li>Every clip from photo to photo with Kling 4.0, and what each one cost</li>'
             '<li>The page that never waits, and the checklist before you post</li>')
# 21/12: the rows of the Full Steal Our Tower Method, from its 8 chapters
TOWER_RIGHE = ('<li>Choose a real plot on the map, between the real towers around it</li>'
               '<li>Bring the real place into 3D with Claude, then build the tower and its base</li>'
               '<li>Test every view for free before you spend a single credit</li>'
               '<li>The mother photo with Seedream 5.5, and every other photo from it</li>'
               '<li>The clips from start to end with Kling, above the fog and around the tower</li>'
               '<li>The graphics on top, and every prompt we used</li>')
MX_RIGHE = ('<li>Build any 3D with Claude, step by step, even if you\'ve never opened a 3D program</li><li>Your subject in real measures: a building, an interior, a product, a vehicle or a whole place</li>'
            '<li>Turn it into a choice people stop for: pick a seat, a floor, a room or a colour</li><li>Make every 3D frame a real photo and every move a seamless clip</li>'
            '<li>Record your page as a reel at 24 fps, frame by frame</li><li>Every prompt, every check, and what each photo and clip really costs</li>')
NAYRA_RIGHE = ('<li>The page of the reel: pick a plot, then the villa, then walk into the rooms</li>'
               '<li>A house from real measures, its light and one camera flight, all in Blender with Claude</li>'
               '<li>The same tour at three levels: simple 3D, detailed 3D and real footage</li>'
               '<li>From a 3D frame to a photo, and from two photos to a clip</li>'
               '<li>How to talk to Opus 5.6, and how to cut the tour into a reel</li>'
               '<li>The prompts, what each project cost and the mistakes we made</li>')
OPUS_RIGHE = ('<li>A house from real measures, its light and one camera flight, all in Blender with Claude</li>'
              '<li>The same tour at three levels: simple 3D, detailed 3D and real footage</li>'
              '<li>A page that runs live, where people pick the plot and then the villa</li>'
              '<li>From a 3D frame to a photo, and from two photos to a clip</li>'
              '<li>How to talk to Opus 5.6, and how to cut the tour into a reel</li>'
              '<li>The prompts, what each project cost and the mistakes we made</li>')
CAPODANNO = (".stk{display:none!important}html body .pane .pacp{display:block!important;width:100%!important;max-width:400px!important;height:auto!important;margin:14px auto 18px!important;border-radius:0;box-shadow:none!important;transform:none!important}.pane .t{text-wrap:balance}.right .opt.opt-fu b{font-size:15px;line-height:1.22;text-wrap:balance}.pane .t .hb2{padding-right:.12em}"
             "html body .opt.opt.bfc{padding-top:20px;background:radial-gradient(90% 60% at 50% 42%,#5a35108c,#0000 70%),radial-gradient(130% 90% at 50% 0%,#27204d 0%,#100d26 48%,#07060f 100%)!important;border-color:#f6d58a!important;box-shadow:0 0 0 6px #f6d58a22,0 30px 70px -26px #000,0 0 60px -14px #f6b45a88!important}"
             "html body .opt.opt.bfc.on{box-shadow:0 0 0 6px #f6d58a66,0 30px 70px -20px #000,0 0 80px -8px #f6b45acc!important}"
             "html body .opt.bfc>.fuochi{position:absolute!important;inset:0;width:100%;height:100%;z-index:1!important;pointer-events:none}"
             "html body .opt.bfc .rib{margin-top:4px!important;color:#241503!important;box-shadow:0 0 30px #f6d58a88}html body .opt.bfc .rib i{background:#e0703f;box-shadow:0 0 0 3px #e0703f44}"
             "html body .opt.bfc .inc{color:#f4e6c6!important}html body .opt.bfc .pz s{color:#b8ab95!important}html body .opt.bfc .pz span,.opt.bfc .go{color:#241503!important}html body .opt.bfc .go{margin-bottom:6px}"
             ".oppure{display:flex;align-items:center;gap:12px;margin:20px 2px 18px;font:700 13px Poppins;color:#ffd9c4}.oppure:before,.oppure:after{content:'';flex:1;height:1px;background:#ffc7ad4d}"
             "html:not(.bf) .oppure{display:none}.right .opt.opt-fu{margin-bottom:14px}")
TESTI = {
    'steal-our-tower': {
        'opt': [
            ('title="How to build any 3D with Claude, step by step"', 'title="How to build the tower with Claude, step by step"'),
            ('description="Steal our 3D method: the free 3D AI Mastery guide, and the full course that shows you how to build any interactive 3D with Claude, step by step."',
             'description="Steal Our Tower Method: the free guide that shows you how we built the tower on the Dubai coast, with Claude, step by step."'),
            ('ogAlt="3D AI Mastery, the free guide: how to build any 3D with Claude, step by step"', 'ogAlt="Steal Our Tower Method, the free guide: how to build the tower with Claude, step by step"'),
            ('free="free-mastery"', 'free="free-tower-method" mailAs="FREE Steal Our Tower Method|omnya-lab-steal-our-tower-method-free.pdf"'),
            ('word="3D"', 'word="Tower" stamp="" last="Method"'),
        ],
        'watch': [
            ('content="3D AI Mastery, the free guide: how to build any 3D with Claude, step by step"', 'content="Steal Our Tower Method, the free guide: how to build the tower with Claude, step by step"'),
            ('/learn/free/omnya-lab-3d-ai-mastery-free-guide.pdf', '/learn/free/omnya-lab-steal-our-tower-method-free.pdf'),
            ('<span>The 3D AI Mastery Guide · PDF</span>', '<span>Steal Our Tower Method · PDF</span>'),
            ('>Get the full course<i class="dot"></i>', '>Get the Full guide<i class="dot"></i>'),
            ('<h2 style="text-align:center">GET THE FULL COURSE NOW</h2>', '<h2 style="text-align:center">GET THE FULL GUIDE NOW</h2>'),
            ('<p class="csub">Then the course goes up to €9.99</p>', '<p class="csub">Then the guide goes up to €9.99</p>'),
            ('<span><em>3</em>Full course</span>', '<span><em>3</em>Full guide</span>'),
            ('by <b class="hb2">following the full course</b>', 'by <b class="hb2">following the Full guide</b>'),
            ('<div class="t">3D AI Mastery, <i class="hb2">the full course</i></div>', '<div class="t">Steal Our Tower Method, <i class="hb2">the Full version</i></div>'),
            (MX_RIGHE, TOWER_RIGHE),
            ('alt="3D AI Mastery"', 'alt="Steal Our Tower Method"'),
            ('<b>3D AI Mastery</b><small>The full course, step by step</small>', '<b>Steal Our Tower Method</b><small>The Full guide, step by step</small>'),
            ('· the course arrives here</span>', '· the guide arrives here</span>'),
            ('Pay €5.99 · Get the course', 'Pay €5.99 · Get the guide'),
            ("['€9.99', '-66%', 'the course'] : ['€5.99', '-80%', 'the course']", "['€9.99', '-66%', 'the guide'] : ['€5.99', '-80%', 'the guide']"),
            ("'Write your email so we can send you the course'", "'Write your email so we can send you the guide'"),
            # 21/12: Stripe made by the coordinator after Nico's go: full-tower 5,99 and full-tower-skill 9,99 (pop-up +4 € like the Mastery)
            ("const LINK = {'full': 'https://buy.stripe.com/4gM5kCckZ3bW7xQ8ap8so1a', 'fs': 'https://buy.stripe.com/14A14m70FfYIcSaaix8so1l',",
             "const LINK = {'full': 'https://buy.stripe.com/5kQeVc4Sx4g0g4m4Yd8so1z', 'fs': 'https://buy.stripe.com/9B65kCdp33bW2dw2Q58so1A',"),
            ("PID = {'full': 'full-mastery', 'fs': 'full-mastery-skill',", "PID = {'full': 'full-tower', 'fs': 'full-tower-skill',"),
            ("body: JSON.stringify({ update: csNow, p: 'full-mastery-skill' })", "body: JSON.stringify({ update: csNow, p: 'full-tower-skill' })"),
        ],
    },
    'opus': {
        'opt': [],
        'watch': [
            ('content="3D AI Mastery, the free guide: how to build any 3D with Claude, step by step"', 'content="How to use Opus 5.6 to build 3D, the free guide"'),
            ('/learn/free/omnya-lab-3d-ai-mastery-free-guide.pdf', '/learn/free/omnya-lab-how-to-use-opus-5-6-free.pdf'),
            ('<span>The 3D AI Mastery Guide · PDF</span>', '<span>How to use Opus 5.6 · PDF</span>'),
            ('>Get the full course<i class="dot"></i>', '>Get the Full guide<i class="dot"></i>'),
            ('<h2 style="text-align:center">GET THE FULL COURSE NOW</h2>', '<h2 style="text-align:center">GET THE FULL GUIDE NOW</h2>'),
            ('<span><em>3</em>Full course</span>', '<span><em>3</em>Full guide</span>'),
            ('by <b class="hb2">following the full course</b>', 'by <b class="hb2">following the Full guide</b>'),
            ('<div class="t">3D AI Mastery, <i class="hb2">the full course</i></div>', '<div class="t">Build any interactive 3D <i class="hb2">with Opus 5.6</i></div>'),
            (MX_RIGHE, OPUS_RIGHE),
            ('alt="3D AI Mastery"', 'alt="Opus 5.6 Mastery"'),
            ('<b>3D AI Mastery</b><small>The full course, step by step</small>', '<b>Build any interactive 3D with Opus 5.6</b><small>The Full guide, step by step on four real projects</small>'),
            ('· the course arrives here</span>', '· the guide arrives here</span>'),
            ('Pay €5.99 · Get the course', 'Pay €5.99 · Get the guide'),
            ("['€9.99', '-66%', 'the course'] : ['€5.99', '-80%', 'the course']", "['€9.99', '-66%', 'the guide'] : ['€5.99', '-80%', 'the guide']"),
            ("'Write your email so we can send you the course'", "'Write your email so we can send you the guide'"),
            ("const LINK = {'full': 'https://buy.stripe.com/4gM5kCckZ3bW7xQ8ap8so1a',", "const LINK = {'full': 'https://buy.stripe.com/5kQ7sK84J9Ak19s0HX8so1E',"),
            ("PID = {'full': 'full-mastery', 'fs': 'full-mastery-skill',", "PID = {'full': 'full-opus', 'fs': 'full-opus-skill',"),
            ("'fs': 'https://buy.stripe.com/14A14m70FfYIcSaaix8so1l', 'all'", "'fs': 'https://buy.stripe.com/aFabJ03Ot27S19s76l8so1F', 'all'"),
            ("'all': 'christmas-pack', 'bf': 'christmas-pack'}", "'all': 'everything', 'bf': 'everything'}"),
            # the guide is new and was never sold at €29: no struck price
            ('<div class="pr"><s>€29</s><b>€5.99</b> · you save €23</div>', '<div class="pr"><b>€5.99</b></div>'),
            ('<strong>€5.99</strong><s>€29</s></span><span class="off">-80%</span>', '<strong>€5.99</strong></span>'),
            # 27/12 sera (Nico: «offerta di Capodanno come quella di Natale, coi fuochi, e sotto due card piccole come nei primi funnel»): the big card on top,
            # then the Full; the skill is offered by the usual pop-up on Pay. No end date is written: from 7 January the card goes away by itself
            ('<div class="pane p-all" data-p="all"><div class="t">The course <i class="hb2">+ 3 playbooks</i></div><div class="pr"><s>€244</s><b>€69</b> · Black Friday</div>',
             '<div class="pane p-all" data-p="all"><div class="t">Everything <i class="hb2">we teach</i></div><div class="pr"><b>€69</b></div>'),
            ('<ul><li>3D AI Mastery, the full course</li>', '<ul><li>All 16 Full guides, Opus 5.6 Mastery included</li><li>9 builder skills for Claude</li>'),
            ("'2026-12-25T23:59:59+01:00'), bfCard", "'2027-01-06T23:59:59+01:00'), bfCard"),
            ('<span class="snow"></span><span class="fall"></span><span class="rib"><i></i>CHRISTMAS OFFER</span>', '<canvas class="fuochi" aria-hidden="true"></canvas><span class="rib"><i></i>NEW YEAR OFFER</span>'),
            ('<span class="inc">Every Full guide, this course, the 3 playbooks and all 8 Builder skills</span><span class="pz"><s>€260</s><b>€69</b><span>-73%</span></span>',
             '<span class="inc">All 16 Full guides, Opus 5.6 Mastery included, the 3 playbooks and 9 skills for Claude</span><span class="pz"><s>€351</s><b>€69</b><span>-80%</span></span>'),
            ('<span class="end">Christmas offer · ends 25 December at 23:59</span>', ''),
            # 27/12 (Nico: «no la card, quello che esce prima di comprare la Full»): the usual purple pop-up, +4 € on Pay
            ("body: JSON.stringify({ update: csNow, p: 'full-mastery-skill' })", "body: JSON.stringify({ update: csNow, p: 'full-opus-skill' })"),
        ],
    },
    'jet': {
        'opt': [
            ('title="How to build any 3D with Claude, step by step"', 'title="How to build the jet with Claude, step by step"'),
            ('description="Steal our 3D method: the free 3D AI Mastery guide, and the full course that shows you how to build any interactive 3D with Claude, step by step."',
             'description="Steal our 3D Plane Guide: the free guide that shows you how we built the private jet you choose and fly inside, with Claude, step by step."'),
            ('ogAlt="3D AI Mastery, the free guide: how to build any 3D with Claude, step by step"', 'ogAlt="The 3D Plane Guide, the free guide: how to build the jet with Claude, step by step"'),
            ('free="free-mastery"', 'free="free-jet" mailAs="FREE 3D Plane Guide|omnya-lab-3d-plane-guide-free.pdf"'),
            ('word="3D"', 'word="3D Plane" stamp="" last="Guide"'),
        ],
        'watch': [
            ('content="3D AI Mastery, the free guide: how to build any 3D with Claude, step by step"', 'content="The 3D Plane Guide, the free guide: how to build the jet with Claude, step by step"'),
            ('/learn/free/omnya-lab-3d-ai-mastery-free-guide.pdf', '/learn/free/omnya-lab-3d-plane-guide-free.pdf'),
            ('<span>The 3D AI Mastery Guide · PDF</span>', '<span>The 3D Plane Guide · PDF</span>'),
            ('>Get the full course<i class="dot"></i>', '>Get the Full guide<i class="dot"></i>'),
            ('<h2 style="text-align:center">GET THE FULL COURSE NOW</h2>', '<h2 style="text-align:center">GET THE FULL GUIDE NOW</h2>'),
            ('<p class="csub">Then the course goes up to €9.99</p>', '<p class="csub">Then the guide goes up to €9.99</p>'),
            ('<span><em>3</em>Full course</span>', '<span><em>3</em>Full guide</span>'),
            ('by <b class="hb2">following the full course</b>', 'by <b class="hb2">following the Full guide</b>'),
            ('<div class="t">3D AI Mastery, <i class="hb2">the full course</i></div>', '<div class="t">3D Plane Guide, <i class="hb2">the Full version</i></div>'),
            (MX_RIGHE, JET_RIGHE),
            ('alt="3D AI Mastery"', 'alt="3D Plane Guide"'),
            ('<b>3D AI Mastery</b><small>The full course, step by step</small>', '<b>3D Plane Guide</b><small>The Full guide, step by step</small>'),
            ('· the course arrives here</span>', '· the guide arrives here</span>'),
            ('Pay €5.99 · Get the course', 'Pay €5.99 · Get the guide'),
            ("['€9.99', '-66%', 'the course'] : ['€5.99', '-80%', 'the course']", "['€9.99', '-66%', 'the guide'] : ['€5.99', '-80%', 'the guide']"),
            ("'Write your email so we can send you the course'", "'Write your email so we can send you the guide'"),
            ("const LINK = {'full': 'https://buy.stripe.com/4gM5kCckZ3bW7xQ8ap8so1a', 'fs': 'https://buy.stripe.com/14A14m70FfYIcSaaix8so1l',",
             "const LINK = {'full': 'https://buy.stripe.com/8x26oG2Kp27SbO662h8so1x', 'fs': 'https://buy.stripe.com/dRm28q5WB5k47xQgGV8so1y',"),
            ("PID = {'full': 'full-mastery', 'fs': 'full-mastery-skill',", "PID = {'full': 'full-jet', 'fs': 'full-jet-skill',"),
            ("body: JSON.stringify({ update: csNow, p: 'full-mastery-skill' })", "body: JSON.stringify({ update: csNow, p: 'full-jet-skill' })"),
        ],
    },
}

TESTI['nayra'] = {'opt': [], 'watch': [(a, b.replace(OPUS_RIGHE, NAYRA_RIGHE).replace('omnya-lab-how-to-use-opus-5-6-free.pdf', 'omnya-lab-how-to-use-opus-5-6-villa-free.pdf')
                                        .replace("'full-opus'", "'full-nayra'").replace("'full-opus-skill'", "'full-nayra-skill'")) for a, b in TESTI['opus']['watch']]}
ACCENTI['nayra'] = ACCENTI['opus']  # then laguna() turns orange and near-black into lagoon and gold


def _lag(x, testo):
    f = ''.join(c * 2 for c in x) if len(x) in (3, 4) else x
    r_, g_, b_ = (int(f[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, l, s = colorsys.rgb_to_hls(r_, g_, b_)
    h *= 360
    if l < .17:  # near-black: lagoon (Nico 26/12: «troppo scuro il nero sotto»), or dark teal when it is the colour of a text
        h2, s2, l2 = (190, .80, .145) if testo else (188, .74, .235 + l * .35)
    elif s < .15 or not (4 <= h <= 34):
        return None
    elif l < .42:
        h2, s2, l2 = 188, .66, .31
    elif l < .80:
        h2, s2, l2 = 41, .82, max(l, .68)
    else:
        h2, s2, l2 = 43, .85, l
    return '%02x%02x%02x' % tuple(round(v * 255) for v in colorsys.hls_to_rgb(h2 / 360, l2, s2)) + f[6:]


def laguna(s):
    def hexa(m):
        testo = bool(re.search(r'(?:^|[;{"\s])(?:color|fill):[^;}]*$', s[max(0, m.start() - 40):m.start()]))
        q = _lag(m[1], testo)
        return '#' + q if q else m[0]
    s = re.sub(r'(?<!&)#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])', hexa, s)
    return re.sub(r'rgba?\((\d+), ?(\d+), ?(\d+)', lambda m: (lambda q: m[0] if not q else m[0].split('(')[0] + '(%d,%d,%d' % tuple(int(q[i:i + 2], 16) for i in (0, 2, 4)))(_lag('%02x%02x%02x' % tuple(map(int, m.groups())), False)), s)


# lagoon and gold: what the colour change alone does not settle (dark words on gold, the villa behind the page)
NAYRA_CSS = """html{background:#126a79!important}body{background:none!important}html::before{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(#0f5f6d9e,#126a79c9 38%,#126a79ed 100%),url(/nayra/a/hero_m.webp) 50% 40%/cover}@media(min-width:900px){html::before{background:linear-gradient(#0f5f6d94,#126a79bd 42%,#126a79eb 100%),url(/nayra/a/hero.webp) 50% 40%/cover}}
html body a.cbtn.cbtn.cbtn,html body a.cbtn.cbtn *,html body a.getnow.getnow.getnow,html body .getnow *,html body button.pay.pay,.steps .ok em,.steps .now em,.opt .ck{color:#073842!important;text-shadow:none!important}html body a.cbtn.cbtn.cbtn,html body a.getnow.getnow.getnow,html body button.pay.pay{background:linear-gradient(#f8dc9c,#e0ad4d)!important}
.steps>span,.fgt span,.fgh,.tap,.lab small.cl,.lab.cl small,.pwr,.pwr a,.foot p,.pane .sub,.opt.opt-fu small{color:#e3f3f4!important}.lab small:not(.cl small){color:#ffe2a6!important}.right input::placeholder{color:#d5eaecc0!important}
.pr b,.foot p a{color:#ffe0a0!important}html body .opt.bfc .pz s{color:#f3e6c8!important;text-decoration-color:#ff8a7a!important}.fgd,.fgd *{text-shadow:0 1px 3px #0a5a2a!important}
/* 28/12 (Nico: «falla un po' più verde, sennò si vede troppo sotto»): the free guide card is a full green, the villa behind does not show */
html body a.fg.fg{background:linear-gradient(165deg,#1c8a4c,#0f6a3a)!important;border-color:#5fe08f!important;box-shadow:0 20px 44px -20px #063d22cc!important}html body a.fg.fg::before{background:radial-gradient(80% 120% at 0% 0%,#48d67d59,transparent 62%)!important}html body .fg .fgt small{color:#c9ffdc!important}html body .fg .fgd.fgd{background:linear-gradient(#fff,#e6fbee)!important;box-shadow:0 10px 24px -12px #04331c!important}html body .fg .fgd.fgd,html body .fg .fgd.fgd *{color:#0b5a30!important;text-shadow:none!important}
html body .skp .skp-go.skp-go{color:#073842!important;text-shadow:none!important}html body .skp .skp-go.skp-go em{background:#073842!important;color:#ffe2a0!important}
/* 28/12: the New Year countdown under the ribbon of Get everything */
.ny{display:block;margin:10px auto 6px;max-width:300px;text-align:center}html body .opt.bfc .ny small{display:block;font:700 13px Inter!important;color:#fff3d0!important;opacity:1!important}.ny .bx{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:7px}.ny .bx span{display:grid;justify-items:center;padding:8px 2px 7px;border-radius:12px;background:#0b4b57e0;box-shadow:inset 0 0 0 1px #f7dfa38c}.ny .bx b{font:900 24px/1 Poppins!important;color:#fff!important;font-variant-numeric:tabular-nums}.ny .bx i{margin-top:4px;font:600 11px Inter;font-style:normal;color:#ffe9b8}.ny[hidden]{display:none!important}"""

# 28/12 (Nico): on /nayra/watch «Get everything» is €59 until midnight of 31 December (Rome), with the countdown under the NEW YEAR OFFER
# ribbon. At 00:00 of 1 January the page goes back by itself to €69 (no ribbon, no countdown) and api/embed-checkout.js closes the €59 too
CAPO = '2027-01-01T00:00:00+01:00'


def capodanno(w):
    w = sub1(w, 'NEW YEAR OFFER</span>', 'NEW YEAR OFFER</span><span class="ny" data-ny><small>€59 until midnight on December 31</small><span class="bx"><span><b data-nd>0</b><i>days</i></span><span><b data-nh>00</b><i>hours</i></span><span><b data-nm>00</b><i>min</i></span><span><b data-ns>00</b><i>sec</i></span></span></span>', 'il nastro New Year offer')
    w = sub1(w, '<div class="pr"><b>€69</b></div>', '<div class="pr"><b data-ev>€59</b></div>', 'il prezzo del pacco a sinistra')
    w = sub1(w, '<s>€351</s><b>€69</b><span>-80%</span>', '<s>€351</s><b data-ev>€59</b><span data-evp>-83%</span>', 'il prezzo della card grande')
    w = sub1(w, 'data-bfgo>Get everything · €69</span>', 'data-bfgo><span>Get everything · <span data-ev>€59</span></span></span>', 'il tasto della card grande')
    w = sub1(w, "all: ['€69', '-73%', 'everything'], bf: ['€69', '-73%', 'everything']", "all: ['€59', '-83%', 'everything'], bf: ['€59', '-83%', 'everything']", 'i prezzi nello script')
    x69 = 'https://buy.stripe.com/28EaEWdp38wg8BU3U98so1k'; x59 = 'https://buy.stripe.com/cNidR8et75k419sduJ8so1m'
    w = sub1(w, f"'all': '{x69}', 'bf': '{x69}'", f"'all': '{x59}', 'bf': '{x59}'", 'i link di riserva')
    w = sub1(w, "'all': 'everything', 'bf': 'everything'}", "'all': 'everything-nayra', 'bf': 'everything-nayra'}", 'i prodotti')
    fine = '''// 28/12 (Nico): the New Year price, €59 until midnight of 31 December in Rome, then €69 again
{ const NY = Date.parse('%s'), $ = s => document.querySelector(s), box = $('[data-ny]'), p2 = n => String(n).padStart(2, '0'); let t = 0
  const over = () => { clearInterval(t); box.hidden = true; const r = $('.opt.bfc .rib'); if (r) r.hidden = true, r.style.display = 'none'
    document.querySelectorAll('[data-ev]').forEach(e => { e.textContent = '€69' }); $('[data-evp]').textContent = '-80%%'
    for (const k of ['all', 'bf']) { P[k][0] = '€69'; LINK[k] = '%s'; PID[k] = 'everything' }
    if (cur === 'bf' || cur === 'all') { $('[data-pr]').textContent = '€69'; $('[data-gnp]').textContent = '€69'; payBtn.innerHTML = 'Pay €69<small>Get everything</small>'; if (mounted0) mount() } }
  const go = () => { const ms = NY - Date.now(); if (ms <= 0) return over(); const s = Math.floor(ms / 1e3)
    $('[data-nd]').textContent = Math.floor(s / 86400); $('[data-nh]').textContent = p2(Math.floor(s / 3600) %% 24); $('[data-nm]').textContent = p2(Math.floor(s / 60) %% 60); $('[data-ns]').textContent = p2(s %% 60) }
  t = setInterval(go, 1000); go() }

''' % (CAPO, x69)
    return sub1(w, "// 16/11 (Nico): a tap on a card takes you straight to the payment", fine + "// 16/11 (Nico): a tap on a card takes you straight to the payment", 'la fine dello script')



def testi(s, id_, k):
    for a, b in TESTI.get(id_, {}).get(k, []):
        n = s.count(a)
        if n == 0:
            sys.exit(f'FERMO: non trovo nella Mastery il testo da cambiare per /{id_} ({a[:80]!r}): qualcuno l\'ha cambiata, guardala prima di copiare')
        s = s.replace(a, b)
    return s


def accento(s, id_):
    for a, b in ACCENTI.get(id_, []):
        s = s.replace(a, b).replace(a.upper(), b)
    return s


def sub1(s, old, new, what):
    n = s.count(old)
    if n == 0:
        sys.exit(f'FERMO: non trovo {what} ({old[:80]!r}) nella Mastery: qualcuno l\'ha cambiata, guardala prima di copiare')
    return s.replace(old, new)


def reel(id_, video, data, gancio=None):
    if video.startswith('/learn/watch/'):  # reel già sul sito (preso da Instagram dopo l'uscita): si usa com'è
        poster = video.replace('/r_', '/p_').replace('.mp4', '.jpg')
        for f in (video, poster):
            if not os.path.exists(os.path.join(R, 'public' + f)):
                sys.exit(f'FERMO: manca {f}')
        return video, poster
    out = os.path.join(R, f'public/learn/watch/r_{id_}_{data}.mp4'); poster = os.path.join(R, f'public/learn/watch/p_{id_}_{data}.jpg')
    if not os.path.exists(video):
        sys.exit(f'FERMO: manca il video del reel {video}')
    # come gli altri «Our reel»: primi 10 s, 540x960, 24 fps fissi (iPhone), muto, crf 28
    vf = 'scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2,fps=24'
    ins = ['-i', video] + (['-i', gancio] if gancio else [])
    if gancio:  # il gancio del post sopra al video, come esce su Instagram
        vf = f'[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2[v];[v][1:v]overlay=0:0,{vf}'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-t', '10', '-an', '-filter_complex' if gancio else '-vf', vf,
                    '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-frames:v', '1', '-q:v', '4', poster], check=True)
    return f'/learn/watch/r_{id_}_{data}.mp4', f'/learn/watch/p_{id_}_{data}.jpg'


def copia(id_, p, word, video, data, nome, gancio=None):
    solo = id_ in SOLO_VIDEO
    for f in (f'public/learn/{p}_free_book_tight.webp', f'public/learn/{p}_book_tight.webp', f'public/learn/{p}_flat.webp') if solo else (f'public/learn/{p}_cover_book.webp', f'public/learn/{p}_free_book_tight.webp', f'public/learn/{p}_book_tight.webp',
              f'public/learn/{p}_flat.webp', f'public/learn/{p}_hero.webp', f'public/learn/{p}_hero_mobile.webp', f'public/og/{id_}.jpg'):
        if not os.path.exists(os.path.join(R, f)):
            sys.exit(f'FERMO: manca {f} (fai.py e sito.py nella cartella delle copertine)')
    o = open(SRC_OPT, encoding='utf-8').read()
    o = sub1(o, '---\n// /the-3d-ai-mastery (22/11/2026, Nico)',
             f'---\n// /{id_}: copy of /the-3d-ai-mastery for the {nome} reel, made by scripts/mastery-copia.py (Nico 2-3/12 and 6/12: every project gets\n'
             f'// the Mastery of today with a scene of its reel on the background and on the books; same VSL, Stripe, thanks and delivery, slug stays the-3d-ai-mastery;\n'
             f'// ?k={id_} marks the opt-ins from this page). Do not edit by hand: change the Mastery and run the script again.\n'
             f'// Below, the original note of /the-3d-ai-mastery (22/11/2026, Nico)', 'la nota in cima')
    o = sub1(o, 'og="/og/mastery.jpg"', f'og="{OG.get(id_, f"/og/{id_}.jpg")}"', "l'immagine og")
    o = re.sub(r'(<Base [^\n]*>\n)', lambda m: m.group(1) + f"<script is:inline>try{{var u=new URL(location.href);if(!u.searchParams.get('k')){{u.searchParams.set('k','{id_}');history.replaceState(null,'',u)}}}}catch(e){{}}</script>\n", o, count=1)
    o = sub1(o, 'watch="/the-3d-ai-mastery/watch"', f'watch="/{id_}/watch"', 'il link alla pagina video')
    for a in ('cover_book', 'hero_mobile', 'hero'):
        o = sub1(o, f'"/learn/mx_{a}.webp"', f'"/learn/{p}_{a}.webp"', f'mx_{a}')
    os.makedirs(os.path.join(R, f'src/pages/{id_}'), exist_ok=True)
    o = accento(o, id_)
    o = testi(o, id_, 'opt')
    if not solo: open(os.path.join(R, f'src/pages/{id_}.astro'), 'w', encoding='utf-8').write(o)

    w = open(SRC_WATCH, encoding='utf-8').read()
    w = sub1(w, '---\n// the-3d-ai-mastery/watch', f'---\n// /{id_}/watch: copy of the Mastery watch page for the {nome} reel (scripts/mastery-copia.py): only the books, «Our reel»\n'
             f'// and the comment word change. Do not edit by hand.\n// the-3d-ai-mastery/watch', 'la nota della pagina video')
    for a in ('free_book_tight', 'book_tight', 'flat'):
        w = sub1(w, f'/learn/mx_{a}.webp', f'/learn/{p}_{a}.webp', f'mx_{a}')
    m = re.search(r'<div class="igv"><video src="([^"]+)" poster="([^"]+)"', w)
    if not m:
        sys.exit('FERMO: non trovo «Our reel» nella pagina video della Mastery')
    rv, rp = reel(id_, video, data, gancio)
    w = w.replace(m.group(0), f'<div class="igv"><video src="{rv}" poster="{rp}"', 1)
    w, n = re.subn(r'(<div class="igv">.*?<p>Comment “)[^”]+(”)', lambda mm: mm.group(1) + word + mm.group(2), w, count=1, flags=re.S)
    if not n:
        sys.exit('FERMO: non trovo «Comment “…”» sotto Our reel')
    if 'mx_' in w.replace('mx_flat', ''):
        left = sorted(set(re.findall(r'mx_[a-z_]+\.[a-z]+', w)))
        if left:
            sys.exit(f'FERMO: restano immagini della Mastery: {left}')
    w = accento(w, id_)
    w = testi(w, id_, 'watch')
    if id_ in POPUP:
        w = sub1(w, "import RiyadhFuture from '../../components/RiyadhFuture.astro';",
                 "import RiyadhFuture from '../../components/RiyadhFuture.astro';\nimport SkoolPop from '../../components/club/SkoolPop.astro';", 'import RiyadhFuture')
        w = sub1(w, '</body></html>', '<SkoolPop />\n</body></html>', 'la fine della pagina video')
    if id_ in ('opus', 'nayra'):  # the windows of /opus/guide: 69 €, payment, Skool
        g = open(os.path.join(R, 'public/opus/guide/index.html'), encoding='utf-8').read()
        st = re.search(r'<style>/\* finestre: offerta, pagamento, Skool \*/.*?</style>', g, re.S).group(0).replace('<style>', '<style is:inline>', 1)
        dl = ''.join(re.findall(r'<dialog.*?</dialog>', g, re.S))
        w = w.replace('/learn/om_free_book_tight.webp', '/learn/om2_free_book_tight.webp').replace('/og/mastery.jpg', '/og/opus-chalet.jpg')  # 27/12: the free book with the chalet
        w = sub1(w, '</head>', st + '\n<style is:inline>' + CAPODANNO + '</style>\n</head>', 'la fine della testa')
        # i libri del pacco nel riquadro di sinistra: una immagine sola (Nico 27/12: «si bugga tutto»)
        w, n = re.subn(r'(<div class="pane p-all" data-p="all">.*?)<div class="hero2 fan">.*?(<ul><li>All 16 Full guides)', r'\1<img class="pacp" src="/opus/a/pacco.webp" alt="" width="1000" height="542">\2', w, count=1, flags=re.S)
        if not n: sys.exit('FERMO: non trovo i libri del pacco')
        # la card grande prima, le due piccole sotto
        big = re.search(r'<label class="opt bfc" data-o="bf">.*?</label>', w, re.S).group(0)
        kit = re.search(r'<label class="opt opt-sk" data-o="skill">.*?</label>', w, re.S).group(0)
        fu = re.search(r'<label class="opt opt-fu on" data-o="full">.*?</label>', w, re.S).group(0)
        w = w.replace(big, '').replace(kit, '').replace(fu, big + '<p class="oppure">or take only the guide</p>' + fu)
        w = sub1(w, '</body></html>', dl + '\n<script is:inline src="/opus/a/paga.js"></script><script is:inline src="/opus/a/offerte.js"></script><script is:inline src="/opus/a/fuochi.js"></script>\n</body></html>', 'la fine della pagina video')
    if id_ == 'nayra':
        for a, b in (('/learn/om2_free_book_tight.webp', '/learn/nv_free_book_tight.webp'), ('/og/opus-chalet.jpg', '/og/nayra-opus.jpg')):
            w = w.replace(a, b)
        w = re.sub(r'/opus/a/(mastery|pacco)\.webp', r'/nayra/a/\1.webp', w).replace('/opus/a/paga.js', '/nayra/a/paga.js')
        w = capodanno(laguna(w)).replace('</head>', '<style is:inline>' + NAYRA_CSS + '</style>\n</head>', 1)
    open(os.path.join(R, f'src/pages/{id_}/watch.astro'), 'w', encoding='utf-8').write(w)
    print(f'ok /{id_} e /{id_}/watch ({p}_*, Comment “{word}”, reel {os.path.basename(video)})')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('id', nargs='?'); ap.add_argument('--prefix'); ap.add_argument('--word'); ap.add_argument('--reel'); ap.add_argument('--data', default='6dic')
    ap.add_argument('--tutte', action='store_true')
    a = ap.parse_args()
    if a.tutte or not a.id:
        for k, v in COPIE.items(): copia(k, *v)
    elif a.id in COPIE and not a.prefix:
        copia(a.id, *COPIE[a.id])
    else:
        copia(a.id, a.prefix, a.word, a.reel, a.data, a.id)
