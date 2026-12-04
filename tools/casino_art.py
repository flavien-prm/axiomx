"""Textures et décors de la salle secrète « ??? » et habillage texturé de l'interface.

Pixel art original de l'équipe (CC0), dessiné primitive par primitive à l'échelle 1,
affiché en ×3 avec `image-rendering: pixelated`. Lumière du haut à gauche.
Remplace les aplats et dégradés CSS par de vraies matières : bois, parchemin, velours,
feutre, plâtre, acier, moquette de casino.

Usage : python tools/casino_art.py   (sortie : assets/world/*.png et assets/tex/*.png)
"""
from __future__ import annotations

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_pixel_art import Canvas, rgb, INK, T  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent / "assets"
WORLD = ROOT / "world"
TEX = ROOT / "tex"
WORLD.mkdir(parents=True, exist_ok=True)
TEX.mkdir(parents=True, exist_ok=True)

GOLD, GOLD_D, GOLD_L = rgb("d4af37"), rgb("8c6d1f"), rgb("f3d77a")
WOOD, WOOD_L, WOOD_D, WOOD_DD = rgb("6b4a33"), rgb("8a6446"), rgb("4a3020"), rgb("2e1d13")
RED, RED_L, RED_D = rgb("9c2530"), rgb("c23b44"), rgb("5e1217")
FELT, FELT_L, FELT_D = rgb("1f5a3f"), rgb("2b7350"), rgb("143d2b")
CREAM, CREAM_D, CREAM_L = rgb("efe4c8"), rgb("d8c9a4"), rgb("fbf5e4")
BLACK, BLACK_L = rgb("1a1614"), rgb("2e2824")
WHITE = rgb("fbf8f1")
STEEL, STEEL_L, STEEL_D = rgb("2a3238"), rgb("3a454d"), rgb("1a2025")


def save(c: Canvas, folder: Path, name: str):
    c.img.save(folder / f"{name}.png")


def noise(c: Canvas, x, y, w, h, cols, n, seed):
    rnd = random.Random(seed)
    for _ in range(n):
        c.px(x + rnd.randrange(w), y + rnd.randrange(h), rnd.choice(cols))


