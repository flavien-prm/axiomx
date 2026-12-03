// Collisions calculées sur la position RÉELLE des éléments HTML de la page.
// Tout élément portant [data-solid] devient un obstacle ; sa boîte est lue avec getBoundingClientRect,
// exprimée dans le repère du monde (la translation de la caméra s'annule par différence).
// [data-hitbox="haut droite bas gauche"] réduit la boîte en fractions (ex. un arbre : seul le tronc bloque).

export function worldRect(el, worldEl) {
  const r = el.getBoundingClientRect();
  const w = worldEl.getBoundingClientRect();
  const z = w.width / (worldEl.offsetWidth || w.width) || 1; // zoom de la caméra (le monde est mis à l'échelle de l'écran)
  return { x: (r.left - w.left) / z, y: (r.top - w.top) / z, w: r.width / z, h: r.height / z };
}

function applyHitbox(rect, spec) {
  if (!spec) return rect;
  const [top = 0, right = 0, bottom = 0, left = 0] = spec.split(/\s+/).map(Number);
  return {
    x: rect.x + rect.w * left,
    y: rect.y + rect.h * top,
    w: rect.w * (1 - left - right),
    h: rect.h * (1 - top - bottom),
  };
}

/** Relit toutes les boîtes solides et interactives d'une scène. */
export function scanScene(sceneEl, worldEl) {
  const solids = [];
  const interactives = [];
  for (const el of sceneEl.querySelectorAll('[data-solid]')) {
    if (el.hidden || el.closest('[hidden]') || el.dataset.solid === 'off') continue;
    solids.push({ el, ...applyHitbox(worldRect(el, worldEl), el.dataset.hitbox) });
  }
  for (const el of sceneEl.querySelectorAll('[data-interact]')) {
    if (el.hidden || el.closest('[hidden]')) continue;
    interactives.push({ el, ...worldRect(el, worldEl) });
  }
  return { solids, interactives };
}

export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Distance entre deux rectangles (0 s'ils se touchent). */
export function rectDistance(a, b) {
  const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), 0);
  const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h), 0);
  return Math.hypot(dx, dy);
}

/**
 * Déplace un corps axe par axe et le repousse hors des solides (glisse le long des murs).
 * Renvoie l'élément heurté s'il y en a un.
 */
export function moveAndCollide(body, dx, dy, solids, bounds) {
  let hit = null;
  for (const axis of ['x', 'y']) {
    const delta = axis === 'x' ? dx : dy;
    if (!delta) continue;
    body[axis] += delta;
    for (const s of solids) {
      if (!overlaps(body, s)) continue;
      hit = s;
      if (axis === 'x') body.x = delta > 0 ? s.x - body.w : s.x + s.w;
      else body.y = delta > 0 ? s.y - body.h : s.y + s.h;
    }
  }
  body.x = Math.max(bounds.x, Math.min(bounds.x + bounds.w - body.w, body.x));
  body.y = Math.max(bounds.y, Math.min(bounds.y + bounds.h - body.h, body.y));
  return hit;
}
