# 2/12/2026: the Advent gift PDF of one day = Christmas cover + the real pages of the chapter + a last page that leads to the Christmas offer.
# Same structure as day 2 (Nico). Usage:
#   python3 scripts/advent-day-pdf.py DAY STORY_PNG SOURCE_PDF FIRST_PAGE LAST_PAGE "Title" "Subtitle" "End line 1" "End line 2" OUT_PDF
# FIRST_PAGE/LAST_PAGE are 0-based and inclusive; the cover and the last page take the page size of the source.
import sys, io
import fitz
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

day, story, src, p0, p1, title, sub, end1, end2, out = sys.argv[1:11]
# optional 11th argument: the small last line of the end page (default: tomorrow's bauble)
last = sys.argv[11] if len(sys.argv) > 11 else 'And tomorrow, a new bauble opens. See you there.'
p0, p1 = int(p0), int(p1)
SRC = fitz.open(src); R = SRC[p0].rect; K = 4                     # pixels per point
W, H = int(R.width * K), int(R.height * K)
SF = '/Library/Fonts/SF-Pro-Display-'
def F(w, s): return ImageFont.truetype(SF + w + '.otf', int(s))
GOLD1, GOLD2, CREAM = (248, 222, 160), (206, 160, 82), (236, 214, 170)

def gold_text(img, xy, text, font, anchor='mm'):
    m = Image.new('L', img.size, 0); ImageDraw.Draw(m).text(xy, text, font=font, fill=255, anchor=anchor)
    bb = m.getbbox(); g = np.zeros((img.height, img.width, 3), np.float32)
    t = np.clip((np.arange(img.height)[:, None] - bb[1]) / max(1, bb[3] - bb[1]), 0, 1)[..., None]
    g[:] = np.array(GOLD1) * (1 - t) + np.array(GOLD2) * t
    img.paste(Image.fromarray(g.astype(np.uint8)), (0, 0), m)

def centred_lines(d, lines, y, font, fill, lh):
    for l in lines: d.text((W / 2, y), l, font=font, fill=fill, anchor='mm'); y += lh
    return y

def wrap(d, text, font, maxw):
    out, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) > maxw and cur: out.append(cur); cur = w
        else: cur = t
    out.append(cur); return out

# --- cover: the story photo (without its text) full bleed, dark at the bottom, DAY N in gold
# a finished story (1440×2560) keeps its photo in the top 56%; a raw story photo (Seedream 1536×2720, no text) is set like the
# stories: sharp in the middle, centred on the object (COVER_CX = the object's centre across the photo, 0-1), over its own blur
import os
ph = Image.open(story).convert('RGB'); cov = Image.new('RGB', (W, H), (16, 6, 8))
if ph.size == (1440, 2560):
    ph = ph.crop((0, 0, ph.width, int(ph.height * 0.56)))
    k = max(W / ph.width, H * 0.62 / ph.height); ph = ph.resize((int(ph.width * k), int(ph.height * k)), Image.LANCZOS)
    cov.paste(ph, ((W - ph.width) // 2, int(H * 0.2)))
else:
    cx = float(os.environ.get('COVER_CX', '0.5')); zoom = float(os.environ.get('COVER_ZOOM', '1'))
    ph = ph.crop((0, 0, ph.width, int(ph.height * float(os.environ.get('COVER_CROP', '0.64')))))
    bk = max(W / ph.width, H * 0.66 / ph.height) * 1.1
    bg = ph.resize((int(ph.width * bk), int(ph.height * bk)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(14 * K))
    cov.paste(bg, ((W - bg.width) // 2, int(H * 0.17)))
    k = H * 0.62 / ph.height * zoom; fg = ph.resize((int(ph.width * k), int(ph.height * k)), Image.LANCZOS)
    m = np.ones((fg.height, fg.width), np.float32); e = int(fg.width * 0.14)
    ramp = np.linspace(0, 1, e)[None, :]; m[:, :e] *= ramp; m[:, -e:] *= ramp[:, ::-1]
    v = int(fg.height * 0.18); vr = np.linspace(1, 0, v)[:, None]; m[-v:, :] *= vr
    cov.paste(fg, (int(W / 2 - cx * fg.width), int(H * 0.2)), Image.fromarray((m * 255).astype(np.uint8)))
a = np.asarray(cov).astype(np.float32); yy = np.linspace(0, 1, H)[:, None, None]
shade = np.clip((yy - 0.6) / 0.22, 0, 1) * 0.92 + np.clip((0.3 - yy) / 0.12, 0, 1) * 0.97
cov = Image.fromarray((a * (1 - shade) + np.array([16, 6, 8]) * shade).astype(np.uint8)); d = ImageDraw.Draw(cov)
d.text((W / 2, H * 0.075), 'T H E   O M N Y A   A D V E N T', font=F('Semibold', 15 * K), fill=GOLD1, anchor='mm')
gold_text(cov, (W / 2, H * 0.155), f'DAY {day}', F('Black', 74 * K))
ft = F('Bold', 27 * K); fs = F('Semibold', 13.5 * K)
# two-line titles or subtitles start higher, so the last line never touches the signature
y = H * 0.79 - (len(wrap(d, title, ft, W * 0.84)) - 1) * 31 * K - (len(wrap(d, sub, fs, W * 0.84)) - 1) * 17 * K
y = centred_lines(d, wrap(d, title, ft, W * 0.84), y, ft, (255, 255, 255), 31 * K)
y = centred_lines(d, wrap(d, sub, F('Semibold', 13.5 * K), W * 0.84), y + 8 * K, F('Semibold', 13.5 * K), CREAM, 17 * K)
d.text((W / 2, H * 0.95), 'A gift from Nico · omnyalab.com', font=F('Medium', 11 * K), fill=(200, 190, 175), anchor='mm')

# --- last page: dark red glow, the way to the Christmas offer
yy, xx = np.mgrid[0:H, 0:W]; r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.42) / H) ** 2)
glow = np.clip(1 - r / 0.55, 0, 1)[..., None]
end = Image.fromarray((np.array([14, 6, 7]) * (1 - glow) + np.array([110, 18, 26]) * glow).astype(np.uint8)); d = ImageDraw.Draw(end)
y = H * 0.3; fb = F('Black', 27 * K)
y = centred_lines(d, wrap(d, end1, fb, W * 0.8), y, fb, (255, 255, 255), 31 * K)
fr = F('Medium', 13 * K); y += 14 * K
for para in end2.split('|'):
    y = centred_lines(d, wrap(d, para.strip(), fr, W * 0.8), y, fr, (240, 232, 222), 18 * K) + 10 * K
d.text((W / 2, y + 12 * K), last, font=F('Medium', 11 * K), fill=(220, 205, 190), anchor='mm')

def as_page(doc, img):
    b = io.BytesIO(); img.save(b, 'JPEG', quality=90); p = doc.new_page(width=R.width, height=R.height); p.insert_image(R, stream=b.getvalue())

doc = fitz.open(); as_page(doc, cov); doc.insert_pdf(SRC, from_page=p0, to_page=p1); as_page(doc, end)
doc.set_metadata({'title': f'The Omnya Advent · Day {day} · {title}', 'author': 'Omnya Lab'})
doc.save(out, garbage=4, deflate=True); print('ok', out, len(doc), 'pages')
