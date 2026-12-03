// Cadres d'avatar thématisés autour du portrait de Pingu (image de la planche fournie, non modifiée).
import { h } from '../ui/dom.js';
import { paintFrame } from '../game/sprite.js';

export function createAvatar({ content, state, atlas, imageUrl, dialog }) {
  const list = dialog.querySelector('[data-avatar-list]');

  function portrait(frameId, size = 1) {
    const frame = h('span', { class: `avatar-frame frame--${frameId}` });
    const sprite = h('span', { class: 'avatar-sprite', 'aria-hidden': 'true' });
    paintFrame(sprite, atlas, imageUrl, 'front', 0, size);
    frame.append(sprite);
    return frame;
  }

  function renderHud() {
    for (const slot of document.querySelectorAll('[data-avatar]')) {
      const f = content.rewards.frames.find((x) => x.id === state.data.frame);
      slot.replaceChildren(portrait(state.data.frame, 0.62));
      slot.title = `Cadre : ${f?.name ?? ''}`;
    }
  }

  function renderList() {
    list.replaceChildren(h('ul', { class: 'frame-list' }, content.rewards.frames.map((f) => {
      const owned = state.data.frames.includes(f.id);
      const selected = state.data.frame === f.id;
      const how = f.unlock.tokens !== undefined ? `${f.unlock.tokens} jetons gagnés` : `terminer : ${content.roomName(f.unlock.room)}`;
      return h('li', {},
        h('button', {
          type: 'button', class: `frame-choice${selected ? ' is-selected' : ''}`, 'aria-pressed': String(selected),
          disabled: !owned,
          onclick: () => {
            state.data.frame = f.id;
            state.commit('frame');
            renderHud();
            renderList();
          },
        },
        portrait(f.id, 0.62),
        h('span', { class: 'frame-name' }, f.name),
        h('span', { class: 'frame-how' }, owned ? (selected ? 'Porté' : 'Débloqué') : `🔒 ${how}`),
        h('span', { class: 'visually-hidden' }, f.alt)));
    })));
  }

  return {
    renderHud,
    open() {
      renderList();
      dialog.showModal();
    },
  };
}
