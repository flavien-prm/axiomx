// La roulette de progression : 4 cases de galerie + 1 case « ??? » (salle secrète, rare).
// Le résultat est tiré selon des probabilités réelles (guide.spinOdds), affichées à droite de la roue.
// Rendu « roue de casino 16 bits » sur un canvas en vrais pixels : jante en laiton, ampoules qui chassent,
// picots, clapet de cuir monté sur ressort, médaillon central, pièces qui jaillissent à l'arrêt.
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';

const SIZE = 80; // résolution logique (affichée ×2 par le CSS, en pixels nets)
const C = SIZE / 2;
const R_WEDGE = 31;
const R_PEG = 29;
const R_BULB = 35;
const BULBS = 16;
const PEG_STEP = 18; // un picot tous les 18°
const TAU = Math.PI * 2;

const pct = (p) => {
  if (p <= 0) return '0 %';
  const v = p * 100;
  return `${v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)} %`;
};

// Icônes 7×7 (une par galerie) : 1 = encre, 2 = couleur claire, 3 = reflet
const ICONS = {
  liens: ['0011100', '0100010', '0101010', '1110111', '0101010', '0100010', '0011100'], // nœud de réseau
  vivant: ['0000110', '0001221', '0012221', '0122210', '1222100', '0111000', '1000000'], // feuille
  terre: ['0011100', '0122210', '1223221', '1222321', '1232221', '0122210', '0011100'], // globe
  horizon: ['1111111', '0122210', '0012100', '0001000', '0012100', '0133310', '1111111'], // sablier
  secret: ['0011100', '0100010', '0000010', '0000100', '0001000', '0000000', '0001000'], // ?
  star: ['0001000', '0001000', '1112111', '0122210', '0012100', '0121210', '1100011'],
  check: ['0000000', '0000001', '0000011', '1000110', '1101100', '0111000', '0010000'],
};
// Chiffres 3×5 pour les numéros de case
const DIGITS = {
  1: ['010', '110', '010', '010', '111'],
  2: ['110', '001', '010', '100', '111'],
  3: ['110', '001', '010', '001', '110'],
  4: ['101', '101', '111', '001', '001'],
};

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const shade = (c, t) => mix(c, [12, 8, 6], t);

export class RouletteWheel {
  constructor(content, state, guide) {
    this.content = content;
    this.state = state;
    this.guide = guide;
    this.rotation = 0; // degrés (0 = début de la case 1 sous le clapet)
    this.spinning = false;
    this.flap = 0;
    this.flapV = 0;
    this.bulbPhase = 0;
    this.celebrate = 0;
    this.winner = -1;
    this.particles = [];
    const secret = content.secretRoom;
    // Angles visuels : la case « ??? » est plus étroite (elle est rare).
    const secretDeg = secret ? Math.round(360 * secret.chance) : 0;
    const roomDeg = (360 - secretDeg) / content.rooms.length;
    let start = 0;
    this.sectors = content.rooms.map((r) => {
      const s = { id: r.id, start, size: roomDeg, label: r.number, color: r.color };
      start += roomDeg;
      return s;
    });
    if (secret) this.sectors.push({ id: secret.id, start, size: secretDeg, label: 0, color: '#1c1917', secret: true });

    this.canvas = h('canvas', { class: 'roulette-canvas', width: SIZE, height: SIZE, 'aria-hidden': 'true' });
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(SIZE, SIZE);
    this.el = h('div', { class: 'roulette', role: 'img' }, this.canvas);
    this.oddsEl = h('div', { class: 'roulette-odds' });
    this.paint();
    this.loop = this.loop.bind(this);
    this.last = 0;
    this.idleAt = 0;
    requestAnimationFrame(this.loop);
  }

  isOpen(id) {
    return this.state.isUnlocked(id);
  }

