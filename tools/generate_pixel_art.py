"""Génère tout le pixel art original du musée (tuiles 16×16, maisons, décor, PNJ).

Tout est dessiné ici, primitive par primitive : aucune tuile n'est copiée d'un jeu existant.
Les images sont produites à l'échelle 1 et affichées en ×3 avec `image-rendering: pixelated`.
Lumière venant du haut à gauche : faces claires en haut/gauche, ombres en bas/droite.

Usage : python tools/generate_pixel_art.py   (sortie : assets/tiles/*.png)
Licence : CC0 (création de l'équipe).
"""
from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "assets" / "tiles"
OUT.mkdir(parents=True, exist_ok=True)

INK = (43, 36, 51, 255)  # contour foncé commun
T = (0, 0, 0, 0)


def rgb(h: str, a: int = 255) -> tuple:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


class Canvas:
    def __init__(self, w: int, h: int, bg=T):
        self.img = Image.new("RGBA", (w, h), bg)
        self.d = ImageDraw.Draw(self.img)

    def rect(self, x, y, w, h, c):
        if w > 0 and h > 0:
            self.d.rectangle([x, y, x + w - 1, y + h - 1], fill=c)

    def box(self, x, y, w, h, fill, ink=INK):
        self.rect(x, y, w, h, ink)
        self.rect(x + 1, y + 1, w - 2, h - 2, fill)

    def px(self, x, y, c):
        if 0 <= x < self.img.width and 0 <= y < self.img.height:
            self.img.putpixel((x, y), c)

    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)

    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)

    def disc(self, cx, cy, r, c, ink=INK):
        self.d.ellipse([cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], fill=ink)
        self.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)

    def ascii(self, x0, y0, rows, pal):
        for y, row in enumerate(rows):
            for x, ch in enumerate(row):
                if ch in pal:
                    self.px(x0 + x, y0 + y, pal[ch])

    def save(self, name):
        self.img.save(OUT / f"{name}.png")


# ---------------------------------------------------------------- sol
def ground():
    rnd = random.Random(7)
    g = Canvas(16, 16, rgb("8fd18a"))
    for _ in range(10):
        x, y = rnd.randrange(16), rnd.randrange(15)
        g.px(x, y, rgb("76bd74"))
        g.px(x, y + 1, rgb("a9e0a1"))
    g.save("grass")

    g = Canvas(16, 16, rgb("8fd18a"))
    for x, y in [(3, 4), (10, 9), (6, 12), (13, 3)]:
        g.ascii(x - 1, y - 1, [" v ", "vVv"], {"v": rgb("5fa85e"), "V": rgb("76bd74")})
    g.save("grass-tuft")

    p = Canvas(16, 16, rgb("ead8a6"))
    rnd = random.Random(3)
    for _ in range(9):
        x, y = rnd.randrange(16), rnd.randrange(16)
        p.px(x, y, rgb("d8c48d"))
    p.px(rnd.randrange(16), rnd.randrange(16), rgb("f6ebc8"))
    p.save("path")

    # place pavée du hub
    s = Canvas(16, 16, rgb("c9c3d6"))
    for y in (0, 8):
        s.hline(0, y + 7, 16, rgb("a79fbb"))
        off = 0 if y == 0 else 4
        s.vline(off + 7, y, 7, rgb("a79fbb"))
        s.vline((off + 15) % 16, y, 7, rgb("a79fbb"))
        s.hline(off, y, 6, rgb("dcd7e6"))
    s.save("plaza")

    f = Canvas(16, 16, T)
    for (x, y, c) in [(2, 3, "f2667e"), (9, 2, "ffd166"), (5, 9, "8fb8ff"), (12, 10, "f2667e"), (1, 13, "ffd166")]:
        f.ascii(x, y, [" o ", "oco", " o ", " l "], {"o": rgb(c), "c": rgb("fff6d6"), "l": rgb("4f9a52")})
    f.save("flowers")

    w = Canvas(16, 16, rgb("6cc4e8"))
    w.hline(2, 4, 4, rgb("bfeaff"))
    w.hline(9, 10, 5, rgb("bfeaff"))
    w.save("water")


