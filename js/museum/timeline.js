// Frise chronologique 2026 → 2046 : chaque œuvre restaurée se place à son année.
import { h } from '../ui/dom.js';

const START = 2026;
const END = 2046;

export function renderTimeline(content, state, { compact = false } = {}) {
  const items = content.works
    .filter((w) => state.isRestored(w.id))
    .map((w) => ({ year: w.year, title: w.title, icon: w.icon, room: content.roomName(w.room) }));
  const mine = state.data.myAchievement;
  if (mine) items.push({ year: mine.year, title: mine.title, icon: '⭐', room: 'Ta réussite', mine: true });
  items.sort((a, b) => a.year - b.year);

  // Empile les œuvres d'une même année pour éviter les chevauchements
  const perYear = {};
  const list = h('ol', { class: `timeline${compact ? ' timeline--compact' : ''}`, 'aria-label': `Frise de ${START} à ${END}` },
    h('li', { class: 'timeline-today', style: { '--pos': 0 } }, h('strong', {}, 'Aujourd\'hui (2026)')),
    items.map((it) => {
      const level = (perYear[it.year] = (perYear[it.year] ?? -1) + 1);
      return h('li', {
        class: `timeline-item${it.mine ? ' is-mine' : ''}`,
        style: { '--pos': (it.year - START) / (END - START), '--level': level },
      },
      h('span', { class: 'timeline-icon', 'aria-hidden': 'true' }, it.icon),
      h('span', { class: 'timeline-text' }, h('strong', {}, String(it.year)), ` ${it.title}`, compact ? null : h('small', {}, ` · ${it.room}`)));
    }),
    h('li', { class: 'timeline-end', style: { '--pos': 1 } }, h('strong', {}, '2046')));

  if (!items.length && !compact) {
    return h('div', {}, list, h('p', { class: 'muted' }, 'Aucune œuvre restaurée pour l\'instant : la frise attend tes souvenirs.'));
  }
  return list;
}
