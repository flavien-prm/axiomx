// ChronoMuseum — point d'entrée : charge le contenu, crée l'état, le guide, le moteur, et relie les scènes.
import { loadContent } from './core/content.js';
import { MuseumState } from './core/state.js';
import { createGuide } from './guide/guide.js';
import { GameEngine } from './game/engine.js';
import { Input } from './game/input.js';
import { buildVillage, TILE } from './game/village.js';
import { buildRoom } from './game/rooms.js';
import { paintFrame } from './game/sprite.js';
import { RouletteWheel } from './casino/roulette.js';
import { buildHub } from './casino/hub.js';
import { createWorkDialog } from './casino/work-dialog.js';
import { renderAlbum } from './casino/album.js';
import { createAvatar } from './casino/avatar.js';
import { renderTimeline } from './museum/timeline.js';
import { createFreeTour } from './museum/free-tour.js';
import { buildFinalRoom, achievementForm, recap } from './museum/final-room.js';
import { createSecretTokens } from './egg/secret-tokens.js';
import { createPinguPanic } from './egg/pingu-panic.js';
import { initSettings, reducedMotion } from './a11y/settings.js';
import { announce } from './a11y/announcer.js';
import { initSound, sound } from './ui/sound.js';
import { createDialogue } from './ui/dialogue.js';
import { irisTransition } from './ui/transition.js';
import { createMinimap } from './ui/minimap.js';
import { h, $, $$ } from './ui/dom.js';

const SHEET = 'assets/tux-spritesheet.png';
const TUX_PORTRAIT = 'assets/tux-portrait.png';
const CROUPIER = 'assets/tiles/croupier.png';

