// Le Grand Hall du ChronoMuseum : point de départ du visiteur.
// Une porte par galerie sur le mur du fond, le rideau de velours du Pavillon Éphémère au centre,
// la table de roulette (casino du futur) au milieu, le Croupier, l'album, le miroir des cadres.
import { h } from '../ui/dom.js';
import { TILE, at, prop, backWall, npc, secretToken, floor } from './kit.js';

export const HALL = { cols: 26, rows: 17 };
/** Portes des galeries (en tuiles) : x, y, largeur, hauteur. */
export const HALL_DOORS = {
  liens: { x: 2.6, y: 1.25, w: 2.2, h: 1.95 },
  vivant: { x: 7.4, y: 1.25, w: 2.2, h: 1.95 },
  terre: { x: 16.4, y: 1.25, w: 2.2, h: 1.95 },
  horizon: { x: 21.2, y: 1.25, w: 2.2, h: 1.95 },
  ephemere: { x: 11.4, y: 0.95, w: 3.2, h: 2.25 },
  casino: { x: 24.45, y: 1.25, w: 1.4, h: 1.95 }, // boiserie secrète : s'ouvre quand la roulette tombe sur « ??? »
};

export function doorSpawn(roomId) {
  const d = HALL_DOORS[roomId];
  return { x: (d.x + d.w / 2) * TILE, y: (d.y + d.h + 0.95) * TILE };
}

