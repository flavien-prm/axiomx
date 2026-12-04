// Salle secrète « ??? » (Salon des Probabilités) : les quatre tableaux du mur du fond cachent chacun un mini-jeu.
//   memory    · Portrait du baron  : retrouver les 6 paires de cartes
//   bille     · La roue du Salon   : arrêter la bille sur la case dorée (3 fois)
//   somme     · Les dés            : parier sur la somme de deux dés qui sort le plus souvent
//   bonneteau · L'as de pique      : suivre l'as pendant que les cartes se mélangent (3 manches)
// Tout se joue à la souris, au tactile ou au clavier (vrais boutons), avec annonces pour lecteur d'écran.
// Première victoire à chaque tableau : +3 jetons de mémoire. Les tables du milieu de la salle ne changent pas.
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';
import { announce } from '../a11y/announcer.js';

export const PARLOR_GAMES = [
  {
    id: 'memory', art: 1, title: 'Le Memory du baron', kicker: 'Portrait du baron, 1863',
    intro: 'Le baron n\'oubliait jamais une carte. Retourne-les deux par deux et retrouve les 6 paires.',
  },
  {
    id: 'bille', art: 2, title: 'Arrête la bille', kicker: 'La roue du Salon',
    intro: 'La bille fait le tour de la roue. Appuie sur « Stop ! » (ou Espace) quand elle passe sur la case dorée. Réussis 3 arrêts.',
  },
  {
    id: 'somme', art: 3, title: 'La somme reine', kicker: 'Les dés de Cardan',
    intro: 'On lance deux dés 600 fois. Quelle somme sortira le plus souvent ? Parie, puis regarde les lancers.',
  },
  {
    id: 'bonneteau', art: 4, title: 'Le jeu des trois cartes', kicker: 'L\'as de pique',
    intro: 'Suis l\'as de pique des yeux pendant que les cartes se mélangent, puis désigne-le. Gagne 3 manches.',
  },
];

const REWARD = 3;
// Typographie française : espace insécable avant ? ! : ; » et après « (jamais de « ? » seul en début de ligne)
const nb = (text) => text.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ');
const rand = (n) => Math.floor(Math.random() * n);
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createParlorGames({ dialog, state, isReduced, onWin }) {
  const body = dialog.querySelector('[data-game-content]');
  let cleanup = null;
  dialog.addEventListener('close', () => {
    cleanup?.();
    cleanup = null;
  });

  function open(game) {
    cleanup?.();
    const won = () => state.data.parlorWins.includes(game.id);
    const status = h('p', { class: 'game-status', role: 'status' });
    const counter = h('p', { class: 'game-counter' });
    const paintCounter = () => counter.replaceChildren(
      h('strong', {}, won() ? '✔' : `+${REWARD}`), won() ? ' tableau déjà gagné' : ' jetons à gagner');
    const stage = h('div', { class: `game-stage parlor parlor--${game.id}` });
    const replay = h('button', { type: 'button', class: 'button-casino', onclick: () => open(game) }, 'Rejouer');
    const done = h('div', { class: 'game-done modal-actions', hidden: true },
      replay, h('button', { type: 'button', onclick: () => dialog.close() }, 'Revenir au Salon'));
    const timers = new Set();
    const ctx = {
      dialog, stage, reduced: isReduced(),
      say(text) {
        status.textContent = nb(text);
      },
      later(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          fn();
        }, ms);
        timers.add(id);
        return id;
      },
      win(text) {
        const first = !won();
        if (first) {
          state.data.parlorWins.push(game.id);
          state.addTokens(REWARD, 'parlor-game'); // enregistre aussi la victoire
          onWin?.(game);
        }
        sound.jackpot();
        const msg = `${text}${first ? ` +${REWARD} jetons de mémoire !` : ''}`;
        ctx.say(msg);
        announce(msg);
        paintCounter();
        done.hidden = false;
        replay.focus();
      },
    };
    const heading = h('h2', { id: 'game-title', tabindex: '-1' }, game.title);
    body.replaceChildren(
      h('header', { class: 'game-head' },
        h('p', { class: 'game-kicker' }, game.kicker),
        heading,
        h('p', { class: 'game-intro' }, nb(game.intro)),
        counter),
      stage, status, done);
    paintCounter();
    const stop = GAMES[game.id](ctx);
    cleanup = () => {
      timers.forEach(clearTimeout);
      timers.clear();
      stop?.();
    };
    if (!dialog.open) dialog.showModal();
    heading.focus(); // focus sur le titre : pas de cadre jaune sur un bouton à l'ouverture
  }

  return { open };
}

