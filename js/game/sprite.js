// Animation de Tux à partir de l'atlas JSON de la planche fournie (assets/tux-atlas.json).
// Le sprite est un simple élément HTML dont on déplace l'image de fond : pas de canvas.

export class SpriteAnimator {
  constructor(el, atlas, { scale = 1.4, imageUrl, mirrors = [] } = {}) {
    this.el = el;
    this.els = [el, ...mirrors]; // copies qui suivent la même image (ombre portée de Tux)
    this.atlas = atlas;
    this.scale = scale;
    this.anim = null;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.flip = false;
    this.onEnd = null;
    for (const e of this.els) {
      e.style.backgroundImage = `url("${imageUrl}")`;
      e.style.backgroundSize = `${atlas.size.w * scale}px ${atlas.size.h * scale}px`;
    }
  }

  play(name, { restart = false, onEnd = null } = {}) {
    if (!this.atlas.animations[name]) return;
    if (this.anim === name && !restart) return;
    this.anim = name;
    this.frameIndex = 0;
    this.elapsed = 0;
    this.onEnd = onEnd;
    this.render();
  }

  setFlip(flip) {
    if (flip === this.flip) return;
    this.flip = flip;
    this.el.style.setProperty('--flip', flip ? -1 : 1);
  }

  update(dt, reduced = false) {
    const anim = this.atlas.animations[this.anim];
    if (!anim || anim.frames.length < 2) return;
    this.elapsed += dt;
    // En mode « animations réduites », on ralentit les cycles sans les supprimer (Tux reste lisible).
    const step = 1 / (anim.fps * (reduced ? 0.5 : 1));
    if (this.elapsed < step) return;
    this.elapsed %= step;
    if (this.frameIndex + 1 < anim.frames.length) this.frameIndex += 1;
    else if (anim.loop) this.frameIndex = 0;
    else if (this.onEnd) {
      const cb = this.onEnd;
      this.onEnd = null;
      cb();
    }
    this.render();
  }

  get frame() {
    const anim = this.atlas.animations[this.anim];
    return this.atlas.frames[anim.frames[this.frameIndex]];
  }

  render() {
    const f = this.frame;
    const s = this.scale;
    const width = `${Math.round(f.w * s)}px`;
    const height = `${Math.round(f.h * s)}px`;
    const pos = `${-Math.round(f.x * s)}px ${-Math.round(f.y * s)}px`;
    for (const e of this.els) {
      e.style.width = width;
      e.style.height = height;
      e.style.backgroundPosition = pos;
    }
  }
}

/** Image fixe d'une animation (portrait d'avatar, intro, 404…) en CSS. */
export function paintFrame(el, atlas, imageUrl, anim, index = 0, scale = 1) {
  const f = atlas.frames[atlas.animations[anim].frames[index]];
  Object.assign(el.style, {
    backgroundImage: `url("${imageUrl}")`,
    backgroundSize: `${atlas.size.w * scale}px ${atlas.size.h * scale}px`,
    backgroundPosition: `${-f.x * scale}px ${-f.y * scale}px`,
    width: `${f.w * scale}px`,
    height: `${f.h * scale}px`,
  });
}
