// Ouverture du jeu : les deux battants du musée s'ouvrent sur le Grand Hall,
// avec « Bienvenue dans Chrono Museum. Retrouvez vos souvenirs ». Un clic ou une touche passe l'animation.
import { h } from './dom.js';
import { sound } from './sound.js';

export function playDoorIntro({ reduced = false } = {}) {
  const leaf = (side) => h('div', { class: `door-intro-leaf door-intro-leaf--${side}` },
    h('span', { class: 'door-intro-panel door-intro-panel--top' }),
    h('span', { class: 'door-intro-panel door-intro-panel--bottom' }),
    h('span', { class: 'door-intro-handle' }));
  const overlay = h('div', { class: `door-intro${reduced ? ' is-reduced' : ''}`, role: 'presentation' },
    h('div', { class: 'door-intro-light', 'aria-hidden': 'true' }),
    h('div', { class: 'door-intro-frame', 'aria-hidden': 'true' },
      h('div', { class: 'door-intro-lintel' }, h('span', {}, 'ChronoMuseum · 2046')),
      h('div', { class: 'door-intro-doors' }, leaf('left'), leaf('right'))),
    h('div', { class: 'door-intro-text', role: 'status' },
      h('p', { class: 'door-intro-title' }, 'Bienvenue dans Chrono Museum'),
      h('p', { class: 'door-intro-sub' }, 'Retrouvez vos souvenirs')),
    h('p', { class: 'door-intro-skip', 'aria-hidden': 'true' }, 'Clic ou Entrée pour passer'));
  document.body.append(overlay);

  return new Promise((resolve) => {
    const timers = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      removeEventListener('keydown', skip, true);
      overlay.classList.add('is-gone');
      setTimeout(() => overlay.remove(), 450);
      resolve();
    };
    const skip = (e) => {
      if (e.type === 'keydown') { e.preventDefault(); e.stopPropagation(); }
      finish();
    };
    overlay.addEventListener('click', skip);
    addEventListener('keydown', skip, true);
    const at = (ms, fn) => timers.push(setTimeout(fn, reduced ? Math.min(ms, 300) : ms));
    requestAnimationFrame(() => overlay.classList.add('is-in'));
    at(1500, () => { overlay.classList.add('is-open'); sound.door(); });
    at(3300, finish);
  });
}
