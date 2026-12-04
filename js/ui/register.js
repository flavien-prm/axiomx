// Registre des galeries : panneau d'objectifs TOUJOURS visible (HUD), quelle que soit la salle.
// Pour chaque galerie : fermée / ouverte (x/4 souvenirs) / restaurée, puis le Pavillon et la salle « ??? ».
import { h } from './dom.js';

export function createRegister({ el, content, state }) {
  // Replié en une simple flèche : le registre complet s'affiche au survol (ou au focus clavier, ou au toucher).
  const list = h('ul', { class: 'register-list' });
  const panel = h('div', { class: 'register-panel', id: 'register-panel' }, h('p', { class: 'register-title' }, 'Registre'), list);
  const toggle = h('button', {
    type: 'button', class: 'register-toggle', 'aria-expanded': 'false', 'aria-controls': 'register-panel',
    'aria-label': 'Registre des galeries', title: 'Registre des galeries',
    onclick: () => {
      const open = !el.classList.contains('is-pinned');
      el.classList.toggle('is-pinned', open);
      toggle.setAttribute('aria-expanded', String(open));
    },
  }, h('span', { class: 'register-arrow', 'aria-hidden': 'true' }));
  el.addEventListener('mouseleave', () => {
    el.classList.remove('is-pinned');
    toggle.setAttribute('aria-expanded', 'false');
  });
  el.replaceChildren(toggle, panel);

  function row({ id, icon, name, detail, cls, here, color }) {
    return h('li', { class: `register-row ${cls}${here ? ' is-here' : ''}`, style: { '--c': color }, 'data-room': id, 'aria-current': here ? 'location' : null },
      h('span', { class: 'register-icon', 'aria-hidden': 'true' }, icon),
      h('span', { class: 'register-name' }, name),
      h('span', { class: 'register-detail' }, detail));
  }

  function render(sceneId) {
    const rows = content.rooms.map((r) => {
      const open = state.isUnlocked(r.id);
      const done = state.isRoomDone(r.id);
      const p = state.roomProgress(r.id);
      return row({
        id: r.id, color: r.color, here: sceneId === r.id,
        icon: done ? '✔' : open ? String(r.number) : '🔒',
        name: r.short,
        detail: done ? 'restaurée' : open ? `${p.done}/${p.goal}` : 'fermée',
        cls: done ? 'is-done' : open ? 'is-open' : 'is-locked',
      });
    });
    const finalOpen = state.finalUnlocked();
    rows.push(row({
      id: content.finalRoom.id, color: '#b23a3a', here: sceneId === content.finalRoom.id,
      icon: finalOpen ? '✦' : '🔒', name: content.finalRoom.short,
      detail: finalOpen ? (state.data.finalSeen ? 'visité' : 'ouvert !') : 'rideau fermé',
      cls: finalOpen ? 'is-open' : 'is-locked',
    }));
    const secret = content.secretRoom;
    if (secret) {
      const found = state.data.secretFound;
      rows.push(row({
        id: secret.id, color: secret.color, here: sceneId === secret.id,
        icon: found ? '★' : '?', name: found ? 'Salle ???' : '???',
        detail: found ? `${state.data.secretSeen.length}/${secret.exhibits.length} tables` : 'roulette',
        cls: found ? 'is-open is-secret' : 'is-locked is-secret',
      }));
    }
    list.replaceChildren(...rows);
  }

  return { render };
}
