"""Prépare la planche de sprites de Pingu fournie par l'équipe.

1. Convertit le fond magenta (couleur de transparence) en vrai canal alpha.
2. Détecte automatiquement chaque image (la planche n'est pas sur une grille régulière)
   en cherchant les bandes horizontales puis les colonnes non vides.
3. Écrit un atlas JSON (x, y, w, h de chaque image) et les animations nommées.

Usage (depuis la racine du dépôt) :
    python -m pip install pillow
    python tools/prepare_spritesheet.py

Entrée  : assets/source/pingu-spritesheet-original.webp
Sorties : assets/pingu-spritesheet.png, assets/pingu-atlas.json
Option  : --contact  génère aussi tools/contact-sheet.png (images numérotées, pour vérifier l'atlas)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "source" / "pingu-spritesheet-original.webp"
OUT_PNG = ROOT / "assets" / "pingu-spritesheet.png"
OUT_JSON = ROOT / "assets" / "pingu-atlas.json"

KEY = (255, 54, 188)  # magenta de la planche
HARD = 70             # distance sous laquelle le pixel est totalement transparent
SOFT = 120            # entre HARD et SOFT : pixel de bord, on retire la teinte magenta

# Zone de la planche à ignorer : le texte « Reuse frames from prev row » et le cartouche de crédit.
IGNORED = [(0, 360, 90, 415), (375, 1120, 500, 1150)]

# Animations : liste de (bande, colonne) repérées sur la planche de contrôle.
# Les bandes et colonnes sont numérotées à partir de 0, de haut en bas et de gauche à droite.
ANIMATIONS = {  # (bande, colonne) d'après tools/contact-sheet.png
    "idle": {"frames": [(0, 0), (0, 1), (1, 0), (1, 1)], "fps": 3, "loop": True},
    "walk": {"frames": [(2, 4), (2, 5), (2, 6), (2, 5)], "fps": 7, "loop": True},
    "turn": {"frames": [(2, 0), (2, 1), (2, 2), (2, 3)], "fps": 10, "loop": False},
    "trumpet": {"frames": [(3, c) for c in range(7)], "fps": 8, "loop": True},
    "accordion": {"frames": [(4, c) for c in range(4, 9)], "fps": 7, "loop": True},
    "roll": {"frames": [(5, c) for c in range(10)], "fps": 14, "loop": True},
    "read": {"frames": [(6, c) for c in range(3, 9)], "fps": 4, "loop": True},
    "lie": {"frames": [(7, 1), (7, 2), (7, 3)], "fps": 4, "loop": False},
    "front": {"frames": [(7, 4), (7, 5)], "fps": 1, "loop": True},
    "slide": {"frames": [(8, c) for c in range(7, 15)], "fps": 10, "loop": True},
    "hit": {"frames": [(12, 6), (12, 7), (12, 8), (12, 9)], "fps": 6, "loop": False},
    "stars": {"frames": [(19, c) for c in range(4)], "fps": 10, "loop": False},
}


def key_out(img: Image.Image) -> Image.Image:
    """Magenta -> transparent. Les pixels de bord mélangés au magenta sont « démélangés »
    (on retire la part de magenta et on la convertit en transparence partielle)."""
    rgba = img.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            d = ((r - KEY[0]) ** 2 + (g - KEY[1]) ** 2 + (b - KEY[2]) ** 2) ** 0.5
            if d < HARD:
                px[x, y] = (0, 0, 0, 0)
            elif r > g + 35 and b > g + 35:
                k = min(r / KEY[0], b / KEY[2], 0.95)  # part de magenta estimée
                a = 1 - k
                un = [max(0, min(255, round((c - k * kc) / a))) for c, kc in zip((r, g, b), KEY)]
                px[x, y] = (*un, round(255 * a)) if a > 0.25 else (0, 0, 0, 0)
    for x0, y0, x1, y1 in IGNORED:
        for y in range(y0, y1):
            for x in range(x0, x1):
                px[x, y] = (0, 0, 0, 0)
    return rgba


def components(rgba: Image.Image) -> list[list[int]]:
    """Boîtes englobantes des composantes connexes opaques (8-voisinage)."""
    w, h = rgba.size
    a = rgba.split()[3].load()
    seen = bytearray(w * h)
    boxes = []
    for y in range(h):
        for x in range(w):
            if not a[x, y] or seen[y * w + x]:
                continue
            stack = [(x, y)]
            seen[y * w + x] = 1
            x0 = x1 = x
            y0 = y1 = y
            n = 0
            while stack:
                cx, cy = stack.pop()
                n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and a[nx, ny] and not seen[ny * w + nx]:
                            seen[ny * w + nx] = 1
                            stack.append((nx, ny))
            if n >= 25:  # ignore les poussières de compression
                boxes.append([x0, y0, x1 + 1, y1 + 1])
    return boxes


def merge(boxes: list[list[int]], pad: int = 2) -> list[list[int]]:
    """Fusionne les boîtes qui se touchent (ex. Pingu et sa trompette)."""
    changed = True
    while changed:
        changed = False
        out: list[list[int]] = []
        for b in boxes:
            for o in out:
                if b[0] <= o[2] + pad and o[0] <= b[2] + pad and b[1] <= o[3] + pad and o[1] <= b[3] + pad:
                    o[:] = [min(o[0], b[0]), min(o[1], b[1]), max(o[2], b[2]), max(o[3], b[3])]
                    changed = True
                    break
            else:
                out.append(list(b))
        boxes = out
    return boxes


def segment(rgba: Image.Image) -> list[list[dict]]:
    boxes = merge(components(rgba))
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
    bands: list[list[list[int]]] = []
    for b in boxes:
        cy = (b[1] + b[3]) / 2
        if bands and abs(cy - sum((o[1] + o[3]) / 2 for o in bands[-1]) / len(bands[-1])) < 24:
            bands[-1].append(b)
        else:
            bands.append([b])
    return [
        [{"x": b[0], "y": b[1], "w": b[2] - b[0], "h": b[3] - b[1]} for b in sorted(band, key=lambda b: b[0])]
        for band in bands
    ]


def contact_sheet(rgba: Image.Image, bands: list[list[dict]]) -> None:
    sheet = Image.new("RGBA", rgba.size, (40, 40, 40, 255))
    sheet.alpha_composite(rgba)
    d = ImageDraw.Draw(sheet)
    for bi, frames in enumerate(bands):
        for ci, f in enumerate(frames):
            d.rectangle([f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]], outline=(0, 255, 0, 255))
            d.text((f["x"] + 1, f["y"] + 1), f"{bi}.{ci}", fill=(255, 255, 0, 255))
    sheet.save(ROOT / "tools" / "contact-sheet.png")


def main() -> None:
    rgba = key_out(Image.open(SRC))
    rgba.save(OUT_PNG, optimize=True)
    bands = segment(rgba)
    frames = {f"b{bi}_{ci}": f for bi, row in enumerate(bands) for ci, f in enumerate(row)}
    animations = {}
    for name, spec in ANIMATIONS.items():
        names = [f"b{b}_{c}" for b, c in spec["frames"] if f"b{b}_{c}" in frames]
        animations[name] = {"frames": names, "fps": spec["fps"], "loop": spec["loop"]}
    atlas = {
        "image": "pingu-spritesheet.png",
        "size": {"w": rgba.size[0], "h": rgba.size[1]},
        "credit": "Planche « Pingu » ripped by teh_supar_hackr (The Spriters Resource) - please credit if used",
        "frames": frames,
        "animations": animations,
    }
    OUT_JSON.write_text(json.dumps(atlas, indent=1), encoding="utf-8")
    print(f"{len(bands)} bandes, {len(frames)} images -> {OUT_JSON.relative_to(ROOT)}")
    for bi, row in enumerate(bands):
        print(bi, len(row), [(f["x"], f["y"], f["w"], f["h"]) for f in row][:4], "...")
    if "--contact" in sys.argv:
        contact_sheet(rgba, bands)


if __name__ == "__main__":
    main()
