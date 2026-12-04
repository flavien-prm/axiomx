// Plan du musée (coin supérieur droit) : le Grand Hall et ses portes, la salle actuelle qui clignote,
// la position de Tux dans le hall et le compteur d'œuvres. Lisible par un lecteur d'écran.
import { h } from './dom.js';
import { HALL, HALL_DOORS } from '../game/hall.js';

export function createMinimap({ el, content, state }) {
  const map = h('div', { class: 'minimap-plan', style: { '--cols': HALL.cols, '--rows': HALL.rows } });
  const dot = h('span', { class: 'minimap-dot', 'aria-hidden': 'true' });
  const list = h('ul', { class: 'minimap-list' });
  const counter = h('p', { class: 'minimap-counter' });
  const where = h('p', { class: 'minimap-where' });
  el.replaceChildren(h('p', { class: 'minimap-title', 'aria-hidden': 'true' }, 'Plan du musée'), map, where, counter);
  map.append(h('span', { class: 'minimap-table', 'aria-hidden': 'true' }), list, dot);

  function render(sceneId) {
    const ids = [...content.rooms.map((r) => r.id), content.finalRoom.id];
    if (content.secretRoom && state.data.secretFound) ids.push(content.secretRoom.id); // la salle « ??? » n'apparaît qu'une fois trouvée
    list.replaceChildren(...ids.map((id) => {
      const d = HALL_DOORS[id];
      const unlocked = state.isUnlocked(id);
      const done = content.roomsById[id] ? state.isRoomDone(id)
        : id === content.finalRoom.id ? state.data.finalSeen : state.data.secretSeen.length >= content.secretRoom.exhibits.length;
      const name = content.roomName(id);
      const status = done ? 'restaurée' : unlocked ? 'ouverte' : 'fermée';
      return h('li', {
        class: `minimap-room${unlocked ? ' is-open' : ''}${done ? ' is-done' : ''}${sceneId === id ? ' is-here' : ''}`,
        style: { '--x': d.x, '--w': d.w, '--c': content.roomsById[id]?.color ?? (id === content.finalRoom.id ? '#b23a3a' : '#d4af37') },
        'aria-current': sceneId === id ? 'location' : null,
      }, h('span', { class: 'visually-hidden' }, `${name} : ${status}${sceneId === id ? ' (tu es ici)' : ''}`));
    }));
    const total = content.works.length;
    const found = content.works.filter((w) => state.isRestored(w.id)).length;
    counter.textContent = `Œuvres ${found} / ${total}`;
    const room = content.roomsById[sceneId];
    if (room) {
      const p = state.roomProgress(room.id);
      where.replaceChildren(room.name, h('span', { class: `minimap-progress${p.done >= p.goal ? ' is-done' : ''}` }, ` ${p.done}/${p.goal} souvenirs`));
    } else where.textContent = sceneId === 'hall' ? 'Grand Hall' : content.roomName(sceneId);
    dot.hidden = sceneId !== 'hall';
    map.classList.toggle('is-away', sceneId !== 'hall');
  }

  return {
    render,
    /** Position de Tux dans le hall (px du monde). */
    moveDot(x, y, tile) {
      dot.style.setProperty('--px', x / tile);
      dot.style.setProperty('--py', y / tile);
    },
  };
}
