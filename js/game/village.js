// Le village du musée, construit en HTML à partir de data/village.json.
// Chaque maison est l'<article> de sa salle (titre, description, état) : un bloc solide dont la porte est un <button>.
// Arbres, haies, barrières sont des <li> d'une liste de décor : ce sont les murs du village.
import { h, tilePos } from '../ui/dom.js';

export const TILE = 48;

const DECOR_HITBOX = {
  tree: '0.7 0.3 0 0.3', pine: '0.75 0.3 0 0.3', lantern: '0.7 0.3 0 0.3',
  hedge: '0.2 0 0.1 0', fence: '0.3 0 0.2 0', crate: '0.2 0 0 0', cat: '0.4 0.1 0 0.1',
};
const DECOR_SIZE = { tree: [1, 1.5], pine: [1, 1.5], lantern: [1, 1.5] };

export function buildVillage({ content, state, onDoor, onSign, onSecret }) {
  const v = content.village;
  const el = h('div', { class: 'scene scene--village', style: { '--cols': v.size.cols, '--rows': v.size.rows } });

  // Sol : herbe, place pavée, chemins, étang (décor non solide sauf l'étang)
  el.append(h('div', { class: 'plaza', style: tilePos(v.plaza.x, v.plaza.y, v.plaza.w, v.plaza.h), 'aria-hidden': 'true' }));
  for (const p of v.paths) el.append(h('div', { class: 'path', style: tilePos(p.x, p.y, p.w, p.h), 'aria-hidden': 'true' }));
  // Bassin à la française, posé sur la pelouse (jamais sur une allée), avec son jet d'eau
  el.append(h('div', { class: 'pond', 'data-solid': true, 'data-hitbox': '0.1 0.05 0.05 0.05', style: tilePos(v.pond.x, v.pond.y, v.pond.w, v.pond.h), 'aria-hidden': 'true' },
    h('span', { class: 'fountain-jet' })));
  el.append(h('div', { class: 'carpet', style: tilePos(13.25, 12.7, 1.5, 2), 'aria-hidden': 'true' }));
  for (const c of v.cables) el.append(h('div', { class: 'cable', style: tilePos(c.x, c.y, c.w, 0.1), 'aria-hidden': 'true' }));

  // Décor = murs (liste masquée aux lecteurs d'écran : c'est du paysage)
  const decor = h('ul', { class: 'decor', 'aria-hidden': 'true' });
  const addDecor = (d) => {
    const [w, hgt] = DECOR_SIZE[d.kind] ?? [1, 1];
    const y = d.y - (hgt - 1);
    const li = h('li', {
      class: `decor-item decor--${d.kind}`,
      style: { ...tilePos(d.x, y, w, hgt), 'z-index': Math.round((y + hgt) * TILE) },
      'data-solid': d.solid === false ? null : true,
      'data-hitbox': DECOR_HITBOX[d.kind] ?? null,
    });
    decor.append(li);
  };
  // Ceinture de sapins autour du village
  for (let x = 0; x < v.size.cols; x += 1) {
    addDecor({ kind: 'pine', x, y: 0 });
    addDecor({ kind: 'pine', x, y: v.size.rows - 1 });
  }
  for (let y = 1; y < v.size.rows - 1; y += 1) {
    addDecor({ kind: 'pine', x: 0, y });
    addDecor({ kind: 'pine', x: v.size.cols - 1, y });
  }
  v.decor.forEach(addDecor);
  el.append(decor);

  // Maisons = salles du musée
  const houses = h('div', { class: 'houses' });
  for (const house of v.houses) houses.append(houseArticle(house, content, state, onDoor));
  el.append(houses);

  // Panneaux : de vrais <p> qu'on lit en s'approchant
  for (const s of v.signs) {
    el.append(h('div', {
      class: 'sign',
      'data-solid': true,
      'data-hitbox': '0.5 0.25 0 0.25',
      style: { ...tilePos(s.x, s.y - 0.5, 1, 1.5), 'z-index': Math.round((s.y + 1) * TILE) },
    },
    h('button', {
      type: 'button', class: 'sign-button', 'data-interact': true, 'data-prompt': `Lire : ${s.title}`, 'aria-label': `Lire le ${s.title.toLowerCase()}`,
      onclick: (e) => onSign(s, e.currentTarget),
    }),
    h('p', { class: 'visually-hidden' }, s.text)));
  }

  // Jeton Tux caché derrière les sapins (easter egg)
  if (!state.data.pinguTokens.includes('village')) {
    const t = v.secretToken;
    el.append(h('button', {
      type: 'button',
      class: 'secret-token',
      'data-interact': true,
      'data-pingu-token': 'village',
      'data-prompt': 'Ramasser l\'objet brillant',
      'aria-label': 'Objet brillant caché',
      style: tilePos(t.x, t.y, 0.6, 0.6),
      onclick: (e) => onSecret('village', e.currentTarget),
    }));
  }

  const spawn = { x: v.spawn.x * TILE, y: v.spawn.y * TILE };
  return { id: 'village', el, width: v.size.cols * TILE, height: v.size.rows * TILE, spawn };
}

