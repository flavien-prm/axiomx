// Moteur de jeu vu de dessus : boucle, déplacement, collisions sur les éléments HTML,
// interaction de proximité, caméra. Les scènes (village, salles) sont du HTML ordinaire.
import { SpriteAnimator } from './sprite.js';
import { scanScene, moveAndCollide, rectDistance } from './collisions.js';

const SPEED = 150; // px/s
const RUN = 1.7;
const FEET = { w: 30, h: 16 }; // boîte de collision : les pieds de Pingu
const REACH = 22; // distance d'interaction (px)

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

    this.pingu = document.createElement('div');
    this.pingu.className = 'pingu';
    this.pingu.setAttribute('role', 'img');
    this.pingu.setAttribute('aria-label', 'Pingu, la mascotte de KPS');
    this.sprite = new SpriteAnimator(this.pingu, atlas, { scale: 1.4, imageUrl });
    this.sprite.play('idle');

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
    scene.el.append(this.pingu);
    this.placeAt(spawn.x, spawn.y);
    this.dirty = true;
    this.input.clear();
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

  /** Amène Pingu devant un élément (utilisé quand on active un bouton à la souris ou au clavier). */
  approach(el) {
    if (!this.scene?.el.contains(el)) return;
    this.scan();
    const target = this.interactives.find((i) => i.el === el) ?? this.solids.find((s) => s.el === el);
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
    if (this.scene && !this.paused) this.step(dt);
    this.sprite.update(dt, this.isReduced());
    requestAnimationFrame((t) => this.loop(t));
  }

  step(dt) {
    this.scan();
    const v = this.input.vector();
    const moving = (v.x || v.y) && !this.lock;
    if (moving) {
      const speed = SPEED * this.speedFactor * (this.input.run ? RUN : 1);
      const extra = this.extraSolids?.() ?? [];
      const hit = moveAndCollide(this.body, v.x * speed * dt, v.y * speed * dt, [...this.solids, ...extra], {
        x: 0, y: 0, w: this.scene.width, h: this.scene.height,
      });
      if (hit) this.dispatchEvent(new CustomEvent('bump', { detail: hit }));
      if (v.x) this.sprite.setFlip(v.x < 0);
      this.sprite.play(this.moveAnim ?? (this.input.run ? 'slide' : 'walk'));
    } else if (!this.lock) {
      this.sprite.play(this.idleAnim ?? 'idle');
    }
    this.updateNear();
    this.render();
    this.updateCamera();
    this.dispatchEvent(new CustomEvent('tick', { detail: { dt } }));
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
      this.prompt.textContent = `Espace : ${best.el.dataset.prompt ?? best.el.getAttribute('aria-label') ?? best.el.textContent.trim()}`;
      this.prompt.hidden = false;
    } else this.prompt.hidden = true;
  }

  get feet() {
    return { x: this.body.x + this.body.w / 2, y: this.body.y + this.body.h };
  }

  render() {
    const { x, y } = this.feet;
    this.pingu.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) translate(-50%, -100%) scaleX(var(--flip, 1))`;
    this.pingu.style.zIndex = String(Math.round(y));
  }

  updateCamera(instant = false) {
    if (!this.scene) return;
    const vw = this.viewport.clientWidth;
    const vh = this.viewport.clientHeight;
    const { x, y } = this.feet;
    const clamp = (v, size, view) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, v)));
    const cx = clamp(x - vw / 2, this.scene.width, vw);
    const cy = clamp(y - 30 - vh / 2, this.scene.height, vh);
    this.world.style.transform = `translate3d(${Math.round(-cx)}px, ${Math.round(-cy)}px, 0)`;
    if (instant) this.dirty = true;
  }
}
