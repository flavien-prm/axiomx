// Salle finale « 2046 – Musée complet de l'Humanité ».
// Grise à l'entrée, elle se remplit des œuvres restaurées, qui reprennent leurs couleurs une à une.
import { h, tilePos } from '../ui/dom.js';
import { TILE } from '../game/village.js';
import { ROOM_SIZE } from '../game/rooms.js';
import { renderTimeline } from './timeline.js';
import { paintFrame } from '../game/sprite.js';

export function achievementForm(state, onSaved) {
  const mine = state.data.myAchievement;
  const years = Array.from({ length: 21 }, (_, i) => 2026 + i);
  const form = h('form', { class: 'achievement-form' },
    h('p', {}, 'Écris ta propre réussite pour 2046. Elle rejoindra ta collection (sauvegardée dans ce navigateur).'),
    h('label', { for: 'ach-title' }, 'Titre de ta réussite'),
    h('input', { id: 'ach-title', name: 'title', required: true, maxlength: '80', value: mine?.title ?? '' }),
    h('label', { for: 'ach-year' }, 'Année'),
    h('select', { id: 'ach-year', name: 'year' }, years.map((y) => h('option', { value: String(y), selected: (mine?.year ?? 2046) === y }, String(y)))),
    h('label', { for: 'ach-text' }, 'En une phrase : pourquoi est-ce important ?'),
    h('textarea', { id: 'ach-text', name: 'text', rows: '3', maxlength: '240', required: true }, mine?.text ?? ''),
    h('button', { type: 'submit', class: 'button-casino' }, mine ? 'Mettre à jour ma réussite' : 'Ajouter à ma collection'),
    h('p', { class: 'form-status', role: 'status' }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    state.data.myAchievement = {
      title: String(data.get('title')).trim(),
      year: Number(data.get('year')),
      text: String(data.get('text')).trim(),
    };
    state.commit('achievement');
    form.querySelector('.form-status').textContent = 'Ta réussite a rejoint ta collection et la frise. Le musée de 2046 commence avec toi.';
    onSaved?.();
  });
  return form;
}

export function buildFinalRoom({ content, state, atlas, imageUrl, handlers }) {
  const el = h('div', { class: 'scene scene--room room--2046', style: { '--cols': ROOM_SIZE.cols, '--rows': ROOM_SIZE.rows } });
  el.append(h('div', { class: 'room-wall', 'data-solid': true, style: tilePos(0, 0, ROOM_SIZE.cols, 2.4) },
    h('h2', { class: 'room-title' }, content.finalRoom.name)));

  const restored = content.works.filter((w) => state.isRestored(w.id));
  const gallery = h('ul', { class: 'final-gallery', 'data-solid': true, 'aria-label': `${restored.length} œuvres restaurées exposées`, style: tilePos(0.5, 2.8, 17, 3) },
    restored.map((w, i) => h('li', { class: 'final-work', style: { '--delay': `${i * 120}ms` }, title: `${w.title} (${w.year})` },
      h('span', { role: 'img', 'aria-label': `${w.title}, ${w.year}` }, w.icon))));
  el.append(gallery);

  const pingu = h('span', { class: 'pingu-2046-sprite', 'aria-hidden': 'true' });
  paintFrame(pingu, atlas, imageUrl, 'front', 1, 1.6);
  el.append(h('figure', {
    class: 'npc npc--pingu2046', 'data-solid': true, 'data-hitbox': '0.6 0.1 0 0.1',
    style: { ...tilePos(8.3, 6, 1.5, 2.2), 'z-index': Math.round(8.2 * TILE) },
  }, pingu, h('figcaption', { class: 'npc-name' }, 'Pingu de 2046'), h('button', {
    type: 'button', class: 'npc-button', 'data-interact': true, 'data-prompt': 'Écouter le Pingu de 2046',
    'aria-label': 'Écouter le message du Pingu de 2046', onclick: (e) => handlers.onPingu2046(e.currentTarget),
  })));

  el.append(h('div', { class: 'furniture terminal', 'data-solid': true, style: tilePos(2, 8.4, 2.4, 1.6) },
    h('button', {
      type: 'button', class: 'furniture-button', 'data-interact': true, 'data-prompt': 'Écrire ta réussite pour 2046',
      onclick: (e) => handlers.onAchievement(e.currentTarget),
    }, 'Ta réussite')));
  el.append(h('div', { class: 'furniture recap', 'data-solid': true, style: tilePos(13.6, 8.4, 2.4, 1.6) },
    h('button', {
      type: 'button', class: 'furniture-button', 'data-interact': true, 'data-prompt': 'Voir le récapitulatif',
      onclick: (e) => handlers.onRecap(e.currentTarget),
    }, 'Récapitulatif')));

  el.append(h('button', {
    type: 'button', class: 'exit-door', 'data-interact': true, 'data-prompt': 'Sortir dans le village',
    'aria-label': 'Sortir de la salle 2046', style: tilePos(8.25, 11.2, 1.5, 0.8), onclick: () => handlers.onExit('2046'),
  }, 'Sortie'));

  // La salle se colore après l'entrée de Pingu
  requestAnimationFrame(() => setTimeout(() => el.classList.add('is-filled'), 300));

  return { id: '2046', el, width: ROOM_SIZE.cols * TILE, height: ROOM_SIZE.rows * TILE, spawn: { x: 9 * TILE, y: 10.9 * TILE } };
}

export function recap(content, state) {
  const pct = Math.round(state.memoryRatio() * 100);
  return h('div', { class: 'recap' },
    h('p', { class: 'recap-score' }, h('strong', {}, `Score de mémoire : ${pct} %`), ` · ${state.data.tokens} jetons de mémoire · ${Object.keys(state.data.restored).length} cartes restaurées`),
    renderTimeline(content, state));
}
