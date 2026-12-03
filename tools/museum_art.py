"""ChronoMuseum : habillage « musée parisien classique ».

1. Dessine l'extérieur (original, CC0) : pavillons haussmanniens à toit de zinc, rotonde à verrière
   pour le Casino, cour pavée, gravier, pelouse, ifs taillés, réverbères, grilles en fer forgé.
2. Extrait les meubles et sols d'intérieur du pack « Modern Interiors » (LimeZu, version gratuite,
   usage non commercial autorisé) : parquet en chevrons, tapis rouge et or, banquettes de velours,
   tableaux, vases, plantes, globe…
3. Fabrique les bandes d'animation des PNJ (personnages du pack, regard vers le bas).

Usage : python tools/museum_art.py [chemin/vers/Modern_Interiors_Free_v2.2.zip]
(appelé aussi à la fin de tools/generate_pixel_art.py). Sans le zip, seule la partie 1 est refaite.
"""
from __future__ import annotations

import json
import math
import random
import sys
import zipfile
from io import BytesIO
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_pixel_art import INK, OUT, Canvas, rgb  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ZIP_DEFAULT = Path.home() / "Downloads" / "Modern_Interiors_Free_v2.2.zip"

# Palette musée (cf. direction artistique)
STONE = rgb("e6dcc3")
STONE_L = rgb("f4ecd8")
STONE_D = rgb("cfc2a0")
STONE_DD = rgb("a99a78")
ZINC = rgb("66778a")
ZINC_L = rgb("93a3b6")
ZINC_D = rgb("46525f")
GOLD = rgb("d4af37")
GOLD_D = rgb("8c6d1f")
VELVET = rgb("8b1e24")
GLASS = rgb("3d5675")
GLASS_L = rgb("8fb0d0")
IRON = rgb("1f2a26")


# ------------------------------------------------------------------ extérieur
def ground():
    rnd = random.Random(5)
    # pelouse tondue en bandes (jardin à la française)
    g = Canvas(16, 16, rgb("6f9e4f"))
    g.rect(0, 0, 16, 8, rgb("78a857"))
    for _ in range(8):
        x, y = rnd.randrange(16), rnd.randrange(16)
        g.px(x, y, rgb("5f8a43"))
    g.save("grass")
    t = Canvas(16, 16, rgb("6f9e4f"))
    t.rect(0, 0, 16, 8, rgb("78a857"))
    for x, y in [(3, 4), (10, 9), (6, 13), (13, 3)]:
        t.ascii(x - 1, y - 1, [" v ", "vVv"], {"v": rgb("4f7a38"), "V": rgb("8fbf62")})
    t.save("grass-tuft")

    # gravier des allées
    p = Canvas(16, 16, rgb("d8c7a0"))
    for _ in range(26):
        x, y = rnd.randrange(16), rnd.randrange(16)
        p.px(x, y, rnd.choice([rgb("c4b088"), rgb("e9dcbc"), rgb("b9a47c")]))
    p.save("path")

    # dalles de pierre de la cour
    s = Canvas(16, 16, rgb("ddd3bb"))
    for y0, off in ((0, 0), (8, 8)):
        s.hline(0, y0 + 7, 16, rgb("bfb294"))
        s.vline((off + 15) % 16, y0, 7, rgb("bfb294"))
        s.hline(off % 16, y0, 6, rgb("ece4cf"))
    for _ in range(6):
        s.px(rnd.randrange(16), rnd.randrange(16), rgb("cfc4a8"))
    s.save("plaza")

    # eau du bassin
    w = Canvas(16, 16, rgb("3f7f95"))
    w.rect(0, 8, 16, 8, rgb("3a778c"))
    w.hline(2, 4, 4, rgb("8cc4d4"))
    w.hline(9, 11, 5, rgb("8cc4d4"))
    w.save("water")


