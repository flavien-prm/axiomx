// Mini-carte (coin supérieur droit) : plan du village, salle actuelle qui clignote, position de Tux,
// et compteur d'œuvres retrouvées. C'est une liste de liens d'état, lisible par un lecteur d'écran.
import { h } from './dom.js';

export function createMinimap({ el, content, state }) {
  const v = content.village;
  const map = h('div', { class: 'minimap-plan', style: { '--cols': v.size.cols, '--rows': v.size.rows } });
  const dot = h('span', { class: 'minimap-dot', 'aria-hidden': 'true' });
  const list = h('ul', { class: 'minimap-list' });
  const counter = h('p', { class: 'minimap-counter' });
  el.replaceChildren(h('p', { class: 'minimap-title', 'aria-hidden': 'true' }, 'Plan du musée'), map, counter);
  map.append(h('span', { class: 'minimap-plaza', style: { '--x': v.plaza.x, '--y': v.plaza.y, '--w': v.plaza.w, '--h': v.plaza.h } }), list, dot);

  function render(sceneId) {
    list.replaceChildren(...v.houses.map((house) => {
      const id = house.room;
      const unlocked = state.isUnlocked(id);
      const done = id !== 'hub' && id !== '2046' && state.isRoomDone(id);
      const name = content.roomName(id);
      const status = id === 'hub' ? 'ouvert' : done ? 'terminée' : unlocked ? 'ouverte' : 'fermée';
      return h('li', {
        class: `minimap-room${unlocked ? ' is-open' : ''}${done ? ' is-done' : ''}${sceneId === id ? ' is-here' : ''}`,
        style: {
          '--x': house.x, '--y': house.y, '--w': house.w, '--h': house.h,
          '--c': content.roomsById[id]?.color ?? (id === 'hub' ? '#8b1e24' : '#4ff0ff'),
        },
        'aria-current': sceneId === id ? 'location' : null,
      }, h('span', { class: 'visually-hidden' }, `${name} : ${status}${sceneId === id ? ' (tu es ici)' : ''}`));
    }));
    const total = content.works.length;
    const found = Object.keys(state.data.restored).length;
    counter.textContent = `Œuvres ${found} / ${total}`;
    dot.hidden = sceneId !== 'village';
  }

  return {
    render,
    /** Position de Tux dans le village (px du monde). */
    moveDot(x, y, tile) {
      dot.style.setProperty('--px', x / tile);
      dot.style.setProperty('--py', y / tile);
    },
  };
}
