// Registre des galeries : panneau d'objectifs TOUJOURS visible (HUD), quelle que soit la salle.
// Pour chaque galerie : fermée / ouverte (x/4 souvenirs) / restaurée, puis le Pavillon et la salle « ??? ».
import { h } from './dom.js';

export function createRegister({ el, content, state }) {
  const list = h('ul', { class: 'register-list' });
  const toggle = h('button', {
    type: 'button', class: 'register-toggle', 'aria-expanded': 'true', 'aria-controls': 'register-list',
    onclick: () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      el.classList.toggle('is-folded', !open);
    },
  }, h('span', {}, 'Registre'), h('span', { class: 'register-caret', 'aria-hidden': 'true' }, '▾'));
  list.id = 'register-list';
  el.replaceChildren(toggle, list);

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
