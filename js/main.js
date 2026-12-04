// ChronoMuseum — point d'entrée : charge le contenu, crée l'état, le guide, le moteur, et relie les scènes.
// Plan : le Grand Hall (départ, roulette) → une porte par galerie → un monde par galerie (objet clé + mini-jeu)
//        → le Pavillon Éphémère (salle cachée finale, derrière le rideau de velours).
import { loadContent } from './core/content.js';
import { MuseumState } from './core/state.js';
import { createGuide } from './guide/guide.js';
import { GameEngine } from './game/engine.js';
import { Input } from './game/input.js';
import { faceToward } from './game/kit.js';
import { buildHall, doorSpawn } from './game/hall.js';
import { buildWorld, buildPavilion, buildCasino } from './game/worlds.js';
import { createRegister } from './ui/register.js';
import { paintFrame } from './game/sprite.js';
import { RouletteWheel } from './casino/roulette.js';
import { createWorkDialog } from './casino/work-dialog.js';
import { renderAlbum } from './casino/album.js';
import { createAvatar } from './casino/avatar.js';
import { renderTimeline } from './museum/timeline.js';
import { createFreeTour } from './museum/free-tour.js';
import { createMinigames } from './museum/minigames.js';
import { createParlorGames } from './casino/parlor-games.js';
import { creatorsTerminal } from './museum/creators.js';
import { createSecretTokens } from './egg/secret-tokens.js';
import { createPinguPanic } from './egg/pingu-panic.js';
import { initSettings, reducedMotion } from './a11y/settings.js';
import { announce } from './a11y/announcer.js';
import { initSound, sound } from './ui/sound.js';
import { createDialogue } from './ui/dialogue.js';
import { irisTransition } from './ui/transition.js';
import { playDoorIntro } from './ui/door-intro.js';
import { createMusic } from './ui/music.js';
import { h, $, $$ } from './ui/dom.js';

const PORTRAIT_SHEET = 'assets/tux-spritesheet.png'; // grands portraits (planche TuxMath)
const WALK_SHEET = 'assets/tux-rpg.png'; // Tux RPG 4 directions
const TUX_PORTRAIT = 'assets/tux-portrait.png';
const CROUPIER = 'assets/tiles/croupier.png';
const npcPortrait = (n) => `assets/npc/${n.sprite}.png`;

