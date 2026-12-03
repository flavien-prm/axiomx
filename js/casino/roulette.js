// La roulette de progression. Visuellement : une roue qui tourne et s'arrête « au hasard ».
// En réalité, la case d'arrivée est choisie à l'avance par le Croupier-guide (guide.chooseNextRoom).
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';

export class RouletteWheel {
  constructor(content, state) {
    this.content = content;
    this.state = state;
    this.rotation = 0;
    this.spinning = false;
    this.sectors = content.rooms.map((r) => r.id);
    this.el = h('div', { class: 'roulette', role: 'img' });
    this.disc = h('div', { class: 'roulette-disc' });
    this.el.append(this.disc, h('div', { class: 'roulette-pointer', 'aria-hidden': 'true' }), h('div', { class: 'roulette-hub', 'aria-hidden': 'true' }));
    this.paint();
  }

  get step() {
    return 360 / this.sectors.length;
  }

  paint() {
    const colors = this.sectors.map((id, i) => {
      const room = this.content.roomsById[id];
      const open = this.state.isUnlocked(id);
      return `${open ? 'var(--sector-open)' : room.color} ${i * this.step}deg ${(i + 1) * this.step}deg`;
    });
    this.disc.style.background = `conic-gradient(${colors.join(',')})`;
    this.disc.replaceChildren(...this.sectors.map((id, i) => {
      const open = this.state.isUnlocked(id);
      return h('span', {
        class: `roulette-label${open ? ' is-open' : ''}`,
        style: { '--angle': `${(i + 0.5) * this.step}deg` },
      }, `${open ? '✔ ' : ''}${this.content.roomsById[id].name.replace(/^(Salle|Atelier des|Galerie des|Exposition) /, '')}`);
    }));
    const locked = this.sectors.filter((id) => !this.state.isUnlocked(id)).map((id) => this.content.roomsById[id].name);
    this.el.setAttribute('aria-label', locked.length
      ? `Roulette du musée. Cases encore fermées : ${locked.join(', ')}.`
      : 'Roulette du musée : toutes les cases sont ouvertes.');
  }

  /** Fait tourner la roue jusqu'au milieu (légèrement décalé) de la case de targetId. */
  spin(targetId, { reduced = false } = {}) {
    if (this.spinning) return Promise.resolve();
    this.spinning = true;
    const index = this.sectors.indexOf(targetId);
    const offset = (Math.random() - 0.5) * this.step * 0.6; // l'arrêt n'est jamais pile au centre : effet hasard
    const targetAngle = 360 - (index + 0.5) * this.step + offset;
    const turns = reduced ? 0 : 5 + Math.floor(Math.random() * 2);
    const current = ((this.rotation % 360) + 360) % 360;
    let delta = targetAngle - current;
    if (delta < 0) delta += 360;
    this.rotation += turns * 360 + delta;
    const duration = reduced ? 350 : 4200 + Math.random() * 600;

    this.disc.style.transition = `transform ${duration}ms cubic-bezier(0.12, 0.7, 0.12, 1)`;
    this.disc.style.transform = `rotate(${this.rotation}deg)`;
    if (!reduced) {
      this.tickWhileSpinning(duration);
      this.el.classList.add('is-spinning');
      setTimeout(() => this.el.classList.remove('is-spinning'), duration - 500);
    }

    return new Promise((resolve) => {
      setTimeout(() => {
        this.spinning = false;
        sound.chip();
        resolve();
      }, duration + 60);
    });
  }

  /** Cliquetis de la bille : rapide au début, de plus en plus espacé. */
  tickWhileSpinning(duration) {
    let t = 0;
    let gap = 40;
    while (t < duration - 200) {
      setTimeout(sound.tick, t);
      t += gap;
      gap *= 1.07;
    }
  }
}