# ---------------------------------------------------------------- décor
def decor():
    # arbre rond 16×24 (pomme de pin stylisée, ombre en bas à droite)
    t = Canvas(16, 24)
    t.rect(6, 17, 4, 6, INK)
    t.rect(7, 17, 2, 6, rgb("8a5a3b"))
    t.d.ellipse([0, 0, 15, 18], fill=INK)
    t.d.ellipse([1, 1, 14, 17], fill=rgb("3f8f4c"))
    t.d.ellipse([2, 1, 12, 13], fill=rgb("55a85a"))
    t.d.ellipse([3, 2, 8, 7], fill=rgb("7cc66f"))
    t.px(10, 9, rgb("3f8f4c"))
    t.px(5, 11, rgb("3f8f4c"))
    t.rect(4, 22, 9, 2, rgb("2b2433", 70))
    t.save("tree")

    # sapin pour la bordure
    p = Canvas(16, 24)
    for i, (y, half) in enumerate([(1, 2), (5, 4), (9, 6), (13, 7)]):
        p.d.polygon([(8, y - 1), (8 - half - 1, y + 6), (8 + half + 1, y + 6)], fill=INK)
        p.d.polygon([(8, y), (8 - half, y + 5), (8 + half, y + 5)], fill=rgb("2f7a4a"))
        p.d.line([(8, y + 1), (8 - half + 1, y + 5)], fill=rgb("4f9f63"))
    p.rect(7, 19, 2, 4, rgb("7a4c31"))
    p.save("pine")

    h = Canvas(16, 16)
    h.box(0, 2, 16, 13, rgb("4c9a50"))
    h.hline(1, 3, 14, rgb("6fbf68"))
    for x in (3, 8, 12):
        h.px(x, 6, rgb("6fbf68"))
        h.px(x - 1, 10, rgb("3a7d40"))
    h.save("hedge")

    fe = Canvas(16, 16)
    for x in (1, 11):
        fe.box(x, 3, 4, 11, rgb("f3efe6"))
    fe.box(0, 6, 16, 3, rgb("e2dccd"))
    fe.save("fence")

    # banc
    b = Canvas(16, 16)
    b.box(0, 5, 16, 4, rgb("b9784c"))
    b.hline(1, 6, 14, rgb("d39563"))
    b.rect(2, 9, 2, 4, INK)
    b.rect(12, 9, 2, 4, INK)
    b.save("bench")

    # lanterne
    l = Canvas(16, 24)
    l.rect(7, 8, 2, 15, INK)
    l.box(4, 1, 8, 9, rgb("ffd56a"))
    l.rect(5, 2, 2, 3, rgb("fff3c4"))
    l.hline(3, 0, 10, INK)
    l.save("lantern")

    # chat assis (gardien de la Galerie des Heureux Hasards)
    c = Canvas(16, 16)
    c.ascii(0, 0, [
        "                ",
        "   k   k        ",
        "   kk kk        ",
        "   kgggk        ",
        "   gEgEg        ",
        "   ggpgg        ",
        "    ggg      k  ",
        "   ggggg     k  ",
        "  gggwggg   k   ",
        "  ggwwwgg  kk   ",
        "  ggwwwggggk    ",
        "  ggg ggggk     ",
        "  kk   kk       ",
    ], {"k": INK, "g": rgb("5c5470"), "E": rgb("ffe066"), "p": rgb("f29bb5"), "w": rgb("c9c1dc")})
    c.save("cat")

    cr = Canvas(16, 16)
    cr.box(1, 3, 14, 12, rgb("c58b52"))
    cr.hline(2, 4, 12, rgb("e0aa6e"))
    cr.d.line([(2, 4), (13, 13)], fill=rgb("9a6638"))
    cr.d.line([(13, 4), (2, 13)], fill=rgb("9a6638"))
    cr.save("crate")

    g = Canvas(16, 16)
    for cx, cy, r, col in [(5, 6, 4, "b8bcc8"), (11, 11, 3, "d9a441")]:
        for a in range(8):
            import math
            ang = a * math.pi / 4
            g.rect(round(cx + math.cos(ang) * (r + 1)) - 1, round(cy + math.sin(ang) * (r + 1)) - 1, 2, 2, INK)
        g.disc(cx, cy, r, rgb(col))
        g.px(cx, cy, INK)
    g.save("gears")

    m = Canvas(16, 16)
    m.rect(7, 8, 2, 7, INK)
    m.box(3, 2, 10, 7, rgb("f2f2f2"))
    m.hline(4, 3, 8, rgb("ffffff"))
    m.rect(5, 5, 6, 1, rgb("7c8aa5"))
    m.save("signpost")

    # tapis rouge du casino (non solide)
    r = Canvas(16, 16, rgb("b3243c"))
    r.vline(0, 0, 16, rgb("e0b448"))
    r.vline(15, 0, 16, rgb("e0b448"))
    r.vline(1, 0, 16, rgb("8e1a2e"))
    r.save("carpet")

    # jetons
    for name, base, light, mark in [("token-memory", "7d5cff", "b9a6ff", "ffd166"), ("token-pingu", "2a9df4", "9ad4ff", "ffffff")]:
        k = Canvas(16, 16)
        k.disc(8, 8, 6, rgb(base))
        for x, y in [(8, 2), (8, 13), (2, 8), (13, 8)]:
            k.rect(x - 1 if x > 2 else x, y - 1 if y > 2 else y, 2, 2, rgb("ffffff"))
        k.disc(8, 8, 3, rgb(light), ink=rgb(base))
        k.px(8, 7, rgb(mark))
        k.px(7, 8, rgb(mark))
        k.px(9, 8, rgb(mark))
        k.px(8, 9, rgb(mark))
        k.save(name)

    # cadenas (porte verrouillée)
    lk = Canvas(10, 12)
    lk.d.arc([1, 0, 8, 8], 180, 360, fill=INK, width=2)
    lk.box(0, 4, 10, 8, rgb("ffcf4a"))
    lk.rect(4, 7, 2, 3, INK)
    lk.save("padlock")