async function boot() {
  let content;
  let portraitAtlas;
  let walkAtlas;
  try {
    [content, portraitAtlas, walkAtlas] = await Promise.all([
      loadContent(),
      fetch('assets/tux-atlas.json').then((r) => r.json()),
      fetch('assets/tux-rpg.json').then((r) => r.json()),
    ]);
  } catch (err) {
    document.body.prepend(h('p', { class: 'boot-error', role: 'alert' },
      'Le contenu du musée n\'a pas pu être chargé. Ouvre le site via un serveur web (voir README : « python -m http.server »).'));
    console.error(err);
    return;
  }

  const state = new MuseumState(content);
  // Mode test : ?unlock=true ouvre tout le musée (galeries, œuvres, jetons Tux, Pavillon Éphémère)
  const unlockMode = new URLSearchParams(location.search).get('unlock') === 'true';
  if (unlockMode) state.unlockAll();

  const settings = initSettings(state, $('#settings-dialog'));
  initSound(() => state.prefs.sound);
  // Musique d'ambiance en boucle (active par défaut, coupable depuis le HUD ou les réglages)
  const music = createMusic({ isOn: () => state.prefs.music !== false });
  const musicBtn = $('[data-music-toggle]');
  const paintMusicBtn = () => {
    const on = state.prefs.music !== false;
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', `Musique d'ambiance : ${on ? 'activée' : 'coupée'}`);
    musicBtn.title = on ? 'Couper la musique' : 'Remettre la musique';
    musicBtn.classList.toggle('is-off', !on);
  };
  musicBtn.addEventListener('click', () => {
    state.setPref('music', state.prefs.music === false);
    $('#viewport').focus();
  });
  state.addEventListener('change', (e) => {
    if (e.detail?.reason !== 'prefs') return;
    paintMusicBtn();
    music.sync();
  });
  paintMusicBtn();
  const guide = createGuide(state);
  const isReduced = () => reducedMotion(state.prefs);
  const FINAL = content.finalRoom.id;
  const SECRET = content.secretRoom?.id ?? 'casino';

  // ------------------------------------------------------------ boîte de dialogue (Croupier, PNJ, cartels)
  const dialogue = createDialogue({ box: $('[data-dialogue-box]'), isReduced });
  function say(text, { speaker = guide.name, img = CROUPIER } = {}) {
    dialogue.say(text, { speaker, img });
  }

  // ------------------------------------------------------------ moteur
  let mode = 'game';
  let busy = false; // transition de porte en cours
  let sceneId = 'hall';
  let pendingCelebration = null;
  const viewport = $('#viewport');
  const anyDialogOpen = () => Boolean(document.querySelector('dialog[open]'));
  const input = new Input({
    isActive: () => mode === 'game' && !anyDialogOpen() && !busy,
    onAction: () => {
      if (!dialogue.advance()) engine.interact();
    },
    // Espace/Entrée sur un bouton du monde resté focalisé (ancien PNJ…) : on agit sur ce qui est À CÔTÉ de Tux,
    // pas sur le bouton focalisé. Sans rien à proximité ni dialogue ouvert, le bouton garde son comportement (clavier, Tab).
    shouldOverride: (target) => $('#world').contains(target) && (dialogue.open || Boolean(engine.near)),
  });
  input.bindTouchPad($('[data-touch-pad]'));
  const engine = new GameEngine({
    viewport, world: $('#world'), atlas: walkAtlas, imageUrl: WALK_SHEET, input, prompt: $('[data-interact-prompt]'), isReduced,
  });
  const pauseCheck = () => { engine.paused = mode !== 'game' || anyDialogOpen(); };
  setInterval(pauseCheck, 100);
  engine.addEventListener('move', () => dialogue.onPlayerMove());

  const register = createRegister({ el: $('[data-register]'), content, state });

  const wheel = new RouletteWheel(content, state, guide);

  // ------------------------------------------------------------ fiches, mini-jeux, album, avatar, visite libre
  const workDialog = createWorkDialog({
    dialog: $('#work-dialog'), content, state, guide,
    onClose: () => {
      engine.release();
      afterModal();
    },
  });
  let restoredDuringGame = [];
  const minigames = createMinigames({
    dialog: $('#game-dialog'), content, state,
    onRestore: (work, result) => {
      restoredDuringGame.push(work);
      handleRestored(work, result, { quiet: true });
    },
    onClose: (room) => {
      engine.release();
      refreshScene();
      if (restoredDuringGame.length) {
        const done = state.isRoomDone(room.id);
        const last = restoredDuringGame.at(-1);
        restoredDuringGame = [];
        pendingCelebration = 'cheer';
        say(done
          ? `${room.game.done} ${state.finalUnlocked() ? guide.message('finalUnlocked') : guide.message('roomDone', { room: room.name })}`
          : `Souvenir restauré : « ${last.title} ». Approche-toi du tableau pour l'admirer.`);
        if (done) jackpot(room.name);
      }
      afterModal();
    },
  });
  // Mini-jeux des tableaux de la salle secrète : même fenêtre que les épreuves (sa fermeture relâche Tux et rafraîchit la salle)
  const parlor = createParlorGames({
    dialog: $('#game-dialog'), state, isReduced,
    onWin: () => {
      updateHud();
      pendingCelebration = 'cheer';
    },
  });
  function afterModal() {
    if (mode === 'game') refreshScene();
    if (pendingCelebration) {
      engine.playOnce(pendingCelebration, { duration: 2000 });
      pendingCelebration = null;
    }
  }
  const avatar = createAvatar({ content, state, atlas: portraitAtlas, imageUrl: PORTRAIT_SHEET, dialog: $('#avatar-dialog') });
  const freeTour = createFreeTour({ section: $('#free-tour'), content, state, guide, workDialog });
  const tokens = createSecretTokens({ state, say: (t) => say(t) });
  const panic = createPinguPanic({
    engine, state, dialog: $('#panic-dialog'), viewport, isReduced,
    loadHall: () => enterScene('hall'),
    onQuit: () => enterScene('hall'),
  });

  // ------------------------------------------------------------ portes : battants qui s'ouvrent, Tux entre, iris
  async function goThrough(btn, sceneTo, spawn, { down = false } = {}) {
    if (busy) return;
    busy = true;
    dialogue.close();
    btn.classList.add('is-opening');
    sound.door?.();
    await new Promise((r) => setTimeout(r, isReduced() ? 0 : 320));
    await engine.enterDoor(btn, { down });
    await irisTransition($('[data-iris]'), () => engine.screenCenter(), () => enterScene(sceneTo, spawn), { reduced: isReduced() });
    busy = false;
    viewport.focus({ preventScroll: true });
  }
  const exitTo = (roomId, btn) => goThrough(btn, 'hall', doorSpawn(roomId), { down: true });

  function rattle(btn) {
    sound.bump();
    btn.classList.remove('is-rattling');
    void btn.offsetWidth;
    btn.classList.add('is-rattling');
  }

  function talk(npcData, btn) {
    engine.approach(btn);
    const fig = btn.closest('.npc');
    if (fig) {
      const r = engine.find(fig);
      if (r) faceToward(fig, { x: r.x + r.w / 2, y: r.y + r.h }, engine.feet);
    }
    const done = content.roomsById[sceneId] ? state.roomProgress(sceneId).done : Object.keys(state.data.restored).length;
    const line = npcData.lines.filter((l) => l.min <= done).at(-1) ?? npcData.lines[0];
    say(state.prefs.falc ? line.falc : line.text, { speaker: `${npcData.name} · ${npcData.role}`, img: npcPortrait(npcData) });
  }

  // ------------------------------------------------------------ scènes
  const hallHandlers = {
    onDoor(roomId, btn) {
      engine.approach(btn);
      const room = content.roomsById[roomId];
      if (!state.isUnlocked(roomId)) {
        rattle(btn);
        say(`${room.name} est fermée. Lance la roulette, au centre du hall : elle décidera quelle galerie s'ouvre.`,
          { speaker: 'Gardien du musée', img: 'assets/tiles/padlock.png' });
        return;
      }
      goThrough(btn, roomId);
    },
    onCurtain(btn) {
      engine.approach(btn);
      if (!state.finalUnlocked()) {
        rattle(btn);
        say('Un lourd rideau de velours rouge. On entend des voix derrière… Il se lèvera quand les quatre galeries seront restaurées.',
          { speaker: 'Rideau de velours', img: 'assets/tiles/padlock.png' });
        return;
      }
      goThrough(btn, FINAL);
    },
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
    onSecretRoom(btn) {
      engine.approach(btn);
      goThrough(btn, SECRET);
    },
    onNpc: talk,
    onSecret(id, btn) {
      engine.approach(btn);
      tokens.collect(id);
      btn.remove();
      engine.refresh();
    },
  };

  const worldHandlers = {
    onPainting(work, btn) {
      engine.approach(btn);
      if (!state.isRestored(work.id)) {
        const room = content.roomsById[work.room];
        rattle(btn.closest('.painting'));
        say(`Souvenir fragmenté — verrouillé. Il faut d'abord reconstituer les archives : trouve l'objet clé de la galerie (${room.game.station}) et réussis son épreuve.`,
          { speaker: 'Cartel du tableau', img: 'assets/tiles/padlock.png' });
        return;
      }
      engine.hold('read');
      dialogue.close();
      workDialog.open(work);
    },
    onStation(room, btn) {
      engine.approach(btn);
      engine.hold('read');
      dialogue.close();
      minigames.open(room);
    },
    onNpc: talk,
    onPanel(room, btn) {
      engine.approach(btn);
      engine.playOnce('read', { duration: 1500 });
      const p = state.roomProgress(room.id);
      say(`${state.prefs.falc ? room.falc : room.description} Thème : ${room.theme}. Objet clé : ${room.game.subtitle}. Souvenirs restaurés : ${p.done}/${p.goal}.`,
        { speaker: `Cartel · ${room.name}`, img: 'assets/tiles/signpost.png' });
    },
    onSecret: (id, btn) => hallHandlers.onSecret(id, btn),
    onArchive: openArchive,
    onExit: exitTo,
  };

  /** Archive illustrée (Galerie des Liens, Pavillon) : image + cartel, sans compter comme œuvre. */
  function openArchive(archive, btn) {
    engine.approach(btn);
    engine.hold('read');
    dialogue.close();
    showInfo(`Archive ${archive.year} · ${archive.title}`, h('div', { class: 'work-sheet archive-sheet' },
      h('figure', { class: 'work-art-frame' },
        h('img', { class: 'work-art-img', src: archive.image, alt: archive.alt, decoding: 'async' }),
        h('figcaption', { class: 'work-art-caption' }, archive.origin)),
      h('div', { class: 'cartel' },
        h('p', { class: 'cartel-subtitle' }, archive.subtitle),
        state.prefs.falc || !archive.story?.length
          ? h('p', { class: 'cartel-body' }, state.prefs.falc ? archive.falc : archive.text)
          : h('div', { class: 'cartel-story' }, archive.story.map((p) => h('p', { class: 'cartel-body' }, p))),
        archive.note && !archive.story?.length ? h('p', { class: 'cartel-fact' }, archive.note) : null,
        h('p', { class: 'cartel-fact' }, 'Archive contextuelle : elle ne compte pas parmi les souvenirs à restaurer.'))));
  }

  // ------------------------------------------------------------ salle secrète « ??? » (Salon des Probabilités)
  const casinoHandlers = {
    onPanel(room, btn) {
      engine.approach(btn);
      engine.playOnce('read', { duration: 1500 });
      say(`${state.prefs.falc ? room.falc : room.description} Tables lues : ${state.data.secretSeen.length}/${room.exhibits.length}.`,
        { speaker: `Cartel · ${room.name}`, img: 'assets/tiles/signpost.png' });
    },
    onExhibit(ex, btn) {
      engine.approach(btn);
      engine.hold('read');
      dialogue.close();
      const first = !state.data.secretSeen.includes(ex.id);
      if (first) {
        state.data.secretSeen.push(ex.id);
        state.addTokens(1, 'secret-exhibit');
        sound.chip();
        btn.dataset.bubble = '✔';
        btn.closest('.exhibit-table')?.classList.add('is-read');
        const cartelBtn = $('#world .room-cartel');
        if (cartelBtn) cartelBtn.textContent = `${state.data.secretSeen.length}/${content.secretRoom.exhibits.length} tables lues`;
      }
      showInfo(`${ex.year} · ${ex.title}`, h('div', { class: 'cartel exhibit-sheet' },
        h('p', { class: 'cartel-meta' }, h('span', { class: `truth-badge ${ex.real ? 'is-real' : 'is-future'}` }, ex.real ? 'Fait réel' : 'Anticipation'), ` ${ex.year}`),
        h('p', { class: 'cartel-subtitle' }, ex.subtitle),
        h('p', { class: 'cartel-body' }, state.prefs.falc ? ex.falc : ex.text),
        h('p', { class: 'cartel-heritage' }, h('strong', {}, 'Le lien avec le musée : '), ex.link),
        first ? h('p', { class: 'cartel-fact' }, '+1 jeton de mémoire pour cette lecture.') : null));
      updateHud();
    },
    onParlor(game, btn) {
      engine.approach(btn);
      engine.hold('read');
      dialogue.close();
      parlor.open(game);
    },
    onArcade(btn) {
      engine.approach(btn);
      const n = state.data.pinguTokens.length;
      if (n >= 3) {
        panic.intro();
        return;
      }
      rattle(btn.closest('.prop'));
      say(`La borne clignote « INSERT COIN »… mais elle n'accepte que les jetons Tux. Tu en as ${n} sur 3 : ils sont cachés dans le musée (un dans le Grand Hall, un dans une galerie, un dans le menu).`,
        { speaker: 'Borne d\'arcade Tux Panic', img: 'assets/tiles/token-pingu.png' });
    },
    onCroupier(n, btn) {
      engine.approach(btn);
      const line = n.lines.filter((l) => l.min <= state.data.secretSeen.length).at(-1) ?? n.lines[0];
      say(state.prefs.falc ? line.falc : line.text, { speaker: `${n.name} · ${n.role}`, img: n.img });
    },
    onExit: exitTo,
  };

  const finalHandlers = {
    onTerminal(btn) {
      engine.approach(btn);
      engine.hold('read');
      showInfo('Le Terminal des Créateurs', creatorsTerminal(content, state, { onSaved: () => { updateHud(); avatar.renderHud(); } }));
    },
    onNpc: talk,
    onArchive: openArchive,
    onExit: exitTo,
  };

  function buildScene(id) {
    if (id === 'hall') return buildHall({ content, state, wheel, handlers: hallHandlers });
    if (id === FINAL) return buildPavilion({ content, state, handlers: finalHandlers });
    if (id === SECRET) return buildCasino({ content, state, handlers: casinoHandlers });
    return buildWorld({ content, state, roomId: id, handlers: worldHandlers });
  }

  function enterScene(id, spawn) {
    sceneId = id;
    const scene = buildScene(id);
    engine.face(id === 'hall' && !spawn ? 'up' : spawn ? 'down' : 'up');
    engine.loadScene(scene, spawn ?? scene.spawn);
    $('#game').dataset.scene = id === 'hall' ? 'hall' : id === FINAL ? 'final' : 'world';
    $('#game').dataset.world = id;
    announce(`${content.roomName(id)}.`);
    if (id === SECRET) {
      const n = content.secretRoom.npcs[0];
      const line = n.lines.filter((l) => l.min <= state.data.secretSeen.length).at(-1);
      say(state.prefs.falc ? line.falc : line.text, { speaker: `${n.name} · ${n.role}`, img: n.img });
    } else if (id === FINAL && !state.data.finalSeen) {
      state.data.finalSeen = true;
      state.commit('final');
      for (const f of state.checkFrames()) announce(`Nouveau cadre d'avatar débloqué : ${f.name}.`);
      say('Les coulisses du musée ! Va jusqu\'au Terminal des Créateurs, sur la scène : signe le livre d\'or et découvre les crédits.');
    } else if (id === 'hall' && spawn) {
      const status = state.spinStatus();
      if (state.finalUnlocked()) say(guide.message('finalUnlocked'));
      else if (status.ok) say('La roulette peut tourner à nouveau : approche-toi de la table, au centre du hall.');
    } else if (content.roomsById[id]) {
      const room = content.roomsById[id];
      const guideNpc = room.npcs.find((n) => !n.real) ?? room.npcs[0];
      const line = guideNpc.lines.filter((l) => l.min <= state.roomProgress(id).done).at(-1);
      say(state.prefs.falc ? line.falc : line.text, { speaker: `${guideNpc.name} · ${guideNpc.role}`, img: npcPortrait(guideNpc) });
    }
    updateHud();
    return scene;
  }

  /** Reconstruit la scène courante en gardant Tux à sa place (tableau dévoilé, porte ouverte…). */
  function refreshScene() {
    const feet = engine.feet;
    const scene = buildScene(sceneId);
    engine.loadScene(scene, feet);
    updateHud();
  }

  // ------------------------------------------------------------ souris : plus de déplacement au clic
  // On se déplace au clavier (ou à la croix tactile). Un clic dans le monde n'emmène plus Tux nulle part :
  // seul l'élément déjà à portée de Tux réagit au clic. Le clavier (Tab + Entrée) garde son comportement accessible.
  viewport.addEventListener('click', (e) => {
    if (e.detail === 0 || mode !== 'game') return; // activation au clavier : comportement natif
    const btn = e.target.closest('[data-interact]');
    if (btn && !busy && !engine.paused && engine.isNear(btn)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    viewport.focus({ preventScroll: true });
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
    const choice = guide.drawSpin();
    btn.disabled = true;
    say('Les jeux sont faits… rien ne va plus !');
    announce('La roulette tourne.');
    await wheel.spin(choice.roomId, { reduced: isReduced() });
    if (choice.kind === 'secret') {
      state.unlockSecret();
      say(`La bille tombe sur « ??? » ! Une chance sur ${Math.round(1 / content.secretRoom.chance)}… Écoute : une boiserie vient de pivoter, tout à droite du mur du fond. Une salle secrète t'attend.`);
      announce('La roulette s\'arrête sur la case mystère : une salle secrète s\'ouvre à droite du mur du fond.');
      sound.jackpot();
      engine.playOnce('cheer', { duration: 2400 });
    } else if (choice.kind === 'room') {
      state.unlockRoom(choice.roomId);
      const name = content.roomName(choice.roomId);
      say(`La bille s'arrête sur ${name} ! ${choice.explanation} Sa porte s'ouvre au fond du hall.`);
      announce(`La roulette s'arrête sur ${name}.`);
      engine.playOnce('cheer', { duration: 2000 });
    } else {
      sound.bump();
      say(`La bille s'arrête sur ${content.roomName(choice.roomId)}, déjà ouverte : rien de neuf cette fois. La case « ??? » reste à trouver… retente ta chance !`);
      announce('Case déjà ouverte : rien ne se passe.');
    }
    wheel.paint();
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
    const heading = h('h2', { id: 'work-title', tabindex: '-1' }, title);
    dialog.querySelector('[data-work-content]').replaceChildren(heading, ...nodes);
    if (!dialog.open) dialog.showModal();
    heading.focus(); // focus sur le titre (lu par les lecteurs d'écran), sans cadre jaune sur la croix
  }

  // ------------------------------------------------------------ progression
  function handleRestored(work, result, { quiet = false } = {}) {
    updateHud();
    const room = content.roomName(work.room);
    if (result.jackpot && !quiet) jackpot(room);
    for (const f of state.checkFrames()) announce(`Nouveau cadre d'avatar débloqué : ${f.name}.`);
    avatar.renderHud();
  }

  function jackpot(room) {
    const el = $('[data-jackpot]');
    el.replaceChildren(
      h('div', { class: 'jackpot-plaque' }, h('span', { class: 'jackpot-shine', 'aria-hidden': 'true' }),
        h('strong', {}, 'Galerie restaurée !'), h('span', {}, `${room} · 100 %`)));
    el.hidden = false;
    sound.jackpot();
    setTimeout(() => { el.hidden = true; }, 3000);
  }

  function updateHud() {
    $('[data-tokens]').textContent = String(state.data.tokens);
    const mem = Math.round(state.memoryRatio() * 100);
    $('[data-memory-meter]').value = mem;
    $('[data-memory-value]').textContent = `${mem} %`;
    // La progression de la galerie est affichée sur le cartel du mur et dans le registre (à droite)
    const room = content.roomsById[sceneId];
    $('[data-room-bar]').hidden = true;
    if (room) {
      const p = state.roomProgress(room.id);
      const pct = Math.round(p.ratio * 100);
      $('[data-room-name]').textContent = room.name;
      $('[data-room-meter]').value = pct;
      $('[data-room-value]').textContent = p.done >= p.goal ? `${p.done}/${p.goal} · restaurée !` : `${p.done}/${p.goal} souvenirs`;
    }
    register.render(sceneId);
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
      const tl = $('#timeline-dialog');
      tl.showModal();
      tl.scrollTop = 0;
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
      if (status.ok) say(state.data.spins === 0 ? guide.message('firstSpin') : 'La roulette peut tourner à nouveau : retourne au centre du Grand Hall !');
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
  // Croix de fermeture bien visible en haut à droite des fenêtres (tableaux, mini-jeux, album…)
  for (const dlg of $$('dialog.modal')) {
    if (dlg.id === 'intro-dialog' || dlg.id === 'confirm-dialog' || dlg.id === 'panic-dialog') continue;
    dlg.prepend(h('button', { type: 'button', class: 'modal-x', 'aria-label': 'Fermer', onclick: () => dlg.close() }, h('span', { 'aria-hidden': 'true' }, '✕')));
  }
  // À la fermeture d'une fenêtre, le focus revient au jeu (et non au dernier bouton du monde cliqué)
  for (const dlg of $$('dialog')) {
    dlg.addEventListener('close', () => setTimeout(() => {
      if (mode === 'game' && !anyDialogOpen()) viewport.focus({ preventScroll: true });
    }, 0));
  }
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

  // Temps passé par galerie : alimente le profil du visiteur pour le Croupier-guide
  setInterval(() => {
    if (mode === 'game' && !anyDialogOpen() && document.visibilityState === 'visible' && content.roomsById[sceneId]) {
      state.addTime('roomTime', sceneId, 1000);
    }
  }, 1000);

  // ------------------------------------------------------------ intro
  const intro = $('#intro-dialog');
  paintFrame(intro.querySelector('[data-sprite]'), portraitAtlas, PORTRAIT_SHEET, 'portrait', 0, 0.8);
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
  state.addEventListener('change', () => { if (mode === 'game') register.render(sceneId); });
  enterScene('hall');
  if (unlockMode) say('Mode test : tout le musée est débloqué (galeries, souvenirs, jetons Tux, Pavillon Éphémère). « Recommencer la visite », dans le menu ☰, remet tout à zéro.');
  else say(state.data.unlocked.length ? welcomeBack() : `${guide.message('intro')} ${guide.message('firstSpin')}`);
  state.addEventListener('change', () => avatar.renderHud());
  // À chaque lancement : les portes du musée s'ouvrent, puis (première visite) la présentation de Tux
  playDoorIntro({ reduced: isReduced() }).then(() => {
    if (!state.data.introSeen) intro.showModal();
    else viewport.focus();
  });

  function welcomeBack() {
    if (state.finalUnlocked()) return guide.message('finalUnlocked');
    const status = state.spinStatus();
    return status.ok ? 'Bon retour ! La roulette t\'attend au centre du Grand Hall.' : guide.message(status.reason, { room: content.roomName(status.room), left: status.left });
  }
}

boot();
