// « Pingu Panic » : mini-jeu facultatif de 30 secondes, débloqué par les trois jetons Pingu.
// Il se joue dans le village : les éléments HTML de la page sont détournés une seconde fois.
//   - les titres <h2> des maisons s'envolent et deviennent des obstacles mobiles ;
//   - les chemins (<div class="path">) deviennent des plaques de glace où Pingu file plus vite ;
//   - maisons, arbres et haies restent des murs ; des <span> jetons de mémoire apparaissent à ramasser.
import { h } from '../ui/dom.js';
import { worldRect, overlaps } from '../game/collisions.js';
import { SpriteAnimator } from '../game/sprite.js';
import { sound } from '../ui/sound.js';
import { announce } from '../a11y/announcer.js';

const DURATION = 30;
const TOKENS = 7;

export function createPinguPanic({ engine, state, atlas, imageUrl, dialog, viewport, loadVillage, onQuit, isReduced }) {
  const content = dialog.querySelector('[data-panic-content]');
  let run = null;

  function intro() {
    content.replaceChildren(
      h('h2', { id: 'panic-title' }, 'Pingu Panic !'),
      h('p', {}, 'Le prompt de l\'obscure IA a semé la pagaille : les enseignes des maisons s\'envolent ! Pendant 30 secondes, fais rouler Pingu pour ramasser un maximum de jetons de mémoire.'),
      h('ul', {},
        h('li', {}, 'Évite les enseignes volantes (−1 point et Pingu est sonné).'),
        h('li', {}, 'Les chemins sont gelés : Pingu y glisse plus vite.'),
        h('li', {}, 'Facultatif : ce mini-jeu ne bloque jamais la visite.')),
      h('p', {}, `Meilleur score : ${state.data.panicBest}`),
      h('div', { class: 'modal-actions' },
        h('button', { type: 'button', class: 'button-casino', autofocus: true, onclick: () => { dialog.close(); start(); } }, 'Jouer (30 s)'),
        h('button', { type: 'button', onclick: () => dialog.close() }, 'Plus tard')));
    dialog.showModal();
  }

  function start() {
    const scene = loadVillage();
    const world = engine.world;
    const hud = h('div', { class: 'panic-hud' },
      h('p', {}, 'Score : ', h('strong', { 'data-panic-score': true }, '0')),
      h('p', {}, 'Temps : ', h('strong', { 'data-panic-time': true }, String(DURATION)), ' s'),
      h('button', { type: 'button', onclick: () => finish(true) }, 'Quitter'));
    viewport.append(hud);

    const flyers = [...scene.el.querySelectorAll('.house-name')].map((el, i) => {
      el.classList.add('panic-flyer');
      const base = worldRect(el, world);
      const speed = (isReduced() ? 50 : 90) + (i % 3) * 30;
      return { el, base, axis: i % 2 ? 'y' : 'x', offset: 0, dir: i % 4 < 2 ? 1 : -1, speed };
    });
    const ice = [...scene.el.querySelectorAll('.path')].map((el) => {
      el.classList.add('is-ice');
      return worldRect(el, world);
    });

    run = { scene, hud, flyers, ice, tokens: [], score: 0, time: DURATION, stun: 0, warned: false };
    engine.moveAnim = 'roll';
    for (let i = 0; i < TOKENS; i += 1) spawnToken();
    engine.addEventListener('tick', onTick);
    announce('Pingu Panic commence : 30 secondes.');
    viewport.focus();
  }

  function spawnToken() {
    const { scene } = run;
    for (let tries = 0; tries < 40; tries += 1) {
      const box = { x: 60 + Math.random() * (scene.width - 160), y: 60 + Math.random() * (scene.height - 160), w: 30, h: 30 };
      if (engine.solids.some((s) => overlaps(box, s))) continue;
      const el = h('span', { class: 'panic-token', 'aria-hidden': 'true', style: { left: `${box.x}px`, top: `${box.y}px` } });
      scene.el.append(el);
      run.tokens.push({ el, ...box });
      return;
    }
  }

  function stars() {
    const el = h('div', { class: 'panic-stars', 'aria-hidden': 'true' });
    const feet = engine.feet;
    el.style.transform = `translate(${feet.x - 20}px, ${feet.y - 90}px)`;
    run.scene.el.append(el);
    const anim = new SpriteAnimator(el, atlas, { scale: 1, imageUrl });
    anim.play('stars');
    let t = 0;
    const step = () => {
      t += 1 / 60;
      anim.update(1 / 60);
      if (t < 0.5) requestAnimationFrame(step);
      else el.remove();
    };
    requestAnimationFrame(step);
  }

  function onTick(e) {
    const { dt } = e.detail;
    const body = engine.body;
    run.time -= dt;

    // Obstacles volants : ils balaient le village en rebondissant sur les bords
    for (const f of run.flyers) {
      f.offset += f.dir * f.speed * dt;
      const size = f.axis === 'x' ? run.scene.width - f.base.w : run.scene.height - f.base.h;
      const pos = f.base[f.axis] + f.offset;
      if (pos < 0 || pos > size) f.dir *= -1;
      f.el.style.transform = f.axis === 'x' ? `translateX(${f.offset}px)` : `translateY(${f.offset}px)`;
      const rect = { ...f.base, [f.axis]: f.base[f.axis] + f.offset };
      if (run.stun <= 0 && overlaps(body, rect)) {
        run.stun = 0.9;
        run.score = Math.max(0, run.score - 1);
        engine.playOnce('hit', { duration: 800 });
        sound.bump();
        stars();
      }
    }
    run.stun -= dt;

    // Plaques de glace : Pingu glisse plus vite sur les chemins
    engine.speedFactor = run.ice.some((r) => overlaps(body, r)) ? 2.1 : 1.4;

    // Jetons de mémoire
    const reach = { x: body.x - 10, y: body.y - 40, w: body.w + 20, h: body.h + 40 };
    for (const t of [...run.tokens]) {
      if (!overlaps(reach, t)) continue;
      t.el.remove();
      run.tokens = run.tokens.filter((x) => x !== t);
      run.score += 1;
      sound.chip();
      spawnToken();
    }

    run.hud.querySelector('[data-panic-score]').textContent = String(run.score);
    run.hud.querySelector('[data-panic-time]').textContent = String(Math.max(0, Math.ceil(run.time)));
    if (!run.warned && run.time <= 10) {
      run.warned = true;
      announce('Plus que 10 secondes !');
    }
    if (run.time <= 0) finish(false);
  }

  function finish(quit) {
    if (!run) return;
    engine.removeEventListener('tick', onTick);
    engine.speedFactor = 1;
    engine.moveAnim = null;
    run.hud.remove();
    run.tokens.forEach((t) => t.el.remove());
    run.flyers.forEach((f) => {
      f.el.classList.remove('panic-flyer');
      f.el.style.transform = '';
    });
    run.scene.el.querySelectorAll('.is-ice').forEach((el) => el.classList.remove('is-ice'));
    const { score } = run;
    run = null;
    if (quit) {
      onQuit();
      return;
    }
    const best = score > state.data.panicBest;
    if (best) {
      state.data.panicBest = score;
      state.commit('panic');
    }
    engine.playOnce('accordion', { duration: 2000 });
    content.replaceChildren(
      h('h2', { id: 'panic-title' }, 'Fin de Pingu Panic !'),
      h('p', { class: 'panic-score' }, `${score} jeton(s) de mémoire ramassé(s).`),
      h('p', {}, best ? 'Nouveau record ! Pingu fait la fête.' : `Record à battre : ${state.data.panicBest}.`),
      h('p', { class: 'muted' }, 'Ces jetons de jeu ne comptent pas dans ta progression : le musée récompense l\'apprentissage.'),
      h('div', { class: 'modal-actions' },
        h('button', { type: 'button', class: 'button-casino', autofocus: true, onclick: () => { dialog.close(); start(); } }, 'Rejouer'),
        h('button', { type: 'button', onclick: () => { dialog.close(); onQuit(); } }, 'Retour au hub')));
    dialog.showModal();
    announce(`Fin de la partie : ${score} points.`);
  }

  return { intro, get running() { return Boolean(run); } };
}
