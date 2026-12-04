// La roulette de progression : 4 cases de galerie + 1 case « ??? » (salle secrète, rare).
// Le résultat est tiré selon des probabilités réelles (guide.spinOdds), affichées à droite de la roue.
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';

const pct = (p) => {
  if (p <= 0) return '0 %';
  const v = p * 100;
  return `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`;
};

export class RouletteWheel {
  constructor(content, state, guide) {
    this.content = content;
    this.state = state;
    this.guide = guide;
    this.rotation = 0;
    this.spinning = false;
    const secret = content.secretRoom;
    // Angles visuels : la case « ??? » est plus étroite (elle est rare).
    const secretDeg = secret ? Math.round(360 * secret.chance) : 0;
    const roomDeg = (360 - secretDeg) / content.rooms.length;
    let start = 0;
    this.sectors = content.rooms.map((r) => {
      const s = { id: r.id, start, size: roomDeg, label: String(r.number), color: r.color };
      start += roomDeg;
      return s;
    });
    if (secret) this.sectors.push({ id: secret.id, start, size: secretDeg, label: '?', color: '#14110f', secret: true });

    this.el = h('div', { class: 'roulette', role: 'img' });
    this.disc = h('div', { class: 'roulette-disc' });
    this.el.append(this.disc, h('div', { class: 'roulette-ball', 'aria-hidden': 'true' }),
      h('div', { class: 'roulette-pointer', 'aria-hidden': 'true' }), h('div', { class: 'roulette-hub', 'aria-hidden': 'true' }));
    this.oddsEl = h('div', { class: 'roulette-odds' });
    this.paint();
  }

  isOpen(id) {
    return this.state.isUnlocked(id);
  }

  paint() {
    // Cases nettes (pas de dégradé) séparées par un filet sombre
    const stops = this.sectors.map((s) => `#14110f ${s.start}deg ${s.start + 1}deg, ${s.color} ${s.start + 1}deg ${s.start + s.size}deg`);
    this.disc.style.background = `conic-gradient(${stops.join(',')})`;
    this.disc.replaceChildren(...this.sectors.map((s) => h('span', {
      class: `roulette-label${this.isOpen(s.id) ? ' is-open' : ''}${s.secret ? ' is-secret' : ''}`,
      style: { '--angle': `${s.start + s.size / 2}deg` },
    }, h('span', {}, s.secret ? (this.isOpen(s.id) ? '★' : '?') : s.label))));
    this.paintOdds();
    const locked = this.content.rooms.filter((r) => !this.isOpen(r.id)).map((r) => r.name);
    this.el.setAttribute('aria-label', locked.length
      ? `Roulette du musée. Cases encore fermées : ${locked.join(', ')}${this.state.data.secretFound ? '' : ', et une case mystère « ??? »'}.`
      : `Roulette du musée : toutes les galeries sont ouvertes${this.state.data.secretFound ? '.' : '. Reste la case mystère « ??? ».'}`);
  }

  /** Tableau des taux à droite de la roue (probabilités réelles du prochain lancer). */
  paintOdds() {
    const { odds, secret, nothing } = this.guide.spinOdds();
    const shareNothing = nothing / this.content.rooms.length;
    const rows = this.sectors.map((s) => {
      const room = this.content.roomsById[s.id];
      const open = this.isOpen(s.id);
      const p = s.secret ? secret : open ? shareNothing : odds[s.id];
      const name = s.secret ? '???' : room.short;
      const status = s.secret ? (open ? 'trouvée' : 'rare !') : open ? 'ouverte' : '';
      return h('li', { class: `odds-row${open ? ' is-open' : ''}${s.secret ? ' is-secret' : ''}`, style: { '--c': s.color }, title: status ? `${name} : ${status}` : name },
        h('span', { class: 'odds-chip', 'aria-hidden': 'true' }, s.secret ? (open ? '★' : '?') : s.label),
        h('span', { class: 'odds-name' }, name, status ? h('small', {}, status) : null),
        h('strong', { class: 'odds-pct' }, open && !s.secret && p > 0 ? `${pct(p)}*` : pct(p)));
    });
    this.oddsEl.replaceChildren(
      h('p', { class: 'odds-title' }, 'Taux de la bille'),
      h('ul', { class: 'odds-list', 'aria-label': 'Probabilités du prochain lancer' }, rows));
    if (nothing > 0) this.oddsEl.append(h('p', { class: 'odds-note' }, '* case déjà ouverte : la bille n\'ouvre rien'));
  }

  /** Fait tourner la roue jusqu'à la case targetId (légèrement décalée du centre). */
  spin(targetId, { reduced = false } = {}) {
    if (this.spinning) return Promise.resolve();
    this.spinning = true;
    const s = this.sectors.find((x) => x.id === targetId) ?? this.sectors[0];
    const offset = (Math.random() - 0.5) * s.size * 0.6; // jamais pile au centre : effet hasard
    const targetAngle = (360 - (s.start + s.size / 2) + offset + 360) % 360;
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
        this.el.classList.add('is-landed');
        setTimeout(() => this.el.classList.remove('is-landed'), 1600);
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
