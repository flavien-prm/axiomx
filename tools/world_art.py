"""Décors des mondes de ChronoMuseum : grand hall et cinq galeries thématiques.

Pixel art original de l'équipe (CC0), dessiné primitive par primitive à l'échelle 1,
affiché en ×3 avec `image-rendering: pixelated`. Lumière du haut à gauche.

Usage : python tools/world_art.py   (sortie : assets/world/*.png)
"""
from __future__ import annotations

import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_pixel_art import Canvas, rgb, INK, T  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "assets" / "world"
OUT.mkdir(parents=True, exist_ok=True)

GOLD, GOLD_D, GOLD_L = rgb("d4af37"), rgb("8c6d1f"), rgb("f3d77a")
MARBLE, MARBLE_D, MARBLE_L = rgb("e9e3d6"), rgb("c2b9a6"), rgb("fbf8f1")
CYAN, CYAN_L, CYAN_D = rgb("4fd9e8"), rgb("b8f6ff"), rgb("1f7f95")
SLATE, SLATE_L, SLATE_D = rgb("2a2f36"), rgb("3c434c"), rgb("16191d")
BRONZE, BRONZE_L = rgb("7a5a33"), rgb("a77d48")
GREEN, GREEN_L, GREEN_D = rgb("4f9a4a"), rgb("7cc46a"), rgb("2f5f2f")
WHITE, LGREY, MGREY, DGREY = rgb("f4f6f8"), rgb("d3d8de"), rgb("98a0aa"), rgb("5c6470")
RED, RED_D = rgb("b23a3a"), rgb("7a2026")
WOOD, WOOD_L, WOOD_D = rgb("8a5a3b"), rgb("b07a4f"), rgb("5c3a26")


def save(c: Canvas, name: str):
    c.img.save(OUT / f"{name}.png")


def glow(c: Canvas, cx, cy, r, col, alpha=90):
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.hypot(x - cx, y - cy)
            if d <= r and 0 <= x < c.img.width and 0 <= y < c.img.height:
                base = c.img.getpixel((x, y))
                if base[3] == 0:
                    a = int(alpha * (1 - d / r))
                    if a > 6:
                        c.px(x, y, (*col[:3], a))


