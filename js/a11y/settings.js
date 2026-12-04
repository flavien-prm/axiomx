// Préférences d'accessibilité : contraste, taille du texte, FALC, animations, son, commandes tactiles.
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const coarseQuery = matchMedia('(pointer: coarse)');

export function reducedMotion(prefs) {
  return prefs.reduceMotion ?? motionQuery.matches;
}

export function applyPrefs(prefs) {
  const root = document.documentElement;
  root.dataset.contrast = prefs.contrast ? 'high' : 'normal';
  root.dataset.falc = prefs.falc ? 'on' : 'off';
  root.dataset.motion = reducedMotion(prefs) ? 'reduced' : 'full';
  root.dataset.touch = (prefs.touch ?? coarseQuery.matches) ? 'on' : 'off';
  root.style.setProperty('--text-scale', prefs.textScale ?? 1);
}

export function initSettings(state, dialog) {
  const form = dialog.querySelector('[data-settings]');
  const sync = () => {
    const p = state.prefs;
    form.falc.checked = Boolean(p.falc);
    form.contrast.checked = Boolean(p.contrast);
    form.reduceMotion.checked = reducedMotion(p);
    form.sound.checked = Boolean(p.sound);
    form.music.checked = p.music !== false; // musique active par défaut
    form.touch.checked = p.touch ?? coarseQuery.matches;
    form.textScale.value = String(p.textScale ?? 1);
  };
  form.addEventListener('change', (e) => {
    const { name, type, checked, value } = e.target;
    state.setPref(name, type === 'checkbox' ? checked : Number(value));
    applyPrefs(state.prefs);
  });
  motionQuery.addEventListener('change', () => applyPrefs(state.prefs));
  applyPrefs(state.prefs);
  return { sync };
}
