// Briques communes des scènes (grand hall, galeries, pavillon). Tout est HTML positionné en tuiles :
//   [data-solid]     obstacle lu par le moteur (getBoundingClientRect)
//   [data-interact]  bouton d'interaction (Espace à proximité, clic, Tab)
import { h } from '../ui/dom.js';

export const TILE = 48;

/** Élément positionné en tuiles (x, y, largeur, hauteur). */
export function at(tag, x, y, w, hgt, attrs = {}, ...children) {
  const style = { '--x': x, '--y': y, '--w': w, '--h': hgt, ...(attrs.style ?? {}) };
  const cls = `at ${attrs.class ?? ''}`.trim();
  return h(tag, { ...attrs, class: cls, style }, ...children);
}

// Taille d'origine (px, affichés ×3) des images de décor
const SIZES = {
  'archive-console': [34, 28], beehive: [14, 18], bioprinter: [26, 28], bust: [18, 34], capsule: [26, 34], column: [14, 46],
  'desk-holo': [34, 26], 'dna-tank': [14, 38], 'lab-bench': [34, 22], lamp: [14, 34], 'living-wall': [34, 30], 'photo-board': [34, 24],
  planter: [34, 16], quantum: [24, 38], receiver: [32, 32], reel: [16, 16], rock: [22, 16], rocket: [16, 42], 'rope-post': [10, 20],
  sequencer: [26, 30], server: [16, 32], sofa: [34, 20], 'solar-tree': [30, 42], 'space-console': [34, 20], spotlight: [14, 32],
  telescope: [26, 32], terminal: [26, 30], turbine: [26, 50],
  'mi-plant-palm': [23, 31], 'mi-plant-tree': [18, 31], 'mi-bench-velvet': [33, 26], 'mi-bookshelf': [32, 38], 'mi-mirror-gold': [12, 16],
  'mi-rug-royal': [60, 40], 'mi-globe': [13, 21], 'mi-vase-2': [15, 16], crate: [16, 16], flowers: [16, 16], tree: [16, 24], pine: [16, 24],
  // Salle secrète et Grand Hall (tools/casino_art.py)
  'slot-machine': [20, 34], arcade: [22, 38], lectern: [18, 26],
};
const SRC = (name) => (name.startsWith('mi-') || ['crate', 'flowers', 'tree', 'pine'].includes(name) ? `assets/tiles/${name}.png` : `assets/world/${name}.png`);

/**
 * Meuble ou décor en pixel art, ancré en haut à gauche ; z-index = bas de l'objet (profondeur).
 * L'image est un enfant (.prop-img) ; dessous : l'occlusion au sol (.prop-shadow) et la silhouette projetée (.cast).
 */
export function prop(name, x, y, { solid = false, hitbox = null, cls = '', flat = false, shadow = !flat } = {}) {
  const [pw, ph] = SIZES[name];
  const w = pw / 16;
  const hh = ph / 16;
  const img = { 'background-image': `url("${SRC(name)}")` };
  return at('div', x, y, w, hh, {
    class: `prop prop--${name} ${flat ? 'prop--flat' : ''} ${cls}`, 'aria-hidden': 'true', 'data-solid': solid || null, 'data-hitbox': hitbox,
    style: { 'z-index': flat ? 1 : Math.round((y + hh) * TILE) },
  },
  shadow ? h('span', { class: 'cast', style: img }) : null,
  shadow ? h('span', { class: 'prop-shadow' }) : null,
  h('span', { class: 'prop-img', style: img }));
}

/**
 * Cadre d'archive (pas une œuvre à restaurer) : sur un chevalet au sol, ou accroché au mur.
 * archive = { title, year, subtitle, image, alt } ; onOpen(archive, bouton) affiche le cartel.
 */
export function archiveFrame(archive, x, y, onOpen, { wall = false } = {}) {
  const w = wall ? 2.2 : 1.7;
  const hh = wall ? 2.3 : 2.2;
  return at('figure', x, y, w, hh, {
    class: `archive-frame${wall ? ' archive-frame--wall' : ' archive-frame--easel'}`, 'data-solid': wall ? null : true,
    'data-hitbox': wall ? null : '0.55 0.1 0 0.1', style: { 'z-index': wall ? 3 : Math.round((y + hh) * TILE) },
  },
  wall ? null : h('span', { class: 'prop-shadow' }),
  h('span', { class: 'archive-canvas' }, h('img', { src: archive.image.replace('.jpg', '-mini.jpg'), alt: '', decoding: 'async' })),
  h('figcaption', { class: 'archive-tag' }, `Archive ${archive.year}`),
  h('button', {
    type: 'button', class: 'archive-button', 'data-interact': true, 'data-bubble': '?',
    'data-prompt': `Archive : ${archive.title}`, 'aria-label': `Archive ${archive.year} : ${archive.title}, voir l'image et lire le cartel`,
    onclick: (e) => onOpen(archive, e.currentTarget),
  }));
}

/** Mur du fond : bloc solide sur toute la largeur, avec le cartouche du titre. */
export function backWall(cols, height, cls, title, ...children) {
  return at('div', 0, 0, cols, height, { class: `back-wall ${cls}`, 'data-solid': true },
    title ? h('h2', { class: 'wall-title' }, title) : null, ...children);
}

const PAINTING_W = 1.9;
const LABEL_W = 2.9;

