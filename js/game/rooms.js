// Intérieur d'une salle du musée. Tout est HTML :
//   <article class="work-card">  vitrine solide (la carte d'une œuvre), son <button> ouvre la fiche
//   <figure class="npc">         personnage solide, son <button> lance le dialogue
//   <ul class="objectives">      rayonnage = liste d'objectifs cochés au fil des restaurations
//   <p class="room-intro">       panneau mural, lu en s'approchant
//   <button class="lever">       levier qui ouvre une porte (Atelier)
//   <form class="code-door">     porte à code (Galerie des Heureux Hasards)
import { h, tilePos } from '../ui/dom.js';
import { TILE, currentExhibition } from './village.js';

export const ROOM_SIZE = { cols: 18, rows: 12 };
const SLOTS = [[4, 3.4], [7.5, 3.4], [11, 3.4], [5.75, 7], [9.25, 7], [12.75, 7]];

/** Masque une partie des lettres d'un titre : « Vaccin universel » → « Vac_in un_vers_l ». */
export function maskTitle(title, seed = 0) {
  let i = seed;
  // Environ une lettre sur quatre disparaît ; la première lettre de chaque mot reste lisible.
  return title.replace(/[A-Za-zÀ-ÿ]+/g, (word) => [...word].map((ch, k) => {
    i += 1;
    return k > 0 && (i * 7 + title.length) % 4 === 0 ? '_' : ch;
  }).join(''));
}

export function roomWorks(content, state, roomId) {
  if (roomId !== 'ephemere') return content.worksByRoom[roomId] ?? [];
  return currentExhibition(content, state).works.map((id) => content.worksById[id]);
}

export function buildRoom({ content, state, roomId, handlers }) {
  const room = content.roomsById[roomId];
  const works = roomWorks(content, state, roomId);
  const progress = state.roomProgress(roomId);
  const el = h('div', {
    class: `scene scene--room room--${roomId}`,
    style: { '--cols': ROOM_SIZE.cols, '--rows': ROOM_SIZE.rows, '--restore': progress.ratio },
  });

  const exhibition = roomId === 'ephemere' ? currentExhibition(content, state) : null;
  // Mur à boiseries : cartouche doré du titre, cartel mural (lu dans la boîte de dialogue), tableaux accrochés
  el.append(h('div', { class: 'room-wall', 'data-solid': true, style: tilePos(0, 0, ROOM_SIZE.cols, 2.4) },
    h('h2', { class: 'room-title' }, exhibition ? `${room.name} · ${exhibition.banner}` : room.name),
    h('div', { class: 'room-panel', 'data-solid': true },
      h('p', { class: 'room-intro visually-hidden' }, state.prefs.falc ? room.falc : room.description),
      h('button', {
        type: 'button', class: 'panel-button', 'data-interact': true, 'data-prompt': 'Lire le cartel de la salle', 'data-bubble': '?',
        'aria-label': `Lire le cartel de la salle : ${room.theme}`,
        onclick: (e) => handlers.onPanel(room, e.currentTarget),
      }, h('span', { 'aria-hidden': 'true' }, 'Cartel')))));
  el.append(...museumDecor(roomId, room));

  // Rayonnage d'objectifs
  el.append(h('ul', {
    class: 'objectives', 'data-solid': true, 'aria-label': `Objectifs de la salle (${progress.done}/${progress.goal})`,
    style: tilePos(0.4, 3, 2.6, 5.6),
  }, works.map((w) => h('li', { class: state.isRestored(w.id) ? 'is-done' : '' },
    state.isRestored(w.id) ? `✔ ${w.title}` : '◻ Souvenir effacé'))));

  works.forEach((work, i) => {
    const [x, y] = SLOTS[i] ?? SLOTS[0];
    el.append(workCard(work, state, x, y, handlers));
  });

  for (const npc of room.npcs) el.append(npcFigure(npc, handlers));

  if (room.special === 'lever') el.append(...leverStoreroom(state, handlers));
  if (room.special === 'codeDoor') el.append(...codeDoor(state, handlers));

  el.append(exitDoor((btn) => handlers.onExit(roomId, btn)));

  return {
    id: roomId, el, width: ROOM_SIZE.cols * TILE, height: ROOM_SIZE.rows * TILE,
    spawn: { x: 9 * TILE, y: 10.9 * TILE },
  };
}

/** Porte de sortie à deux battants (s'ouvre avant la transition). */
export function exitDoor(onExit, label = 'Sortir de la salle et revenir au village') {
  return h('button', {
    type: 'button', class: 'exit-door', 'data-interact': true, 'data-prompt': 'Sortir dans le village', 'data-bubble': '▼',
    'aria-label': label, style: tilePos(8.25, 11.15, 1.5, 0.85),
    onclick: (e) => onExit(e.currentTarget),
  }, h('span', { class: 'door-leaf door-leaf--left', 'aria-hidden': 'true' }), h('span', { class: 'door-leaf door-leaf--right', 'aria-hidden': 'true' }),
  h('span', { class: 'exit-sign' }, 'Sortie'));
}

