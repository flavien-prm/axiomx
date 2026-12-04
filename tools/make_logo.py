"""Logo ChronoMuseum (manchot + livre ouvert, anneau doré) -> icônes du site.

Usage : python tools/make_logo.py <image source carrée>
Recadre sur l'anneau doré, découpe un disque net (halo flou retiré) et écrit assets/logo/ :
  logo-512.png, logo-192.png (disque transparent), favicon-32.png, apple-touch-icon.png (fond plein, 180 px).
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'logo'
NAVY = (38, 44, 66, 255)


def disc(img, size):
    """Disque antialiasé (masque dessiné ×4 puis réduit)."""
    big = size * 4
    mask = Image.new('L', (big, big), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, big - 1, big - 1), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    out = img.resize((size, size), Image.LANCZOS)
    out.putalpha(mask)
    return out


def main(src):
    im = Image.open(src).convert('RGBA')
    w, h = im.size
    # Disque bleu nuit centré vers (50 %, 50,6 %) : anneau doré et livre entiers, avec une marge
    cx, cy, r = w * 0.500, h * 0.506, w * 0.362
    left, top, side = round(cx - r), round(cy - r), round(2 * r)
    crop = im.crop((left, top, left + side, top + side))
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (512, 192, 32):
        name = 'favicon-32.png' if size == 32 else f'logo-{size}.png'
        disc(crop, size).save(OUT / name, optimize=True)
    # iOS arrondit lui-même les coins : fond plein, pas de transparence
    touch = Image.new('RGBA', (180, 180), NAVY)
    touch.alpha_composite(disc(crop, 180))
    touch.convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)
    print('ok', crop.size, sorted(p.name for p in OUT.iterdir()))


if __name__ == '__main__':
    main(sys.argv[1])