# ================================================================ textures d'interface et de décor (tuiles)
def textures():
    # Bois sombre (plaques du HUD, cadres) : veines horizontales
    c = Canvas(16, 16, rgb("2b2520"))
    rnd = random.Random(3)
    for y in range(16):
        if y % 4 == 0:
            c.hline(0, y, 16, rgb("241f1b"))
        for _ in range(3):
            x = rnd.randrange(16)
            c.hline(x, y, rnd.randrange(2, 6), rgb("332b25") if rnd.random() < .6 else rgb("231d19"))
    save(c, TEX, "wood-dark")

    # Bois clair verni (boutons)
    c = Canvas(16, 16, rgb("3d342c"))
    rnd = random.Random(5)
    for y in range(16):
        for _ in range(3):
            x = rnd.randrange(16)
            c.hline(x, y, rnd.randrange(2, 7), rgb("463b32") if rnd.random() < .55 else rgb("342c25"))
    save(c, TEX, "wood")

    # Parchemin : fibres et taches très discrètes
    c = Canvas(16, 16, rgb("f1e8d2"))
    noise(c, 0, 0, 16, 16, [rgb("ebe0c6"), rgb("f6eedb"), rgb("e6dabd")], 46, 7)
    save(c, TEX, "parchment")

    # Feutre vert de table de jeu
    c = Canvas(16, 16, FELT)
    noise(c, 0, 0, 16, 16, [FELT_L, rgb("1b5138"), rgb("23634a")], 60, 11)
    save(c, TEX, "felt")

    # Velours rouge : plis verticaux
    c = Canvas(16, 16, RED)
    for x, col in [(0, RED_D), (1, rgb("7f1c24")), (5, RED_L), (6, rgb("b2323b")), (10, rgb("7f1c24")), (11, RED_D), (14, rgb("b2323b"))]:
        c.vline(x, 0, 16, col)
    noise(c, 0, 0, 16, 16, [rgb("8b1e24"), rgb("a52c36")], 20, 13)
    save(c, TEX, "velvet")

    # Tapis rouge du hall : laine, liseré doré en bordure géré en CSS
    c = Canvas(16, 16, rgb("7a1a20"))
    noise(c, 0, 0, 16, 16, [rgb("6c161c"), rgb("862229"), rgb("701a20")], 70, 17)
    for k in range(0, 16, 8):
        c.px(k + 3, k // 2 + 3, rgb("9a2d33"))
    save(c, TEX, "carpet")

    # Plâtre crème du hall (mur haut) avec joints de panneaux
    c = Canvas(48, 16, rgb("e8dcc0"))
    noise(c, 0, 0, 48, 16, [rgb("e2d5b6"), rgb("ede3ca"), rgb("dfd1b0")], 90, 19)
    c.vline(47, 0, 16, rgb("d4c5a2"))
    c.vline(46, 0, 16, rgb("f1e8d2"))
    save(c, TEX, "plaster")

    # Lambris (boiserie basse du hall) : panneaux moulurés
    c = Canvas(32, 16, WOOD)
    c.rect(2, 2, 28, 12, rgb("5b3a26"))
    c.hline(2, 2, 28, WOOD_L)
    c.vline(2, 2, 12, WOOD_L)
    c.hline(2, 13, 28, WOOD_DD)
    c.vline(29, 2, 12, WOOD_DD)
    rnd = random.Random(23)
    for y in range(4, 12):
        c.hline(4 + rnd.randrange(6), y, rnd.randrange(4, 14), rgb("644230"))
    c.vline(0, 0, 16, WOOD_DD)
    save(c, TEX, "wainscot")

    # Damas vert et or (mur du salon secret)
    c = Canvas(16, 16, rgb("173a2b"))
    c.ascii(0, 0, [
        "................",
        ".......g........",
        "......gGg.......",
        ".....g.G.g......",
        "....g..G..g.....",
        ".....gGGGg......",
        "......g.g.......",
        ".......g........",
        "................",
        "g..............g",
        ".g............g.",
        "..g..........g..",
        "...............g",
        "g...............",
        "................",
        "................",
    ], {"g": rgb("2a5a43"), "G": rgb("8c6d1f")})
    save(c, TEX, "damask")

    # Acier rivé (Galerie de la Matière & du Temps : station spatiale)
    c = Canvas(32, 16, STEEL)
    c.rect(1, 1, 30, 14, rgb("252c31"))
    c.hline(1, 1, 30, STEEL_L)
    c.vline(1, 1, 14, STEEL_L)
    c.hline(1, 14, 30, STEEL_D)
    c.vline(30, 1, 14, STEEL_D)
    for x, y in [(3, 3), (28, 3), (3, 12), (28, 12)]:
        c.px(x, y, rgb("8a969e"))
        c.px(x + 1, y + 1, STEEL_D)
    noise(c, 2, 2, 28, 12, [rgb("2c343a"), rgb("21282d")], 30, 29)
    save(c, TEX, "steel")

    # Laiton brossé (cadres, liserés)
    c = Canvas(16, 16, GOLD)
    for y in range(16):
        c.hline(0, y, 16, GOLD if y % 3 else rgb("c9a332"))
    noise(c, 0, 0, 16, 16, [GOLD_L, rgb("bf9a2e")], 18, 31)
    save(c, TEX, "brass")


# ================================================================ sol du salon secret
def floor_casino():
    # Moquette de casino : bordeaux profond, losanges dorés, petites fleurs
    c = Canvas(16, 16, rgb("4b1418"))
    noise(c, 0, 0, 16, 16, [rgb("44121a"), rgb("561a1f")], 40, 37)
    for i in range(16):
        c.px(i, i // 2, rgb("6b2a1e"))
        c.px(15 - i, i // 2, rgb("6b2a1e"))
        c.px(i, 15 - i // 2, rgb("6b2a1e"))
        c.px(15 - i, 15 - i // 2, rgb("6b2a1e"))
    c.ascii(6, 6, ["..g..", ".gGg.", "gGrGg", ".gGg.", "..g.."], {"g": GOLD_D, "G": GOLD, "r": RED_L})
    c.px(0, 0, GOLD_D)
    c.px(15, 0, GOLD_D)
    save(c, WORLD, "floor-casino")


# ================================================================ décors (2 images côte à côte = 2 frames d'animation)
def slot_machine():
    c = Canvas(40, 34)
    for f in range(2):
        o = f * 20
        lit = f == 0
        # socle bois
        c.box(o + 1, 27, 18, 7, WOOD_D)
        c.hline(o + 2, 28, 16, WOOD_L)
        # caisse velours
        c.box(o + 1, 6, 18, 22, RED)
        c.vline(o + 2, 7, 20, RED_L)
        c.vline(o + 17, 7, 20, RED_D)
        # fronton : dôme lumineux
        c.box(o + 3, 1, 14, 6, GOLD_D)
        c.rect(o + 4, 2, 12, 4, GOLD_L if lit else GOLD)
        for k in range(4):
            c.px(o + 5 + k * 3, 3, rgb("fff6c8") if (k + f) % 2 == 0 else rgb("e0a030"))
        # fenêtre des rouleaux
        c.box(o + 3, 9, 14, 9, BLACK)
        c.rect(o + 4, 10, 12, 7, CREAM_L)
        sym = [("7", rgb("b23a3a")), ("c", rgb("7a2026")), ("b", BLACK_L)]
        for k in range(3):
            x = o + 5 + k * 4
            c.vline(x + 3, 10, 7, CREAM_D) if k < 2 else None
            s, col = sym[(k + f) % 3]
            if s == "7":
                c.hline(x, 11, 3, col); c.px(x + 2, 12, col); c.px(x + 1, 13, col); c.px(x + 1, 14, col)
            elif s == "c":
                c.px(x, 13, col); c.px(x + 2, 13, col); c.px(x + 1, 11, FELT_L); c.px(x + 1, 12, FELT_L); c.px(x, 14, col); c.px(x + 2, 14, col)
            else:
                c.rect(x, 12, 3, 2, col)
        c.hline(o + 4, 13, 12, rgb("e05050") if lit else rgb("a03030"))  # ligne de gain
        # fente à jetons et plateau
        c.rect(o + 6, 20, 8, 1, BLACK)
        c.box(o + 3, 23, 14, 4, GOLD_D)
        c.rect(o + 4, 24, 12, 2, GOLD)
        # levier
        c.vline(o + 19, 8, 9, rgb("a0a6ab"))
        c.disc(o + 19, 7, 1, RED_L)
    save(c, WORLD, "slot-machine")


def arcade():
    c = Canvas(44, 38)
    for f in range(2):
        o = f * 22
        # caisson
        c.box(o + 1, 4, 20, 34, BLACK_L)
        c.vline(o + 2, 5, 32, rgb("3d3530"))
        c.vline(o + 19, 5, 32, BLACK)
        # fronton « TUX »
        c.box(o + 2, 1, 18, 6, GOLD_D)
        c.rect(o + 3, 2, 16, 4, RED if f == 0 else RED_L)
        for k, x in enumerate((6, 10, 14)):
            c.rect(o + x, 3, 2, 2, GOLD_L)
        # écran
        c.box(o + 3, 8, 16, 12, BLACK)
        c.rect(o + 4, 9, 14, 10, rgb("10261c") if f == 0 else rgb("143024"))
        # petit Tux et jetons à l'écran
        c.ascii(o + 6, 11, [".kk.", "kwwk", "kwwk", ".yy."], {"k": BLACK, "w": WHITE, "y": GOLD_L})
        for k in range(3):
            c.px(o + 12 + k * 2, 13 + ((k + f) % 2), GOLD_L)
        c.hline(o + 4, 9 + (f * 3), 14, rgb("1d3a2c"))  # balayage
        # panneau de commande
        c.box(o + 2, 21, 18, 5, WOOD)
        c.rect(o + 5, 22, 1, 2, BLACK)
        c.disc(o + 5, 22, 1, RED_L)
        c.disc(o + 12, 23, 1, GOLD)
        c.disc(o + 16, 23, 1, rgb("4fd9e8"))
        # fente à jetons
        c.rect(o + 9, 29, 4, 5, BLACK)
        c.px(o + 10, 30, GOLD if f == 0 else rgb("f06040"))
        c.px(o + 11, 30, GOLD if f == 0 else rgb("f06040"))
    save(c, WORLD, "arcade")


def lectern():
    c = Canvas(18, 26)
    c.box(7, 12, 4, 12, WOOD)
    c.vline(8, 13, 10, WOOD_L)
    c.box(3, 22, 12, 4, WOOD_D)
    c.hline(4, 23, 10, WOOD_L)
    # pupitre incliné + registre ouvert
    c.box(1, 4, 16, 9, WOOD_D)
    c.rect(2, 5, 14, 7, WOOD)
    c.box(2, 2, 14, 8, CREAM_D)
    c.rect(3, 3, 5, 6, CREAM_L)
    c.rect(10, 3, 5, 6, CREAM_L)
    c.vline(9, 3, 6, CREAM_D)
    for y in (4, 6, 8):
        c.hline(4, y, 3, rgb("8a7b62"))
        c.hline(11, y, 3, rgb("8a7b62"))
    c.vline(12, 1, 6, RED)  # signet
    save(c, WORLD, "lectern")


def card_table():
    # Table de jeu (2,6 × 2 tuiles) : plateau de feutre ovale, ceinture de bois, pieds tournés
    w, h = 42, 32
    c = Canvas(w, h)
    c.rect(4, 24, 3, 8, WOOD_D); c.rect(35, 24, 3, 8, WOOD_D)
    c.vline(5, 25, 6, WOOD_L); c.vline(36, 25, 6, WOOD_L)
    c.box(1, 18, 40, 8, WOOD)
    c.hline(2, 19, 38, WOOD_L)
    c.hline(2, 24, 38, WOOD_DD)
    for x in range(6, 38, 8):
        c.rect(x, 21, 2, 2, GOLD_D)
    c.d.rounded_rectangle([0, 1, 41, 21], radius=8, fill=INK)
    c.d.rounded_rectangle([1, 2, 40, 20], radius=7, fill=WOOD_D)
    c.d.rounded_rectangle([3, 4, 38, 18], radius=6, fill=FELT)
    noise(c, 6, 6, 30, 11, [FELT_L, FELT_D], 40, 41)
    c.d.rounded_rectangle([5, 6, 36, 16], radius=5, outline=rgb("2f7a55"))
    c.hline(4, 4, 33, rgb("2b7350"))
    save(c, WORLD, "card-table")


def objects():
    def obj(name, rows, pal):
        c = Canvas(16, 16)
        c.ascii(0, 0, rows, pal)
        save(c, WORLD, f"obj-{name}")

    k = INK
    obj("letters", [
        "................",
        "..kkkkkkkkk.....",
        "..kpppppppk.....",
        "..kpllllpkkkkkk.",
        "..kppppppkqqqqk.",
        "..kpllllpkqllqk.",
        "..kppppppkqqqqk.",
        "..kpllllpkqllqk.",
        "..kpppppkkqqqqk.",
        "..kkkkkkkqllrrk.",
        ".........kqqrrk.",
        ".........kkkkkk.",
        "................",
        "..ff............",
        "..ff............",
        "................",
    ], {"k": k, "p": CREAM_L, "l": rgb("8a7b62"), "q": CREAM, "r": RED, "f": rgb("e8e0d0")})
    obj("wheel", [
        "................",
        ".....kkkkkk.....",
        "...kkGGGGGGkk...",
        "..kGrbrbrbrbGk..",
        "..kGbrbrbrbrGk..",
        ".kGrb.kkkk.brGk.",
        ".kGbr.kGGk.rbGk.",
        ".kGrb.kGGk.brGk.",
        ".kGbr.kkkk.rbGk.",
        "..kGrbrbgbrbGk..",
        "..kGbrbrbrbrGk..",
        "...kkGGGGGGkk...",
        ".....kkkkkk.....",
        "....wk..........",
        "................",
        "................",
    ], {"k": k, "G": GOLD, "r": RED, "b": BLACK_L, "g": FELT_L, "w": WHITE})
    obj("dice", [
        "................",
        "................",
        "..kkkkkk........",
        "..kwwwwwk.......",
        "..kwrwwwk.......",
        "..kwwwwwk.kkkkkk",
        "..kwwwrwkkwwwwwk",
        "..kkkkkkkkwrwrwk",
        "...........wwwwk",
        "..........kwrwrk",
        "..........kwwwwk",
        "..........kkkkkk",
        "................",
        "................",
        "................",
        "................",
    ], {"k": k, "w": WHITE, "r": RED})
    obj("shoe", [
        "................",
        "................",
        ".......kkkk.....",
        ".......kbbk.....",
        "......kbBbk.....",
        "......kbbbk.ss..",
        ".....kbBbbk.sGs.",
        "....kbbbbbkkssss",
        "..kkbbbbbbbbbk..",
        ".kbbbbBbbbbbbbk.",
        ".kbbbbbbbbbbbbk.",
        ".kkkkkkkkkkkkkk.",
        ".kddddddddddddk.",
        "..kkkkkkkkkkkk..",
        "................",
        "................",
    ], {"k": k, "b": rgb("6b3f26"), "B": rgb("8a5636"), "d": rgb("2e1d13"), "s": rgb("a0a6ab"), "G": FELT_L})
    obj("go", [
        "kkkkkkkkkkkkkkkk",
        "kyyyyyyyyyyyyyyk",
        "kyLyLyLyLyLyLyyk",
        "kyLLLLLLLLLLLLyk",
        "kyLyLyBByLyLyLyk",
        "kyLLLLBBLLLWWLyk",
        "kyLyLyLyLyLWWLyk",
        "kyLLLWWLLLLLLLyk",
        "kyLyLWWyLBByLyyk",
        "kyLLLLLLLBBLLLyk",
        "kyLyLyLyLyLyLyyk",
        "kyLLLLLLLLLLLLyk",
        "kyyyyyyyyyyyyyyk",
        "kkkkkkkkkkkkkkkk",
        "................",
        "................",
    ], {"k": k, "y": rgb("d9b36a"), "L": rgb("8a6a35"), "B": BLACK, "W": WHITE})
    obj("chips", [
        "................",
        "................",
        "....kkkk........",
        "...kGGGGk.......",
        "...kgggg k......",
        "...kGGGGk..kkkk.",
        "...kggggk.kRRRRk",
        "...kGGGGk.krrrrk",
        "...kggggk.kRRRRk",
        "...kGGGGk.krrrrk",
        "..kkkkkkk.kRRRRk",
        "..kBBBBk..kkkkk.",
        "..kbbbbk........",
        "..kkkkkk........",
        "................",
        "................",
    ], {"k": k, "G": GOLD_L, "g": GOLD_D, "R": RED_L, "r": RED_D, "B": BLACK_L, "b": BLACK})


if __name__ == "__main__":
    textures()
    floor_casino()
    slot_machine()
    arcade()
    lectern()
    card_table()
    objects()
    print("ok")