// ---------------------------------------------------------------- décor du musée (pack Modern Interiors, LimeZu)
// Taille d'origine des images (px) : affichées ×3 comme le reste du pixel art.
const PROPS = {
  'mi-painting-sunset': [28, 13], 'mi-painting-sea': [28, 13], 'mi-painting-forest': [21, 13], 'mi-worldmap': [34, 22],
  'mi-portrait-3': [16, 15], 'mi-portrait-4': [13, 11], 'mi-portrait-5': [13, 11], 'mi-portrait-6': [13, 11],
  'mi-mirror-gold': [12, 16], 'mi-bench-velvet': [33, 26], 'mi-rug-royal': [60, 40], 'mi-plant-palm': [23, 31],
  'mi-plant-tree': [18, 31], 'mi-globe': [13, 21], 'mi-bookshelf': [32, 38], 'mi-curtains': [40, 29],
  'mi-vase-1': [15, 16], 'mi-vase-2': [15, 16], 'mi-vase-3': [15, 16], 'mi-vase-4': [15, 16], 'mi-vase-5': [15, 16], 'mi-vase-6': [15, 16],
};
const WALL_ART = {
  terre: ['mi-painting-forest', 'mi-portrait-4', 'mi-portrait-5', 'mi-painting-sea'],
  humains: ['mi-portrait-5', 'mi-painting-sunset', 'mi-mirror-gold', 'mi-portrait-6'],
  connexions: ['mi-worldmap', 'mi-portrait-3', 'mi-portrait-4', 'mi-painting-sea'],
  atelier: ['mi-painting-sunset', 'mi-portrait-6', 'mi-portrait-3', 'mi-painting-forest'],
  hasards: ['mi-painting-sea', 'mi-mirror-gold', 'mi-portrait-5', 'mi-painting-sunset'],
  ephemere: ['mi-painting-forest', 'mi-portrait-4', 'mi-portrait-6', 'mi-worldmap'],
};
const FLOOR_PROP = { connexions: 'mi-globe', atelier: 'mi-plant-tree', humains: 'mi-plant-palm', terre: 'mi-plant-tree', ephemere: 'mi-plant-palm' };

/** Un meuble ou un tableau : décor HTML (aria-hidden), solide ou non, positionné en tuiles. */
export function prop(name, x, y, { solid = false, hitbox = null, cls = '' } = {}) {
  const [pw, ph] = PROPS[name];
  return h('div', {
    class: `prop ${cls}`, 'aria-hidden': 'true', 'data-solid': solid || null, 'data-hitbox': hitbox,
    style: { ...tilePos(x, y, pw / 16, ph / 16), 'background-image': `url("assets/tiles/${name}.png")`, 'z-index': Math.round((y + ph / 16) * TILE) },
  });
}

function museumDecor(roomId, room) {
  const out = [];
  const art = WALL_ART[roomId] ?? [];
  [1, 3.4, 12.9, 15.2].forEach((x, i) => {
    const name = art[i];
    if (!name) return;
    const [pw, ph] = PROPS[name];
    out.push(prop(name, x + (2 - pw / 16) / 2, 1.15 - ph / 32, { cls: 'prop--wall' }));
  });
  out.push(h('div', { class: 'skylight', 'aria-hidden': 'true', style: tilePos(5, 2.4, 8, 9) }));
  out.push(prop('mi-rug-royal', 6.6, 9.45, { cls: 'prop--floor' }));
  out.push(prop('mi-bench-velvet', 0.6, 9.6, { solid: true, hitbox: '0.35 0 0 0' }));
  out.push(h('div', { class: 'pedestal-vase', 'aria-hidden': 'true', 'data-solid': true, 'data-hitbox': '0.45 0 0 0',
    style: { ...tilePos(16.95, 2.7, 0.95, 1.6), 'z-index': Math.round(4.3 * TILE) } },
  h('span', { style: { 'background-image': `url("assets/tiles/mi-vase-${(room.name.length % 6) + 1}.png")` } })));
  if (!room.special && FLOOR_PROP[roomId]) out.push(prop(FLOOR_PROP[roomId], 16.7, 9.4, { solid: true, hitbox: '0.6 0.1 0 0.1' }));
  return out;
}

