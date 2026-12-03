"""Prépare la planche de Tux (TuxMath, ripped by sonicfan32) fournie par l'équipe.

La planche n'a pas de vraie transparence : son fond est un damier clair.
1. Remplit le fond depuis les bords (pixels clairs et gris, reliés au bord) -> transparent.
   Le ventre blanc de Tux n'est pas touché : il est entouré d'un contour noir.
2. Adoucit le liseré clair autour des sprites (anticrénelage sur le damier).
3. Détecte chaque image, écrit l'atlas JSON et les animations.

Usage : python tools/prepare_tux.py [--contact]
Entrée  : assets/source/tux-spritesheet-original.png
Sorties : assets/tux-spritesheet.png, assets/tux-atlas.json
"""
from __future__ import annotations

import json
import sys
from collections import deque
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_spritesheet import contact_sheet, segment  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "source" / "tux-spritesheet-original.png"
OUT_PNG = ROOT / "assets" / "tux-spritesheet.png"
OUT_JSON = ROOT / "assets" / "tux-atlas.json"

# Texte de crédit et écrans d'ordinateur : pas des images de Tux.
IGNORED = [(30, 440, 470, 470), (540, 280, 800, 365)]


def is_bg(p, x: int, y: int) -> bool:
    """Le damier a des cases de 15 px : blanches (255) et grises (221).
    Un pixel n'est du fond que s'il a la couleur attendue de SA case : le ventre blanc de Tux,
    posé sur une case grise, n'est donc jamais pris pour du fond."""
    r, g, b = p[:3]
    expected = 255 if (x // 15 + y // 15) % 2 == 0 else 221
    return max(abs(r - expected), abs(g - expected), abs(b - expected)) < 17


def key_out(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    bg = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.extend([(x, 0), (x, h - 1)])
    for y in range(h):
        q.extend([(0, y), (w - 1, y)])
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or bg[y * w + x] or not is_bg(px[x, y], x, y):
            continue
        bg[y * w + x] = 1
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    for y in range(h):
        for x in range(w):
            if bg[y * w + x]:
                px[x, y] = (0, 0, 0, 0)
    # Liseré : pixels clairs collés au fond -> transparence partielle selon leur clarté.
    for _ in range(2):
        edge = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if not a:
                    continue
                if any(px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    lum = min(r, g, b)
                    if lum > 150 and max(r, g, b) - lum < 40:
                        edge.append((x, y, lum))
        for x, y, lum in edge:
            k = (lum - 150) / 105  # 0 = garde, 1 = fond
            if k > 0.55:
                px[x, y] = (0, 0, 0, 0)
            else:
                r, g, b, _ = px[x, y]
                px[x, y] = (r, g, b, round(255 * (1 - k)))
    despeckle(rgba)
    for x0, y0, x1, y1 in IGNORED:
        for y in range(y0, y1):
            for x in range(x0, x1):
                px[x, y] = (0, 0, 0, 0)
    return rgba


def despeckle(rgba: Image.Image, min_px: int = 40) -> None:
    """Efface les petits amas opaques isolés (bruit de compression du damier)."""
    w, h = rgba.size
    px = rgba.load()
    seen = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            if seen[y * w + x] or not px[x, y][3]:
                continue
            comp, stack = [], [(x, y)]
            seen[y * w + x] = 1
            while stack:
                cx, cy = stack.pop()
                comp.append((cx, cy))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and px[nx, ny][3]:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
            if len(comp) < min_px:
                for cx, cy in comp:
                    px[cx, cy] = (0, 0, 0, 0)


def main() -> None:
    rgba = key_out(Image.open(SRC))
    rgba.save(OUT_PNG, optimize=True)
    bands = segment(rgba)
    frames = {f"b{bi}_{ci}": f for bi, row in enumerate(bands) for ci, f in enumerate(row)}
    animations = {}
    for name, spec in ANIMS.items():
        names = [f"b{b}_{c}" for b, c in spec["frames"] if f"b{b}_{c}" in frames]
        animations[name] = {"frames": names, "fps": spec["fps"], "loop": spec["loop"]}
    atlas = {
        "image": "tux-spritesheet.png",
        "size": {"w": rgba.size[0], "h": rgba.size[1]},
        "credit": "TuxMath Tux sprites ripped by sonicfan32 - TuxMath (c) Tux4Kids. Tux : Larry Ewing, The GIMP.",
        "frames": frames,
        "animations": animations,
    }
    OUT_JSON.write_text(json.dumps(atlas, indent=1), encoding="utf-8")
    for bi, row in enumerate(bands):
        print(bi, len(row), [(f["x"], f["y"], f["w"], f["h"]) for f in row])
    # Portrait (grand Tux assis) pour la boîte de dialogue et l'écran d'intro
    f = frames["b1_0"]
    rgba.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"])).save(ROOT / "assets" / "tux-portrait.png", optimize=True)
    if "--contact" in sys.argv:
        contact_sheet(rgba, bands)


# (bande, colonne) d'après tools/contact-sheet.png (python tools/prepare_tux.py --contact)
#  bande 1 et 5 : grand Tux assis (portrait) · bande 8 : Tux debout qui se dandine · bande 9 : poses
ANIMS: dict = {
    "idle": {"frames": [(8, 0)], "fps": 1, "loop": True},
    "walk": {"frames": [(8, 0), (8, 1), (8, 2), (8, 3)], "fps": 7, "loop": True},
    "slide": {"frames": [(8, 0), (8, 1), (8, 2), (8, 3)], "fps": 13, "loop": True},
    "roll": {"frames": [(8, 0), (8, 2)], "fps": 12, "loop": True},
    "turn": {"frames": [(9, 3)], "fps": 1, "loop": False},
    "read": {"frames": [(9, 2)], "fps": 1, "loop": True},
    "trumpet": {"frames": [(9, 7), (9, 8)], "fps": 4, "loop": True},
    "accordion": {"frames": [(9, 4), (9, 7), (9, 8), (9, 7)], "fps": 4, "loop": True},
    "lie": {"frames": [(9, 9)], "fps": 1, "loop": False},
    "front": {"frames": [(7, 3), (9, 3)], "fps": 1, "loop": True},
    "hit": {"frames": [(9, 5), (9, 0)], "fps": 5, "loop": False},
    "stars": {"frames": [(9, 0)], "fps": 1, "loop": False},
    "portrait": {"frames": [(1, 0), (1, 1), (1, 2), (1, 3), (5, 0), (5, 1), (5, 2)], "fps": 4, "loop": True},
    "talk": {"frames": [(1, 0), (1, 3), (5, 1), (1, 3)], "fps": 6, "loop": True},
}

if __name__ == "__main__":
    main()