/** Tableau accroché au mur : voilé (souvenir fragmenté) tant qu'il n'est pas restauré. */
export function painting(work, state, x, y, onOpen) {
  const restored = state.isRestored(work.id);
  const art = work.image
    ? h('img', { class: 'painting-img', src: work.image.replace('.jpg', '-mini.jpg'), alt: '', loading: 'lazy', decoding: 'async' })
    : h('span', { class: 'painting-emoji', 'aria-hidden': 'true' }, work.icon);
  return at('article', x, y, PAINTING_W, 2.35, {
    class: `painting ${restored ? 'is-restored' : 'is-veiled'} rarity--${work.rarity}`, 'data-work': work.id,
    style: { '--room': `var(--c-${work.room}, #d4af37)` },
  },
  h('div', { class: `painting-canvas painting-canvas--${work.room}` }, art,
    restored ? null : h('span', { class: 'painting-veil', 'aria-hidden': 'true' }, h('span', {}, 'Souvenir fragmenté'))),
  h('button', {
    type: 'button', class: 'painting-button', 'data-interact': true,
    'data-prompt': restored ? `Admirer : ${work.title}` : 'Souvenir fragmenté — verrouillé',
    'data-bubble': restored ? '👁' : '🔒',
    'aria-label': restored ? `${work.title}, ${work.year} : voir l'œuvre et lire son cartel` : 'Tableau voilé : souvenir fragmenté, verrouillé',
    onclick: (e) => onOpen(work, e.currentTarget),
  }));
}

/** Plaque de laiton fixée au bas du cadre (année + titre court), lumineuse une fois le souvenir restauré. */
export function floorLabel(work, state, x, y) {
  const restored = state.isRestored(work.id);
  // centrée sous le tableau (même axe vertical que le cadre)
  return at('p', x + PAINTING_W / 2 - LABEL_W / 2, y, LABEL_W, 0.78, { class: `floor-label ${restored ? 'is-lit' : ''}`, 'aria-hidden': 'true', title: restored ? work.title : null },
    h('span', { class: 'floor-label-year' }, restored ? String(work.year) : `${String(work.year).slice(0, 3)}_`),
    h('span', { class: 'floor-label-title' }, restored ? (work.plate ?? work.title) : 'Souvenir verrouillé'));
}

/** Personnage : planche 3 × 4 (bas, gauche, droite, haut), 48 × 64 px. (x, y) = position des pieds en tuiles. */
export function npc(data, onTalk) {
  const fig = at('figure', data.x - 0.5, data.y - 1.33, 1, 1.33, {
    class: `npc${data.real ? ' npc--real' : ''}`, 'data-npc': data.id, 'data-solid': true, 'data-hitbox': '0.62 0.18 0 0.18',
    'data-dir': data.facing ?? 'down',
    style: { 'z-index': Math.round(data.y * TILE) },
  },
  h('span', { class: 'npc-sprite cast', 'aria-hidden': 'true', style: { 'background-image': `url("assets/npc/${data.sprite}.png")` } }),
  h('span', { class: 'npc-shadow', 'aria-hidden': 'true' }),
  h('span', { class: 'npc-sprite', 'aria-hidden': 'true', style: { 'background-image': `url("assets/npc/${data.sprite}.png")` } }),
  h('figcaption', { class: 'npc-name' }, data.name, data.real ? h('small', {}, data.role) : null),
  h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': `Parler à ${data.name}`, 'data-bubble': '…',
    'aria-label': `Parler à ${data.name}, ${data.role}`,
    onclick: (e) => onTalk(data, e.currentTarget),
  }));
  return fig;
}

/** Tourne un PNJ vers un point (les pieds de Tux). */
export function faceToward(fig, from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  fig.dataset.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}

/** Station de l'objet clé : décor solide qui scintille, son bouton lance le mini-jeu. */
export function station(name, x, y, { label, done, onUse, hitbox = '0.3 0.05 0 0.05' }) {
  const el = prop(name, x, y, { solid: true, hitbox, cls: `station ${done ? 'is-done' : 'is-active'}` });
  el.removeAttribute('aria-hidden');
  el.append(h('span', { class: 'station-glint', 'aria-hidden': 'true' }), h('button', {
    type: 'button', class: 'station-button', 'data-interact': true, 'data-prompt': done ? `${label} (souvenirs restaurés)` : `Utiliser : ${label}`,
    'data-bubble': done ? '✔' : '★', 'aria-label': `${label}${done ? ' : souvenirs déjà restaurés' : ' : objet clé de la galerie'}`,
    onclick: (e) => onUse(e.currentTarget),
  }));
  return el;
}

/** Porte de sortie à deux battants en bas de la scène. */
export function exitDoor(cols, rows, onExit, label = 'Retour au Grand Hall') {
  return at('button', cols / 2 - 0.9, rows - 0.95, 1.8, 0.95, {
    type: 'button', class: 'exit-door', 'data-interact': true, 'data-prompt': label, 'data-bubble': '▼',
    'aria-label': label, onclick: (e) => onExit(e.currentTarget),
  }, h('span', { class: 'door-leaf door-leaf--left', 'aria-hidden': 'true' }), h('span', { class: 'door-leaf door-leaf--right', 'aria-hidden': 'true' }),
  h('span', { class: 'exit-sign', 'aria-hidden': 'true' }, 'Sortie'));
}

/** Jeton Tux caché (easter egg). */
export function secretToken(id, x, y, state, onSecret) {
  if (state.data.pinguTokens.includes(id)) return null;
  return at('button', x, y, 0.6, 0.6, {
    type: 'button', class: 'secret-token', 'data-interact': true, 'data-pingu-token': id, 'data-prompt': 'Ramasser le jeton Tux', 'data-bubble': '✦',
    'aria-label': 'Un jeton Tux brillant', style: { 'z-index': Math.round((y + 0.6) * TILE) },
    onclick: (e) => onSecret(id, e.currentTarget),
  });
}

/** Sol carrelé d'une scène. */
export function floor(cls) {
  return h('div', { class: `floor ${cls}`, 'aria-hidden': 'true' });
}