def decor():
    # if taillé en cône (bordure du jardin)
    p = Canvas(16, 24)
    p.d.polygon([(8, 0), (1, 19), (15, 19)], fill=INK)
    p.d.polygon([(8, 2), (3, 18), (13, 18)], fill=rgb("2f5d3a"))
    p.d.polygon([(8, 3), (5, 17), (8, 17)], fill=rgb("447a4c"))
    p.px(7, 8, rgb("5e9a62"))
    p.px(6, 12, rgb("5e9a62"))
    p.box(5, 18, 6, 6, rgb("b5763f"))  # bac en terre cuite
    p.hline(6, 19, 4, rgb("d79a5f"))
    p.save("pine")

    # marronnier
    t = Canvas(16, 24)
    t.rect(6, 16, 4, 7, INK)
    t.rect(7, 16, 2, 7, rgb("6b4a33"))
    t.d.ellipse([0, 0, 15, 18], fill=INK)
    t.d.ellipse([1, 1, 14, 17], fill=rgb("3d6b3f"))
    t.d.ellipse([2, 1, 12, 12], fill=rgb("4f8650"))
    t.d.ellipse([3, 2, 8, 6], fill=rgb("6fa765"))
    for x, y in [(4, 9), (10, 6), (11, 12), (6, 14)]:
        t.px(x, y, rgb("f4ecd8"))  # fleurs de marronnier
    t.save("tree")

    # haie de buis taillée au carré
    h = Canvas(16, 16)
    h.box(0, 3, 16, 12, rgb("3f6e42"))
    h.hline(1, 4, 14, rgb("5e9a5c"))
    h.hline(1, 5, 14, rgb("4c8250"))
    for x in (3, 8, 12):
        h.px(x, 8, rgb("5e9a5c"))
        h.px(x - 1, 11, rgb("2f5634"))
    h.save("hedge")

    # grille en fer forgé à pointes dorées
    fe = Canvas(16, 16)
    fe.hline(0, 5, 16, IRON)
    fe.hline(0, 12, 16, IRON)
    for x in range(1, 16, 3):
        fe.vline(x, 3, 11, IRON)
        fe.px(x, 2, GOLD)
    fe.save("fence")

    # banc public vert
    b = Canvas(16, 16)
    b.rect(1, 3, 14, 3, rgb("2f5d3a"))
    b.hline(1, 3, 14, rgb("4f8a5a"))
    b.rect(0, 7, 16, 3, rgb("2f5d3a"))
    b.hline(0, 7, 16, rgb("4f8a5a"))
    b.rect(1, 10, 2, 4, IRON)
    b.rect(13, 10, 2, 4, IRON)
    b.save("bench")

    # réverbère parisien
    l = Canvas(16, 24)
    l.rect(7, 9, 2, 13, IRON)
    l.rect(5, 21, 6, 3, IRON)
    l.d.polygon([(4, 3), (12, 3), (10, 10), (6, 10)], fill=IRON)
    l.d.polygon([(5, 4), (11, 4), (9, 9), (7, 9)], fill=rgb("ffd97a"))
    l.rect(6, 5, 2, 2, rgb("fff4c8"))
    l.hline(5, 2, 6, IRON)
    l.px(8, 0, GOLD)
    l.px(8, 1, IRON)
    l.save("lantern")

    # pupitre de musée (panneau sur pied)
    m = Canvas(16, 16)
    m.rect(7, 9, 2, 6, IRON)
    m.rect(4, 14, 8, 2, IRON)
    m.box(1, 1, 14, 9, rgb("f4ecd8"))
    m.rect(1, 1, 14, 1, GOLD)
    m.hline(3, 4, 10, rgb("8c7a5a"))
    m.hline(3, 6, 7, rgb("8c7a5a"))
    m.save("signpost")

    # tapis rouge d'entrée (bordure dorée)
    r = Canvas(16, 16, VELVET)
    r.vline(0, 0, 16, GOLD)
    r.vline(15, 0, 16, GOLD)
    r.vline(1, 0, 16, rgb("6a161b"))
    r.save("carpet")


