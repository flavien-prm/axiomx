// Plan du musée (coin supérieur droit) : les salles en enfilade au fond du Grand Hall, dans l'ordre des portes,
// le hall en damier avec la roulette et la position de Tux, puis la salle actuelle et sa progression.
// Lisible par un lecteur d'écran.
import { h } from './dom.js';
import { HALL, HALL_DOORS } from '../game/hall.js';

const WALL = 3.2; // hauteur du mur du fond dans le hall (tuiles) : le plan ne montre que le sol

export function createMinimap({ el, content, state }) {
  const wings = h('ul', { class: 'mm-wings' });
  const dot = h('span', { class: 'mm-tux', 'aria-hidden': 'true' });
  const hall = h('div', { class: 'mm-hall', 'aria-hidden': 'true' },
    h('span', { class: 'mm-table' }), h('span', { class: 'mm-carpet' }), dot);
  const where = h('p', { class: 'mm-where' });
  const bar = h('span', { class: 'mm-bar-fill' });
  const counter = h('p', { class: 'mm-counter' });
  el.replaceChildren(
    h('p', { class: 'mm-head', 'aria-hidden': 'true' }, 'Plan du musée'),
    h('div', { class: 'mm-plan' }, wings, hall),
    where, h('span', { class: 'mm-bar', 'aria-hidden': 'true' }, bar), counter);

  const ids = [...content.rooms.map((r) => r.id), content.finalRoom.id, ...(content.secretRoom ? [content.secretRoom.id] : [])]
    .filter((id) => HALL_DOORS[id])
    .sort((a, b) => HALL_DOORS[a].x - HALL_DOORS[b].x);

  function render(sceneId) {
    wings.replaceChildren(...ids.map((id) => {
      const room = content.roomsById[id];
      const isSecret = id === content.secretRoom?.id;
      const isFinal = id === content.finalRoom.id;
      const unlocked = isSecret ? state.data.secretFound : state.isUnlocked(id);
      const done = room ? state.isRoomDone(id)
        : isFinal ? state.data.finalSeen : state.data.secretSeen.length >= content.secretRoom.exhibits.length;
      const name = isSecret && !unlocked ? 'Salle inconnue' : content.roomName(id);
      const status = done ? 'restaurée' : unlocked ? 'ouverte' : 'fermée';
      const mark = isSecret ? '?' : isFinal ? '✦' : String(room.number);
      return h('li', {
        class: `mm-room${unlocked ? ' is-open' : ' is-locked'}${done ? ' is-done' : ''}${sceneId === id ? ' is-here' : ''}${isSecret ? ' is-secret' : ''}${isFinal ? ' is-final' : ''}`,
        style: { '--c': room?.color ?? (isFinal ? '#b23a3a' : '#d4af37') },
        'aria-current': sceneId === id ? 'location' : null,
      },
      h('span', { class: 'mm-mark', 'aria-hidden': 'true' }, done && !isSecret ? '✔' : mark),
      h('span', { class: 'visually-hidden' }, `${name} : ${status}${sceneId === id ? ' (tu es ici)' : ''}`));
    }));

    const total = content.works.length;
    const found = content.works.filter((w) => state.isRestored(w.id)).length;
    counter.textContent = `Œuvres ${found} / ${total}`;
    const room = content.roomsById[sceneId];
    let ratio = found / Math.max(1, total);
    if (room) {
      const p = state.roomProgress(room.id);
      ratio = p.ratio;
      where.replaceChildren(h('span', { class: 'mm-where-name' }, room.short), h('span', { class: 'mm-where-detail' }, `${p.done}/${p.goal}`));
    } else {
      where.replaceChildren(h('span', { class: 'mm-where-name' }, sceneId === 'hall' ? 'Grand Hall' : content.roomName(sceneId)));
    }
    bar.style.width = `${Math.round(ratio * 100)}%`;
    el.style.setProperty('--here', content.roomsById[sceneId]?.color ?? '#d4af37');
    hall.classList.toggle('is-here', sceneId === 'hall');
    dot.hidden = sceneId !== 'hall';
  }

  return {
    render,
    /** Position de Tux dans le hall (px du monde). */
    moveDot(x, y, tile) {
      dot.style.left = `${Math.max(0, Math.min(100, (x / tile / HALL.cols) * 100))}%`;
      dot.style.top = `${Math.max(0, Math.min(100, ((y / tile - WALL) / (HALL.rows - WALL)) * 100))}%`;
    },
  };
}
