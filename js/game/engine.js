// Moteur de jeu vu de dessus : boucle, déplacement, collisions sur les éléments HTML,
// interaction de proximité, caméra, déplacement automatique (clic) et entrée animée par les portes.
// Les scènes (village, salles) sont du HTML ordinaire.
import { SpriteAnimator } from './sprite.js';
import { scanScene, moveAndCollide, rectDistance, overlaps } from './collisions.js';

const SPEED = 150; // px/s
const RUN = 1.7;
const FEET = { w: 28, h: 14 }; // boîte de collision : les pieds de Tux
const REACH = 22; // distance d'interaction (px)
const GRID = 12; // pas de la grille de recherche de chemin (px)

export class GameEngine extends EventTarget {
  constructor({ viewport, world, atlas, imageUrl, input, prompt, isReduced }) {
    super();
    this.viewport = viewport;
    this.world = world;
    this.input = input;
    this.prompt = prompt;
    this.isReduced = isReduced;
    this.scene = null;
    this.paused = false;
    this.lock = null; // animation imposée (lecture, célébration, choc)
    this.speedFactor = 1;
    this.body = { x: 0, y: 0, ...FEET };
    this.near = null;
    this.dirty = true;
    this.path = null; // déplacement automatique en cours
    this.script = null; // déplacement scénarisé (entrée dans une porte)
    this.wasMoving = false;
    this.zoom = 1;

    this.pingu = document.createElement('div');
    this.pingu.className = 'pingu tux is-idle';
    this.pingu.setAttribute('role', 'img');
    this.pingu.setAttribute('aria-label', 'Tux, la mascotte');
    this.sprite = new SpriteAnimator(this.pingu, atlas, { scale: 0.95, imageUrl });
    this.sprite.play('idle');
    this.bubble = document.createElement('span');
    this.bubble.className = 'tux-bubble';
    this.bubble.setAttribute('aria-hidden', 'true');
    this.bubble.textContent = '!';
    this.bubble.hidden = true;

    new ResizeObserver(() => { this.dirty = true; }).observe(viewport);
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  /** Monte une scène : { id, el, width, height, spawn:{x,y} } (coordonnées en px). */
  loadScene(scene, spawn = scene.spawn) {
    this.scene = scene;
    this.world.replaceChildren(scene.el);
    this.world.style.width = `${scene.width}px`;
    this.world.style.height = `${scene.height}px`;
    scene.el.append(this.pingu, this.bubble);
    this.pingu.style.opacity = '';
    this.path = null;
    this.script = null;
    this.placeAt(spawn.x, spawn.y);
    this.dirty = true;
    this.input.clear();
    this.updateCamera(true);
    this.dispatchEvent(new CustomEvent('scene', { detail: scene }));
  }

  /** À appeler quand la scène change de forme (porte ouverte, élément masqué…). */
  refresh() {
    this.dirty = true;
  }

  placeAt(x, y) {
    this.body.x = x - this.body.w / 2;
    this.body.y = y - this.body.h;
    this.render();
  }

  find(el) {
    this.scan();
    return this.interactives.find((i) => i.el === el) ?? this.solids.find((s) => s.el === el);
  }

  isNear(el) {
    const t = this.find(el);
    return Boolean(t) && rectDistance(this.body, t) <= REACH;
  }

  /** Amène Tux devant un élément (bouton activé au clavier, depuis Tab, ou chemin introuvable). */
  approach(el) {
    if (!this.scene?.el.contains(el)) return;
    const target = this.find(el);
    if (!target || rectDistance(this.body, target) <= REACH) return;
    // Si le bouton fait partie d'un meuble solide (levier d'une table…), on se place devant le meuble.
    const holder = this.solids.find((s) => s.el !== el && s.el.contains(el)) ?? target;
    const bottom = Math.max(target.y + target.h, holder.y + holder.h);
    const below = { x: target.x + target.w / 2, y: bottom + this.body.h + 4 };
    const above = { x: below.x, y: Math.min(target.y, holder.y) - 2 };
    const spot = below.y < this.scene.height ? below : above;
    this.placeAt(spot.x, spot.y);
    this.updateCamera(true);
  }

  // ------------------------------------------------------------ déplacement automatique (clic / tap)
  /** Calcule un chemin (largeur d'abord sur une grille) jusqu'à un élément ou un point, puis le suit. */
  walkTo(goal, then) {
    if (!this.scene) return false;
    this.scan();
    const target = goal instanceof Element ? this.find(goal) : null;
    if (goal instanceof Element && !target) return false;
    const { w: bw, h: bh } = this.body;
    const cols = Math.floor((this.scene.width - bw) / GRID) + 1;
    const rows = Math.floor((this.scene.height - bh) / GRID) + 1;
    const cell = (c, r) => ({ x: c * GRID, y: r * GRID, w: bw, h: bh });
    const blocked = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const b = cell(c, r);
        if (this.solids.some((s) => overlaps(b, s))) blocked[r * cols + c] = 1;
      }
    }
    const isGoal = target
      ? (c, r) => rectDistance(cell(c, r), target) <= REACH - 4
      : (c, r) => Math.abs(c * GRID + bw / 2 - goal.x) <= GRID && Math.abs(r * GRID + bh - goal.y) <= GRID;
    const c0 = Math.max(0, Math.min(cols - 1, Math.round(this.body.x / GRID)));
    const r0 = Math.max(0, Math.min(rows - 1, Math.round(this.body.y / GRID)));
    const prev = new Int32Array(cols * rows).fill(-1);
    const start = r0 * cols + c0;
    prev[start] = start;
    const queue = [start];
    let found = -1;
    let best = start;
    let bestD = Infinity;
    for (let qi = 0; qi < queue.length; qi += 1) {
      const i = queue[qi];
      const c = i % cols;
      const r = (i - c) / cols;
      if (isGoal(c, r)) {
        found = i;
        break;
      }
      if (!target) { // clic sur un obstacle : on s'arrête au plus près
        const d = Math.hypot(c * GRID + bw / 2 - goal.x, r * GRID + bh - goal.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (prev[ni] !== -1 || blocked[ni]) continue;
        if (dc && dr && (blocked[r * cols + nc] || blocked[nr * cols + c])) continue; // pas de coin coupé
        prev[ni] = i;
        queue.push(ni);
      }
    }
    if (found < 0 && !target) found = best;
    if (found < 0) return false;
    const pts = [];
    for (let i = found; i !== start; i = prev[i]) pts.push({ x: (i % cols) * GRID, y: Math.floor(i / cols) * GRID });
    pts.reverse();
    // Lissage : on ne garde qu'un point sur trois (la collision fait glisser le long des obstacles)
    this.path = pts.filter((_, k) => k % 3 === 2 || k === pts.length - 1);
    this.onArrive = then ?? null;
    if (!this.path.length) this.arrive();
    return true;
  }

