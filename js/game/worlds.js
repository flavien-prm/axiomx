// Les mondes derrière chaque porte : un décor dans le thème de la galerie, ses quatre tableaux voilés
// (les souvenirs) accrochés au mur du fond, des PNJ (dont des scientifiques réels) et l'objet clé caché
// dont le mini-jeu restaure les souvenirs.
import { h } from '../ui/dom.js';
import { TILE, at, prop, backWall, painting, floorLabel, npc, station, exitDoor, secretToken, floor } from './kit.js';

export const WORLD = { cols: 22, rows: 15 };
const SLOTS = [1.4, 5.5, 14.3, 18.4]; // x des tableaux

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
  el.append(at('h2', 8.3, 0.2, 5.4, 1.1, { class: 'wall-title wall-title--world' },
    h('span', { class: 'wall-title-num' }, `Salle ${room.number}`), room.name));
  el.append(at('button', 9.6, 1.45, 2.8, 0.8, {
    type: 'button', class: 'room-cartel', 'data-interact': true, 'data-bubble': '?', 'data-prompt': 'Lire le cartel de la salle',
    'aria-label': `Lire le cartel de la salle : ${room.theme}`, onclick: (e) => handlers.onPanel(room, e.currentTarget),
  }, `${progress.done}/${progress.goal} souvenirs`));

  works.forEach((w, i) => {
    el.append(painting(w, state, SLOTS[i], 0.12, handlers.onPainting));
    el.append(floorLabel(w, state, SLOTS[i], 2.62));
  });

  el.append(...layout.decor());
  const s = layout.station;
  el.append(station(s.name, s.x, s.y, {
    label: room.game.station, done: progress.done >= progress.goal,
    onUse: (btn) => handlers.onStation(room, btn),
  }));
  for (const n of room.npcs) el.append(npc(n, handlers.onNpc));

  if (roomId === 'terre') {
    const t = secretToken('terre', 21.2, 3.3, state, handlers.onSecret); // tout en haut à droite, derrière la station
    if (t) el.append(t);
  }

  el.append(exitDoor(cols, rows, (btn) => handlers.onExit(roomId, btn)));
  return { id: roomId, el, width: cols * TILE, height: rows * TILE, spawn: { x: (cols / 2) * TILE, y: (rows - 1.5) * TILE } };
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
  el.append(prop('photo-board', 16, 0.6));
  el.append(at('p', 14.6, 2.2, 5, 0.6, { class: 'board-caption', 'aria-hidden': 'true' }, 'L\'équipe · Nuit de l\'Info 2026'));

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