const GAMES = {
  // ---------------------------------------------------------------- 1. Memory (6 paires)
  memory(ctx) {
    const SYMBOLS = [['♠', 'pique'], ['♥', 'cœur'], ['♦', 'carreau'], ['♣', 'trèfle'], ['★', 'étoile'], ['☾', 'lune']];
    const deck = shuffled([...SYMBOLS, ...SYMBOLS]);
    const grid = h('div', { class: 'memory-grid' });
    let up = [];
    let found = 0;
    let tries = 0;
    let lock = false;
    const hide = (card) => {
      card.el.classList.remove('is-up');
      card.el.setAttribute('aria-label', `Carte ${card.i + 1}, face cachée`);
    };
    const cards = deck.map(([glyph, name], i) => {
      const card = { glyph, name, i, el: null };
      card.el = h('button', {
        type: 'button', class: `memory-card${glyph === '♥' || glyph === '♦' ? ' is-red' : ''}`,
        'aria-label': `Carte ${i + 1}, face cachée`, onclick: () => flip(card),
      }, h('span', { class: 'memory-face', 'aria-hidden': 'true' }, glyph));
      return card;
    });
    function flip(card) {
      if (lock || card.el.classList.contains('is-up')) return;
      card.el.classList.add('is-up');
      card.el.setAttribute('aria-label', `Carte ${card.i + 1} : ${card.name}`);
      sound.flip();
      up.push(card);
      if (up.length < 2) return;
      tries += 1;
      const [a, b] = up;
      up = [];
      if (a.glyph === b.glyph) {
        found += 1;
        for (const c of [a, b]) {
          c.el.classList.add('is-found');
          c.el.setAttribute('aria-disabled', 'true');
        }
        sound.chip();
        if (found === SYMBOLS.length) ctx.win(`Les 6 paires en ${tries} essais : le baron s'incline.`);
        else ctx.say(`Paire de ${a.name} ! ${found}/6`);
        return;
      }
      lock = true;
      sound.wrong();
      ctx.say(`${a.name} et ${b.name} : pas la même carte… retiens-les !`);
      ctx.later(() => {
        hide(a);
        hide(b);
        lock = false;
      }, ctx.reduced ? 1400 : 950);
    }
    grid.append(...cards.map((c) => c.el));
    ctx.stage.append(grid);
    ctx.say('Retourne deux cartes.');
  },

  // ---------------------------------------------------------------- 2. Arrête la bille
  bille(ctx) {
    const N = 16;
    const SPEED = ctx.reduced ? [260, 220, 190] : [150, 115, 90]; // ms par case, plus vite à chaque réussite
    const ring = h('div', { class: 'bille-ring', 'aria-hidden': 'true' });
    const slots = Array.from({ length: N }, (_, i) => h('span', { class: 'bille-slot', style: { '--a': `${(i * 360) / N}deg` } }));
    ring.append(...slots, h('span', { class: 'bille-hub' }));
    const score = h('p', { class: 'bille-score' });
    const stopBtn = h('button', { type: 'button', class: 'button-casino bille-stop', onclick: () => stop() }, 'Stop !');
    let pos = 0;
    let target = 0;
    let hits = 0;
    let timer = 0;
    let running = false;
    const paintScore = () => {
      score.textContent = `Arrêts réussis : ${hits}/3`;
    };
    function newTarget() {
      slots[target].classList.remove('is-target');
      target = (pos + 5 + rand(N - 7)) % N; // toujours au moins 5 cases devant la bille
      slots[target].classList.add('is-target');
    }
    function step() {
      slots[pos].classList.remove('is-ball');
      pos = (pos + 1) % N;
      slots[pos].classList.add('is-ball');
    }
    function run() {
      clearInterval(timer);
      timer = setInterval(step, SPEED[hits]);
      running = true;
    }
    function stop() {
      if (!running || hits >= 3) return;
      clearInterval(timer);
      running = false;
      const at = pos;
      if (at === target) {
        hits += 1;
        paintScore();
        slots[at].classList.add('is-hit');
        sound.chip();
        if (hits >= 3) {
          ctx.win('Trois arrêts parfaits : la roue n\'a plus de secret pour toi.');
          return;
        }
        ctx.say(`En plein dans la case dorée ! ${hits}/3 — la roue accélère…`);
        ctx.later(() => {
          slots[at].classList.remove('is-hit');
          newTarget();
          run();
        }, 900);
        return;
      }
      const gap = Math.min((at - target + N) % N, (target - at + N) % N);
      sound.wrong();
      slots[at].classList.add('is-miss');
      ctx.say(`Raté de ${gap} case${gap > 1 ? 's' : ''}… La bille repart.`);
      ctx.later(() => {
        slots[at].classList.remove('is-miss');
        run();
      }, 800);
    }
    // Espace arrête la bille même quand le focus n'est pas sur le bouton
    const onKey = (e) => {
      if (e.key !== ' ' || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      stop();
    };
    ctx.dialog.addEventListener('keydown', onKey);
    slots[pos].classList.add('is-ball');
    newTarget();
    paintScore();
    ctx.stage.append(ring, h('div', { class: 'parlor-actions' }, stopBtn, score));
    ctx.say('La bille tourne : vise la case dorée !');
    run();
    return () => {
      clearInterval(timer);
      ctx.dialog.removeEventListener('keydown', onKey);
    };
  },

  // ---------------------------------------------------------------- 3. La somme reine (deux dés)
  somme(ctx) {
    const TOTAL = 600;
    const FACES = '⚀⚁⚂⚃⚄⚅';
    const SUMS = Array.from({ length: 11 }, (_, i) => i + 2);
    const dice = h('p', { class: 'somme-dice', 'aria-hidden': 'true' }, '⚂ ⚃');
    const chart = h('div', { class: 'somme-chart', 'aria-hidden': 'true' });
    const cols = {};
    for (const s of SUMS) {
      const count = h('span', { class: 'somme-count' }, '0');
      const bar = h('span', { class: 'somme-bar' });
      const col = h('div', { class: 'somme-col' }, count, h('span', { class: 'somme-track' }, bar), h('span', { class: 'somme-label' }, String(s)));
      cols[s] = { col, bar, count };
      chart.append(col);
    }
    const bets = h('div', { class: 'somme-bets', role: 'group', 'aria-label': 'Ton pari : la somme qui sortira le plus souvent' },
      SUMS.map((s) => h('button', { type: 'button', class: 'somme-bet', 'aria-label': `Parier sur ${s}`, onclick: () => bet(s) }, String(s))));
    let busy = false;
    function bet(choice) {
      if (busy) return;
      busy = true;
      bets.setAttribute('aria-disabled', 'true');
      for (const b of bets.children) b.classList.toggle('is-picked', b.textContent === String(choice));
      const counts = Object.fromEntries(SUMS.map((s) => [s, 0]));
      for (const s of SUMS) cols[s].col.classList.remove('is-bet', 'is-king');
      cols[choice].col.classList.add('is-bet');
      ctx.say(`Pari : ${choice}. On lance les deux dés ${TOTAL} fois…`);
      let rolled = 0;
      const batch = ctx.reduced ? TOTAL : 20;
      const tick = () => {
        for (let k = 0; k < batch && rolled < TOTAL; k += 1, rolled += 1) {
          const a = 1 + rand(6);
          const b = 1 + rand(6);
          counts[a + b] += 1;
          dice.textContent = `${FACES[a - 1]} ${FACES[b - 1]}`;
        }
        const max = Math.max(1, ...Object.values(counts));
        for (const s of SUMS) {
          cols[s].bar.style.height = `${(counts[s] / max) * 100}%`;
          cols[s].count.textContent = String(counts[s]);
        }
        sound.tick();
        if (rolled < TOTAL) ctx.later(tick, 60);
        else end(choice, counts);
      };
      tick();
    }
    function end(choice, counts) {
      busy = false;
      bets.removeAttribute('aria-disabled');
      cols[7].col.classList.add('is-king');
      const top = SUMS.reduce((a, b) => (counts[b] > counts[a] ? b : a));
      const why = 'Le 7 peut sortir de 6 façons sur 36 (1+6, 2+5, 3+4, 4+3, 5+2, 6+1) ; le 2 et le 12 d\'une seule.';
      const luck = top === 7 ? `Le 7 est sorti ${counts[7]} fois.` : `Cette fois le ${top} a eu de la chance, mais sur le long terme c'est le 7 qui gagne.`;
      if (choice === 7) {
        ctx.win(`Bien vu ! ${luck} ${why}`);
        return;
      }
      sound.wrong();
      ctx.say(`Perdu… ${luck} ${why} Parie à nouveau !`);
    }
    ctx.stage.append(dice, chart, bets);
    ctx.say('Choisis une somme entre 2 et 12.');
  },

  // ---------------------------------------------------------------- 4. Le jeu des trois cartes
  bonneteau(ctx) {
    const FACES = [
      { rank: 'A', suit: '♠', name: 'l\'as de pique', ace: true },
      { rank: 'R', suit: '♥', name: 'le roi de cœur', red: true },
      { rank: 'D', suit: '♦', name: 'la dame de carreau', red: true },
    ];
    const PLACE = ['de gauche', 'du milieu', 'de droite'];
    const SWAPS = [4, 6, 8];
    const DUR = ctx.reduced ? [750, 650, 600] : [480, 380, 300];
    const table = h('div', { class: 'cards-table' });
    let round = 0;
    let phase = 'idle'; // idle → show → shuffle → pick → idle
    const cards = FACES.map((f, i) => {
      const card = { ...f, slot: i, el: null };
      card.el = h('button', { type: 'button', class: `play-card${f.red ? ' is-red' : ''}`, onclick: () => pick(card) },
        h('span', { class: 'play-card-face', 'aria-hidden': 'true' }, h('b', {}, f.rank), h('i', {}, f.suit)),
        h('span', { class: 'play-card-back', 'aria-hidden': 'true' }));
      return card;
    });
    table.append(...cards.map((c) => c.el));
    const deal = h('button', { type: 'button', class: 'button-casino', onclick: () => startRound() }, 'Distribuer');
    const score = h('p', { class: 'bille-score' });
    const paint = () => {
      score.textContent = `Manches gagnées : ${round}/3`;
      for (const c of cards) {
        c.el.style.setProperty('--slot', c.slot);
        const down = phase === 'shuffle' || phase === 'pick';
        c.el.classList.toggle('is-down', down);
        c.el.setAttribute('aria-label', down ? `Carte ${PLACE[c.slot]}, face cachée` : `Carte ${PLACE[c.slot]} : ${c.name}`);
        c.el.setAttribute('aria-disabled', String(phase !== 'pick'));
      }
    };
    function startRound() {
      if (phase === 'show' || phase === 'shuffle') return;
      phase = 'show';
      deal.hidden = true;
      for (const c of cards) c.el.classList.remove('is-win', 'is-lose');
      paint();
      ctx.say(`Manche ${round + 1}/3 : repère bien l'as de pique…`);
      ctx.later(() => {
        phase = 'shuffle';
        sound.flip();
        paint();
        shuffle(SWAPS[round]);
      }, 1400);
    }
    function shuffle(left) {
      for (const c of cards) c.el.classList.remove('is-moving');
      if (left === 0) {
        phase = 'pick';
        paint();
        ctx.say('Où est l\'as de pique ? Choisis une carte.');
        return;
      }
      const a = rand(3);
      const b = (a + 1 + rand(2)) % 3;
      const ca = cards.find((c) => c.slot === a);
      const cb = cards.find((c) => c.slot === b);
      ca.slot = b;
      cb.slot = a;
      ca.el.classList.add('is-moving');
      cb.el.classList.add('is-moving');
      table.style.setProperty('--dur', `${DUR[round]}ms`);
      sound.blip();
      paint();
      ctx.later(() => shuffle(left - 1), DUR[round] + 80);
    }
    function pick(card) {
      if (phase !== 'pick') return;
      phase = 'idle';
      paint();
      const ace = cards.find((c) => c.ace);
      if (card.ace) {
        round += 1;
        card.el.classList.add('is-win');
        sound.chip();
        paint();
        if (round >= 3) {
          ctx.win('Trois as retrouvés : aucun bonneteur ne te roulera !');
          return;
        }
        ctx.say(`C'était bien l'as ! Manche ${round + 1} : les cartes iront plus vite…`);
        deal.textContent = 'Manche suivante';
      } else {
        card.el.classList.add('is-lose');
        sound.wrong();
        ctx.say(`Raté : c'était ${card.name}. L'as était la carte ${PLACE[ace.slot]}.`);
        deal.textContent = 'Rejouer la manche';
      }
      deal.hidden = false;
      deal.focus();
    }
    paint();
    ctx.stage.append(table, h('div', { class: 'parlor-actions' }, deal, score));
    ctx.say('Clique sur « Distribuer » pour commencer.');
  },
};