def surround(c: Canvas, x, y, w, h):
    """Encadrement de porte en pierre, avec clé de voûte : l'intérieur reste sombre (le battant est en CSS)."""
    c.rect(x - 2, y - 3, w + 4, h + 3, STONE_DD)
    c.rect(x - 1, y - 2, w + 2, h + 2, STONE_L)
    c.rect(x, y, w, h, rgb("231a12"))
    c.rect(x + w // 2 - 1, y - 4, 3, 3, STONE_L)
    c.px(x + w // 2, y - 4, GOLD)
    c.hline(x - 3, y + h, w + 6, STONE_DD)
    c.hline(x - 4, y + h + 1, w + 8, rgb("8f8572"))


def mansard(c: Canvas, x, y, w, h, dormers: int):
    """Toit à la Mansart en zinc : joints debout, crête dorée, lucarnes."""
    c.d.polygon([(x + 5, y), (x + w - 6, y), (x + w - 1, y + h), (x, y + h)], fill=INK)
    c.d.polygon([(x + 6, y + 1), (x + w - 7, y + 1), (x + w - 2, y + h - 1), (x + 1, y + h - 1)], fill=ZINC)
    for xx in range(x + 4, x + w - 3, 4):
        c.vline(xx, y + 2, h - 3, ZINC_D)
        c.vline(xx + 1, y + 2, h - 3, ZINC_L)
    c.hline(x + 6, y, w - 12, GOLD)
    for xx in range(x + 8, x + w - 8, 6):
        c.px(xx, y - 1, GOLD)
    step = w / (dormers + 1)
    for i in range(dormers):
        dx = round(x + step * (i + 1)) - 4
        dy = y + max(2, h // 2 - 5)
        c.d.polygon([(dx, dy + 3), (dx + 4, dy - 1), (dx + 8, dy + 3)], fill=STONE_L, outline=INK)
        c.box(dx, dy + 3, 9, 8, STONE_L)
        c.box(dx + 2, dy + 4, 5, 6, GLASS)
        c.px(dx + 3, dy + 5, GLASS_L)
    # cheminées
    for cx in (x + 8, x + w - 12):
        c.box(cx, y - 5, 5, 6, rgb("b8836a"))
        c.hline(cx + 1, y - 4, 3, rgb("d8a58a"))


def facade(c: Canvas, x, y, w, h, door, accent):
    """Façade en pierre de taille : bandeau, frise de la couleur de la salle, hautes fenêtres à balconnet."""
    c.box(x, y, w, h, STONE)
    for yy in range(y + 5, y + h - 3, 4):
        c.hline(x + 1, yy, w - 2, STONE_D)
    c.rect(x - 1, y, w + 2, 2, STONE_L)       # corniche
    c.hline(x - 1, y + 2, w + 2, STONE_DD)
    c.hline(x + 1, y + 3, w - 2, accent)       # frise de la salle
    for xx in range(x + 3, x + w - 2, 5):
        c.px(xx, y + 3, GOLD)
    c.rect(x + w - 3, y + 4, 2, h - 5, STONE_D)  # ombre portée à droite
    c.rect(x, y + h - 3, w, 3, rgb("9c9384"))    # soubassement
    dx0, dx1 = door[0] - 4, door[0] + door[2] + 4
    slots = [xx for xx in range(x + 4, x + w - 9, 11) if xx + 7 < dx0 or xx > dx1]
    for xx in slots:
        wy = y + 7
        wh = max(9, min(14, h - 14))
        c.d.polygon([(xx - 1, wy - 1), (xx + 3, wy - 4), (xx + 7, wy - 1)], fill=STONE_L, outline=STONE_DD)
        c.box(xx, wy, 7, wh, GLASS)
        c.vline(xx + 3, wy + 1, wh - 2, rgb("f8f4ea"))
        c.hline(xx + 1, wy + wh // 3, 5, rgb("f8f4ea"))
        c.px(xx + 1, wy + 1, GLASS_L)
        c.px(xx + 1, wy + 2, GLASS_L)
        c.hline(xx - 1, wy + wh - 3, 9, IRON)  # balconnet
        for k in range(0, 9, 2):
            c.px(xx - 1 + k, wy + wh - 2, IRON)
    surround(c, *door)


def pavilion(name, w, h, door, accent, roof_h=None, dormers=None, extra=None):
    c = Canvas(w, h)
    roof_h = roof_h or round(h * 0.42)
    mansard(c, 1, 5, w - 2, roof_h - 4, dormers if dormers is not None else max(1, (w - 16) // 22))
    facade(c, 3, roof_h, w - 6, h - roof_h, door, accent)
    if extra:
        extra(c)
    c.save(name)


def hub(door):
    """Le Casino du Futur : rotonde à verrière (fer et verre), colonnade, enseigne-roulette."""
    w, h = 112, 88
    c = Canvas(w, h)
    # verrière en demi-ellipse
    c.d.ellipse([10, 2, 101, 84], fill=INK)
    c.d.ellipse([11, 3, 100, 83], fill=rgb("9cc0cf"))
    c.d.ellipse([20, 8, 60, 40], fill=rgb("c9e2ea"))
    for k in range(-4, 5):
        cx = 56 + k * 11
        if k:
            c.d.arc([56 - abs(k) * 11, 3, 56 + abs(k) * 11, 83], 180, 360, fill=rgb("2f4a3a"))
        else:
            c.vline(cx, 4, 38, rgb("2f4a3a"))
    for ry in (16, 28):
        c.d.arc([11, 3 + ry // 2, 100, 83 - ry // 2], 180, 360, fill=rgb("2f4a3a"))
    c.box(51, 0, 10, 6, GOLD)  # lanterneau
    c.px(56, 0, rgb("fff4c8"))
    # corps de bâtiment
    c.box(4, 40, 104, 48, STONE)
    for yy in range(46, 84, 4):
        c.hline(5, yy, 102, STONE_D)
    c.rect(2, 40, 108, 3, STONE_L)
    c.hline(2, 43, 108, STONE_DD)
    c.hline(5, 44, 102, VELVET)
    for xx in range(7, 106, 4):
        c.px(xx, 44, GOLD)
    for xx in (8, 20, 32, 74, 86, 98):  # colonnes
        c.rect(xx, 46, 6, 38, STONE_L)
        c.vline(xx + 4, 46, 38, STONE_D)
        c.vline(xx, 46, 38, STONE_DD)
        c.rect(xx - 1, 45, 8, 2, STONE_DD)
        c.rect(xx - 1, 83, 8, 2, STONE_DD)
    for xx in (14, 26, 80, 92):  # baies en plein cintre
        c.d.pieslice([xx, 50, xx + 6, 56], 180, 360, fill=GLASS)
        c.rect(xx, 53, 7, 16, GLASS)
        c.px(xx + 1, 54, GLASS_L)
        c.hline(xx - 1, 66, 9, IRON)
    # fronton et enseigne-roulette
    c.d.polygon([(36, 46), (56, 33), (76, 46)], fill=STONE_L, outline=STONE_DD)
    cx, cy, r = 56, 41, 6
    c.disc(cx, cy, r + 1, GOLD)
    for a in range(0, 360, 3):
        for rr in range(2, r + 1):
            col = ["8b1e24", "14110f", "2f6b45"][int(a // 30) % 3]
            c.px(round(cx + math.cos(math.radians(a)) * rr), round(cy + math.sin(math.radians(a)) * rr), rgb(col))
    c.disc(cx, cy, 1, GOLD)
    # marquise rouge au-dessus de la porte
    x, y, dw, dh = door
    c.rect(x - 6, y - 6, dw + 12, 4, VELVET)
    for xx in range(x - 6, x + dw + 6, 3):
        c.px(xx, y - 2, GOLD)
    surround(c, x, y, dw, dh)
    c.rect(0, 86, 112, 2, rgb("8f8572"))
    c.save("house-hub")


def ephemere(door):
    """Exposition éphémère : kiosque à rayures rouge et crème, coiffé d'un dôme doré."""
    w, h = 72, 64
    c = Canvas(w, h)
    c.d.polygon([(36, 2), (0, 28), (71, 28)], fill=INK)
    for i in range(8):
        x0 = 2 + i * 9
        c.d.polygon([(36, 5), (x0, 27), (x0 + 9, 27)], fill=VELVET if i % 2 else rgb("efe4c8"))
    c.disc(36, 4, 3, GOLD)
    c.box(4, 26, 64, 36, rgb("efe4c8"))
    for x in range(10, 66, 12):  # affiches
        if x > door[0] - 10 and x < door[0] + door[2] + 2:
            continue
        c.box(x, 32, 8, 11, rgb("f4ecd8"))
        c.rect(x + 1, 33, 6, 4, rgb("2f6b8f") if x % 24 else VELVET)
        c.hline(x + 1, 39, 6, rgb("8c7a5a"))
    for x in range(4, 68, 8):
        c.d.pieslice([x, 22, x + 8, 32], 0, 180, fill=VELVET, outline=INK)
    c.rect(4, 59, 64, 3, rgb("9c9384"))
    surround(c, *door)
    c.save("house-ephemere")


def pyramid(door):
    """Salle 2046 : pyramide de verre sur socle de pierre (dessinée allumée, grisée en CSS tant qu'elle est fermée)."""
    w, h = 88, 72
    c = Canvas(w, h)
    c.d.polygon([(44, 1), (2, 56), (85, 56)], fill=INK)
    c.d.polygon([(44, 4), (5, 55), (82, 55)], fill=rgb("a9d3e6"))
    c.d.polygon([(44, 4), (5, 55), (44, 55)], fill=rgb("c7e6f2"))
    for k in range(1, 9):  # treillis en losanges
        y = 4 + k * 51 / 9
        half = (y - 4) * 39 / 51
        c.d.line([(44 - half, y), (44 + half, y)], fill=rgb("5d7f94"))
    for k in range(-6, 7):
        c.d.line([(44, 4), (44 + k * 6.5, 55)], fill=rgb("5d7f94"))
    c.px(44, 2, rgb("4ff0ff"))
    c.px(43, 3, rgb("ffffff"))
    c.box(0, 54, 88, 18, STONE)
    c.hline(1, 55, 86, STONE_L)
    c.hline(1, 57, 86, rgb("4ff0ff"))
    for xx in range(4, 86, 6):
        c.px(xx, 57, GOLD)
    c.rect(0, 69, 88, 3, rgb("9c9384"))
    surround(c, *door)
    c.save("house-2046")


def houses():
    village = json.loads((ROOT / "data" / "village.json").read_text(encoding="utf-8"))
    door = {}
    for hs in village["houses"]:
        d = hs["door"]
        door[hs["room"]] = (round(d["x"] * 16), round(d["y"] * 16), round(d["w"] * 16), round(d["h"] * 16))
    accents = json.loads((ROOT / "data" / "rooms.json").read_text(encoding="utf-8"))
    color = {r["id"]: rgb(r["color"]) for r in accents["rooms"]}
    hub(door["hub"])
    ephemere(door["ephemere"])
    pyramid(door["2046"])

    def greenhouse(c):  # serre en fer et verre accolée (Terre)
        c.box(62, 30, 16, 32, rgb("bfe0e6"))
        for xx in (66, 70, 74):
            c.vline(xx, 31, 30, IRON)
        c.d.polygon([(61, 30), (70, 22), (78, 30)], fill=IRON)
        c.d.polygon([(63, 29), (70, 24), (76, 29)], fill=rgb("d9eff2"))
        for xx in (64, 70):
            c.rect(xx, 55, 3, 4, rgb("4f7a38"))
            c.px(xx + 1, 54, rgb("f2667e"))

    def clock(c):  # horloge de gare (Connexions)
        c.disc(36, 24, 5, rgb("f8f4ea"), ink=GOLD_D)
        c.vline(36, 21, 3, INK)
        c.hline(36, 24, 3, INK)

    def gears(c):  # engrenage doré sur le toit (Atelier)
        for a in range(8):
            ang = a * math.pi / 4
            c.rect(round(56 + math.cos(ang) * 5) - 1, round(14 + math.sin(ang) * 5) - 1, 2, 2, GOLD_D)
        c.disc(56, 14, 3, GOLD)

    def stars(c):  # ciel étoilé peint sur le zinc (Hasards)
        rnd = random.Random(11)
        for _ in range(10):
            c.px(rnd.randrange(8, 56), rnd.randrange(8, 20), rgb("ffe066"))

    pavilion("house-terre", 80, 64, door["terre"], color["terre"], extra=greenhouse)
    pavilion("house-humains", 72, 64, door["humains"], color["humains"])
    pavilion("house-connexions", 72, 80, door["connexions"], color["connexions"], roof_h=36, extra=clock)
    pavilion("house-atelier", 72, 72, door["atelier"], color["atelier"], extra=gears)
    pavilion("house-hasards", 64, 60, door["hasards"], color["hasards"], extra=stars)


def interior_wall():
    """Boiserie à la française : corniche, panneaux moulurés, cimaise et lambris (32×38, répétée)."""
    c = Canvas(32, 38, rgb("efe6d2"))
    c.rect(0, 0, 32, 3, rgb("fbf6ea"))
    c.hline(0, 3, 32, GOLD)
    c.hline(0, 4, 32, rgb("cbbd9c"))
    c.box(3, 7, 26, 16, rgb("efe6d2"), ink=rgb("d6c8a6"))
    c.hline(4, 8, 24, rgb("fbf6ea"))
    c.rect(0, 25, 32, 2, rgb("d6c8a6"))
    c.hline(0, 25, 32, GOLD)
    c.rect(0, 27, 32, 9, rgb("e3d7bb"))
    c.box(3, 28, 26, 7, rgb("e3d7bb"), ink=rgb("c9b994"))
    c.rect(0, 36, 32, 2, rgb("6b4a33"))
    c.save("wall-boiserie")


# ------------------------------------------------------------------ Modern Interiors (LimeZu)
# (fichier, x0, y0, x1, y1) en pixels de la planche 16×16 ; l'image est ensuite rognée à son contenu.
IB = "Modern tiles_Free/Interiors_free/16x16/Interiors_free_16x16.png"
RB = "Modern tiles_Free/Interiors_free/16x16/Room_Builder_free_16x16.png"
MI_CROPS = {
    "mi-floor-parquet": (RB, 176, 208, 208, 240, False),
    "mi-floor-marble": (RB, 176, 112, 208, 144, False),
    "mi-floor-blue": (RB, 176, 144, 208, 176, False),
    "mi-floor-stone": (RB, 176, 176, 208, 208, False),
    "mi-painting-sunset": (IB, 126, 324, 162, 350, True),
    "mi-painting-forest": (IB, 162, 344, 190, 362, True),
    "mi-painting-sea": (IB, 126, 358, 162, 380, True),
    "mi-portrait-1": (IB, 0, 1134, 16, 1154, True),
    "mi-portrait-2": (IB, 16, 1134, 33, 1154, True),
    "mi-portrait-3": (IB, 33, 1134, 50, 1154, True),
    "mi-portrait-4": (IB, 0, 1166, 16, 1188, True),
    "mi-portrait-5": (IB, 0, 1198, 16, 1220, True),
    "mi-portrait-6": (IB, 0, 1230, 16, 1252, True),
    "mi-rug-royal": (IB, 112, 240, 176, 284, True),
    "mi-bench-velvet": (IB, 126, 286, 161, 318, True),
    "mi-curtains": (IB, 66, 384, 110, 420, True),
    "mi-vase-1": (IB, 0, 1068, 16, 1088, True),
    "mi-vase-2": (IB, 16, 1068, 32, 1088, True),
    "mi-vase-3": (IB, 32, 1068, 48, 1088, True),
    "mi-vase-4": (IB, 0, 1100, 16, 1120, True),
    "mi-vase-5": (IB, 16, 1100, 32, 1120, True),
    "mi-vase-6": (IB, 32, 1100, 48, 1120, True),
    "mi-plant-tree": (IB, 164, 706, 190, 748, True),
    "mi-plant-palm": (IB, 208, 700, 242, 748, True),
    "mi-globe": (IB, 193, 1054, 210, 1082, True),
    "mi-worldmap": (IB, 158, 1062, 194, 1086, True),
    "mi-bookshelf": (IB, 78, 220, 114, 258, True),
    "mi-mirror-gold": (IB, 158, 422, 176, 446, True),
}
# PNJ : personnages du pack, 6 images de « respiration » regard vers le bas (images 18 à 23 de *_idle_anim).
NPC_SKINS = {
    "npc-jardinier": "Adam", "npc-chercheuse": "Amelia", "npc-benevole": "Alex",
    "npc-inventeur": "Bob", "npc-conservatrice": "Amelia", "npc-guide-expo": "Alex",
}


def modern_interiors(zip_path: Path):
    z = zipfile.ZipFile(zip_path)
    cache = {}

    def sheet(name):
        if name not in cache:
            cache[name] = Image.open(BytesIO(z.read(name))).convert("RGBA")
        return cache[name]

    for out, (src, x0, y0, x1, y1, trim) in MI_CROPS.items():
        im = sheet(src).crop((x0, y0, x1, y1))
        if trim and im.getbbox():
            im = im.crop(im.getbbox())
        im.save(OUT / f"{out}.png")
    for out, who in NPC_SKINS.items():
        im = sheet(f"Modern tiles_Free/Characters_free/{who}_idle_anim_16x16.png").crop((18 * 16, 0, 24 * 16, 32))
        im.save(OUT / f"{out}.png")
    # Les PNJ dessinés par l'équipe (robot, astronaute) passent au même format : bande 6 × (16×32)
    for name in ("npc-astronaute", "npc-bibliothecaire"):
        base = Image.open(OUT / f"{name}.png").convert("RGBA")
        if base.width != 16:
            continue  # déjà converti
        strip = Image.new("RGBA", (96, 32))
        for i in range(6):
            strip.alpha_composite(base, (i * 16, 32 - base.height + (1 if i in (2, 3) else 0)))
        strip.save(OUT / f"{name}.png")
    print(f"{len(MI_CROPS)} tuiles Modern Interiors + {len(NPC_SKINS)} PNJ extraits de {zip_path.name}")


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    ground()
    decor()
    houses()
    interior_wall()
    zip_path = Path(argv[0]) if argv else ZIP_DEFAULT
    if zip_path.exists():
        modern_interiors(zip_path)
    else:
        print("Pack Modern Interiors introuvable :", zip_path, "(les tuiles mi-*.png existantes sont gardées)")


if __name__ == "__main__":
    main()