  paint() {
    // Couleurs de chaque case (une case déjà ouverte est ternie et marquée d'une coche)
    for (const s of this.sectors) {
      const open = this.isOpen(s.id);
      const base = hex(s.color);
      s.rgb = s.secret ? base : open ? mix(base, [120, 110, 100], 0.45) : base;
      s.rgbShade = shade(s.rgb, 0.28);
      s.icon = s.secret ? (open ? 'star' : 'secret') : open ? 'check' : s.id;
    }
    this.paintOdds();
    this.draw();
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
        h('span', { class: 'odds-chip', 'aria-hidden': 'true' }, s.secret ? (open ? '★' : '?') : String(s.label)),
        h('span', { class: 'odds-name' }, name, status ? h('small', {}, status) : null),
        h('strong', { class: 'odds-pct' }, open && !s.secret && p > 0 ? `${pct(p)}*` : pct(p)));
    });
    this.oddsEl.replaceChildren(
      h('p', { class: 'odds-title' }, 'Taux de la bille'),
      h('ul', { class: 'odds-list', 'aria-label': 'Probabilités du prochain lancer' }, rows));
    if (nothing > 0) this.oddsEl.append(h('p', { class: 'odds-note' }, '* case déjà ouverte : rien ne s\'ouvre'));
  }

  // ------------------------------------------------------------ animation
  loop(now) {
    requestAnimationFrame(this.loop);
    if (!this.canvas.isConnected) { this.last = now; return; }
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0);
    this.last = now;
    const busy = this.spinning || this.celebrate > 0 || this.particles.length || Math.abs(this.flap) > 0.01 || Math.abs(this.flapV) > 0.01;
    // Au repos : les ampoules chassent lentement, la roue n'est redessinée que 6 fois par seconde
    if (!busy) {
      if (now - this.idleAt < 160) return;
      this.idleAt = now;
      this.bulbPhase += 1;
      this.draw();
      return;
    }
    this.bulbPhase += dt * (this.spinning ? 18 : 12);
    if (this.celebrate > 0) this.celebrate = Math.max(0, this.celebrate - dt);
    if (this.spinning) this.stepSpin(now);
    // Clapet : ressort amorti, butée en laiton
    this.flapV += (-260 * this.flap - 16 * this.flapV) * dt;
    this.flap += this.flapV * dt;
    if (this.flap < -0.08) { this.flap = -0.08; this.flapV = 0; }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.life -= dt;
      if (p.life <= 0 || p.y > SIZE) this.particles.splice(i, 1);
    }
    this.draw();
  }

  stepSpin(now) {
    const t = Math.min(1, (now - this.spinStart) / this.spinDur);
    const e = 1 - (1 - t) ** 4; // décélération de roue lourde
    const prev = this.rotation;
    this.rotation = this.spinFrom + this.spinDelta * e;
    // Un picot passe sous le clapet → il se plie et claque
    const speed = (this.rotation - prev) / 6;
    const pegOf = (rot) => Math.floor(rot / PEG_STEP);
    if (pegOf(prev) !== pegOf(this.rotation)) {
      this.flap = Math.min(0.85, this.flap + 0.45 + Math.min(1, speed) * 0.35);
      this.flapV = 3.5;
      sound.peg(speed);
    }
    if (t >= 1) {
      this.spinning = false;
      this.finish?.();
    }
  }

  /** Fait tourner la roue jusqu'à la case targetId (légèrement décalée du centre). */
  spin(targetId, { reduced = false } = {}) {
    if (this.spinning) return Promise.resolve();
    const idx = Math.max(0, this.sectors.findIndex((x) => x.id === targetId));
    const s = this.sectors[idx];
    const offset = (Math.random() - 0.5) * s.size * 0.6; // jamais pile au centre : effet hasard
    const targetAngle = (360 - (s.start + s.size / 2) + offset + 360) % 360;
    const turns = reduced ? 0 : 4 + Math.floor(Math.random() * 2);
    const current = ((this.rotation % 360) + 360) % 360;
    let delta = targetAngle - current;
    if (delta < 0) delta += 360;
    this.spinFrom = this.rotation;
    this.spinDelta = turns * 360 + delta;
    this.spinDur = reduced ? 350 : 4600 + Math.random() * 700;
    this.spinStart = performance.now();
    this.winner = -1;
    this.spinning = true;
    this.el.classList.add('is-spinning');
    if (!reduced) sound.launch();

    return new Promise((resolve) => {
      this.finish = () => {
        this.finish = null;
        this.el.classList.remove('is-spinning');
        this.winner = idx;
        this.celebrate = 2.4;
        if (!reduced) this.burst(s.secret ? 46 : 30, s.secret ? [240, 215, 122] : hex(s.color));
        sound.fanfare();
        resolve();
      };
    });
  }

  burst(n, rgb) {
    const palette = [rgb, [255, 224, 102], [255, 255, 255], [217, 155, 22]];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = 18 + Math.random() * 46;
      this.particles.push({
        x: C + (Math.random() - 0.5) * 10, y: C - 4 + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
        size: Math.random() < 0.5 ? 1 : 2, rgb: palette[i % palette.length], life: 0.8 + Math.random() * 0.8,
      });
    }
  }

  // ------------------------------------------------------------ rendu pixel par pixel
  draw() {
    const d = this.img.data;
    d.fill(0);
    const rot = (this.rotation * Math.PI) / 180;
    const flashOn = this.celebrate > 0 && Math.floor(this.bulbPhase) % 2 === 0;
    const set = (x, y, [r, g, b], a = 255) => {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      const i = (y * SIZE + x) * 4;
      if (a < 255 && d[i + 3]) { // ombre posée sur un pixel déjà peint
        const k = a / 255;
        d[i] = d[i] * (1 - k) + r * k; d[i + 1] = d[i + 1] * (1 - k) + g * k; d[i + 2] = d[i + 2] * (1 - k) + b * k;
        return;
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
    };
    const INK = [20, 8, 3];
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = x + 0.5 - C;
        const dy = y + 0.5 - C;
        const r = Math.hypot(dx, dy);
        if (r > 39.5) {
          // ombre portée de la roue sur le feutre (bas-droite)
          if (Math.hypot(dx - 2, dy - 3) <= 39.5) set(x, y, [0, 0, 0], 105);
          continue;
        }
        if (r > 38.6) { set(x, y, INK); continue; }
        if (r > 37.4) { set(x, y, [41, 18, 5]); continue; } // bezel d'acajou
        if (r > 33.2) { // jante en laiton éclairée du haut à gauche
          const l = -(dx + dy) / (r * 1.414);
          set(x, y, l > 0.5 ? [255, 224, 102] : l < -0.45 ? [140, 88, 8] : [217, 155, 22]);
          continue;
        }
        if (r > R_WEDGE) { set(x, y, [31, 14, 4]); continue; } // gorge sombre
        // case de la roue (angle local : 0 = haut, sens horaire)
        let a = Math.atan2(dy, dx) + Math.PI / 2 - rot;
        a = ((a % TAU) + TAU) % TAU;
        const deg = (a * 180) / Math.PI;
        let k = this.sectors.length - 1;
        for (let i = 0; i < this.sectors.length; i++) {
          if (deg >= this.sectors[i].start && deg < this.sectors[i].start + this.sectors[i].size) { k = i; break; }
        }
        const s = this.sectors[k];
        const along = ((deg - s.start) * Math.PI / 180) * r; // distance (px) au bord de la case
        if (along < 0.9) { set(x, y, [18, 8, 2]); continue; } // filet séparateur
        const win = flashOn && k === this.winner;
        const second = deg - s.start > s.size / 2; // demi-case ombrée (look 16 bits)
        let col = win ? (second ? [217, 119, 6] : [245, 158, 11]) : second ? s.rgbShade : s.rgb;
        if (r > R_WEDGE - 1.2) col = shade(col, 0.35); // liseré intérieur
        set(x, y, col);
      }
    }

    // Picots en acier tout autour (le clapet claque sur chacun)
    for (let deg = 0; deg < 360; deg += PEG_STEP) {
      const a = (deg * Math.PI) / 180 + rot - Math.PI / 2;
      const px = Math.round(C + Math.cos(a) * R_PEG - 1);
      const py = Math.round(C + Math.sin(a) * R_PEG - 1);
      set(px + 1, py + 1, [9, 4, 1]); set(px + 2, py + 1, [9, 4, 1]); set(px + 1, py + 2, [9, 4, 1]); set(px + 2, py + 2, [9, 4, 1]);
      set(px, py, [255, 255, 255]); set(px + 1, py, [226, 232, 240]); set(px, py + 1, [226, 232, 240]); set(px + 1, py + 1, [148, 163, 184]);
    }

    // Icône et numéro de chaque case, toujours droits (pixels nets à toute rotation)
    for (let i = 0; i < this.sectors.length; i++) {
      const s = this.sectors[i];
      const mid = ((s.start + s.size / 2) * Math.PI) / 180 + rot - Math.PI / 2;
      const ink = s.secret ? [240, 215, 122] : [20, 17, 15];
      const light = s.secret ? [255, 240, 180] : [255, 250, 240];
      const ix = Math.round(C + Math.cos(mid) * 19) - 3;
      const iy = Math.round(C + Math.sin(mid) * 19) - 3;
      const icon = ICONS[s.icon];
      for (let v = 0; v < 7; v++) for (let u = 0; u < 7; u++) {
        const ch = icon[v][u];
        if (ch === '1') set(ix + u, iy + v, ink);
        else if (ch === '2') set(ix + u, iy + v, light);
        else if (ch === '3') set(ix + u, iy + v, mix(light, ink, 0.4));
      }
      if (s.label) {
        const dx0 = Math.round(C + Math.cos(mid) * 26.5) - 1;
        const dy0 = Math.round(C + Math.sin(mid) * 26.5) - 2;
        DIGITS[s.label]?.forEach((row, v) => [...row].forEach((ch, u) => { if (ch === '1') set(dx0 + u, dy0 + v, ink); }));
      }
    }

    // Ampoules du chapiteau autour de la jante
    const phase = Math.floor(this.bulbPhase);
    for (let i = 0; i < BULBS; i++) {
      const a = (i / BULBS) * TAU - Math.PI / 2;
      const bx = Math.round(C + Math.cos(a) * R_BULB) - 1;
      const by = Math.round(C + Math.sin(a) * R_BULB) - 1;
      const lit = this.celebrate > 0 ? (i + phase) % 2 === 0 : (i + phase) % 3 === 0;
      set(bx, by, lit ? [255, 251, 235] : [120, 53, 15]);
      set(bx + 1, by, lit ? [253, 224, 71] : [92, 40, 12]);
      set(bx, by + 1, lit ? [253, 224, 71] : [92, 40, 12]);
      set(bx + 1, by + 1, lit ? [245, 180, 40] : [70, 30, 8]);
    }

    // Médaillon central (fixe) : laiton, velours émeraude, couronne
    for (let y = C - 10; y < C + 10; y++) {
      for (let x = C - 10; x < C + 10; x++) {
        const r = Math.hypot(x + 0.5 - C, y + 0.5 - C);
        if (r > 9.2) continue;
        set(x, y, r > 8.2 ? [28, 11, 3] : r > 6.6 ? [217, 155, 22] : r > 5.6 ? [255, 224, 102] : [11, 59, 36]);
      }
    }
    ['10101', '11111', '12121', '11111'].forEach((row, v) => [...row].forEach((ch, u) => {
      if (ch !== '0') set(C - 3 + u, C - 2 + v, ch === '2' ? [239, 68, 68] : [251, 191, 36]);
    }));

    // Clapet de cuir à midi : support en laiton + languette qui plie
    for (let x = C - 5; x < C + 5; x++) for (let y = 0; y < 5; y++) {
      set(x, y, (x === C - 5 || x === C + 4 || y === 0 || y === 4) ? [28, 11, 3] : y === 1 ? [255, 224, 102] : [217, 155, 22]);
    }
    const bend = -Math.sin(this.flap);
    for (let row = 0; row < 9; row++) {
      const w = Math.max(1, 3 - Math.floor(row / 3));
      const cx = C + Math.round(bend * row * 1.1);
      for (let u = -w; u < w; u++) {
        const edge = u === -w || u === w - 1;
        set(cx + u, 4 + row, row >= 7 ? [253, 224, 71] : edge ? [20, 6, 3] : [220, 38, 38]);
      }
    }
    set(C - 1, 2, [255, 224, 102]); set(C, 2, [28, 11, 3]); // rivet

    // Pièces et étincelles
    for (const p of this.particles) {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      for (let v = 0; v < p.size; v++) for (let u = 0; u < p.size; u++) set(x + u, y + v, p.rgb);
      set(x + p.size, y + p.size, [0, 0, 0]);
    }
    this.ctx.putImageData(this.img, 0, 0);
  }
}