function workCard(work, state, x, y, handlers) {
  const restored = state.isRestored(work.id);
  const label = restored
    ? `${work.title}, ${work.year}. Œuvre restaurée : lire le cartel`
    : 'Souvenir effacé, à restaurer. Activer pour résoudre son énigme';
  return h('article', {
    class: `work-card ${restored ? 'is-restored' : 'is-erased'} rarity--${work.rarity}`,
    'data-work': work.id,
    'data-solid': true,
    'data-hitbox': '0.45 0.05 0 0.05',
    style: { ...tilePos(x, y, 2, 2.6), 'z-index': Math.round((y + 2.6) * TILE) },
  },
  h('div', { class: 'work-frame' },
    h('div', { class: 'work-art', role: 'img', 'aria-label': restored ? work.alt : 'Image effacée' }, work.icon)),
  h('h3', { class: 'work-label', 'aria-hidden': restored ? null : 'true' }, restored ? work.title : maskTitle(work.title)),
  h('span', { class: 'rope', 'aria-hidden': 'true' }, h('span')),
  h('p', { class: 'work-year', 'aria-hidden': restored ? null : 'true' }, restored ? String(work.year) : `20${String(work.year).slice(2, 3)}_`),
  h('button', {
    type: 'button', class: 'work-button', 'data-interact': true,
    'data-prompt': restored ? `Relire : ${work.title}` : 'Restaurer ce souvenir',
    'data-bubble': restored ? '👁' : '?',
    'aria-label': label,
    onclick: (e) => handlers.onWork(work, e.currentTarget),
  }));
}

function npcFigure(npc, handlers) {
  // Sprite animé (6 images de respiration, regard vers le visiteur) : personnages du pack Modern Interiors
  return h('figure', {
    class: 'npc', 'data-npc': npc.id, 'data-solid': true, 'data-hitbox': '0.62 0.12 0 0.12',
    style: { ...tilePos(npc.x, npc.y - 0.5, 1, 2), 'z-index': Math.round((npc.y + 1.5) * TILE) },
  },
  h('span', { class: 'npc-sprite', style: { 'background-image': `url("assets/tiles/${npc.sprite}.png")` } }),
  h('figcaption', { class: 'npc-name' }, npc.name.split(',')[0]),
  h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': `Parler à ${npc.name.split(',')[0]}`, 'data-bubble': '…',
    'aria-label': `Parler à ${npc.name}`,
    onclick: (e) => handlers.onNpc(npc, e.currentTarget),
  }));
}

function leverStoreroom(state, handlers) {
  const open = Boolean(state.data.switches['atelier-store']);
  const store = h('div', { class: `storeroom${open ? ' is-open' : ''}`, style: tilePos(14.2, 9.2, 3.4, 2) },
    h('p', { class: 'storeroom-label' }, 'Réserve'),
    h('div', { class: 'storeroom-gate', 'data-solid': open ? 'off' : true, 'aria-hidden': 'true' }),
    state.hasItem('chaussette') || state.isRestored('chaussette') ? null : h('ul', { class: 'storeroom-shelf', hidden: !open },
      h('li', {}, h('button', {
        type: 'button', class: 'fetch-item', 'data-interact': true, 'data-prompt': 'Ramasser la chaussette',
        'aria-label': 'Ramasser la chaussette perdue',
        onclick: (e) => handlers.onFetch('chaussette', e.currentTarget),
      }, '🧦'))));
  const lever = h('button', {
    type: 'button', class: `lever${open ? ' is-on' : ''}`, 'data-interact': true, 'data-solid': true,
    'aria-pressed': String(open), 'data-prompt': open ? 'Levier (réserve ouverte)' : 'Tirer le levier',
    'aria-label': 'Levier de la réserve', style: tilePos(12.6, 9.6, 1, 1),
    onclick: (e) => handlers.onLever('atelier-store', e.currentTarget),
  });
  return [store, lever];
}

function codeDoor(state, handlers) {
  const open = Boolean(state.data.switches['hasards-closet']);
  const found = state.data.pinguTokens.includes('hasards');
  const closet = h('div', { class: `closet${open ? ' is-open' : ''}`, style: tilePos(14.2, 9.2, 3.4, 2) },
    open && !found ? h('button', {
      type: 'button', class: 'secret-token secret-token--closet', 'data-interact': true, 'data-pingu-token': 'hasards',
      'data-prompt': 'Ramasser le jeton Tux', 'aria-label': 'Jeton Tux caché dans le placard',
      onclick: (e) => handlers.onSecret('hasards', e.currentTarget),
    }) : null);
  const form = h('form', {
    class: `code-door${open ? ' is-open' : ''}`, 'data-solid': open ? 'off' : true, 'aria-label': 'Porte à code du placard du chat',
    style: tilePos(14.2, 9.2, 3.4, 2),
    onsubmit: (e) => {
      e.preventDefault();
      handlers.onCode(e.currentTarget.code.value.trim(), e.currentTarget);
    },
  },
  h('label', { for: 'closet-code' }, 'Code (année)'),
  h('input', { id: 'closet-code', name: 'code', inputmode: 'numeric', maxlength: '4', autocomplete: 'off', required: true }),
  h('button', { type: 'submit', 'data-interact': true, 'data-prompt': 'Essayer le code' }, 'Ouvrir'));
  const cat = h('figure', {
    class: 'npc npc--cat', 'data-solid': true, 'data-hitbox': '0.3 0 0 0', style: tilePos(12.8, 10, 1, 1),
  }, h('img', { src: 'assets/tiles/cat.png', alt: '' }), h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': 'Caresser le chat', 'aria-label': 'Caresser le chat de la galerie',
    onclick: (e) => handlers.onCat(e.currentTarget),
  }));
  return [closet, form, cat];
}