export function buildHall({ content, state, wheel, handlers }) {
  const { cols, rows } = HALL;
  const el = h('div', { class: 'scene scene--hall', style: { '--cols': cols, '--rows': rows } });
  el.append(floor('floor--hall'));

  // Mur du fond : boiseries, pilastres, portes des galeries
  const wall = backWall(cols, 3.2, 'back-wall--hall', null);
  el.append(wall);
  for (const x of [0.6, 5.55, 10.2, 15.1, 19.95, 23.6]) wall.append(at('span', x, 0.2, 0.75, 3, { class: 'pilaster', 'aria-hidden': 'true' }));
  // Titre court au-dessus du rideau : il ne chevauche plus les plaques des portes voisines
  wall.append(at('h2', 10.95, 0.05, 4.1, 0.75, { class: 'hall-title' }, 'Grand Hall'));

  for (const room of content.rooms) {
    const d = HALL_DOORS[room.id];
    const open = state.isUnlocked(room.id);
    const done = state.isRoomDone(room.id);
    el.append(at('p', d.x - 0.4, 0.2, d.w + 0.8, 0.85, { class: 'door-plaque', style: { '--c': room.color }, 'aria-hidden': 'true' },
      h('span', { class: 'door-plaque-num' }, `Salle ${room.number}`), h('span', { class: 'door-plaque-name' }, room.name)));
    el.append(at('button', d.x, d.y, d.w, d.h, {
      type: 'button', class: `gallery-door ${open ? 'is-open' : 'is-locked'}${done ? ' is-done' : ''}`, 'data-room': room.id,
      'data-interact': true, 'data-bubble': open ? '▲' : '🔒', style: { '--c': room.color },
      'data-prompt': open ? `Entrer : ${room.name}` : `${room.name} (fermée)`,
      'aria-label': `${room.name}, salle ${room.number} : ${room.theme}. ${done ? 'Restaurée.' : open ? 'Ouverte.' : 'Fermée : la roulette décidera.'}`,
      onclick: (e) => handlers.onDoor(room.id, e.currentTarget),
    }, h('span', { class: 'door-leaf door-leaf--left', 'aria-hidden': 'true' }), h('span', { class: 'door-leaf door-leaf--right', 'aria-hidden': 'true' }),
    open ? null : h('span', { class: 'door-lock', 'aria-hidden': 'true' })));
  }

  // Rideau de velours du Pavillon Éphémère (salle cachée, finale)
  const finalOpen = state.finalUnlocked();
  const d = HALL_DOORS.ephemere;
  el.append(at('button', d.x, d.y, d.w, d.h, {
    type: 'button', class: `velvet-curtain ${finalOpen ? 'is-open' : ''}`, 'data-interact': true,
    'data-bubble': finalOpen ? '✦' : '?', 'data-prompt': finalOpen ? 'Passer le rideau : Pavillon Éphémère' : 'Un rideau de velours…',
    'aria-label': finalOpen ? 'Rideau ouvert : entrer dans le Pavillon Éphémère' : 'Rideau de velours fermé. Il se lèvera quand toutes les galeries seront restaurées.',
    onclick: (e) => handlers.onCurtain(e.currentTarget),
  }, h('span', { class: 'curtain-half curtain-half--left', 'aria-hidden': 'true' }), h('span', { class: 'curtain-half curtain-half--right', 'aria-hidden': 'true' })));

  // Boiserie secrète (salle « ??? ») : un simple panneau de bois tant que la roulette n'est pas tombée sur « ??? »
  const secret = content.secretRoom;
  if (secret) {
    const s = HALL_DOORS.casino;
    if (state.data.secretFound) {
      el.append(at('p', s.x - 0.3, 0.2, s.w + 0.6, 0.85, { class: 'door-plaque door-plaque--secret', style: { '--c': '#d4af37' }, 'aria-hidden': 'true' },
        h('span', { class: 'door-plaque-num' }, 'Salle'), h('span', { class: 'door-plaque-name' }, '???')));
      el.append(at('button', s.x, s.y, s.w, s.h, {
        type: 'button', class: 'gallery-door secret-panel is-open', 'data-interact': true, 'data-bubble': '?', style: { '--c': '#d4af37' },
        'data-prompt': `Entrer : salle ??? (${secret.name})`, 'aria-label': `Passage secret : ${secret.name}`,
        onclick: (e) => handlers.onSecretRoom(e.currentTarget),
      }, h('span', { class: 'door-leaf door-leaf--left', 'aria-hidden': 'true' }), h('span', { class: 'door-leaf door-leaf--right', 'aria-hidden': 'true' })));
    } else {
      el.append(at('span', s.x, s.y, s.w, s.h, { class: 'secret-panel is-closed', 'aria-hidden': 'true' }));
    }
  }

  // Tapis rouges : de l'entrée à la table, et le long des portes
  el.append(at('div', 0.4, 3.2, cols - 0.8, 0.85, { class: 'carpet carpet--h', 'aria-hidden': 'true' }));
  el.append(at('div', 12.1, 10.6, 1.8, rows - 10.6, { class: 'carpet carpet--v', 'aria-hidden': 'true' }));
  el.append(at('div', 8.6, 5, 8.8, 6.2, { class: 'rug-table', 'aria-hidden': 'true' }));

  // Table de roulette (solide) : la roue, le tableau des taux à sa droite, et le levier qui la lance
  wheel.paint();
  el.append(at('div', 9.5, 5.6, 7, 4.8, {
    class: 'roulette-table', 'data-solid': true, 'data-hitbox': '0.12 0.03 0.02 0.03', style: { 'z-index': Math.round(10.4 * TILE) },
  }, h('span', { class: 'table-shadow', 'aria-hidden': 'true' }), wheel.el, wheel.oddsEl, h('button', {
    type: 'button', class: 'roulette-lever button-casino', 'data-interact': true, 'data-bubble': '🎰',
    'data-prompt': 'Lancer la roulette', onclick: (e) => handlers.onSpin(e.currentTarget),
  }, 'Lancer la roulette')));

  // Croupier-guide
  el.append(at('figure', 17.2, 7, 1.5, 1.5, {
    class: 'npc npc--croupier', 'data-solid': true, 'data-hitbox': '0.45 0.1 0 0.1', style: { 'z-index': Math.round(8.5 * TILE) },
  }, h('img', { src: 'assets/tiles/croupier.png', alt: '' }), h('figcaption', { class: 'npc-name' }, 'Le Croupier-guide'),
  h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': 'Parler au Croupier', 'data-bubble': '…',
    'aria-label': 'Parler au Croupier-guide (conseil et défi « Vrai ou bluff ? »)', onclick: (e) => handlers.onCroupier(e.currentTarget),
  })));

  // Album (bibliothèque) et cadres (miroir doré)
  el.append(at('div', 0.7, 4.6, 2, 2.4, {
    class: 'furniture furniture--shelf', 'data-solid': true, 'data-hitbox': '0.4 0 0 0', style: { 'z-index': Math.round(7 * TILE) },
  }, h('button', {
    type: 'button', class: 'furniture-button', 'data-interact': true, 'data-bubble': '📖', 'data-prompt': 'Consulter l\'album de cartes',
    onclick: (e) => handlers.onAlbum(e.currentTarget),
  }, h('span', { class: 'furniture-label' }, 'Album'))));
  el.append(at('div', 0.9, 8.2, 1.6, 2, {
    class: 'furniture furniture--mirror', 'data-solid': true, 'data-hitbox': '0.5 0 0 0', style: { 'z-index': Math.round(10.2 * TILE) },
  }, h('button', {
    type: 'button', class: 'furniture-button', 'data-interact': true, 'data-bubble': '🪞', 'data-prompt': 'Choisir un cadre d\'avatar',
    onclick: (e) => handlers.onAvatar(e.currentTarget),
  }, h('span', { class: 'furniture-label' }, 'Cadres'))));

  // (Le registre des galeries est désormais dans l'interface, toujours visible : voir ui/register.js)
  // Lutrin du registre, à droite : simple décor
  el.append(prop('lectern', 22.6, 5.2, { solid: true, hitbox: '0.5 0.1 0 0.1' }));
  el.append(prop('mi-vase-2', 22.2, 8.6, { solid: true, hitbox: '0.5 0.1 0 0.1' }));
  el.append(prop('mi-vase-2', 24.4, 8.6, { solid: true, hitbox: '0.5 0.1 0 0.1' }));

  // Décor : bustes, colonnes, banquettes, plantes, poteaux à cordon
  el.append(prop('bust', 5.8, 4.1, { solid: true, hitbox: '0.55 0.1 0 0.1' }));
  el.append(prop('bust', 19.4, 4.1, { solid: true, hitbox: '0.55 0.1 0 0.1' }));
  el.append(prop('column', 3.9, 11.2, { solid: true, hitbox: '0.8 0 0 0' }));
  el.append(prop('column', 21.3, 11.2, { solid: true, hitbox: '0.8 0 0 0' }));
  el.append(prop('mi-bench-velvet', 5.6, 13.1, { solid: true, hitbox: '0.45 0 0 0' }));
  el.append(prop('mi-bench-velvet', 18.3, 13.1, { solid: true, hitbox: '0.45 0 0 0' }));
  el.append(prop('mi-plant-palm', 0.4, 14.6, { solid: true, hitbox: '0.6 0.15 0 0.15' }));
  el.append(prop('mi-plant-palm', 24.2, 14.6, { solid: true, hitbox: '0.6 0.15 0 0.15' }));
  el.append(prop('mi-plant-tree', 0.5, 11.6, { solid: true, hitbox: '0.6 0.15 0 0.15' }));
  for (const [x, y] of [[8.9, 11], [16.6, 11], [8.9, 4.7], [16.6, 4.7]]) el.append(prop('rope-post', x, y));
  el.append(h('span', { class: 'chandelier-light', 'aria-hidden': 'true' }));

  // Jeton Tux caché derrière le palmier, au sud-est
  const token = secretToken('hall', 25.3, 15.9, state, handlers.onSecret);
  if (token) el.append(token);

  // (Tux Panic se joue désormais sur la borne d'arcade de la salle secrète « ??? »)

  // Conservatrice, près de l'entrée
  for (const n of content.hallNpcs) el.append(npc(n, handlers.onNpc));

  // Grandes portes d'entrée (décor) en bas
  el.append(at('div', 11.6, rows - 0.55, 2.8, 0.55, { class: 'entrance', 'aria-hidden': 'true' }));

  return { id: 'hall', el, width: cols * TILE, height: rows * TILE, spawn: { x: 13 * TILE, y: 15.6 * TILE } };
}
