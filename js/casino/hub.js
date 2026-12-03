// Intérieur du Casino du Futur (le hub) : roulette, Croupier, frise, album, cadres, porte secrète.
import { h, tilePos } from '../ui/dom.js';
import { TILE } from '../game/village.js';
import { ROOM_SIZE } from '../game/rooms.js';
import { renderTimeline } from '../museum/timeline.js';

export function buildHub({ content, state, wheel, handlers }) {
  const el = h('div', { class: 'scene scene--room room--hub', style: { '--cols': ROOM_SIZE.cols, '--rows': ROOM_SIZE.rows } });

  el.append(h('div', { class: 'room-wall room-wall--hub', 'data-solid': true, style: tilePos(0, 0, ROOM_SIZE.cols, 2.4) },
    h('h2', { class: 'room-title' }, 'Casino du Futur · le hub du musée'),
    h('div', { class: 'hub-timeline' }, renderTimeline(content, state, { compact: true }))));

  // Table de roulette : un bloc solide ; son levier est le <button> qui lance la roue
  el.append(h('div', {
    class: 'roulette-table', 'data-solid': true, 'data-hitbox': '0.15 0.04 0.02 0.04',
    style: { ...tilePos(5.5, 3, 7, 5.6), 'z-index': Math.round(8.6 * TILE) },
  },
  wheel.el,
  h('button', {
    type: 'button', class: 'roulette-lever button-casino', 'data-interact': true,
    'data-prompt': 'Lancer la roulette', onclick: (e) => handlers.onSpin(e.currentTarget),
  }, '🎰 Lancer la roulette')));

  el.append(h('figure', {
    class: 'npc npc--croupier', 'data-solid': true, 'data-hitbox': '0.4 0.1 0 0.1',
    style: { ...tilePos(13, 5, 1.5, 1.5), 'z-index': Math.round(6.5 * TILE) },
  },
  h('img', { src: 'assets/tiles/croupier.png', alt: '' }),
  h('figcaption', { class: 'npc-name' }, 'Croupier'),
  h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': 'Parler au Croupier',
    'aria-label': 'Parler au Croupier-guide (conseil et défi « Vrai ou bluff ? »)', onclick: (e) => handlers.onCroupier(e.currentTarget),
  })));

  el.append(h('div', { class: 'furniture shelf', 'data-solid': true, style: tilePos(0.6, 3, 2.2, 2) },
    h('button', {
      type: 'button', class: 'furniture-button', 'data-interact': true, 'data-prompt': 'Consulter l\'album de cartes',
      onclick: (e) => handlers.onAlbum(e.currentTarget),
    }, 'Album')));

  el.append(h('div', { class: 'furniture mirror', 'data-solid': true, style: tilePos(0.6, 6.4, 2.2, 2) },
    h('button', {
      type: 'button', class: 'furniture-button', 'data-interact': true, 'data-prompt': 'Choisir un cadre d\'avatar',
      onclick: (e) => handlers.onAvatar(e.currentTarget),
    }, 'Cadres')));

  // Tableau des salles : une liste d'objectifs à cocher
  el.append(h('ul', { class: 'room-board', 'data-solid': true, 'aria-label': 'Tableau des salles', style: tilePos(14.6, 7, 3, 3.6) },
    content.rooms.map((r) => {
      const p = state.roomProgress(r.id);
      const open = state.isUnlocked(r.id);
      return h('li', { class: state.isRoomDone(r.id) ? 'is-done' : '' },
        `${state.isRoomDone(r.id) ? '✔' : open ? '◐' : '🔒'} ${r.name.replace(/^(Salle|Atelier des|Galerie des|Exposition) /, '')} ${open ? `${Math.round(p.ratio * 100)} %` : ''}`);
    })));

  // Porte secrète : apparaît quand les trois jetons Pingu sont réunis
  const secretOpen = state.data.pinguTokens.length >= 3;
  el.append(h('button', {
    type: 'button', class: 'secret-door', hidden: !secretOpen, 'data-interact': true, 'data-solid': true,
    'data-prompt': 'Porte secrète : Pingu Panic', 'aria-label': 'Porte secrète : jouer à Pingu Panic',
    style: tilePos(16.6, 2.5, 1.1, 1.6), onclick: (e) => handlers.onSecretDoor(e.currentTarget),
  }, '★'));

  el.append(h('button', {
    type: 'button', class: 'exit-door', 'data-interact': true, 'data-prompt': 'Sortir dans le village',
    'aria-label': 'Sortir du casino et revenir au village', style: tilePos(8.25, 11.2, 1.5, 0.8),
    onclick: () => handlers.onExit('hub'),
  }, 'Sortie'));

  return {
    id: 'hub', el, width: ROOM_SIZE.cols * TILE, height: ROOM_SIZE.rows * TILE,
    spawn: { x: 9 * TILE, y: 10.9 * TILE },
  };
}
