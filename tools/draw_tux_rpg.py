"""Tux en pixel art façon RPG vu de dessus (4 directions, cycle de marche en 3 images).

Dessin original de l'équipe d'après la mascotte de Linux (Tux, Larry Ewing / The GIMP),
au même gabarit que les personnages RPG Maker du pack Modern Interiors : cases de 48×48 px.

Sortie : assets/tux-rpg.png (planche) et assets/tux-rpg.json (atlas : images + animations).
Usage : python tools/draw_tux_rpg.py [--preview chemin.png]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CELL = 48

# Palette
T = None
OUT = (20, 18, 28)          # contour
BK = (46, 44, 61)           # plumes noires
BK_HI = (84, 82, 108)       # reflet
BK_LO = (33, 31, 45)
WH = (246, 242, 230)        # ventre
WH_LO = (214, 208, 194)
EYE = (255, 255, 255)
PUP = (20, 18, 28)
BEAK = (250, 186, 46)
BEAK_LO = (222, 128, 30)
FOOT = (246, 160, 40)
FOOT_LO = (205, 110, 25)
CHEEK = (255, 170, 160)


class Grid:
    def __init__(self):
        self.p = [[T] * CELL for _ in range(CELL)]

    def set(self, x, y, c):
        if 0 <= x < CELL and 0 <= y < CELL:
            self.p[y][x] = c

    def get(self, x, y):
        return self.p[y][x] if 0 <= x < CELL and 0 <= y < CELL else T

    def ellipse(self, cx, cy, rx, ry, c, only_on=None):
        for y in range(CELL):
            for x in range(CELL):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    if only_on is None or self.get(x, y) in only_on:
                        self.set(x, y, c)

    def rows(self, spec, c):
        """spec : liste de (y, x0, x1) inclusifs."""
        for y, x0, x1 in spec:
            for x in range(x0, x1 + 1):
                self.set(x, y, c)

    def outline(self):
        filled = {(x, y) for y in range(CELL) for x in range(CELL) if self.p[y][x] is not T}
        for x, y in list(filled):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (x + dx, y + dy)
                if n not in filled and 0 <= n[0] < CELL and 0 <= n[1] < CELL:
                    self.p[n[1]][n[0]] = OUT

    def image(self):
        im = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
        for y in range(CELL):
            for x in range(CELL):
                c = self.p[y][x]
                if c is not T:
                    im.putpixel((x, y), (*c, 255))
        return im


def shade_body(g, cx, cy, rx, ry, bob):
    g.ellipse(cx, cy + bob, rx, ry, BK)
    g.ellipse(cx - 3, cy - 4 + bob, rx * 0.45, ry * 0.4, BK_HI, only_on={BK})
    g.ellipse(cx + 4, cy + 5 + bob, rx * 0.55, ry * 0.45, BK_LO, only_on={BK})


def feet_front(g, step, bob):
    # step : -1 pied gauche en avant, 0 au repos, 1 pied droit en avant
    for side, fx in ((-1, 19), (1, 29)):
        lift = -2 if step == side else 0
        g.ellipse(fx + 0.5, 44 + lift, 3.6, 1.7, FOOT)
        g.rows([(45 + lift, fx - 2, fx + 3)], FOOT_LO)


def front(step=0, cheer=False, hurt=False):
    g = Grid()
    bob = -1 if step else 0
    feet_front(g, step, bob)
    # nageoires (balancement opposé au pas)
    sw = step
    if cheer:
        g.ellipse(11.5, 22 + bob, 2.6, 6.5, BK)
        g.ellipse(36.5, 22 + bob, 2.6, 6.5, BK)
    else:
        g.ellipse(13 + (0.5 if sw == 1 else 0), 31 + bob + (1 if sw == 1 else 0), 3, 7, BK)
        g.ellipse(35 - (0.5 if sw == -1 else 0), 31 + bob + (1 if sw == -1 else 0), 3, 7, BK)
    shade_body(g, 24, 31, 11, 12.5, bob)
    g.ellipse(24, 33.5 + bob, 7.6, 9.2, WH)
    g.ellipse(26.5, 37 + bob, 5, 5, WH_LO, only_on={WH})
    # tête
    g.ellipse(24, 17 + bob, 9.4, 8.6, BK)
    g.ellipse(21, 13.5 + bob, 4, 2.6, BK_HI, only_on={BK})
    # masque blanc autour des yeux
    g.ellipse(20.6, 16.5 + bob, 2.8, 3.4, WH)
    g.ellipse(27.4, 16.5 + bob, 2.8, 3.4, WH)
    if hurt:
        for ex in (20, 27):
            for d in range(-1, 2):
                g.set(ex + d, 16 + bob + d, PUP)
                g.set(ex + d, 16 + bob - d, PUP)
    elif cheer:
        g.rows([(16 + bob, 19, 22), (16 + bob, 26, 29)], PUP)
        g.set(19, 17 + bob, WH)
    else:
        g.rows([(16 + bob, 21, 21), (17 + bob, 21, 21), (16 + bob, 27, 27), (17 + bob, 27, 27)], PUP)
        g.set(21, 15 + bob, EYE)
    # bec
    g.rows([(20 + bob, 21, 27), (21 + bob, 22, 26), (22 + bob, 23, 25)], BEAK)
    g.rows([(21 + bob, 22, 26)], BEAK_LO)
    g.rows([(20 + bob, 22, 24)], (255, 222, 120))
    if cheer:
        g.rows([(19 + bob, 18, 18), (19 + bob, 30, 30)], CHEEK)
    g.outline()
    return g.image()


def side(step=0):
    """Profil tourné vers la droite."""
    g = Grid()
    bob = -1 if step else 0
    # pied arrière puis pied avant
    back_x, front_x = (20, 28) if step != 1 else (22, 26)
    if step == -1:
        back_x, front_x = (18, 30)
    g.ellipse(back_x, 44 + (-1 if step == 1 else 0), 3.4, 1.6, FOOT_LO)
    shade_body(g, 24, 31, 9.4, 12.5, bob)
    g.ellipse(28, 34 + bob, 5, 8.6, WH)
    g.ellipse(29.5, 38 + bob, 3.4, 4, WH_LO, only_on={WH})
    g.ellipse(front_x + 1, 44 + (-1 if step == -1 else 0), 4, 1.7, FOOT)
    # tête
    g.ellipse(24.5, 17 + bob, 8.6, 8.4, BK)
    g.ellipse(22, 13.5 + bob, 3.6, 2.4, BK_HI, only_on={BK})
    g.ellipse(28.4, 16 + bob, 2.6, 3.2, WH)
    g.rows([(16 + bob, 29, 29), (17 + bob, 29, 29)], PUP)
    # bec qui dépasse
    g.rows([(18 + bob, 31, 35), (19 + bob, 31, 36), (20 + bob, 31, 34)], BEAK)
    g.rows([(20 + bob, 31, 34)], BEAK_LO)
    g.rows([(18 + bob, 32, 34)], (255, 222, 120))
    # nageoire côté visible, qui se balance
    swing = {-1: 2, 0: 0, 1: -2}[step]
    g.ellipse(21 + swing * 0.5, 30 + bob, 3, 7.4, BK)
    g.rows([(25 + bob, int(20 + swing * 0.5), int(21 + swing * 0.5))], BK_HI)
    g.outline()
    return g.image()


def back(step=0):
    g = Grid()
    bob = -1 if step else 0
    for side_, fx in ((-1, 19), (1, 29)):
        lift = -1 if step == side_ else 0
        g.ellipse(fx + 0.5, 44.5 + lift, 3.2, 1.4, FOOT_LO)
    sw = step
    g.ellipse(13 + (0.5 if sw == -1 else 0), 31 + bob + (1 if sw == -1 else 0), 3, 7, BK)
    g.ellipse(35 - (0.5 if sw == 1 else 0), 31 + bob + (1 if sw == 1 else 0), 3, 7, BK)
    shade_body(g, 24, 31, 11, 12.5, bob)
    g.rows([(41 + bob, 22, 26), (42 + bob, 23, 25)], BK_LO)
    for fx in (14, 34):
        g.ellipse(fx, 31 + bob, 1.2, 5, BK_LO, only_on={BK})
    g.ellipse(24, 17 + bob, 9.4, 8.6, BK)
    g.ellipse(24, 13.5 + bob, 5, 3, BK_HI, only_on={BK})
    g.outline()
    return g.image()


def build():
    frames = {}
    cells = []

    def add(name, im):
        frames[name] = len(cells)
        cells.append(im)

    for d, fn in (("down", front), ("up", back), ("right", side)):
        for i, st in enumerate((-1, 0, 1)):
            add(f"{d}{i}", fn(st))
    for i, st in enumerate((-1, 0, 1)):
        add(f"left{i}", side(st).transpose(Image.FLIP_LEFT_RIGHT))
    add("cheer0", front(0, cheer=True))
    add("cheer1", front(-1, cheer=True))
    add("hurt0", front(0, hurt=True))

    cols = 3
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * CELL, rows * CELL), (0, 0, 0, 0))
    atlas_frames = {}
    for name, idx in frames.items():
        x, y = (idx % cols) * CELL, (idx // cols) * CELL
        sheet.alpha_composite(cells[idx], (x, y))
        atlas_frames[name] = {"x": x, "y": y, "w": CELL, "h": CELL}

    anims = {}
    for d in ("down", "up", "left", "right"):
        anims[f"idle-{d}"] = {"frames": [f"{d}1"], "fps": 1, "loop": True}
        anims[f"walk-{d}"] = {"frames": [f"{d}0", f"{d}1", f"{d}2", f"{d}1"], "fps": 8, "loop": True}
        anims[f"run-{d}"] = {"frames": [f"{d}0", f"{d}1", f"{d}2", f"{d}1"], "fps": 13, "loop": True}
    anims["cheer"] = {"frames": ["cheer0", "cheer1"], "fps": 5, "loop": True}
    anims["hurt"] = {"frames": ["hurt0"], "fps": 1, "loop": True}
    anims["read"] = {"frames": ["up1"], "fps": 1, "loop": True}
    anims["portrait"] = {"frames": ["down1"], "fps": 1, "loop": True}
    atlas = {
        "image": "tux-rpg.png",
        "size": {"w": sheet.width, "h": sheet.height},
        "credit": "Tux en pixel art RPG : dessin original de l'équipe d'après Tux (Larry Ewing, The GIMP).",
        "frames": atlas_frames,
        "animations": anims,
    }
    sheet.save(ROOT / "assets" / "tux-rpg.png")
    (ROOT / "assets" / "tux-rpg.json").write_text(json.dumps(atlas, ensure_ascii=False, indent=1), encoding="utf-8")
    return sheet


if __name__ == "__main__":
    sheet = build()
    if "--preview" in sys.argv:
        out = sys.argv[sys.argv.index("--preview") + 1]
        bg = Image.new("RGBA", sheet.size, (120, 104, 88, 255))
        bg.alpha_composite(sheet)
        bg.resize((sheet.width * 5, sheet.height * 5), Image.NEAREST).save(out)
    print("assets/tux-rpg.png écrit")