function houseArticle(house, content, state, onDoor) {
  const isHub = house.room === 'hub';
  const isFinal = house.room === '2046';
  const room = content.roomsById[house.room];
  const name = content.roomName(house.room);
  const unlocked = state.isUnlocked(house.room);
  const description = isHub
    ? 'Le hub du musée : la grande roulette y choisit la prochaine salle à restaurer.'
    : isFinal ? content.finalRoom.description : room.description;
  const progress = !isHub && !isFinal ? state.roomProgress(house.room) : null;
  const status = isHub ? 'Ouvert'
    : unlocked ? (progress ? `Ouverte · ${Math.round(progress.ratio * 100)} % restaurée` : 'Ouverte')
      : isFinal ? 'Fermée : termine toutes les salles' : 'Verrouillée : la roulette ne l\'a pas encore ouverte';
  const titleId = `house-${house.room}-title`;

  const banner = house.room === 'ephemere'
    ? h('p', { class: 'house-banner', 'aria-hidden': 'true' }, currentExhibition(content, state).banner)
    : null;

  return h('article', {
    class: `house house--${house.room}${unlocked ? '' : ' is-locked'}`,
    'aria-labelledby': titleId,
    'data-room': house.room,
    'data-solid': true,
    'data-hitbox': '0.22 0.02 0 0.02',
    style: { ...tilePos(house.x, house.y, house.w, house.h), 'z-index': Math.round((house.y + house.h) * TILE) },
  },
  h('h2', { class: 'house-name', id: titleId }, name),
  h('p', { class: 'visually-hidden' }, description),
  h('p', { class: 'house-status' }, status),
  banner,
  h('button', {
    type: 'button',
    class: 'house-door',
    'data-interact': true,
    'data-room': house.room,
    'aria-disabled': unlocked ? null : 'true',
    'data-prompt': unlocked ? `Entrer : ${name}` : `${name} (verrouillée)`,
    'data-bubble': unlocked ? '▲' : '🔒',
    'aria-label': unlocked ? `Entrer dans ${name}` : `Porte verrouillée : ${name}`,
    style: tilePos(house.door.x, house.door.y, house.door.w, house.door.h),
    onclick: (e) => onDoor(house.room, e.currentTarget),
  },
  h('span', { class: 'door-leaf door-leaf--left', 'aria-hidden': 'true' }),
  h('span', { class: 'door-leaf door-leaf--right', 'aria-hidden': 'true' }),
  unlocked ? null : h('img', { class: 'padlock', src: 'assets/tiles/padlock.png', alt: '' })));
}

/** L'exposition éphémère change à chaque visite : on alterne, en privilégiant une expo non terminée. */
export function currentExhibition(content, state) {
  const room = content.roomsById.ephemere;
  const list = room.exhibitions;
  const start = state.data.ephemeralVisits % list.length;
  for (let i = 0; i < list.length; i += 1) {
    const ex = list[(start + i) % list.length];
    if (ex.works.some((id) => !state.isRestored(id))) return ex;
  }
  return list[start];
}
