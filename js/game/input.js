// Entrées : clavier (flèches, ZQSD sur AZERTY et WASD sur QWERTY via event.code) et pavé tactile.
const DIRS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

/** On n'intercepte jamais les touches quand l'utilisateur écrit ou choisit dans un formulaire. */
function isTyping(target) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

export class Input {
  constructor({ isActive, onAction }) {
    this.held = new Set();
    this.run = false;
    this.isActive = isActive;
    this.onAction = onAction;

    addEventListener('keydown', (e) => {
      if (!this.isActive() || isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = DIRS[e.code];
      if (dir) {
        this.held.add(dir);
        e.preventDefault();
      }
      if (e.key === 'Shift') this.run = true;
      // Espace/Entrée sur un bouton : comportement natif du bouton. Ailleurs : interaction de proximité.
      const onControl = e.target instanceof HTMLElement && e.target.closest('button, a, summary');
      if ((e.code === 'Space' || e.code === 'Enter') && !onControl && !e.repeat) {
        e.preventDefault();
        this.onAction();
      }
    });
    addEventListener('keyup', (e) => {
      const dir = DIRS[e.code];
      if (dir) this.held.delete(dir);
      if (e.key === 'Shift') this.run = false;
    });
    addEventListener('blur', () => this.clear());
  }

  clear() {
    this.held.clear();
    this.run = false;
  }

  bindTouchPad(pad) {
    for (const btn of pad.querySelectorAll('[data-dir]')) {
      const dir = btn.dataset.dir;
      const release = () => this.held.delete(dir);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        this.held.add(dir);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, release));
    }
    pad.querySelector('[data-touch-action]')?.addEventListener('click', () => this.onAction());
  }

  vector() {
    let x = 0;
    let y = 0;
    if (this.held.has('left')) x -= 1;
    if (this.held.has('right')) x += 1;
    if (this.held.has('up')) y -= 1;
    if (this.held.has('down')) y += 1;
    if (x && y) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }
}
