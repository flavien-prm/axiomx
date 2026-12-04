"""Importe les cartels enrichis (fichiers .md du kit « Lore ») dans data/rooms.json.

Chaque section « ## Titre (année) » → champ `story` (liste de paragraphes) de l'œuvre de même titre,
ou de l'archive de la galerie (Hall en suspens, Terminal des Créateurs).
Les images ne sont PAS reprises du kit : certains noms de fichiers y sont inversés ; data/rooms.json
associe déjà chaque œuvre à l'image qui la représente vraiment.

Usage : python tools/apply_lore.py <dossier_des_md> data/rooms.json
"""
import json
import re
import sys
from pathlib import Path


def parse(md_text):
    sections = {}
    for block in re.split(r'^## ', md_text, flags=re.M)[1:]:
        head, _, rest = block.partition('\n')
        title = re.sub(r'\s*\(\d{4}\)\s*$', '', head).strip()
        desc = rest.split('**Description :**', 1)[-1].split('\n---', 1)[0]
        paras = [' '.join(p.split()) for p in re.split(r'\n\s*\n', desc) if p.strip()]
        sections[title] = paras
    return sections


def norm(s):
    return re.sub(r'\s+', ' ', s.replace('’', "'")).strip().lower()


def main(src, rooms_path):
    lore = {}
    for f in sorted(Path(src).glob('*.md')):
        lore.update(parse(f.read_text(encoding='utf-8')))
    data = json.loads(Path(rooms_path).read_text(encoding='utf-8'))
    used = set()
    for w in data['works']:
        for title, paras in lore.items():
            if norm(title) == norm(w['title']):
                w['story'] = paras
                used.add(title)
    archives = [r['archive'] for r in data['rooms'] if r.get('archive')] + ([data['finalRoom']['archive']] if data['finalRoom'].get('archive') else [])
    for a in archives:
        for title, paras in lore.items():
            if norm(title).startswith(norm(a['title'])):
                a['story'] = paras
                used.add(title)
    missing = [t for t in lore if t not in used]
    without = [w['title'] for w in data['works'] if 'story' not in w]
    print('appliqués :', len(used), '| sections sans œuvre :', missing, '| œuvres sans récit :', without)
    Path(rooms_path).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