# ---------------------------------------------------------------- maisons
def roof(c: Canvas, x, y, w, h, base, light, dark, ridge=True):
    """Toit vu de 3/4 : rangées de tuiles, bord avant plus sombre."""
    c.box(x, y, w, h, base)
    c.hline(x + 1, y + 1, w - 2, light)
    c.vline(x + 1, y + 1, h - 3, light)
    for yy in range(y + 4, y + h - 2, 4):
        c.hline(x + 2, yy, w - 4, dark)
        for xx in range(x + 3 + (yy // 4 % 2) * 3, x + w - 2, 6):
            c.px(xx, yy + 1, dark)
    c.rect(x, y + h - 3, w, 3, INK)
    c.hline(x + 1, y + h - 2, w - 2, dark)
    if ridge:
        c.hline(x + 3, y + 2, w - 6, light)


def wall(c: Canvas, x, y, w, h, base, shade):
    c.box(x, y, w, h, base)
    c.rect(x + w - 3, y + 1, 2, h - 2, shade)
    c.hline(x + 1, y + h - 2, w - 2, shade)


def window(c: Canvas, x, y, glass="9fd8f5", frame="ffffff", w=6, h=6):
    c.box(x, y, w, h, rgb(glass))
    c.px(x + 1, y + 1, rgb("ffffff"))
    c.vline(x + w // 2, y + 1, h - 2, rgb(frame))
    c.hline(x + 1, y + h // 2, w - 2, rgb(frame))


def door(c: Canvas, x, y, w=10, h=12, col="8a5a3b", knob="ffd166"):
    c.box(x, y, w, h, rgb(col))
    c.vline(x + w // 2, y + 1, h - 1, INK)
    c.px(x + w // 2 - 2, y + h // 2, rgb(knob))
    c.px(x + w // 2 + 2, y + h // 2, rgb(knob))
    c.hline(x - 1, y + h, w + 2, rgb("bdb3a3"))


def houses():
    # --- Hub : Casino du Futur (112×88)
    c = Canvas(112, 88)
    roof(c, 2, 8, 108, 34, rgb("3a1f3d"), rgb("5c3460"), rgb("2a1530"))
    c.hline(3, 9, 106, rgb("e0b448"))
    wall(c, 6, 40, 100, 46, rgb("2f2a45"), rgb("221e33"))
    for y in (44, 82):
        for x in range(8, 104, 4):
            c.px(x, y, rgb("ff4fd8") if (x // 4) % 2 else rgb("4ff0ff"))
    # enseigne-roulette lumineuse sur le toit
    import math
    cx, cy, r = 56, 20, 15
    c.disc(cx, cy, r + 2, rgb("e0b448"))
    for a in range(0, 360, 2):
        for rr in range(4, r + 1):
            seg = int(a // 30) % 3
            col = ["d8314f", "1d1a24", "1fa36b"][seg]
            c.px(round(cx + math.cos(math.radians(a)) * rr), round(cy + math.sin(math.radians(a)) * rr), rgb(col))
    c.disc(cx, cy, 3, rgb("e0b448"))
    c.px(cx - 1, cy - 1, rgb("fff3c4"))
    for x in (14, 30, 76, 92):
        window(c, x, 52, glass="ff7bd9", frame="4ff0ff", w=10, h=10)
    # double porte vitrée
    c.box(44, 58, 24, 28, rgb("e0b448"))
    c.box(46, 60, 10, 26, rgb("4ff0ff"))
    c.box(56, 60, 10, 26, rgb("4ff0ff"))
    c.rect(47, 61, 2, 8, rgb("d9fbff"))
    c.rect(57, 61, 2, 8, rgb("d9fbff"))
    c.save("house-hub")

    # --- Terre (80×64) : toit vert, lierre, serre, panneau solaire
    c = Canvas(80, 64)
    roof(c, 0, 4, 60, 26, rgb("4f9f4c"), rgb("79c56d"), rgb("3b7d3a"))
    c.box(30, 8, 20, 10, rgb("2d4f8f"))  # panneau solaire
    for xx in range(33, 49, 4):
        c.vline(xx, 9, 8, rgb("8fb8ff"))
    c.hline(31, 12, 18, rgb("8fb8ff"))
    wall(c, 3, 28, 54, 34, rgb("f1e7cf"), rgb("d8c9a8"))
    window(c, 8, 36)
    window(c, 42, 36)
    door(c, 24, 48, col="6b8f4c")
    for x, y in [(4, 29), (5, 33), (4, 38), (6, 43), (52, 29), (54, 34), (53, 40), (55, 46), (16, 30), (36, 30)]:
        c.rect(x, y, 2, 3, rgb("3b7d3a"))
        c.px(x + 1, y, rgb("79c56d"))
    # serre
    c.box(58, 26, 22, 36, rgb("bfeaff"))
    for xx in (64, 70, 76):
        c.vline(xx, 27, 34, rgb("ffffff"))
    c.hline(59, 40, 20, rgb("ffffff"))
    c.d.polygon([(58, 26), (69, 16), (79, 26)], fill=INK)
    c.d.polygon([(60, 25), (69, 18), (77, 25)], fill=rgb("d9f4ff"))
    for x in (61, 67, 73):
        c.rect(x, 54, 3, 4, rgb("4f9f4c"))
        c.px(x + 1, 53, rgb("f2667e"))
    c.save("house-terre")

    # --- Humains (72×64) : blanc, toit bleu clair, enseigne cœur-feuille
    c = Canvas(72, 64)
    roof(c, 0, 4, 72, 26, rgb("8fc9f2"), rgb("c4e6ff"), rgb("6aa9d8"))
    wall(c, 3, 28, 66, 34, rgb("fbfbff"), rgb("dfe3ef"))
    for x in (8, 18, 46, 56):
        window(c, x, 34, glass="cfeeff", frame="8fc9f2")
    c.box(28, 30, 16, 10, rgb("ffffff"))  # enseigne
    c.ascii(31, 31, [" rr rr  g", "rrrrrrr gg", " rrrrr ggg", "  rrr  gg", "   r    "],
            {"r": rgb("f2667e"), "g": rgb("4f9f4c")})
    door(c, 31, 48, col="8fc9f2", knob="ffffff")
    c.save("house-humains")

    # --- Connexions (72×80) : tour + parabole, toit violet, fenêtres-écrans
    c = Canvas(72, 80)
    wall(c, 2, 14, 20, 64, rgb("d7d2ea"), rgb("b4acd2"))
    c.d.polygon([(1, 15), (12, 4), (23, 15)], fill=INK)
    c.d.polygon([(3, 14), (12, 6), (21, 14)], fill=rgb("7d5cff"))
    c.vline(12, 0, 6, INK)
    c.disc(17, 3, 2, rgb("e6e6f2"))
    c.px(12, 0, rgb("ff4fd8"))
    for y in (20, 34, 48):
        window(c, 7, y, glass="4ff0ff", frame="2f2a45", w=10, h=7)
    roof(c, 20, 18, 52, 26, rgb("7d5cff"), rgb("a993ff"), rgb("5a3fd1"))
    wall(c, 22, 42, 48, 36, rgb("ece9f7"), rgb("c9c2e3"))
    window(c, 26, 48, glass="4ff0ff", frame="2f2a45", w=10, h=8)
    window(c, 56, 48, glass="4ff0ff", frame="2f2a45", w=10, h=8)
    door(c, 41, 64, col="5a3fd1", knob="4ff0ff")
    c.save("house-connexions")

    # --- Atelier des inventeurs (72×72) : toit de travers, cheminée, engrenages
    c = Canvas(72, 72)
    c.box(50, 2, 8, 16, rgb("9a6a4c"))  # cheminée
    c.hline(51, 3, 6, rgb("bf8a66"))
    c.d.polygon([(0, 34), (2, 10), (70, 16), (70, 36)], fill=INK)
    c.d.polygon([(2, 32), (4, 12), (68, 18), (68, 34)], fill=rgb("c0603a"))
    for i, yy in enumerate(range(16, 32, 4)):
        c.d.line([(4, yy), (68, yy + 4)], fill=rgb("9a4529"))
    c.d.line([(4, 13), (66, 19)], fill=rgb("e08a5c"))
    wall(c, 4, 32, 64, 38, rgb("b88c5a"), rgb("94693d"))
    for y in range(36, 66, 5):
        c.hline(5, y, 60, rgb("a57a48"))
    window(c, 9, 40, glass="ffe7a3", frame="6b4a2e")
    c.box(48, 38, 14, 10, rgb("ffe7a3"))  # fenêtre de travers rapiécée
    c.d.line([(49, 39), (60, 46)], fill=rgb("6b4a2e"))
    import math
    for cx, cy, r in [(20, 58, 5), (58, 58, 4)]:
        for a in range(8):
            ang = a * math.pi / 4
            c.rect(round(cx + math.cos(ang) * (r + 1)) - 1, round(cy + math.sin(ang) * (r + 1)) - 1, 2, 2, INK)
        c.disc(cx, cy, r, rgb("d9a441"))
        c.px(cx, cy, INK)
    door(c, 31, 56, col="6b4a2e")
    c.save("house-atelier")

    # --- Galerie des Heureux Hasards (64×60) : toit violet foncé étoilé
    c = Canvas(64, 60)
    roof(c, 0, 2, 64, 26, rgb("3b2a6b"), rgb("54409a"), rgb("2a1d4f"), ridge=False)
    rnd = random.Random(11)
    for _ in range(14):
        c.px(rnd.randrange(3, 61), rnd.randrange(4, 22), rgb("ffe066"))
    c.ascii(26, 8, ["  y  ", " yyy ", "yyyyy", " y y "], {"y": rgb("ffe066")})
    wall(c, 4, 26, 56, 32, rgb("e4dcf2"), rgb("c3b6dc"))
    window(c, 9, 32, glass="ffe066", frame="3b2a6b")
    window(c, 48, 32, glass="ffe066", frame="3b2a6b")
    door(c, 27, 44, col="3b2a6b", knob="ffe066")
    c.save("house-hasards")

    # --- Exposition éphémère (72×64) : chapiteau rayé
    c = Canvas(72, 64)
    c.d.polygon([(36, 0), (0, 30), (71, 30)], fill=INK)
    for i in range(8):
        x0 = 2 + i * 9
        col = rgb("ffd166") if i % 2 else rgb("2ec4b6")
        c.d.polygon([(36, 3), (x0, 29), (x0 + 9, 29)], fill=col)
    c.rect(34, 0, 4, 3, rgb("f2667e"))
    c.box(4, 28, 64, 34, rgb("fff6e0"))
    for x in range(5, 67, 6):
        c.vline(x, 29, 32, rgb("f3e3bd"))
    c.d.polygon([(26, 61), (36, 38), (46, 61)], fill=INK)
    c.d.polygon([(28, 60), (36, 41), (44, 60)], fill=rgb("8a3b5c"))
    for x in range(4, 68, 8):  # festons
        c.d.pieslice([x, 24, x + 8, 34], 0, 180, fill=rgb("f2667e"), outline=INK)
    c.save("house-ephemere")

    # --- Salle 2046 : dôme futuriste (88×72) — dessiné allumé, grisé en CSS tant qu'il est verrouillé
    c = Canvas(88, 72)
    c.d.ellipse([2, 2, 85, 84], fill=INK)
    c.d.ellipse([4, 4, 83, 82], fill=rgb("bfe9ff"))
    c.d.ellipse([10, 8, 50, 40], fill=rgb("e9f8ff"))
    for x in range(14, 80, 10):
        c.d.arc([x - 20, 4, x + 20, 82], 250, 290, fill=rgb("8fd0f0"))
    c.rect(0, 50, 88, 22, INK)
    c.rect(2, 51, 84, 19, rgb("e6ecf5"))
    for x in range(6, 84, 8):
        c.rect(x, 54, 4, 3, rgb("4ff0ff"))
    c.box(36, 56, 16, 16, rgb("4ff0ff"))
    c.vline(44, 57, 15, rgb("ffffff"))
    c.save("house-2046")


# ---------------------------------------------------------------- intérieurs
def interiors():
    floors = {
        "terre": ("9cc98a", "86b676"),
        "humains": ("f4f6fb", "dfe4ee"),
        "connexions": ("3b3566", "4a4380"),
        "atelier": ("c79a66", "a97f4e"),
        "hasards": ("4a3c78", "3b2f63"),
        "ephemere": ("f6e7c8", "e8d3a8"),
        "hub": ("1f6b4e", "185a41"),
        "2046": ("dfe6ef", "c9d3df"),
    }
    for name, (a, b) in floors.items():
        f = Canvas(16, 16, rgb(a))
        if name in ("atelier",):
            for y in (0, 8):
                f.hline(0, y, 16, rgb(b))
            f.vline(5, 1, 7, rgb(b))
            f.vline(12, 9, 7, rgb(b))
        elif name == "hub":  # tapis vert futuriste
            f.px(3, 3, rgb("2a8a65"))
            f.px(11, 11, rgb("2a8a65"))
            f.hline(0, 15, 16, rgb(b))
        elif name == "terre":
            for x, y in [(3, 4), (11, 9), (6, 13)]:
                f.px(x, y, rgb(b))
                f.px(x + 1, y - 1, rgb("b9dca8"))
        else:
            f.rect(0, 0, 8, 8, rgb(b))
            f.rect(8, 8, 8, 8, rgb(b))
        f.save(f"floor-{name}")

    # mur gris (s'anime vers le vert en CSS dans la salle Terre)
    w = Canvas(16, 16, rgb("b8b2c4"))
    for y in (4, 10):
        w.hline(0, y, 16, rgb("9a93aa"))
    w.vline(6, 0, 4, rgb("9a93aa"))
    w.vline(12, 5, 5, rgb("9a93aa"))
    w.vline(3, 11, 5, rgb("9a93aa"))
    w.hline(0, 15, 16, INK)
    w.save("wall")

    v = Canvas(16, 16)  # plantes grimpantes posées sur le mur Terre
    for x, y in [(2, 1), (3, 4), (9, 2), (10, 6), (13, 9), (5, 10), (6, 13)]:
        v.rect(x, y, 2, 2, rgb("4f9f4c"))
        v.px(x, y, rgb("79c56d"))
    v.save("vines")

    sh = Canvas(16, 16)  # rayonnage
    sh.box(0, 0, 16, 16, rgb("8a5a3b"))
    rnd = random.Random(5)
    for y in (2, 9):
        x = 1
        while x < 14:
            bw = rnd.choice([1, 2, 2, 3])
            sh.rect(x, y, bw, 5, rgb(rnd.choice(["f2667e", "8fb8ff", "ffd166", "7d5cff", "4f9f4c"])))
            x += bw + 1
        sh.hline(1, y + 5, 14, rgb("5b3a26"))
    sh.save("shelf")

    pe = Canvas(16, 16)  # socle de vitrine
    pe.box(1, 4, 14, 12, rgb("e9e4f5"))
    pe.hline(2, 5, 12, rgb("ffffff"))
    pe.rect(2, 13, 12, 2, rgb("c9c2e3"))
    pe.save("pedestal")


# ---------------------------------------------------------------- personnages (PNJ originaux, 16×24)
def npcs():
    def person(name, skin, hair, top, legs, extra=None, hair_rows=None):
        c = Canvas(16, 24)
        rows = hair_rows or [
            "     hhhhhh     ",
            "    hhhhhhhh    ",
            "    hssssssh    ",
            "    sseesees    ",
            "    ssssssss    ",
            "     ssmmss     ",
            "      ssss      ",
        ]
        c.ascii(0, 1, rows, {"h": rgb(hair), "s": rgb(skin), "e": INK, "m": rgb("c0564b")})
        c.box(3, 8, 10, 9, rgb(top))
        c.rect(1, 9, 2, 6, rgb(skin))
        c.rect(13, 9, 2, 6, rgb(skin))
        c.rect(4, 17, 3, 5, rgb(legs))
        c.rect(9, 17, 3, 5, rgb(legs))
        c.rect(3, 22, 4, 2, INK)
        c.rect(9, 22, 4, 2, INK)
        if extra:
            extra(c)
        c.save(f"npc-{name}")

    person("jardinier", "e8b48a", "6b4a2e", "4f9f4c", "8a5a3b",
           extra=lambda c: (c.rect(3, 0, 10, 2, rgb("e0c070")), c.rect(1, 1, 14, 1, rgb("e0c070"))))
    person("chercheuse", "c98a62", "2b2433", "ffffff", "5a6a8a",
           extra=lambda c: (c.rect(4, 4, 3, 2, rgb("8fd0f0")), c.rect(9, 4, 3, 2, rgb("8fd0f0")), c.vline(8, 9, 7, rgb("dfe4ee"))))
    person("benevole", "f0c8a8", "e6e6ee", "f2667e", "6a5a8a",
           extra=lambda c: c.rect(5, 10, 6, 2, rgb("ffd166")))
    person("astronaute", "8a5a3b", "2b2433", "f4f4f4", "d0d0d8",
           extra=lambda c: (c.d.ellipse([2, 0, 13, 9], outline=rgb("8fd0f0")), c.rect(6, 11, 4, 3, rgb("2a9df4"))))
    person("inventeur", "f0c8a8", "d0d0d0", "d9a441", "4a4380",
           hair_rows=["  h  hhhh  h    ", "  hhhhhhhhhh    ", "    hssssssh    ", "   ggeeggeeg    ", "    ssssssss    ", "     ssmmss     ", "      ssss      "],
           extra=lambda c: c.rect(2, 4, 12, 1, rgb("4ff0ff")))
    person("conservatrice", "d9a07a", "3b2a6b", "54409a", "2b2433",
           extra=lambda c: c.px(8, 10, rgb("ffe066")))
    person("guide-expo", "f0c8a8", "c0603a", "2ec4b6", "3b3566")

    # bibliothécaire un peu robot
    r = Canvas(16, 24)
    r.box(3, 1, 10, 8, rgb("b8bcc8"))
    r.rect(5, 4, 2, 2, rgb("4ff0ff"))
    r.rect(9, 4, 2, 2, rgb("4ff0ff"))
    r.vline(8, 0, 1, INK)
    r.box(2, 9, 12, 9, rgb("7d5cff"))
    r.rect(5, 11, 6, 4, rgb("ffe7a3"))  # livre
    r.rect(4, 18, 3, 4, rgb("8a8fa0"))
    r.rect(9, 18, 3, 4, rgb("8a8fa0"))
    r.rect(3, 22, 10, 2, INK)
    r.save("npc-bibliothecaire")

    # Croupier-guide du futur : petit robot rond à visière et nœud papillon (24×24)
    g = Canvas(24, 24)
    g.disc(12, 11, 9, rgb("e6e6f2"))
    g.d.ellipse([5, 3, 13, 9], fill=rgb("ffffff"))
    g.box(5, 8, 14, 6, rgb("2f2a45"))
    g.rect(7, 10, 3, 2, rgb("4ff0ff"))
    g.rect(14, 10, 3, 2, rgb("4ff0ff"))
    g.box(6, 1, 12, 3, rgb("1fa36b"))  # visière de croupier
    g.ascii(8, 16, ["rr  rr", "rrrrrr", "rr  rr"], {"r": rgb("d8314f")})
    g.rect(10, 17, 2, 1, rgb("ffd166"))
    g.box(5, 20, 14, 4, rgb("b8bcc8"))
    g.save("croupier")


if __name__ == "__main__":
    ground()
    decor()
    houses()
    interiors()
    npcs()
    # Habillage « musée parisien » de ChronoMuseum : remplace l'extérieur, ajoute boiserie et meubles d'intérieur.
    import museum_art
    museum_art.main()
    print("pixel art généré dans", OUT)
