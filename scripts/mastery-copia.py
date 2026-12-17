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
import argparse, os, re, subprocess, sys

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
    'jet': ('jt', 'PLANE', '/Volumes/LaCie/In corso/Private Jet - Scegli il tuo jet (17-12)/Film/anteprima_reel_jet_10s.mp4', '1712', 'Private Jet, choose your jet', '/Volumes/LaCie/36 Private Jet Choose your jet/Jet 5 post PLANE/1 S4 REEL - GPT Higgsfield Kling 4.5/gancio.png'),
    'train': ('tn', 'TRAIN', SP + '06 Mer 13.00 TRIAL - treno tre strati/06 video con pills.mp4', '6dic', 'Dream of the Desert train', SP + '06 Mer 13.00 TRIAL - treno tre strati/06 gancio A normale.png'),
}

# 16/12 (Nico): solo per /afterlight l'accento blu diventa il viola-rosa del video (gli altri progetti restano blu).
# Cambia solo i colori scritti nelle due pagine; card Skool e componenti condivisi restano come sono.
ACCENTI = {
    'afterlight': [('2f7bff', '8b3cf0'), ('176bff', '7a2be6'), ('4081f3', '9a4cf5'), ('0055eb', '6a1fd0'), ('97bdfe', 'd2a8ff'),
                   ('cfe0ff', 'efdcff'), ('040914', '0c0614'), ('47,123,255', '139,60,240'), ('47, 123, 255', '139, 60, 240'),
                   ('64,129,243', '154,76,245'), ('3d8bff', 'a052ff'), ('1f5bff', '7a2be6'), ('9fd8ff', 'e3b8ff'), ('5fb4ff', 'c77dff'),
                   ('2071ff', '8b3cf0'), ('70a4ff', 'c58bff'), ('0a84ff', '9a4cf5'), ('2997ff', 'c58bff'), ('050914', '0d0614'),
                   ('040c21', '12061f'), ('0a1021', '120a1c'), ('95,180,255', '199,125,255')],
}

# 16/12 (Nico, riga PA J1 T1): solo su queste pagine video, dopo 10 s esce la card della community Skool senza prezzo
# (foglio che sale dal basso); «Join» apre in un pop-up il funnel community /palm/club da scorrere, con la X.
POPUP = {'afterlight', 'palm', 'floorplans', 'jet'}   # 17/12 Nico: anche /jet («usa il nuovo funnel quello col popup»)
#   # 16/12 sera Nico: anche su Palm e sul Burj Al Waha (TOWER) che va tanto

# 16/12 sera (Nico: «la copertina nei DM è schiacciata»): anteprima del link LARGA 1200x630 come dichiara Base.astro, nome nuovo così
# Instagram non riusa quella quadrata già vista.
OG = {'afterlight': '/og/afterlight-v2.jpg', 'palm': '/og/palm-v2.jpg', 'jet': '/og/jet-v3.jpg'}   # palm: la larga del 14/12 (cover/progetti-6dic/palm/og_palm_largo.jpg) al posto della quadrata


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
    for f in (f'public/learn/{p}_cover_book.webp', f'public/learn/{p}_free_book_tight.webp', f'public/learn/{p}_book_tight.webp',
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
    open(os.path.join(R, f'src/pages/{id_}.astro'), 'w', encoding='utf-8').write(o)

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
    if id_ in POPUP:
        w = sub1(w, "import RiyadhFuture from '../../components/RiyadhFuture.astro';",
                 "import RiyadhFuture from '../../components/RiyadhFuture.astro';\nimport SkoolPop from '../../components/club/SkoolPop.astro';", 'import RiyadhFuture')
        w = sub1(w, '</body></html>', '<SkoolPop />\n</body></html>', 'la fine della pagina video')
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
