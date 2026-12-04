// Les mondes derrière chaque porte : un décor dans le thème de la galerie, ses quatre tableaux voilés
// (les souvenirs) accrochés au mur du fond, des PNJ (dont des scientifiques réels) et l'objet clé caché
// dont le mini-jeu restaure les souvenirs.
import { h } from '../ui/dom.js';
import { PARLOR_GAMES } from '../casino/parlor-games.js';
import { TILE, at, prop, backWall, painting, floorLabel, npc, station, exitDoor, secretToken, floor, archiveFrame } from './kit.js';

export const WORLD = { cols: 22, rows: 15 };
const SLOTS = [1.55, 5.65, 14.45, 18.55]; // x des tableaux
const SLOTS_3 = [1.55, 5.65, 16.5]; // salle à trois œuvres : deux à gauche, une centrée à droite

/** Décor propre à chaque monde (+ position de l'objet clé). */
const LAYOUTS = {
  liens: {
    floor: 'floor--liens', wall: 'back-wall--liens',
    station: { name: 'archive-console', x: 9.9, y: 6.3 },
    decor: () => [
      at('div', 8.4, 5.6, 5.2, 3.6, { class: 'rug rug--liens', 'aria-hidden': 'true' }),
      prop('desk-holo', 1.6, 4.2, { solid: true, hitbox: '0.45 0 0 0' }),
      prop('server', 0.2, 3.3, { solid: true, hitbox: '0.5 0 0 0' }),
      prop('server', 20.8, 3.3, { solid: true, hitbox: '0.5 0 0 0' }),
      prop('sofa', 16.2, 9.6, { solid: true, hitbox: '0.35 0 0 0' }),
      prop('lamp', 20.3, 8.9, { solid: true, hitbox: '0.8 0.2 0 0.2' }),
      prop('mi-plant-palm', 0.4, 12.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }),
      prop('mi-plant-tree', 20.6, 12.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }),
      prop('mi-globe', 8.9, 3.5, { solid: true, hitbox: '0.6 0 0 0' }),
      at('span', 0, 3, 22, 0.15, { class: 'neon-strip', 'aria-hidden': 'true' }),
    ],
  },
  vivant: {
    floor: 'floor--vivant', wall: 'back-wall--vivant',
    station: { name: 'sequencer', x: 19.2, y: 7.2 },
    decor: () => [
      prop('lab-bench', 1.2, 3.6, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('bioprinter', 8.6, 3.4, { solid: true, hitbox: '0.45 0 0 0' }),
      prop('dna-tank', 11.4, 3.2, { solid: true, hitbox: '0.75 0 0 0' }),
      prop('dna-tank', 12.6, 3.2, { solid: true, hitbox: '0.75 0 0 0' }),
      prop('planter', 3.2, 7.4, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('planter', 3.2, 9.6, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('planter', 15.6, 6.4, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('planter', 15.6, 8.4, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('planter', 15.6, 10.4, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('mi-plant-palm', 20.2, 3.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }),
      prop('mi-plant-tree', 0.4, 12.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }),
      prop('lab-bench', 8.6, 11.6, { solid: true, hitbox: '0.4 0 0 0' }),
      at('span', 0, 0, 22, 15, { class: 'greenhouse-light', 'aria-hidden': 'true' }),
    ],
  },
  terre: {
    floor: 'floor--terre', wall: 'back-wall--terre',
    station: { name: 'receiver', x: 18.6, y: 3.6 },
    decor: () => [
      at('div', 14.2, 3, 1.4, 3.3, { class: 'stream', 'data-solid': true, 'aria-hidden': 'true' }),
      at('div', 14.2, 6.3, 1.4, 1, { class: 'stream', 'aria-hidden': 'true' }),
      at('div', 14.2, 7.3, 1.4, 7.7, { class: 'stream', 'data-solid': true, 'aria-hidden': 'true' }),
      at('div', 13.8, 6.2, 2.2, 1.2, { class: 'bridge', 'aria-hidden': 'true' }),
      at('div', 10.25, 7.1, 1.5, 7.9, { class: 'dirt-path', 'aria-hidden': 'true' }),
      at('div', 10.25, 6.2, 4, 1.2, { class: 'dirt-path', 'aria-hidden': 'true' }),
      at('div', 15.8, 5.6, 1.2, 1.8, { class: 'dirt-path', 'aria-hidden': 'true' }),
      prop('solar-tree', 1.4, 3.6, { solid: true, hitbox: '0.75 0.35 0 0.35' }),
      prop('solar-tree', 6.4, 9.4, { solid: true, hitbox: '0.75 0.35 0 0.35' }),
      prop('turbine', 8.2, 2.4, { solid: true, hitbox: '0.85 0.35 0 0.35' }),
      prop('turbine', 20.2, 9.2, { solid: true, hitbox: '0.85 0.35 0 0.35' }),
      prop('rock', 12.4, 10.6, { solid: true, hitbox: '0.35 0 0 0' }),
      prop('rock', 17.6, 7.6, { solid: true, hitbox: '0.35 0 0 0' }),
      prop('beehive', 2.2, 12.8, { solid: true, hitbox: '0.5 0 0 0' }),
      prop('beehive', 3.4, 12.8, { solid: true, hitbox: '0.5 0 0 0' }),
      prop('tree', 0.2, 8.4, { solid: true, hitbox: '0.7 0.3 0 0.3' }),
      prop('pine', 20.9, 12.4, { solid: true, hitbox: '0.7 0.3 0 0.3' }),
      ...[[4.6, 6.4], [9, 12.6], [12.6, 4.4], [17.6, 12.8], [5.2, 11.2], [19.4, 6.2]].map(([x, y]) => prop('flowers', x, y, { flat: true })),
    ],
  },
  horizon: {
    floor: 'floor--horizon', wall: 'back-wall--horizon',
    station: { name: 'capsule', x: 0.4, y: 3.4 },
    decor: () => [
      at('div', 8.6, 5.6, 4.8, 3.8, { class: 'rug rug--horizon', 'aria-hidden': 'true' }),
      prop('telescope', 2.6, 4.2, { solid: true, hitbox: '0.6 0.1 0 0.1' }),
      prop('quantum', 10.25, 4.8, { solid: true, hitbox: '0.7 0.15 0 0.15' }),
      prop('space-console', 13.2, 3.4, { solid: true, hitbox: '0.4 0 0 0' }),
      prop('rocket', 20.6, 3.4, { solid: true, hitbox: '0.8 0.1 0 0.1' }),
      prop('rocket', 7.4, 11.6, { solid: true, hitbox: '0.8 0.1 0 0.1' }),
      prop('server', 0.3, 11.6, { solid: true, hitbox: '0.5 0 0 0' }),
      prop('mi-globe', 18.6, 9.8, { solid: true, hitbox: '0.6 0 0 0' }),
    ],
  },
};

export function buildWorld({ content, state, roomId, handlers }) {
  const room = content.roomsById[roomId];
  const layout = LAYOUTS[room.world];
  const { cols, rows } = WORLD;
  const works = content.worksByRoom[roomId];
  const progress = state.roomProgress(roomId);
  const el = h('div', { class: `scene scene--world world--${room.world}`, style: { '--cols': cols, '--rows': rows, '--c': room.color } });
  el.append(floor(layout.floor));

  const wall = backWall(cols, 3, layout.wall, null);
  el.append(wall);
  el.append(at('h2', 7.8, 0.2, 6.4, 1.1, { class: 'wall-title wall-title--world', title: room.name },
    h('span', { class: 'wall-title-num' }, `Salle ${room.number}`), room.name.length > 26 ? `Galerie ${room.short}` : room.name));
  el.append(at('button', 9.6, 1.45, 2.8, 0.8, {
    type: 'button', class: 'room-cartel', 'data-interact': true, 'data-bubble': '?', 'data-prompt': 'Lire le cartel de la salle',
    'aria-label': `Lire le cartel de la salle : ${room.theme}`, onclick: (e) => handlers.onPanel(room, e.currentTarget),
  }, `${progress.done}/${progress.goal} souvenirs`));

  const slots = works.length === 3 ? SLOTS_3 : SLOTS;
  works.forEach((w, i) => {
    el.append(painting(w, state, slots[i], 0.3, handlers.onPainting));
    el.append(floorLabel(w, state, slots[i], 2.62));
  });

  el.append(...layout.decor());
  const s = layout.station;
  el.append(station(s.name, s.x, s.y, {
    label: room.game.station, done: progress.done >= progress.goal,
    onUse: (btn) => handlers.onStation(room, btn),
  }));
  for (const n of room.npcs) el.append(npc(n, handlers.onNpc));
  // Archive contextuelle (pas une œuvre à restaurer) : chevalet près de l'entrée
  if (room.archive) el.append(archiveFrame(room.archive, 6.6, 11.3, handlers.onArchive));

  if (roomId === 'terre') {
    const t = secretToken('terre', 21.2, 3.3, state, handlers.onSecret); // tout en haut à droite, derrière la station
    if (t) el.append(t);
  }

  el.append(exitDoor(cols, rows, (btn) => handlers.onExit(roomId, btn)));
  return { id: roomId, el, width: cols * TILE, height: rows * TILE, spawn: { x: (cols / 2) * TILE, y: (rows - 1.5) * TILE } };
}

/**
 * Salle secrète « ??? » : le Salon des Probabilités. Un salon de jeu de 1863 devenu cabinet de curiosités :
 * chaque table de jeu expose une découverte où le hasard des casinos a fait avancer la science.
 * Au fond à droite, la borne d'arcade Tux Panic (trois jetons Tux).
 */
const EXHIBIT_SPOTS = [
  { x: 1.2, y: 4.4 }, { x: 5.6, y: 4.4 }, { x: 14.2, y: 4.4 },
  { x: 1.2, y: 9.4 }, { x: 5.6, y: 9.4 }, { x: 14.2, y: 9.4 },
];

export function buildCasino({ content, state, handlers }) {
  const room = content.secretRoom;
  const { cols, rows } = WORLD;
  const el = h('div', { class: 'scene scene--world world--casino', style: { '--cols': cols, '--rows': rows, '--c': room.color } });
  el.append(floor('floor--casino'));
  el.append(backWall(cols, 3, 'back-wall--casino', null));
  el.append(at('h2', 7.3, 0.2, 7.4, 1.1, { class: 'wall-title wall-title--world' },
    h('span', { class: 'wall-title-num' }, 'Salle ???'), room.name));
  const seen = state.data.secretSeen.length;
  el.append(at('button', 9.3, 1.45, 3.4, 0.8, {
    type: 'button', class: 'room-cartel', 'data-interact': true, 'data-bubble': '?', 'data-prompt': 'Lire le cartel de la salle',
    'aria-label': `Lire le cartel de la salle : ${room.theme}`, onclick: (e) => handlers.onPanel(room, e.currentTarget),
  }, `${seen}/${room.exhibits.length} tables lues`));

  // Les quatre tableaux du mur : chacun ouvre un mini-jeu (js/casino/parlor-games.js)
  const PORTRAIT_X = [1.3, 4.1, 16.2, 19];
  PARLOR_GAMES.forEach((game, i) => {
    const won = state.data.parlorWins.includes(game.id);
    // bas du cadre à 2,65 tuiles (comme les tableaux des galeries) : Tux l'atteint depuis le sol
    el.append(at('figure', PORTRAIT_X[i], 0.65, 1.6, 2, { class: `wall-portrait${won ? ' is-won' : ''}` },
      h('span', { class: 'wall-portrait-art', 'aria-hidden': 'true', style: { 'background-image': `url("assets/world/casino-art-${game.art}.png")` } }),
      h('button', {
        type: 'button', class: 'painting-button', 'data-interact': true, 'data-bubble': won ? '✔' : '🎲',
        'data-prompt': `Jouer : ${game.title}`, 'aria-label': `Tableau « ${game.kicker} » : jouer au mini-jeu ${game.title}${won ? ' (déjà gagné)' : ''}`,
        onclick: (e) => handlers.onParlor(game, e.currentTarget),
      })));
  });
  el.append(at('div', 6.2, 5.8, 9.6, 5.4, { class: 'rug rug--casino', 'aria-hidden': 'true' }));

  // Six tables-vitrines : une découverte chacune
  room.exhibits.forEach((ex, i) => {
    const spot = EXHIBIT_SPOTS[i];
    const read = state.data.secretSeen.includes(ex.id);
    el.append(at('div', spot.x, spot.y, 2.6, 2, {
      class: `exhibit-table exhibit--${ex.prop}${read ? ' is-read' : ''}`, 'data-solid': true, 'data-hitbox': '0.35 0.04 0.05 0.04',
      style: { 'z-index': Math.round((spot.y + 2) * TILE) },
    },
    h('span', { class: 'prop-shadow prop-shadow--table', 'aria-hidden': 'true' }),
    h('span', { class: 'exhibit-felt', 'aria-hidden': 'true' }, h('span', { class: 'exhibit-object' })),
    h('span', { class: 'exhibit-year', 'aria-hidden': 'true' }, String(ex.year)),
    h('button', {
      type: 'button', class: 'exhibit-button', 'data-interact': true, 'data-bubble': read ? '✔' : '?',
      'data-prompt': `${ex.year} · ${ex.title}`, 'aria-label': `Table ${ex.year} : ${ex.title}${read ? ' (déjà lue)' : ''}`,
      onclick: (e) => handlers.onExhibit(ex, e.currentTarget),
    })));
  });

  // Machines à sous (décor animé) et borne d'arcade Tux Panic
  // un peu écartées du mur : Tux passe derrière pour atteindre le tableau de l'as de pique
  el.append(prop('slot-machine', 18.4, 4.1, { solid: true, hitbox: '0.5 0.05 0 0.05', cls: 'is-blinking' }));
  el.append(prop('slot-machine', 19.9, 4.1, { solid: true, hitbox: '0.5 0.05 0 0.05', cls: 'is-blinking is-late' }));
  const tokens = state.data.pinguTokens.length;
  const arcade = prop('arcade', 19.6, 8.6, { solid: true, hitbox: '0.45 0.05 0 0.05', cls: `station ${tokens >= 3 ? 'is-active' : 'is-done'}` });
  arcade.removeAttribute('aria-hidden');
  arcade.append(h('button', {
    type: 'button', class: 'station-button', 'data-interact': true, 'data-bubble': tokens >= 3 ? '★' : '🔒',
    'data-prompt': tokens >= 3 ? 'Jouer à Tux Panic' : `Borne Tux Panic (${tokens}/3 jetons Tux)`,
    'aria-label': tokens >= 3 ? 'Borne d\'arcade : jouer à Tux Panic' : `Borne d'arcade Tux Panic : il faut les 3 jetons Tux cachés dans le musée (${tokens}/3)`,
    onclick: (e) => handlers.onArcade(e.currentTarget),
  }));
  el.append(arcade);
  el.append(prop('mi-plant-palm', 0.3, 12.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }));
  el.append(prop('mi-plant-palm', 20.2, 12.4, { solid: true, hitbox: '0.6 0.15 0 0.15' }));
  el.append(prop('mi-bench-velvet', 8.2, 12.2, { solid: true, hitbox: '0.45 0 0 0' }));
  el.append(prop('mi-bench-velvet', 12, 12.2, { solid: true, hitbox: '0.45 0 0 0' }));

  // Le Croupier de 1863
  for (const n of room.npcs) {
    el.append(at('figure', n.x - 0.75, n.y - 1.5, 1.5, 1.5, {
      class: 'npc npc--croupier', 'data-solid': true, 'data-hitbox': '0.45 0.1 0 0.1', style: { 'z-index': Math.round(n.y * TILE) },
    }, h('span', { class: 'cast', 'aria-hidden': 'true', style: { 'background-image': `url("${n.img}")` } }),
    h('span', { class: 'npc-shadow', 'aria-hidden': 'true' }), h('img', { src: n.img, alt: '' }),
    h('figcaption', { class: 'npc-name' }, n.name), h('button', {
      type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': `Parler au ${n.name}`, 'data-bubble': '…',
      'aria-label': `Parler au ${n.name}, ${n.role}`, onclick: (e) => handlers.onCroupier(n, e.currentTarget),
    })));
  }

  el.append(exitDoor(cols, rows, (btn) => handlers.onExit(room.id, btn)));
  return { id: room.id, el, width: cols * TILE, height: rows * TILE, spawn: { x: (cols / 2) * TILE, y: (rows - 1.5) * TILE } };
}

/** Le Pavillon Éphémère : coulisses, crédits et Terminal des Créateurs. */
export function buildPavilion({ content, state, handlers }) {
  const final = content.finalRoom;
  const { cols, rows } = WORLD;
  const el = h('div', { class: 'scene scene--world world--ephemere', style: { '--cols': cols, '--rows': rows, '--c': '#b23a3a' } });
  el.append(floor('floor--ephemere'));
  const wall = backWall(cols, 3, 'back-wall--ephemere', null);
  el.append(wall);
  el.append(at('h2', 7.6, 0.25, 6.8, 1.1, { class: 'wall-title wall-title--world' },
    h('span', { class: 'wall-title-num' }, 'Salle cachée'), final.name));

  // Mur des archives 2026 : toutes les œuvres restaurées, en miniature
  const restored = content.works.filter((w) => state.isRestored(w.id));
  el.append(at('ul', 0.6, 0.35, 6.6, 2.4, { class: 'archive-wall', 'aria-label': `${restored.length} souvenirs restaurés exposés` },
    restored.map((w) => h('li', { title: `${w.title} (${w.year})` }, h('span', { role: 'img', 'aria-label': `${w.title}, ${w.year}` }, w.icon)))));
  if (final.archive) el.append(archiveFrame(final.archive, 16.4, 0.3, handlers.onArchive, { wall: true }));
  else el.append(prop('photo-board', 16, 0.6));
  el.append(at('p', 18.8, 1.1, 2.9, 0.6, { class: 'board-caption', 'aria-hidden': 'true' }, 'Nuit de l\'Info 2026'));

  el.append(at('div', 6.4, 4.6, 9.2, 5, { class: 'stage', 'aria-hidden': 'true' }));
  el.append(station('terminal', 10.2, 5, {
    label: 'Terminal des Créateurs', done: Boolean(state.data.myAchievement),
    onUse: (btn) => handlers.onTerminal(btn),
  }));
  el.append(prop('spotlight', 6.6, 4.2, { solid: true, hitbox: '0.7 0.2 0 0.2' }));
  el.append(prop('spotlight', 14.6, 4.2, { solid: true, hitbox: '0.7 0.2 0 0.2' }));
  for (const [x, y] of [[1, 9.6], [1.9, 9.6], [1.45, 8.75], [19.4, 11.6], [20.3, 11.6], [17.6, 4]]) el.append(prop('crate', x, y, { solid: true }));
  el.append(prop('reel', 19.9, 10.85));
  el.append(prop('reel', 3, 12.6));
  for (const n of final.npcs) el.append(npc(n, handlers.onNpc));
  el.append(exitDoor(cols, rows, (btn) => handlers.onExit('ephemere', btn)));

  requestAnimationFrame(() => setTimeout(() => el.classList.add('is-lit'), 400));
  return { id: 'ephemere', el, width: cols * TILE, height: rows * TILE, spawn: { x: (cols / 2) * TILE, y: (rows - 1.5) * TILE } };
}