  arrive() {
    this.path = null;
    const cb = this.onArrive;
    this.onArrive = null;
    cb?.();
  }

  cancelWalk() {
    this.path = null;
    this.onArrive = null;
  }

  // ------------------------------------------------------------ portes
  /** Tux avance dans l'encadrement d'une porte et disparaît (avant la transition iris). */
  enterDoor(el, { down = false } = {}) {
    const t = this.find(el);
    if (!t) return Promise.resolve();
    this.cancelWalk();
    const from = { ...this.feet };
    const to = { x: t.x + t.w / 2, y: down ? t.y + t.h + 6 : t.y + t.h - 4 };
    if (to.x !== from.x) this.sprite.setFlip(to.x < from.x);
    this.sprite.play('walk');
    return new Promise((resolve) => {
      this.script = { from, to, t0: performance.now(), dur: this.isReduced() ? 60 : 520, resolve };
    });
  }

  playOnce(anim, { duration = 1600, then = 'idle' } = {}) {
    this.lock = anim;
    this.sprite.play(anim, { restart: true });
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => {
      this.lock = null;
      this.sprite.play(then);
    }, duration);
  }

  hold(anim) {
    clearTimeout(this.lockTimer);
    this.lock = anim;
    this.sprite.play(anim, { restart: true });
  }

  release() {
    this.lock = null;
    this.sprite.play('idle');
  }

  scan() {
    if (!this.dirty || !this.scene) return;
    const { solids, interactives } = scanScene(this.scene.el, this.world);
    this.solids = solids;
    this.interactives = interactives;
    this.dirty = false;
  }

  interact() {
    if (this.paused || !this.near) return;
    this.near.el.click();
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.scene && !this.paused) this.step(dt, now);
    this.sprite.update(dt, this.isReduced());
    requestAnimationFrame((t) => this.loop(t));
  }

  step(dt, now) {
    this.scan();
    if (this.script) {
      const s = this.script;
      const k = Math.min(1, (now - s.t0) / s.dur);
      this.placeAt(s.from.x + (s.to.x - s.from.x) * k, s.from.y + (s.to.y - s.from.y) * k);
      this.pingu.style.opacity = String(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
      this.updateCamera();
      if (k >= 1) {
        this.script = null;
        s.resolve();
      }
      return;
    }
    let v = this.input.vector();
    if ((v.x || v.y) && this.path) this.cancelWalk();
    let speed = SPEED * this.speedFactor * (this.input.run ? RUN : 1);
    if (this.path && !this.lock) {
      const wp = this.path[0];
      const dx = wp.x - this.body.x;
      const dy = wp.y - this.body.y;
      const d = Math.hypot(dx, dy);
      speed = SPEED * 1.25;
      if (d < speed * dt + 1) {
        this.body.x = wp.x;
        this.body.y = wp.y;
        this.path.shift();
        if (!this.path.length) this.arrive();
        v = { x: 0, y: 0 };
      } else v = { x: dx / d, y: dy / d };
    }
    const moving = (v.x || v.y) && !this.lock;
    if (moving) {
      const extra = this.extraSolids?.() ?? [];
      const hit = moveAndCollide(this.body, v.x * speed * dt, v.y * speed * dt, [...this.solids, ...extra], {
        x: 0, y: 0, w: this.scene.width, h: this.scene.height,
      });
      if (hit) this.dispatchEvent(new CustomEvent('bump', { detail: hit }));
      if (Math.abs(v.x) > 0.2) this.sprite.setFlip(v.x < 0);
      this.sprite.play(this.moveAnim ?? (this.input.run && !this.path ? 'slide' : 'walk'));
      if (!this.wasMoving || (this.input.run && Math.random() < dt * 6)) this.dust();
      this.dispatchEvent(new CustomEvent('move'));
    } else if (!this.lock) {
      this.sprite.play(this.idleAnim ?? 'idle');
    }
    this.pingu.classList.toggle('is-idle', !moving && !this.lock);
    this.wasMoving = moving;
    this.updateNear();
    this.render();
    this.updateCamera();
    this.dispatchEvent(new CustomEvent('tick', { detail: { dt } }));
  }

  /** Petit nuage de poussière sous les pas (démarrage, course). */
  dust() {
    if (this.isReduced()) return;
    const { x, y } = this.feet;
    const puff = document.createElement('span');
    puff.className = 'dust';
    puff.setAttribute('aria-hidden', 'true');
    puff.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - 6)}px)`;
    puff.style.zIndex = String(Math.round(y) - 1);
    this.scene.el.append(puff);
    setTimeout(() => puff.remove(), 450);
  }

  updateNear() {
    let best = null;
    let bestD = REACH;
    for (const it of this.interactives ?? []) {
      const d = rectDistance(this.body, it);
      if (d <= bestD) {
        best = it;
        bestD = d;
      }
    }
    if (best?.el === this.near?.el) return;
    this.near?.el.classList.remove('is-near');
    this.near = best;
    if (best) {
      best.el.classList.add('is-near');
      this.prompt.textContent = `Espace · ${best.el.dataset.prompt ?? best.el.getAttribute('aria-label') ?? best.el.textContent.trim()}`;
      this.prompt.hidden = false;
      this.bubble.textContent = best.el.dataset.bubble ?? '!';
      this.bubble.hidden = false;
    } else {
      this.prompt.hidden = true;
      this.bubble.hidden = true;
    }
  }

  get feet() {
    return { x: this.body.x + this.body.w / 2, y: this.body.y + this.body.h };
  }

  /** Coordonnées écran → coordonnées du monde. */
  toWorld(clientX, clientY) {
    const r = this.world.getBoundingClientRect();
    return { x: (clientX - r.left) / this.zoom, y: (clientY - r.top) / this.zoom };
  }

  /** Centre de Tux à l'écran (pour la transition iris). */
  screenCenter() {
    const r = this.pingu.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  render() {
    const { x, y } = this.feet;
    this.pingu.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -100%) scaleX(var(--flip, 1))`;
    this.pingu.style.zIndex = String(Math.round(y));
    if (!this.bubble.hidden) {
      const h = this.pingu.offsetHeight || 54;
      this.bubble.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y - h - 6)}px, 0) translate(-50%, -100%)`;
    }
  }

  updateCamera(instant = false) {
    if (!this.scene) return;
    // Plein écran : la scène est agrandie juste assez pour couvrir l'écran, sans bande noire.
    const cover = Math.max(this.viewport.clientWidth / this.scene.width, this.viewport.clientHeight / this.scene.height);
    const zoom = Math.min(2.5, Math.max(1, Math.ceil(cover * 20) / 20));
    if (zoom !== this.zoom) {
      this.zoom = zoom;
      this.dirty = true;
    }
    const vw = this.viewport.clientWidth / zoom;
    const vh = this.viewport.clientHeight / zoom;
    const { x, y } = this.feet;
    const clamp = (v, size, view) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, v)));
    const cx = clamp(x - vw / 2, this.scene.width, vw);
    const cy = clamp(y - 30 - vh / 2, this.scene.height, vh);
    this.world.style.transform = `translate3d(${Math.round(-cx * zoom)}px, ${Math.round(-cy * zoom)}px, 0) scale(${zoom})`;
    if (instant) this.dirty = true;
  }
}