# ---------------------------------------------------------------- sols (tuiles 16×16 ou 32×32)
def floors():
    # Grand hall : damier de marbre blanc et noir, joints dorés
    c = Canvas(32, 32)
    for ty in range(2):
        for tx in range(2):
            light = (tx + ty) % 2 == 0
            base, hi, lo = (MARBLE, MARBLE_L, MARBLE_D) if light else (rgb("3a3330"), rgb("4b423d"), rgb("2a2421"))
            c.rect(tx * 16, ty * 16, 16, 16, base)
            rnd = random.Random(tx * 7 + ty * 13)
            for _ in range(5):  # veines
                x, y = rnd.randrange(16), rnd.randrange(16)
                for k in range(rnd.randrange(3, 7)):
                    c.px(tx * 16 + (x + k) % 16, ty * 16 + (y + k // 2) % 16, lo)
            c.hline(tx * 16 + 1, ty * 16 + 1, 6, hi)
    for k in (0, 16):
        c.hline(0, k, 32, GOLD_D)
        c.vline(k, 0, 32, GOLD_D)
    save(c, "floor-hall")

    # Galerie des Liens : ardoise sombre, incrustation dorée
    c = Canvas(16, 16, SLATE)
    c.rect(1, 1, 14, 14, rgb("23282e"))
    c.hline(0, 0, 16, rgb("3a3328"))
    c.vline(0, 0, 16, rgb("3a3328"))
    c.px(8, 8, GOLD_D)
    c.px(7, 8, rgb("5a4a26"))
    c.px(9, 8, rgb("5a4a26"))
    c.px(3, 3, rgb("2f353c"))
    c.px(12, 11, rgb("2f353c"))
    save(c, "floor-liens")

    # Galerie du Vivant : carrelage de laboratoire blanc, joints verts
    c = Canvas(16, 16, rgb("eef3ef"))
    c.hline(0, 0, 16, rgb("a8c9b0"))
    c.vline(0, 0, 16, rgb("a8c9b0"))
    c.hline(1, 1, 14, WHITE)
    c.px(11, 10, rgb("dfe8e1"))
    c.px(4, 12, rgb("dfe8e1"))
    save(c, "floor-vivant")

    # Galerie de l'Horizon : tôle de station spatiale
    c = Canvas(16, 16, rgb("4a5060"))
    c.rect(1, 1, 14, 14, rgb("565d6f"))
    c.hline(1, 1, 14, rgb("6c7487"))
    c.vline(1, 1, 14, rgb("6c7487"))
    for x, y in ((2, 2), (13, 2), (2, 13), (13, 13)):
        c.px(x, y, rgb("8a93a8"))
    c.hline(0, 15, 16, rgb("353a47"))
    c.vline(15, 0, 16, rgb("353a47"))
    save(c, "floor-horizon")

    # Pavillon éphémère : planches de scène
    c = Canvas(16, 16, rgb("6b4630"))
    for y in (0, 4, 8, 12):
        c.hline(0, y, 16, rgb("4e3222"))
        c.hline(0, y + 1, 16, rgb("7d543a"))
    for x, y in ((5, 2), (12, 6), (3, 10), (9, 14)):
        c.px(x, y, rgb("4e3222"))
    save(c, "floor-ephemere")

    # Galerie de la Terre : prairie (herbe + fleurs sauvages)
    c = Canvas(16, 16, rgb("5d9b48"))
    rnd = random.Random(4)
    for _ in range(22):
        x, y = rnd.randrange(16), rnd.randrange(16)
        c.px(x, y, rnd.choice([rgb("6fb055"), rgb("4f8a3d"), rgb("7cc062")]))
    for x, y in ((3, 4), (11, 12)):
        c.px(x, y, rgb("7cc062"))
        c.px(x, y - 1, rgb("8fd06e"))
    save(c, "floor-terre")

    c = Canvas(16, 16, rgb("c9b28a"))  # chemin de terre battue
    rnd = random.Random(9)
    for _ in range(18):
        c.px(rnd.randrange(16), rnd.randrange(16), rnd.choice([rgb("b39a72"), rgb("d8c39c"), rgb("a88f68")]))
    save(c, "path-terre")

    c = Canvas(16, 16, rgb("3f8fc4"))  # eau claire
    c.hline(2, 4, 5, rgb("7fc4ea"))
    c.hline(9, 10, 5, rgb("7fc4ea"))
    c.hline(10, 11, 3, rgb("bfe6fa"))
    save(c, "water-terre")


# ---------------------------------------------------------------- grand hall
def hall():
    c = Canvas(14, 46)  # colonne de marbre
    c.box(0, 40, 14, 6, MARBLE_D)
    c.hline(1, 41, 12, MARBLE)
    c.box(2, 6, 10, 35, MARBLE)
    for x in (4, 7, 10):
        c.vline(x, 8, 31, MARBLE_D)
    c.vline(3, 8, 31, MARBLE_L)
    c.box(0, 0, 14, 7, GOLD)
    c.hline(1, 1, 12, GOLD_L)
    c.hline(1, 5, 12, GOLD_D)
    c.px(2, 3, GOLD_D)
    c.px(11, 3, GOLD_D)
    save(c, "column")

    c = Canvas(18, 34)  # buste de marbre sur piédestal
    c.box(3, 16, 12, 18, rgb("5a3d2b"))
    c.rect(4, 17, 10, 2, rgb("7a5640"))
    c.hline(4, 31, 10, GOLD_D)
    c.box(2, 14, 14, 3, GOLD)
    c.box(4, 9, 10, 6, MARBLE)  # épaules
    c.disc(9, 6, 4, MARBLE)
    c.px(8, 6, MARBLE_D)
    c.px(10, 6, MARBLE_D)
    c.hline(6, 3, 6, MARBLE_D)
    c.px(7, 5, MARBLE_L)
    save(c, "bust")

    c = Canvas(10, 20)  # poteau de cordon (laiton)
    c.box(1, 16, 8, 4, GOLD_D)
    c.box(3, 3, 4, 14, GOLD)
    c.vline(4, 4, 12, GOLD_L)
    c.disc(5, 3, 2, GOLD_L, ink=GOLD_D)
    save(c, "rope-post")


# ---------------------------------------------------------------- Galerie des Liens (salon-atelier 2038)
def liens():
    c = Canvas(34, 28)  # console d'archive panoramique (objet clé)
    c.box(4, 14, 26, 14, BRONZE)
    c.hline(5, 15, 24, BRONZE_L)
    c.box(2, 12, 30, 4, GOLD)
    c.hline(3, 13, 28, GOLD_L)
    for x in range(8, 27, 4):
        c.px(x, 20, CYAN)
        c.px(x, 23, GOLD_L)
    c.box(1, 1, 32, 11, SLATE_D, ink=GOLD_D)  # écran panoramique
    c.rect(2, 2, 30, 9, rgb("0f3a46"))
    for x in range(3, 31, 3):
        c.vline(x, 3 + (x % 4), 3, CYAN)
    c.hline(3, 8, 27, CYAN_D)
    c.hline(5, 4, 8, CYAN_L)
    glow(c, 17, 6, 16, CYAN, 0)
    save(c, "archive-console")

    c = Canvas(16, 32)  # baie de serveurs photoniques
    c.box(0, 0, 16, 32, SLATE)
    for y in range(3, 29, 5):
        c.box(2, y, 12, 4, rgb("1d2126"), ink=rgb("10131a"))
        c.px(4, y + 2, CYAN)
        c.px(6, y + 2, GOLD_L if y % 2 else CYAN)
        c.hline(8, y + 2, 4, rgb("39414c"))
    c.vline(1, 1, 30, SLATE_L)
    save(c, "server")

    c = Canvas(34, 26)  # bureau d'ingénierie avec plans flottants
    c.box(0, 12, 34, 7, WOOD)
    c.hline(1, 13, 32, WOOD_L)
    c.box(2, 19, 4, 7, WOOD_D)
    c.box(28, 19, 4, 7, WOOD_D)
    c.box(10, 0, 16, 10, rgb("0f3a46"), ink=CYAN_D)
    for x, y, w in ((12, 2, 10), (12, 4, 6), (12, 6, 8)):
        c.hline(x, y, w, CYAN)
    c.disc(22, 6, 2, rgb("0f3a46"), ink=CYAN)
    c.box(4, 9, 6, 4, MGREY)
    c.box(24, 10, 7, 3, GOLD)
    save(c, "desk-holo")

    c = Canvas(34, 20)  # canapé moderne
    c.box(0, 2, 34, 10, rgb("3b4a66"))
    c.box(0, 9, 34, 9, rgb("4b5d80"))
    c.hline(1, 10, 32, rgb("6a7fa8"))
    c.vline(17, 10, 7, rgb("3b4a66"))
    c.box(0, 4, 4, 14, rgb("33415a"))
    c.box(30, 4, 4, 14, rgb("33415a"))
    c.box(2, 18, 3, 2, DGREY)
    c.box(29, 18, 3, 2, DGREY)
    save(c, "sofa")

    c = Canvas(14, 34)  # lampe arc à lumière chaude
    c.box(3, 30, 8, 4, DGREY)
    c.vline(6, 6, 25, MGREY)
    c.vline(7, 6, 25, LGREY)
    c.box(1, 1, 12, 6, GOLD)
    c.hline(2, 2, 10, GOLD_L)
    glow(c, 7, 10, 7, GOLD_L, 70)
    save(c, "lamp")


# ---------------------------------------------------------------- Galerie du Vivant (laboratoire-serre)
def vivant():
    c = Canvas(26, 30)  # séquenceur cellulaire (objet clé)
    c.box(1, 12, 24, 18, WHITE)
    c.hline(2, 13, 22, LGREY)
    c.box(4, 16, 18, 8, rgb("0f3a2e"), ink=rgb("2c6b4f"))
    for i in range(16):
        y = 20 + round(2 * math.sin(i / 2))
        c.px(5 + i, y, GREEN_L)
        c.px(5 + i, 40 - y, CYAN)
    c.box(7, 0, 12, 13, rgb("cfeee6"), ink=rgb("6aa592"))  # dôme de verre
    c.hline(9, 2, 3, WHITE)
    c.disc(13, 8, 2, GREEN_L, ink=GREEN_D)
    c.px(20, 26, GREEN_L)
    c.px(22, 26, RED)
    save(c, "sequencer")

    c = Canvas(26, 28)  # bio-imprimante
    c.box(0, 0, 26, 28, LGREY)
    c.rect(2, 2, 22, 18, rgb("e8f1ec"))
    c.box(2, 2, 22, 18, rgb("e8f1ec"), ink=MGREY)
    c.hline(3, 5, 20, DGREY)
    c.box(11, 5, 4, 5, DGREY)
    c.vline(13, 10, 3, RED)
    c.disc(13, 15, 3, rgb("e88a8a"), ink=RED_D)
    c.box(2, 21, 22, 5, WHITE)
    c.px(5, 23, GREEN_L)
    c.px(7, 23, CYAN)
    save(c, "bioprinter")

    c = Canvas(14, 38)  # cuve de verre avec hélice d'ADN
    c.box(0, 32, 14, 6, MGREY)
    c.box(0, 0, 14, 4, MGREY)
    c.box(1, 3, 12, 30, rgb("bfeee0"), ink=rgb("6aa592"))
    for y in range(5, 31):
        dx = round(3.5 * math.sin(y / 2.2))
        c.px(7 + dx, y, rgb("e15d8a"))
        c.px(7 - dx, y, rgb("4f78e0"))
        if y % 3 == 0:
            c.hline(7 - abs(dx), y, 2 * abs(dx), rgb("f3f7f5"))
    c.vline(2, 5, 26, WHITE)
    save(c, "dna-tank")

    c = Canvas(34, 22)  # paillasse : microscope, fioles
    c.box(0, 8, 34, 6, WHITE)
    c.hline(1, 9, 32, LGREY)
    c.box(1, 14, 32, 8, LGREY)
    c.vline(17, 14, 8, MGREY)
    c.box(4, 1, 5, 8, DGREY)  # microscope
    c.box(2, 6, 8, 3, MGREY)
    c.px(6, 0, DGREY)
    for x, col in ((14, rgb("7cc46a")), (19, rgb("e88aa8")), (24, CYAN)):
        c.box(x, 3, 4, 6, col, ink=MGREY)
        c.px(x + 1, 4, WHITE)
    c.box(28, 5, 4, 4, rgb("f3e7b0"), ink=MGREY)
    save(c, "lab-bench")

    c = Canvas(34, 16)  # bac de culture végétale
    c.box(0, 6, 34, 10, WOOD)
    c.hline(1, 7, 32, WOOD_L)
    c.rect(2, 8, 30, 3, rgb("4a3226"))
    rnd = random.Random(3)
    for x in range(3, 32, 3):
        h = rnd.randrange(3, 7)
        c.vline(x, 8 - h, h, GREEN)
        c.px(x - 1, 8 - h, GREEN_L)
        c.px(x + 1, 9 - h, GREEN_L)
    save(c, "planter")


# ---------------------------------------------------------------- Galerie de la Terre (paysage régénéré)
def terre():
    c = Canvas(32, 32)  # station de réception du faisceau (objet clé)
    c.box(10, 22, 12, 10, MGREY)
    c.hline(11, 23, 10, LGREY)
    c.px(13, 27, GREEN_L)
    c.px(16, 27, GOLD_L)
    c.vline(15, 12, 11, DGREY)
    c.vline(16, 12, 11, MGREY)
    c.d.ellipse([3, 2, 28, 16], fill=INK)
    c.d.ellipse([4, 3, 27, 15], fill=WHITE)
    c.d.ellipse([7, 5, 24, 13], fill=LGREY)
    c.vline(16, 0, 9, DGREY)
    c.disc(16, 1, 1, GOLD_L, ink=GOLD_D)
    save(c, "receiver")

    c = Canvas(30, 42)  # arbre solaire
    c.box(13, 18, 4, 24, rgb("6f7a86"))
    c.vline(14, 19, 22, rgb("98a3ae"))
    for (x, y, a) in ((0, 6, 0), (16, 0, 1), (4, 14, 1), (18, 12, 0)):
        c.box(x, y, 12, 7, rgb("1f3f7a"), ink=rgb("12254a"))
        for k in range(1, 11, 3):
            c.vline(x + k + 1, y + 1, 5, rgb("2f5aa8"))
        c.hline(x + 1, y + 1, 10, rgb("5b8ad8"))
    c.d.line([15, 18, 6, 12], fill=rgb("6f7a86"))
    c.d.line([15, 18, 22, 7], fill=rgb("6f7a86"))
    c.d.line([15, 22, 10, 18], fill=rgb("6f7a86"))
    c.d.line([15, 22, 24, 16], fill=rgb("6f7a86"))
    save(c, "solar-tree")

    c = Canvas(26, 50)  # petite éolienne
    c.box(11, 14, 4, 36, WHITE)
    c.vline(12, 15, 34, LGREY)
    c.disc(13, 12, 2, WHITE)
    for ang in (90, 210, 330):
        a = math.radians(ang)
        for r in range(2, 12):
            x, y = 13 + round(r * math.cos(a)), 12 - round(r * math.sin(a))
            c.px(x, y, WHITE)
            c.px(x + 1, y, LGREY)
    save(c, "turbine")

    c = Canvas(22, 16)  # rocher moussu
    c.d.ellipse([0, 3, 21, 15], fill=INK)
    c.d.ellipse([1, 4, 20, 14], fill=rgb("8a8f96"))
    c.d.ellipse([3, 5, 12, 10], fill=rgb("a9aeb4"))
    c.hline(4, 4, 8, GREEN)
    c.hline(5, 5, 5, GREEN_L)
    save(c, "rock")

    c = Canvas(14, 18)  # ruche
    c.box(1, 14, 12, 4, WOOD_D)
    for i, y in enumerate((2, 6, 10)):
        c.box(1, y, 12, 4, rgb("e0b450"), ink=rgb("8a6a20"))
        c.hline(2, y + 1, 10, rgb("f2d27a"))
    c.box(0, 0, 14, 3, WOOD)
    c.px(6, 12, INK)
    save(c, "beehive")

    c = Canvas(34, 30)  # mur végétal vivant (matériau vivant)
    c.box(0, 0, 34, 30, rgb("8f8a80"))
    rnd = random.Random(11)
    for _ in range(140):
        x, y = rnd.randrange(1, 33), rnd.randrange(1, 29)
        c.px(x, y, rnd.choice([GREEN, GREEN_L, GREEN_D, rgb("e8a0c0"), GREEN]))
    save(c, "living-wall")


# ---------------------------------------------------------------- Galerie de l'Horizon (station-observatoire)
def horizon():
    c = Canvas(26, 34)  # capsule temporelle 2066 (objet clé)
    c.box(2, 28, 22, 6, DGREY)
    c.hline(3, 29, 20, MGREY)
    c.d.ellipse([3, 2, 22, 30], fill=INK)
    c.d.ellipse([4, 3, 21, 29], fill=rgb("c9ced8"))
    c.d.ellipse([6, 5, 13, 22], fill=rgb("eef1f6"))
    c.hline(4, 16, 18, GOLD)
    c.hline(4, 17, 18, GOLD_D)
    c.disc(13, 16, 2, CYAN, ink=GOLD_D)
    c.px(9, 24, MGREY)
    save(c, "capsule")

    c = Canvas(26, 32)  # télescope
    c.box(9, 24, 8, 8, DGREY)
    c.d.line([13, 24, 5, 31], fill=MGREY)
    c.d.line([13, 24, 21, 31], fill=MGREY)
    c.d.polygon([(2, 10), (20, 0), (24, 6), (6, 16)], fill=INK)
    c.d.polygon([(3, 10), (20, 1), (23, 6), (6, 15)], fill=WHITE)
    c.d.line([5, 11, 20, 3], fill=LGREY)
    c.box(11, 10, 4, 15, MGREY)
    c.box(20, 0, 5, 7, GOLD, ink=GOLD_D)
    save(c, "telescope")

    c = Canvas(24, 38)  # ordinateur quantique (« lustre » doré)
    c.box(2, 0, 20, 4, GOLD)
    c.hline(3, 1, 18, GOLD_L)
    for i, (y, w) in enumerate(((5, 18), (13, 14), (21, 10))):
        x = 12 - w // 2
        c.vline(x + 1, y - 1, 2, GOLD_D)
        c.vline(x + w - 2, y - 1, 2, GOLD_D)
        c.box(x, y, w, 4, GOLD)
        c.hline(x + 1, y + 1, w - 2, GOLD_L)
        for k in range(x + 2, x + w - 2, 3):
            c.vline(k, y + 4, 4, rgb("c08a3a"))
    c.box(9, 29, 6, 8, rgb("c08a3a"))
    c.disc(12, 33, 1, CYAN_L, ink=GOLD_D)
    save(c, "quantum")

    c = Canvas(16, 42)  # maquette de fusée
    c.box(3, 36, 10, 6, DGREY)
    c.d.polygon([(8, 0), (12, 8), (12, 30), (4, 30), (4, 8)], fill=INK)
    c.d.polygon([(8, 1), (11, 8), (11, 29), (5, 29), (5, 8)], fill=WHITE)
    c.vline(6, 9, 19, LGREY)
    c.disc(8, 14, 1, CYAN, ink=DGREY)
    c.d.polygon([(4, 24), (1, 33), (4, 31)], fill=RED)
    c.d.polygon([(12, 24), (15, 33), (12, 31)], fill=RED)
    c.box(6, 30, 5, 6, rgb("f0a030"), ink=RED_D)
    save(c, "rocket")

    c = Canvas(34, 20)  # console de pilotage
    c.box(0, 6, 34, 14, rgb("4a5060"))
    c.hline(1, 7, 32, rgb("6c7487"))
    c.box(3, 0, 28, 8, rgb("0e1530"), ink=rgb("2a3550"))
    for x in range(5, 30, 2):
        c.px(x, 2 + (x * 7) % 5, WHITE)
    c.px(20, 3, CYAN)
    for x in range(4, 31, 4):
        c.px(x, 12, rgb("e0b450") if x % 8 else CYAN)
        c.px(x, 15, RED if x % 12 == 0 else rgb("7cc46a"))
    save(c, "space-console")


# ---------------------------------------------------------------- Pavillon éphémère (coulisses)
def ephemere():
    c = Canvas(26, 30)  # terminal des créateurs (objet clé)
    c.box(2, 22, 22, 8, rgb("c9b28a"))
    c.hline(3, 23, 20, rgb("e0cba3"))
    for x in range(5, 22, 3):
        c.px(x, 26, rgb("6b5a40"))
    c.box(1, 0, 24, 22, rgb("d8c7a4"))
    c.box(4, 3, 18, 13, rgb("123018"), ink=rgb("4a3a26"))
    for y, w in ((5, 12), (7, 8), (9, 14), (11, 6)):
        c.hline(6, y, w, rgb("6ee06e"))
    c.px(6 + 6, 11, rgb("c8ffc8"))
    c.hline(4, 18, 6, rgb("b23a3a"))
    save(c, "terminal")

    c = Canvas(14, 32)  # projecteur de scène
    c.box(5, 12, 4, 16, DGREY)
    c.d.line([7, 28, 1, 31], fill=DGREY)
    c.d.line([7, 28, 13, 31], fill=DGREY)
    c.box(1, 1, 12, 11, rgb("2c2a36"))
    c.disc(7, 6, 3, rgb("fff2b0"), ink=rgb("1a1820"))
    save(c, "spotlight")

    c = Canvas(34, 24)  # panneau de liège avec photos de l'équipe
    c.box(0, 0, 34, 24, rgb("c08a52"), ink=WOOD_D)
    rnd = random.Random(5)
    for x, y in ((3, 3), (12, 2), (22, 4), (5, 13), (15, 12), (25, 14)):
        c.box(x, y, 8, 8, WHITE, ink=rgb("9a8a70"))
        c.rect(x + 1, y + 1, 6, 5, rnd.choice([rgb("7fb3d8"), rgb("d89a7f"), rgb("9ad87f"), rgb("d8c27f")]))
        c.px(x + 4, y, RED)
    save(c, "photo-board")

    c = Canvas(16, 16)  # bobine de film
    c.disc(8, 8, 6, rgb("3a3a44"))
    for a in range(0, 360, 72):
        r = math.radians(a)
        c.disc(8 + round(3 * math.cos(r)), 8 + round(3 * math.sin(r)), 1, rgb("1a1a20"), ink=rgb("1a1a20"))
    c.px(8, 8, MGREY)
    save(c, "reel")


def main():
    floors()
    hall()
    liens()
    vivant()
    terre()
    horizon()
    ephemere()
    print("Décors écrits dans", OUT)


if __name__ == "__main__":
    main()
