// Frise chronologique 2006 → 2046, verticale et lisible : une ligne par œuvre, groupées par année,
// avec la séparation « aujourd'hui (2026) » entre faits réels et anticipation.
import { h } from '../ui/dom.js';

export function renderTimeline(content, state) {
  const items = content.works.map((w) => ({
    year: w.year, title: w.title, icon: w.icon, room: content.roomName(w.room), real: w.real, restored: state.isRestored(w.id), id: w.id,
  }));
  const mine = state.data.myAchievement;
  if (mine) items.push({ year: mine.year, title: mine.title, icon: '⭐', room: "Livre d'or", real: false, restored: true, mine: true });
  items.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));

  const found = items.filter((i) => i.restored && !i.mine).length;
  const list = h('ol', { class: 'chrono', 'aria-label': 'Frise chronologique de 2006 à 2046' });
  let todayDone = false;
  let lastYear = null;
  for (const it of items) {
    if (!todayDone && it.year > 2026) {
      todayDone = true;
      list.append(h('li', { class: 'chrono-today' }, h('span', {}, 'Aujourd\'hui · 2026'), h('small', {}, 'Au-delà : anticipation, inventions imaginées pour le musée de 2046')));
    }
    const newYear = it.year !== lastYear;
    lastYear = it.year;
    list.append(h('li', { class: `chrono-item${it.restored ? ' is-restored' : ' is-locked'}${it.mine ? ' is-mine' : ''}${newYear ? ' is-new-year' : ''}` },
      h('span', { class: 'chrono-year' }, newYear ? String(it.year) : ''),
      h('span', { class: 'chrono-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'chrono-card' },
        h('span', { class: 'chrono-icon', 'aria-hidden': 'true' }, it.restored ? it.icon : '?'),
        h('span', { class: 'chrono-text' },
          h('strong', {}, it.restored ? it.title : 'Souvenir verrouillé'),
          h('small', {}, `${it.room} · ${it.mine ? 'ta réussite' : it.real ? 'fait réel' : 'anticipation'}`)))));
  }
  if (!todayDone) list.append(h('li', { class: 'chrono-today' }, h('span', {}, 'Aujourd\'hui · 2026')));
  return h('div', { class: 'chrono-wrap' },
    h('p', { class: 'chrono-summary' }, `${found} souvenir(s) restauré(s) sur ${content.works.length}. Les souvenirs verrouillés gardent leur année : à toi de les retrouver.`),
    list);
}
