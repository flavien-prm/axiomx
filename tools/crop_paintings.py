"""Recadre les tableaux du kit : retire le cadre doré peint dans l'image
pour ne garder que la toile (le jeu dessine déjà son propre cadre).

Usage : python tools/crop_paintings.py <dossier_source> <dossier_assets/paintings>
Les boîtes sont en % (gauche, haut, droite, bas) de l'image d'origine.
"""
import sys
from pathlib import Path
from PIL import Image

BOXES = {
    'ephemere-terminal-createurs': (12, 13, 88, 87),
    'horizon-aether-skin': (14, 14, 86, 88),
    'horizon-chronos-q': (14, 14, 86, 88),
    'horizon-omega': (14, 14, 86, 88),
    'horizon-terraform-01': (14, 14, 86, 88),
    'liens-aegis': (19, 14, 82, 87),
    'liens-blocus-2026': (9, 8, 91, 92),
    'liens-chambre-miroir': (11, 10, 89, 90),
    'liens-sceau-agora': (10, 9, 90, 91),
    'liens-subvocal': (18, 17, 83, 83),
    'terre-helios': (13, 11, 87, 89),
    'terre-lithocorail': (8, 8, 92, 92),
    'terre-nebulon-7': (9, 8, 91, 92),
    'terre-sylvapod-9': (14, 11, 87, 90),
    'vivant-biopill-x': (17, 14, 83, 86),
    'vivant-dermaweave-4': (18, 14, 84, 87),
    'vivant-helixforge': (16, 11, 86, 90),
}
MINI_W = 360


def main(src: Path, dst: Path) -> None:
    for name, (l, t, r, b) in BOXES.items():
        im = Image.open(src / f'{name}.jpg').convert('RGB')
        w, h = im.size
        box = (round(w * l / 100), round(h * t / 100), round(w * r / 100), round(h * b / 100))
        out = im.crop(box)
        # Ramène au ratio 3:4 des cadres du jeu (recadrage centré, sans déformation)
        cw, ch = out.size
        target = 3 / 4
        if cw / ch > target:
            nw = round(ch * target)
            out = out.crop(((cw - nw) // 2, 0, (cw - nw) // 2 + nw, ch))
        else:
            nh = round(cw / target)
            out = out.crop((0, (ch - nh) // 2, cw, (ch - nh) // 2 + nh))
        out.save(dst / f'{name}.jpg', quality=88, optimize=True)
        mini = out.resize((MINI_W, round(MINI_W / target)), Image.LANCZOS)
        mini.save(dst / f'{name}-mini.jpg', quality=82, optimize=True)
        print(name, out.size)


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
