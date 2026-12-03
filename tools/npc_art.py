"""PNJ du musée : personnages RPG Maker MV du pack Modern Interiors (LimeZu), recolorés.

Chaque PNJ est une planche 3 × 4 cases de 48×64 px (lignes : bas, gauche, droite, haut ;
colonnes : pas gauche, repos, pas droit). Les couleurs des cheveux, du haut et du bas sont
remplacées par des dégradés choisis (blouse de laboratoire, costume, combinaison…).

Usage : python tools/npc_art.py [chemin/vers/Modern_Interiors_Free_v2.2.zip]
"""
from __future__ import annotations

import colorsys
import io
import sys
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ZIP_DEFAULT = Path.home() / "Downloads" / "Modern_Interiors_Free_v2.2.zip"
SHEET = "Modern tiles_Free/Characters_free/RPGMAKERMV/Characters_MV.png"
CELL_H = 64  # case d'origine 48×96 ; le personnage occupe les 64 px du bas
HAIR_END, TOP_END = 31, 49
OUTLINE = {(0x3A, 0x3A, 0x50), (0x46, 0x46, 0x5E), (0x56, 0x59, 0x72)}

# Dégradés (du plus sombre au plus clair)
HAIR = {
    "white": ["9a9aa8", "c9c9d2", "eeeef2"],
    "grey": ["6d6a72", "9b98a0", "c4c1c8"],
    "black": ["24222e", "3b3846", "57536a"],
    "blond": ["b0894a", "d8b46a", "f1d896"],
    "auburn": ["6a2e24", "93442f", "b9643e"],
    "brown": ["4e3426", "6e4a34", "8f6748"],
    "silver": ["8e939e", "b4bac4", "dce0e6"],
}
CLOTH = {
    "labcoat": ["b9bfca", "dde2ea", "f7f9fc"],
    "navy": ["232a48", "34406a", "4b5a8c"],
    "teal": ["124b52", "1b6e74", "2f9a98"],
    "green": ["2f4d2a", "466e3a", "62904e"],
    "burgundy": ["4f1620", "70202c", "93303a"],
    "beige": ["8c7a5c", "b09c78", "d2c09a"],
    "spacesuit": ["c2c6cf", "e3e6ec", "fbfcfe"],
    "black": ["1d1b24", "2c2a36", "3e3b4c"],
    "gold": ["7a5a16", "a8801f", "d4af37"],
    "denim": ["2d3d5c", "41567f", "5b74a3"],
    "grey": ["4a4a55", "666673", "8a8a96"],
}

# id : (personnage de base 0-3, cheveux, haut, bas)
VARIANTS = {
    "conservatrice": (1, "auburn", "burgundy", "black"),
    "hinton": (0, "white", "navy", "grey"),
    "feifei": (3, "black", "teal", "black"),
    "okafor": (1, "black", "labcoat", "navy"),
    "charpentier": (3, "silver", "labcoat", "black"),
    "kariko": (3, "blond", "labcoat", "denim"),
    "technicien": (3, "brown", "labcoat", "green"),
    "masson": (3, "grey", "green", "beige"),
    "voiliere": (2, "auburn", "gold", "navy"),
    "jardinier": (3, "brown", "green", "beige"),
    "mather": (0, "white", "beige", "navy"),
    "astronaute": (2, "black", "spacesuit", "spacesuit"),
    "quantique": (0, "black", "black", "grey"),
    "equipe": (3, "black", "gold", "denim"),
    "regisseuse": (1, "brown", "black", "black"),
}


def hexc(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# Teintes de peau du pack (claires et foncées), yeux et joues : jamais recolorés
SKIN = {(0xFF, 0xCB, 0xB0), (0xF6, 0xAE, 0x9F), (0xC9, 0xA4, 0x95), (0xBF, 0x8B, 0x78), (0xA7, 0x7A, 0x67), (0xB5, 0x79, 0x72),
        (0x6C, 0x6E, 0x85), (0xE1, 0x9B, 0x9B), (0x67, 0x4D, 0x49), (0xAA, 0x5E, 0x56), (0xF6, 0x97, 0x84), (0x5A, 0x44, 0x4A)}  # + yeux et joues


def is_skin(c):
    if c in SKIN:
        return True
    r, g, b = c
    hh, ll, ss = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return r > g > b and r > 180 and ll > 0.62 and 0.0 <= hh <= 0.1


def ramp(c, colors):
    lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    idx = 0 if lum < 95 else 1 if lum < 140 else 2
    return hexc(colors[idx])


def recolor(cell, hair, top, legs, hair_set):
    out = cell.copy()
    px = out.load()
    for y in range(cell.height):
        for x in range(cell.width):
            r, g, b, a = px[x, y]
            if not a or (r, g, b) in OUTLINE or is_skin((r, g, b)):
                continue
            # zones par hauteur dans la case (tête, buste, jambes) : gabarit RPG Maker MV 48×48
            if (r, g, b) in hair_set or y < HAIR_END:
                c = ramp((r, g, b), HAIR[hair])
            elif y < TOP_END:
                c = ramp((r, g, b), CLOTH[top])
            else:
                c = ramp((r, g, b), CLOTH[legs])
            px[x, y] = (*c, a)
    return out


def main(argv):
    zip_path = Path(argv[0]) if argv else ZIP_DEFAULT
    if not zip_path.exists():
        print("Pack Modern Interiors introuvable :", zip_path)
        return
    z = zipfile.ZipFile(zip_path)
    base = Image.open(io.BytesIO(z.read(SHEET))).convert("RGBA")
    out_dir = ROOT / "assets" / "npc"
    out_dir.mkdir(exist_ok=True)
    # Couleurs de cheveux de chaque personnage : celles du haut du crâne (les cheveux longs descendent plus bas)
    hair_sets = []
    for who in range(4):
        cols = set()
        for col in range(3):
            for row in range(4):
                x0, y0 = who * 144 + col * 48, row * 96 + 96 - CELL_H
                crop = base.crop((x0, y0, x0 + 48, y0 + 14))
                for r, g, b, a in crop.getdata():
                    if a and (r, g, b) not in OUTLINE and not is_skin((r, g, b)):
                        cols.add((r, g, b))
        hair_sets.append(cols)
    for name, (who, hair, top, legs) in VARIANTS.items():
        sheet = Image.new("RGBA", (144, 4 * CELL_H), (0, 0, 0, 0))
        for row in range(4):
            for col in range(3):
                x0, y0 = who * 144 + col * 48, row * 96 + 96 - CELL_H
                cell = base.crop((x0, y0, x0 + 48, y0 + CELL_H))
                sheet.alpha_composite(recolor(cell, hair, top, legs, hair_sets[who]), (col * 48, row * CELL_H))
        sheet.save(out_dir / f"{name}.png")
    print(f"{len(VARIANTS)} PNJ écrits dans assets/npc/")


if __name__ == "__main__":
    main(sys.argv[1:])
