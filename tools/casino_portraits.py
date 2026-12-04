"""Tableaux pixel-art du Salon des Probabilités (32 x 40, sans cadre : le CSS pose le cadre doré).

Usage : python tools/casino_portraits.py  -> assets/world/casino-art-{1..4}.png
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'world'
W, H = 32, 40
INK = (20, 17, 15)


def canvas(base, noise=10, seed=1):
    rnd = random.Random(seed)
    im = Image.new('RGB', (W, H), base)
    px = im.load()
    for y in range(H):
        for x in range(W):
            n = rnd.randint(-noise, noise)
            # vignette douce, par paliers (look peinture 16 bits)
            d = math.hypot((x - W / 2) / W, (y - H / 2) / H)
            v = -int(max(0, d - 0.32) * 70)
            r, g, b = base
            px[x, y] = (max(0, min(255, r + n + v)), max(0, min(255, g + n + v)), max(0, min(255, b + n + v)))
    return im


def ace_of_spades():
    im = canvas((22, 84, 52), 8, 2)  # feutre vert
    d = ImageDraw.Draw(im)
    # ombre de la carte
    d.rectangle((9, 9, 26, 34), fill=(12, 48, 30))
    # carte
    d.rectangle((7, 7, 24, 32), fill=(246, 240, 222), outline=INK)
    d.line((8, 31, 23, 31), fill=(214, 204, 180))
    d.line((23, 8, 23, 31), fill=(214, 204, 180))
    # pique central
    sp = [(15, 13), (11, 18), (11, 21), (13, 22), (15, 21), (17, 22), (19, 21), (19, 18)]
    d.polygon(sp, fill=INK)
    d.polygon([(15, 21), (13, 25), (17, 25)], fill=INK)
    d.point((13, 18), fill=(90, 84, 80))
    # coins
    red = (139, 30, 36)  # « A » rouge en pixels
    d.line((9, 13, 10, 9), fill=red); d.line((11, 9, 12, 13), fill=red); d.line((10, 11, 11, 11), fill=red)
    d.point([(21, 28), (20, 29), (22, 29)], fill=INK)
    # jetons empilés
    for i, c in enumerate([(184, 32, 40), (212, 175, 55), (30, 60, 110)]):
        y = 34 - i * 2
        d.ellipse((22, y, 29, y + 4), fill=c, outline=INK)
        d.point((25, y + 2), fill=(246, 240, 222))
    return im


def wheel():
    im = canvas((60, 24, 18), 7, 3)  # acajou
    d = ImageDraw.Draw(im)
    cx, cy, r = 16, 19, 12
    d.ellipse((cx - r - 2, cy - r - 1, cx + r + 2, cy + r + 3), fill=(30, 12, 8))  # ombre
    d.ellipse((cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1), fill=(140, 109, 31), outline=INK)
    for k in range(16):
        a0 = k * 2 * math.pi / 16
        a1 = (k + 1) * 2 * math.pi / 16
        col = (139, 30, 36) if k % 2 else (24, 20, 18)
        if k == 0:
            col = (30, 120, 60)
        pts = [(cx, cy)] + [(cx + (r - 1) * math.cos(a0 + (a1 - a0) * t / 4), cy + (r - 1) * math.sin(a0 + (a1 - a0) * t / 4)) for t in range(5)]
        d.polygon(pts, fill=col)
    d.ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=(92, 52, 24), outline=INK)
    d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=(240, 215, 122))
    d.line((cx - 4, cy, cx + 4, cy), fill=(240, 215, 122))
    d.line((cx, cy - 4, cx, cy + 4), fill=(240, 215, 122))
    d.point((cx + 7, cy - 8), fill=(255, 255, 255))  # la bille
    d.point((cx + 8, cy - 8), fill=(200, 200, 200))
    d.rectangle((3, 34, 28, 37), fill=(140, 109, 31), outline=INK)  # plaque
    return im


def dice():
    im = canvas((110, 24, 32), 8, 4)  # velours rouge
    d = ImageDraw.Draw(im)
    # lumière d'une lampe
    d.ellipse((4, 4, 28, 20), fill=(132, 36, 44))

    def die(x, y, s, pips, shade):
        d.rectangle((x + 2, y + 2, x + s + 2, y + s + 2), fill=(60, 12, 18))
        d.rectangle((x, y, x + s, y + s), fill=(246, 240, 222), outline=INK)
        d.line((x + 1, y + s - 1, x + s - 1, y + s - 1), fill=shade)
        d.line((x + s - 1, y + 1, x + s - 1, y + s - 1), fill=shade)
        for (u, v) in pips:
            d.rectangle((x + u, y + v, x + u + 1, y + v + 1), fill=INK)

    die(5, 18, 11, [(2, 2), (7, 7), (4, 4)], (200, 190, 170))
    die(16, 22, 12, [(2, 2), (7, 2), (2, 5), (7, 5), (2, 8), (7, 8)], (200, 190, 170))
    # gobelet en cuir renversé
    d.polygon([(18, 6), (28, 9), (26, 18), (16, 15)], fill=(92, 52, 24), outline=INK)
    d.line((19, 8, 26, 10), fill=(140, 90, 50))
    return im


def cameo():
    im = canvas((28, 44, 74), 8, 5)  # bleu nuit
    d = ImageDraw.Draw(im)
    d.ellipse((5, 5, 27, 33), fill=(140, 109, 31), outline=INK)
    d.ellipse((7, 7, 25, 31), fill=(236, 224, 196))
    # profil (perruque longue, nez, menton) : silhouette du savant de 1654
    sil = [(19, 10), (14, 10), (11, 13), (10, 18), (11, 24), (10, 28), (20, 29), (19, 25),
           (18, 23), (19, 21), (18, 20), (20, 18), (19, 16), (20, 14)]
    d.polygon(sil, fill=(44, 36, 30))
    d.point((19, 15), fill=(236, 224, 196))
    d.line((12, 14, 12, 26), fill=(70, 58, 48))
    d.rectangle((9, 35, 22, 37), fill=(140, 109, 31), outline=INK)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for i, fn in enumerate([cameo, wheel, dice, ace_of_spades], start=1):
        fn().save(OUT / f'casino-art-{i}.png')
        print('casino-art', i)


if __name__ == '__main__':
    main()
