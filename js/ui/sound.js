// Sons de casino discrets, synthétisés (aucun fichier audio). Désactivés par défaut.
let ctx = null;
let enabled = () => false;

export function initSound(isEnabled) {
  enabled = isEnabled;
}

function audio() {
  if (!enabled()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, duration = 0.05, type = 'square', gain = 0.04, delay = 0) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sound = {
  tick: () => blip(1400, 0.025, 'square', 0.02),
  /** Clapet de cuir qui frappe un picot de la roue (plus aigu quand elle va vite). */
  peg: (speed = 1) => blip(260 + Math.min(1, speed) * 180, 0.035, 'triangle', 0.06),
  /** Arpège montant au lancement de la roue. */
  launch: () => [262, 330, 392, 523].forEach((f, i) => blip(f, 0.09, 'square', 0.03, i * 0.045)),
  /** Petite fanfare 16 bits quand la roue s'arrête. */
  fanfare: () => [440, 554, 659, 880].forEach((f, i) => blip(f, i === 3 ? 0.3 : 0.08, 'square', 0.035, i * 0.085)),
  chip: () => { blip(880, 0.06, 'triangle'); blip(1320, 0.08, 'triangle', 0.04, 0.05); },
  flip: () => blip(520, 0.08, 'sine', 0.05),
  wrong: () => blip(180, 0.15, 'sawtooth', 0.03),
  bump: () => blip(90, 0.1, 'square', 0.03),
  blip: () => blip(660, 0.02, 'square', 0.012),
  door: () => { blip(220, 0.12, 'triangle', 0.04); blip(330, 0.1, 'triangle', 0.03, 0.1); },
  jackpot: () => [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.18, 'triangle', 0.05, i * 0.12)),
};
