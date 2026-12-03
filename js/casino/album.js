// Album de cartes façon TCG : ce qu'on a restauré, et ce qui manque encore, salle par salle.
import { h } from '../ui/dom.js';

const RARITY = { commune: 'Commune', rare: 'Rare', legendaire: 'Légendaire' };

export function renderAlbum(content, state, { onOpenWork } = {}) {
  const total = content.works.length;
  const owned = content.works.filter((w) => state.isRestored(w.id)).length;
  const sections = content.rooms.map((room) => {
    const works = content.worksByRoom[room.id];
    const have = works.filter((w) => state.isRestored(w.id)).length;
    return h('section', { class: 'album-room', 'aria-labelledby': `album-${room.id}` },
      h('h3', { id: `album-${room.id}` }, `${room.name} `, h('span', { class: 'album-count' }, `${have}/${works.length}`)),
      h('ul', { class: 'album-grid' }, works.map((w) => {
        const has = state.isRestored(w.id);
        return h('li', {},
          has
            ? h('button', {
              type: 'button', class: `tcg-card rarity--${w.rarity}`,
              'aria-label': `${w.title}, ${w.year}, carte ${RARITY[w.rarity].toLowerCase()} : lire le cartel`,
              onclick: () => onOpenWork?.(w),
            },
            h('span', { class: 'tcg-art', 'aria-hidden': 'true' }, w.icon),
            h('span', { class: 'tcg-title' }, w.title),
            h('span', { class: 'tcg-meta' }, `${w.year} · ${RARITY[w.rarity]}`),
            h('span', { class: 'tcg-heritage' }, `Héritage : ${w.heritage.label} (${w.heritage.year})`))
            : h('div', { class: 'tcg-card tcg-card--missing', role: 'img', 'aria-label': `Carte manquante de la ${room.name}` },
              h('span', { class: 'tcg-art', 'aria-hidden': 'true' }, '?'),
              h('span', { class: 'tcg-title' }, 'Souvenir effacé')));
      })));
  });

  const mine = state.data.myAchievement;
  return h('div', { class: 'album' },
    h('p', { class: 'album-summary' }, `${owned} carte(s) sur ${total}. Les cartes manquantes se restaurent dans les galeries du musée.`),
    mine ? h('section', { class: 'album-room' }, h('h3', {}, 'Ta réussite pour 2046'),
      h('div', { class: 'tcg-card tcg-card--mine rarity--legendaire' },
        h('span', { class: 'tcg-art', 'aria-hidden': 'true' }, '⭐'),
        h('span', { class: 'tcg-title' }, mine.title),
        h('span', { class: 'tcg-meta' }, `${mine.year} · Légendaire`),
        h('span', { class: 'tcg-heritage' }, mine.text))) : null,
    sections);
}