async function boot() {
  let content;
  let atlas;
  try {
    [content, atlas] = await Promise.all([loadContent(), fetch('assets/tux-atlas.json').then((r) => r.json())]);
  } catch (err) {
    $('#main').prepend(h('p', { class: 'boot-error', role: 'alert' },
      'Le contenu du musée n\'a pas pu être chargé. Ouvre le site via un serveur web (voir README : « python -m http.server »).'));
    console.error(err);
    return;
  }

  const state = new MuseumState(content);
  // Mode test : ?unlock=true ouvre tout le musée (salles, œuvres, jetons Tux, salle 2046)
  const unlockMode = new URLSearchParams(location.search).get('unlock') === 'true';
  if (unlockMode) state.unlockAll();

  const settings = initSettings(state, $('#settings-dialog'));
  initSound(() => state.prefs.sound);
  const guide = createGuide(state);
  const isReduced = () => reducedMotion(state.prefs);

  // ------------------------------------------------------------ boîte de dialogue (Croupier, PNJ, panneaux)
  const dialogue = createDialogue({ box: $('[data-dialogue-box]'), isReduced });
  function say(text, { speaker = guide.name, img = CROUPIER } = {}) {
    dialogue.say(text, { speaker, img });
  }

  // ------------------------------------------------------------ moteur
  let mode = 'game';
  let busy = false; // transition de porte en cours
  let sceneId = 'village';
  let pendingCelebration = null;
  const viewport = $('#viewport');
  const anyDialogOpen = () => Boolean(document.querySelector('dialog[open]'));
  const input = new Input({
    isActive: () => mode === 'game' && !anyDialogOpen() && !busy,
    onAction: () => {
      if (!dialogue.advance()) engine.interact();
    },
  });
  input.bindTouchPad($('[data-touch-pad]'));
  const engine = new GameEngine({
    viewport, world: $('#world'), atlas, imageUrl: SHEET, input, prompt: $('[data-interact-prompt]'), isReduced,
  });
  const pauseCheck = () => { engine.paused = mode !== 'game' || anyDialogOpen(); };
  setInterval(pauseCheck, 100);
  engine.addEventListener('move', () => dialogue.onPlayerMove());

  const minimap = createMinimap({ el: $('[data-minimap]'), content, state });
  engine.addEventListener('tick', () => {
    if (sceneId === 'village') minimap.moveDot(engine.feet.x, engine.feet.y, TILE);
  });

  const wheel = new RouletteWheel(content, state);

  // ------------------------------------------------------------ fiches, album, avatar, visite libre
  const workDialog = createWorkDialog({
    dialog: $('#work-dialog'), content, state, guide,
    onRestored: handleRestored,
    onClose: () => {
      engine.release();
      if (mode === 'game') refreshScene();
      if (pendingCelebration) {
        engine.playOnce(pendingCelebration, { duration: 2200 });
        pendingCelebration = null;
      }
    },
  });
  const avatar = createAvatar({ content, state, atlas, imageUrl: SHEET, dialog: $('#avatar-dialog') });
  const freeTour = createFreeTour({ section: $('#free-tour'), content, state, guide, workDialog });
  const tokens = createSecretTokens({ state, say: (t) => say(t) });
  const panic = createPinguPanic({
    engine, state, atlas, imageUrl: SHEET, dialog: $('#panic-dialog'), viewport, isReduced,
    loadVillage: () => enterScene('village'),
    onQuit: () => enterScene('hub'),
  });

  // ------------------------------------------------------------ portes : battants qui s'ouvrent, Tux entre, iris
  async function goThrough(btn, sceneTo, spawn, { down = false } = {}) {
    if (busy) return;
    busy = true;
    dialogue.close();
    btn.classList.add('is-opening');
    sound.door?.();
    await new Promise((r) => setTimeout(r, isReduced() ? 0 : 280));
    await engine.enterDoor(btn, { down });
    await irisTransition($('[data-iris]'), () => engine.screenCenter(), () => enterScene(sceneTo, spawn), { reduced: isReduced() });
    busy = false;
    viewport.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------ scènes
  const villageHandlers = {
    onDoor(roomId, btn) {
      engine.approach(btn);
      if (!state.isUnlocked(roomId)) {
        sound.bump();
        btn.classList.remove('is-rattling');
        void btn.offsetWidth;
        btn.classList.add('is-rattling');
        say(roomId === '2046'
          ? 'La pyramide 2046 est encore grise et fermée : termine toutes les salles pour l\'illuminer.'
          : 'Porte verrouillée. Va au Casino du Futur, la rotonde au centre de la cour : la roulette décidera quelle salle ouvrir.',
        { speaker: 'Gardien du musée', img: 'assets/tiles/padlock.png' });
        return;
      }
      if (roomId === 'ephemere') {
        state.data.ephemeralVisits += 1;
        state.commit('visit');
      }
      goThrough(btn, roomId);
    },
    onSign(sign, btn) {
      engine.approach(btn);
      engine.playOnce('read', { duration: 1800 });
      say(sign.text, { speaker: sign.title, img: 'assets/tiles/signpost.png' });
    },
    onSecret(id, btn) {
      tokens.collect(id);
      btn.remove();
      engine.refresh();
    },
  };

  const exitTo = (roomId, btn) => goThrough(btn, 'village', doorSpawn(roomId), { down: true });

  const roomHandlers = {
    onWork(work, btn) {
      engine.approach(btn);
      engine.hold('read');
      dialogue.close();
      workDialog.open(work);
    },
    onNpc(npc, btn) {
      engine.approach(btn);
      const room = content.roomsById[sceneId];
      const img = `assets/tiles/${npc.sprite}.png`;
      const fetchWork = content.worksByRoom[room.id].find((w) => w.puzzle.type === 'fetch' && w.puzzle.npc === npc.id && !state.isRestored(w.id));
      if (fetchWork && state.hasItem(fetchWork.puzzle.item)) {
        state.removeItem(fetchWork.puzzle.item);
        say(`Ma ${fetchWork.puzzle.item} ! Tu l'as retrouvée ! Le souvenir « ${fetchWork.title} » revient…`, { speaker: npc.name, img });
        const result = state.restore(fetchWork, { firstTry: true });
        workDialog.reveal(fetchWork);
        handleRestored(fetchWork, result);
        return;
      }
      const done = state.roomProgress(room.id).done;
      const line = npc.lines.filter((l) => l.min <= done).at(-1);
      say(state.prefs.falc ? line.falc : line.text, { speaker: npc.name, img });
    },
    onPanel(room, btn) {
      engine.approach(btn);
      engine.playOnce('read', { duration: 1800 });
      say(`${state.prefs.falc ? room.falc : room.description} Thème : ${room.theme}.`, { speaker: `Cartel · ${room.name}`, img: 'assets/tiles/signpost.png' });
    },
    onFetch(item, btn) {
      engine.approach(btn);
      state.addItem(item);
      btn.closest('ul').remove();
      engine.refresh();
      say('Tu as ramassé la chaussette perdue ! Rapporte-la à Gaston, l\'inventeur.', { speaker: 'Tux', img: TUX_PORTRAIT });
      announce('Objet ramassé : la chaussette perdue.');
    },
    onLever(id, btn) {
      engine.approach(btn);
      if (state.data.switches[id]) {
        say('Le levier est déjà baissé : la réserve est ouverte.');
        return;
      }
      state.setSwitch(id);
      sound.chip();
      refreshScene();
      say('Clac ! Le levier ouvre la porte de la réserve.');
    },
    onCode(code, form) {
      engine.approach(form);
      if (code === '1928') {
        state.setSwitch('hasards-closet');
        sound.chip();
        refreshScene();
        say('Le code est bon : 1928, l\'année de la pénicilline ! Le placard s\'ouvre…');
      } else {
        sound.wrong();
        say('Code incorrect. Indice : une moisissure, une boîte oubliée, un médecin écossais…');
        form.code.select();
      }
    },
    onSecret: (id, btn) => villageHandlers.onSecret(id, btn),
    onCat(btn) {
      engine.approach(btn);
      say('Miaou… Le chat fixe le placard à code. Sur son collier est gravé : « 19_8 ».', { speaker: 'Le chat de la galerie', img: 'assets/tiles/cat.png' });
    },
    onExit: exitTo,
  };

  const hubHandlers = {
    onSpin: spin,
    onCroupier(btn) {
      engine.approach(btn);
      croupierChallenge();
    },
    onAlbum(btn) {
      engine.approach(btn);
      openAlbum();
    },
    onAvatar(btn) {
      engine.approach(btn);
      avatar.open();
    },
    onSecretDoor(btn) {
      engine.approach(btn);
      panic.intro();
    },
    onExit: exitTo,
  };

  const finalHandlers = {
    onPingu2046(btn) {
      engine.approach(btn);
      engine.playOnce('trumpet', { duration: 2400 });
      say(`« ${content.finalRoom.message} »`, { speaker: 'Tux de 2046', img: TUX_PORTRAIT });
    },
    onAchievement(btn) {
      engine.approach(btn);
      showInfo('Ta réussite pour 2046', achievementForm(state, () => { updateHud(); }));
    },
    onRecap(btn) {
      engine.approach(btn);
      showInfo('Récapitulatif de ta visite', recap(content, state), h('button', { type: 'button', onclick: openAlbum }, 'Ouvrir l\'album'));
    },
    onExit: exitTo,
  };

  function doorSpawn(roomId) {
    const house = content.village.houses.find((x) => x.room === roomId);
    return { x: (house.x + house.door.x + house.door.w / 2) * TILE, y: (house.y + house.h + 0.6) * TILE };
  }

  function buildScene(id) {
    if (id === 'village') return buildVillage({ content, state, ...villageHandlers });
    if (id === 'hub') return buildHub({ content, state, wheel, handlers: hubHandlers });
    if (id === '2046') return buildFinalRoom({ content, state, atlas, imageUrl: SHEET, handlers: finalHandlers });
    return buildRoom({ content, state, roomId: id, handlers: roomHandlers });
  }

  function enterScene(id, spawn) {
    sceneId = id;
    const scene = buildScene(id);
    engine.loadScene(scene, spawn ?? scene.spawn);
    $('#game').dataset.scene = id === 'village' ? 'village' : id === 'hub' ? 'hub' : id === '2046' ? 'final' : 'room';
    const name = id === 'village' ? 'La cour du musée' : content.roomName(id);
    announce(`${name}.`);
    if (id === '2046' && !state.data.finalSeen) {
      state.data.finalSeen = true;
      state.commit('final');
      say('La salle grise se remplit de toutes les œuvres que tu as restaurées… Va parler au Tux de 2046.');
    } else if (id === 'hub') {
      const status = state.spinStatus();
      say(status.ok ? 'Bienvenue au Casino du Futur. Approche de la table et lance la roulette !' : guide.message(status.reason, { room: content.roomName(status.room), left: status.left }));
    } else if (content.roomsById[id]) {
      const npc = content.roomsById[id].npcs[0];
      const line = npc.lines.filter((l) => l.min <= state.roomProgress(id).done).at(-1);
      say(state.prefs.falc ? line.falc : line.text, { speaker: npc.name, img: `assets/tiles/${npc.sprite}.png` });
    }
    updateHud();
    return scene;
  }

  /** Reconstruit la scène courante en gardant Tux à sa place (carte retournée, porte ouverte…). */
  function refreshScene() {
    const feet = engine.feet;
    const scene = buildScene(sceneId);
    engine.loadScene(scene, feet);
    updateHud();
  }

  // ------------------------------------------------------------ clic / tap : Tux s'y rend tout seul
  viewport.addEventListener('click', (e) => {
    if (e.detail === 0 || mode !== 'game' || busy || engine.paused) return; // clavier : comportement natif
    if (e.target.closest('input, select, textarea, label, form')) return;
    // Clic sur un bouton du monde, ou sur un objet solide qui en contient un (la maison → sa porte)
    const btn = e.target.closest('[data-interact]') ?? e.target.closest('[data-solid]')?.querySelector('[data-interact]');
    if (btn && (btn.disabled || engine.isNear(btn))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (btn) {
      if (!engine.walkTo(btn, () => btn.click())) btn.click(); // pas de chemin : on garde l'ancien comportement
    } else {
      engine.walkTo(engine.toWorld(e.clientX, e.clientY));
    }
  }, true);

  // ------------------------------------------------------------ roulette
  async function spin(btn) {
    engine.approach(btn);
    if (wheel.spinning) return;
    const status = state.spinStatus();
    if (!status.ok) {
      sound.bump();
      say(guide.message(status.reason, { room: content.roomName(status.room), left: status.left }));
      return;
    }
    const choice = guide.chooseNextRoom();
    btn.disabled = true;
    say('Les jeux sont faits… rien ne va plus !');
    announce('La roulette tourne.');
    await wheel.spin(choice.roomId, { reduced: isReduced() });
    state.unlockRoom(choice.roomId);
    wheel.paint();
    const name = content.roomName(choice.roomId);
    say(`La bille s'arrête sur ${name} ! ${choice.explanation} Sa porte est maintenant ouverte dans la cour.`);
    announce(`La roulette s'arrête sur ${name}.`);
    engine.playOnce('trumpet', { duration: 2200 });
    refreshScene();
  }

  // ------------------------------------------------------------ « Vrai ou bluff ? » au comptoir du Croupier
  function croupierChallenge() {
    const status = state.spinStatus();
    const advice = status.ok
      ? 'La roulette est prête : tente ta chance à la table !'
      : guide.message(status.reason, { room: content.roomName(status.room), left: status.left });
    const candidates = content.works.filter((w) => state.isRestored(w.id) && !state.data.bluffWon.includes(w.id));
    if (!candidates.length) {
      say(`${advice} Reviens avec des souvenirs restaurés : je te défierai à « Vrai ou bluff ? ».`);
      return;
    }
    say(advice);
    const work = candidates[Math.floor(Math.random() * candidates.length)];
    const b = guide.makeBluff(work);
    const result = h('p', { class: 'bluff-verdict', role: 'status' });
    const answer = (saidTrue, box) => {
      const v = b.verdict(saidTrue);
      state.data.profile[v.right ? 'bluffCaught' : 'bluffFooled'] += 1;
      box.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      if (v.right) {
        state.data.bluffWon.push(work.id);
        state.addTokens(content.rewards.tokens.bluffBonus, 'bluff');
        sound.chip();
      } else state.commit('bluff');
      result.textContent = `${v.text}${v.right ? ' +1 jeton de mémoire.' : ''}`;
      updateHud();
    };
    const box = h('div', { class: 'bluff' },
      h('p', { class: 'bluff-intro' }, b.intro),
      h('blockquote', { class: 'bluff-statement' }, b.statement),
      h('div', { class: 'bluff-actions' },
        h('button', { type: 'button', class: 'button-casino', onclick: () => answer(true, box) }, 'C\'est vrai'),
        h('button', { type: 'button', class: 'button-bluff', onclick: () => answer(false, box) }, 'C\'est du bluff !')),
      result);
    showInfo('Vrai ou bluff ?', box);
  }

  function showInfo(title, ...nodes) {
    const dialog = $('#work-dialog');
    dialog.classList.remove('is-item-get');
    dialog.querySelector('[data-work-content]').replaceChildren(h('h2', { id: 'work-title' }, title), ...nodes);
    if (!dialog.open) dialog.showModal();
  }

  // ------------------------------------------------------------ progression
  function handleRestored(work, result) {
    updateHud();
    const room = content.roomName(work.room);
    const parts = [`+${result.gained} jetons de mémoire.`];
    pendingCelebration = 'trumpet';
    if (result.roomDone) parts.push(guide.message('roomDone', { room }));
    if (result.jackpot) {
      parts.push(guide.message('jackpot', { room }));
      pendingCelebration = 'accordion';
      jackpot(room);
    }
    if (result.roomDone && state.finalUnlocked()) parts.push(guide.message('finalUnlocked'));
    say(parts.join(' '));
    for (const f of state.checkFrames()) announce(`Nouveau cadre d'avatar débloqué : ${f.name}.`);
    avatar.renderHud();
  }

  function jackpot(room) {
    const el = $('[data-jackpot]');
    el.replaceChildren(
      h('div', { class: 'jackpot-plaque' }, h('strong', {}, 'Jackpot de salle !'), h('span', {}, `${room} · 100 %`),
        h('div', { class: 'jackpot-reels', 'aria-hidden': 'true' }, ...['🏛️', '🏛️', '🏛️'].map((s, i) => h('span', { style: { '--i': i } }, s)))),
      ...Array.from({ length: 16 }, (_, i) => h('span', { class: 'jackpot-chip', style: { '--i': i } })));
    el.hidden = false;
    sound.jackpot();
    setTimeout(() => { el.hidden = true; }, 3000);
  }

  function updateHud() {
    $('[data-tokens]').textContent = String(state.data.tokens);
    const mem = Math.round(state.memoryRatio() * 100);
    $('[data-memory-meter]').value = mem;
    $('[data-memory-value]').textContent = `${mem} %`;
    const bar = $('[data-room-bar]');
    const room = content.roomsById[sceneId];
    bar.hidden = !room;
    if (room) {
      const p = state.roomProgress(room.id);
      const pct = Math.round(p.ratio * 100);
      $('[data-room-name]').textContent = `${room.name} · ${Math.min(p.done, p.goal)}/${p.goal}`;
      $('[data-room-meter]').value = pct;
      $('[data-room-value]').textContent = p.ratio >= 0.8 ? `${pct} % · terminée !` : `${pct} % · encore ${p.left} pour 80 %`;
    }
    minimap.render(sceneId);
  }

  // ------------------------------------------------------------ modes, menus, dialogues
  function setMode(next) {
    mode = next;
    const free = mode === 'free';
    $('#game').hidden = free;
    $('#free-tour').hidden = !free;
    for (const btn of $$('[data-action="toggle-mode"]')) btn.setAttribute('aria-pressed', String(free));
    $('[data-mode-label]').textContent = free ? 'Revenir au jeu avec Tux' : 'Visite libre (sans jeu)';
    if (free) {
      dialogue.close();
      freeTour.open();
      $('#free-tour').focus();
    } else {
      refreshScene();
      viewport.focus();
    }
  }

  function openAlbum() {
    const dialog = $('#album-dialog');
    $('[data-album]').replaceChildren(renderAlbum(content, state, {
      onOpenWork: (w) => {
        dialog.close();
        workDialog.open(w);
      },
    }));
    dialog.showModal();
  }

  const menu = $('#menu-dialog');
  const actions = {
    menu: () => menu.showModal(),
    'toggle-mode': () => setMode(mode === 'game' ? 'free' : 'game'),
    'free-tour': () => setMode('free'),
    album: openAlbum,
    timeline() {
      $('[data-timeline]').replaceChildren(renderTimeline(content, state));
      $('#timeline-dialog').showModal();
    },
    settings() {
      settings.sync();
      $('#settings-dialog').showModal();
    },
    help: () => $('#help-dialog').showModal(),
    reset: () => $('#confirm-dialog').showModal(),
    avatar: () => avatar.open(),
    advice() {
      const status = state.spinStatus();
      if (status.ok) say(state.data.spins === 0 ? guide.message('firstSpin') : 'La roulette peut tourner à nouveau : retourne au Casino du Futur !');
      else say(`${guide.message(status.reason, { room: content.roomName(status.room), left: status.left })} ${guide.idleTip(state.data.spins + Object.keys(state.data.restored).length)}`);
    },
    surprise: () => freeTour.surprise(),
  };
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const fn = actions[target.dataset.action];
    if (!fn) return;
    e.preventDefault();
    if (menu.open && menu.contains(target)) menu.close(); // une option du menu referme le tiroir
    fn();
  });
  for (const btn of $$('dialog [data-close]')) btn.addEventListener('click', () => btn.closest('dialog').close());
  menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); }); // clic sur le voile
  $('#confirm-dialog').addEventListener('close', (e) => {
    if (e.target.returnValue === 'confirm') {
      state.reset();
      location.href = location.pathname; // sans ?unlock=true
    }
  });
  addEventListener('keydown', (e) => {
    if (anyDialogOpen() || e.ctrlKey || e.metaKey || e.altKey || mode !== 'game') return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      menu.showModal();
    } else if (e.key === 'Escape' && dialogue.open) dialogue.close();
  });

  // Temps passé par salle : alimente le profil du visiteur pour le Croupier-guide
  setInterval(() => {
    if (mode === 'game' && !anyDialogOpen() && document.visibilityState === 'visible' && sceneId !== 'village') {
      state.addTime('roomTime', sceneId, 1000);
    }
  }, 1000);

  // Poussière en suspension dans les faisceaux des verrières (décor, coupé si animations réduites)
  $('.ambient').append(...Array.from({ length: 18 }, (_, i) => h('span', {
    class: 'mote', style: { '--i': i, '--x': `${(i * 37) % 100}%`, '--d': `${8 + (i % 5) * 2}s` },
  })));

  // ------------------------------------------------------------ intro
  const intro = $('#intro-dialog');
  paintFrame(intro.querySelector('[data-sprite]'), atlas, SHEET, 'portrait', 0, 0.8);
  intro.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-intro]')?.dataset.intro;
    if (!choice) return;
    state.data.introSeen = true;
    state.commit('intro');
    intro.close();
    if (choice === 'free') setMode('free');
    else viewport.focus();
  });

  avatar.renderHud();
  enterScene('village');
  if (unlockMode) say('Mode test : tout le musée est débloqué (salles, œuvres, jetons Tux, salle 2046). « Recommencer la visite », dans le menu, remet tout à zéro.');
  else say(state.data.unlocked.length ? welcomeBack() : `${guide.message('intro')} ${guide.message('firstSpin')}`);
  state.addEventListener('change', () => avatar.renderHud());
  if (!state.data.introSeen) intro.showModal();

  function welcomeBack() {
    if (state.finalUnlocked()) return guide.message('finalUnlocked');
    const status = state.spinStatus();
    return status.ok ? 'Bon retour ! La roulette t\'attend au Casino du Futur.' : guide.message(status.reason, { room: content.roomName(status.room), left: status.left });
  }
}

boot();
