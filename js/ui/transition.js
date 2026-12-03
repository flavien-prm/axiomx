// Transition « iris » façon Zelda : un cercle se referme sur Tux, la scène change, le cercle se rouvre.
// Animations réduites : simple fondu très court.

const ease = (t) => 1 - (1 - t) ** 3;

function animate(overlay, from, to, ms, center) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const r = from + (to - from) * ease(k);
      overlay.style.setProperty('--iris-x', `${center.x}px`);
      overlay.style.setProperty('--iris-y', `${center.y}px`);
      overlay.style.setProperty('--iris-r', `${Math.max(0, r)}px`);
      if (k < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

/**
 * @param overlay  élément plein écran [data-iris]
 * @param getCenter fonction qui renvoie le centre (coordonnées écran) : appelée avant et après le changement
 * @param swap     fonction qui change la scène
 */
export async function irisTransition(overlay, getCenter, swap, { reduced = false } = {}) {
  overlay.classList.add('is-active');
  if (reduced) {
    overlay.classList.add('is-fade');
    await new Promise((r) => setTimeout(r, 120));
    await swap();
    await new Promise((r) => setTimeout(r, 60));
    overlay.classList.remove('is-fade', 'is-active');
    return;
  }
  const max = Math.hypot(innerWidth, innerHeight);
  await animate(overlay, max, 0, 420, getCenter());
  await swap();
  await new Promise((r) => setTimeout(r, 90));
  await animate(overlay, 0, max, 480, getCenter());
  overlay.classList.remove('is-active');
}
