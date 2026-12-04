// Mini-jeux des objets clés : chacun restaure les souvenirs (œuvres) de sa galerie, un par un.
//   hidden  · Galerie des Liens   : fresque de 2038, 4 inventions cachées (loupe + radar)
//   dna     · Galerie du Vivant   : réparer 4 bases d'un brin d'ADN (A-T, C-G)
//   beam    · Galerie de la Terre : orienter 4 miroirs relais pour guider le faisceau de la Voile
//   capsule · Galerie de l'Horizon: ranger 4 souvenirs dans les compartiments de la bonne année
// Tout se joue à la souris, au tactile ou au clavier (vrais boutons), avec annonces pour lecteur d'écran.
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';
import { announce } from '../a11y/announcer.js';

export function createMinigames({ dialog, content, state, onRestore, onClose }) {
  const body = dialog.querySelector('[data-game-content]');
  let current = null;
  dialog.addEventListener('close', () => {
    current?.cleanup?.();
    const room = current?.room;
    current = null;
    onClose?.(room);
  });

  function open(room) {
    const works = content.worksByRoom[room.id];
    const status = h('p', { class: 'game-status', role: 'status' });
    const counter = h('p', { class: 'game-counter' });
    const updateCounter = () => {
      const n = works.filter((w) => state.isRestored(w.id)).length;
      counter.replaceChildren(h('strong', {}, `${n}/${works.length}`), ' souvenirs restaurés');
      return n;
    };
    const stage = h('div', { class: `game-stage game-stage--${room.game.type}` });
    const ctx = {
      room, works, state, stage,
      say(text) {
        status.textContent = text;
      },
      restore(work) {
        if (state.isRestored(work.id)) return;
        const result = state.restore(work, { firstTry: true });
        sound.chip();
        const n = updateCounter();
        ctx.say(`Souvenir restauré : ${work.title} (${work.year}) !`);
        announce(`Souvenir restauré : ${work.title}. ${n} sur ${works.length}.`);
        onRestore(work, result);
        if (n >= works.length) finish();
      },
    };
    function finish() {
      sound.jackpot?.();
      ctx.say(room.game.done);
      body.querySelector('.game-done')?.removeAttribute('hidden');
    }
    body.replaceChildren(
      h('header', { class: 'game-head' },
        h('p', { class: 'game-kicker' }, room.game.subtitle),
        h('h2', { id: 'game-title' }, room.game.title),
        h('p', { class: 'game-intro' }, room.game.intro),
        counter),
      stage,
      status,
      h('div', { class: 'game-done modal-actions', hidden: true },
        h('button', { type: 'button', class: 'button-casino', onclick: () => dialog.close() }, 'Revenir dans la galerie')));
    updateCounter();
    current = { room, cleanup: GAMES[room.game.type](ctx) };
    if (!dialog.open) dialog.showModal();
    if (works.every((w) => state.isRestored(w.id))) finish();
  }

  return { open };
}

// ------------------------------------------------------------------ 1. Fresque à objets cachés
const SCENE_W = 1600;
const SCENE_H = 900;
const TARGETS = {
  subvocal: { x: 374, y: 446, r: 38, zone: 'L\'établi, le buste d\'étude et le vieux combiné' },
  'chambre-miroir': { x: 730, y: 724, r: 40, zone: 'La table basse du salon' },
  'sceau-agora': { x: 1203, y: 334, r: 36, zone: 'Le portemanteau et le trench d\'époque' },
  aegis: { x: 1432, y: 486, r: 40, zone: 'Le grand bureau d\'ingénierie' },
};
const DECOYS = [
  { x: 1100, y: 150, r: 50, zone: 'L\'horloge murale', text: 'Une horloge à aiguilles… En 2038, c\'est déjà une antiquité.' },
  { x: 135, y: 300, r: 70, zone: 'La bibliothèque', text: 'Des livres de papier, soigneusement gardés. Rien de caché derrière.' },
  { x: 710, y: 270, r: 90, zone: 'La grande fenêtre sur la ville', text: 'Paris la nuit, 2038 : les toits se couvrent de jardins. Pas d\'invention ici.' },
  { x: 975, y: 560, r: 50, zone: 'La plante verte', text: 'Une plante bien arrosée. Juste une plante.' },
  { x: 520, y: 800, r: 50, zone: 'Le chat endormi sur le tapis', text: 'Le chat dort. Il ne garde aucun secret… cette fois.' },
  { x: 1340, y: 130, r: 60, zone: 'Le vieux tableau au mur', text: 'Un paysage peint à la main en 2007. Joli, mais pas technologique.' },
  { x: 1050, y: 470, r: 46, zone: 'Le lampadaire', text: 'Une lumière chaude. Le radar reste calme.' },
];

function hiddenSceneSvg() {
  const books = [];
  const bc = ['#8b1e24', '#d4af37', '#3f6b8a', '#5d8a3a', '#a8642d', '#6a4c8c', '#c9b28a'];
  for (let shelf = 0; shelf < 4; shelf += 1) {
    let x = 58;
    while (x < 212) {
      const w = 10 + ((x * 7 + shelf * 13) % 9);
      const hgt = 70 - ((x * 3 + shelf) % 20);
      books.push(`<rect x="${x}" y="${150 + shelf * 112 + (90 - hgt)}" width="${w}" height="${hgt}" fill="${bc[(x + shelf) % bc.length]}" stroke="#14110f" stroke-width="2"/>`);
      x += w + 2;
    }
  }
  const city = [];
  for (let i = 0; i < 12; i += 1) {
    const x = 530 + i * 31;
    const hh = 60 + ((i * 47) % 120);
    city.push(`<rect x="${x}" y="${470 - hh}" width="28" height="${hh}" fill="#141c38"/>`);
    for (let k = 0; k < 5; k += 1) if ((i + k) % 3) city.push(`<rect x="${x + 6 + (k % 2) * 10}" y="${480 - hh + k * 16}" width="5" height="6" fill="#f3d77a" opacity=".8"/>`);
  }
  const planks = Array.from({ length: 9 }, (_, i) => `<line x1="0" y1="${640 + i * 30}" x2="1600" y2="${640 + i * 30}" stroke="#3a2a1e" stroke-width="2"/>`).join('');
  return `
  <defs>
    <linearGradient id="hs-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2027"/><stop offset="1" stop-color="#2b323c"/></linearGradient>
    <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1530"/><stop offset="1" stop-color="#2a3a6a"/></linearGradient>
    <radialGradient id="hs-holo"><stop offset="0" stop-color="#b8f6ff" stop-opacity=".9"/><stop offset="1" stop-color="#4fd9e8" stop-opacity="0"/></radialGradient>
    <radialGradient id="hs-lamp"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="hs-cone" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b8f6ff" stop-opacity=".55"/><stop offset="1" stop-color="#b8f6ff" stop-opacity="0"/></linearGradient>
  </defs>
  <g id="archive-scene">
    <rect width="1600" height="620" fill="url(#hs-wall)"/>
    <rect y="540" width="1600" height="80" fill="#3a2a1e"/><rect y="540" width="1600" height="5" fill="#d4af37"/>
    <rect y="620" width="1600" height="280" fill="#4a3526"/>${planks}
    <!-- fenêtre sur Paris la nuit -->
    <rect x="510" y="70" width="400" height="410" rx="200" ry="60" fill="#7a5a33"/>
    <rect x="525" y="85" width="370" height="385" rx="185" ry="50" fill="url(#hs-sky)"/>
    <circle cx="820" cy="150" r="26" fill="#f3efd6"/><circle cx="810" cy="144" r="24" fill="url(#hs-sky)" opacity=".35"/>
    ${city.join('')}
    <rect x="707" y="85" width="6" height="385" fill="#7a5a33"/><rect x="525" y="280" width="370" height="6" fill="#7a5a33"/>
    <!-- bibliothèque -->
    <rect x="40" y="130" width="190" height="470" fill="#5c3a26" stroke="#14110f" stroke-width="4"/>
    ${[240, 352, 464].map((y) => `<rect x="44" y="${y}" width="182" height="10" fill="#3a2418"/>`).join('')}
    ${books.join('')}
    <circle cx="190" cy="118" r="20" fill="#3f6b8a" stroke="#14110f" stroke-width="3"/><path d="M175 112 q15 -10 30 4" stroke="#7cc46a" stroke-width="6" fill="none"/>
    <!-- vieux tableau et horloge -->
    <rect x="1270" y="80" width="140" height="100" fill="#d4af37" stroke="#14110f" stroke-width="4"/><rect x="1282" y="92" width="116" height="76" fill="#6f9fc4"/><path d="M1282 150 l40 -30 30 22 22 -14 24 18 v22 h-116z" fill="#4f7a38"/>
    <circle cx="1100" cy="150" r="42" fill="#efe4c8" stroke="#7a5a33" stroke-width="8"/><path d="M1100 150 v-28 M1100 150 h20" stroke="#14110f" stroke-width="5"/>
    <!-- établi, buste d'étude acoustique, combiné ancien -->
    <rect x="250" y="470" width="250" height="22" fill="#8a5a3b" stroke="#14110f" stroke-width="3"/><rect x="262" y="492" width="18" height="150" fill="#5c3a26"/><rect x="472" y="492" width="18" height="150" fill="#5c3a26"/>
    <rect x="312" y="440" width="44" height="30" fill="#c9c2b2" stroke="#14110f" stroke-width="3"/>
    <ellipse cx="334" cy="412" rx="30" ry="36" fill="#e9e3d6" stroke="#14110f" stroke-width="3"/><path d="M362 404 q10 8 2 20" stroke="#14110f" stroke-width="3" fill="#d8d0bf"/>
    <path d="M410 466 q8 -26 30 -24 q22 2 30 24 z" fill="#2b2b33" stroke="#14110f" stroke-width="3"/><rect x="404" y="462" width="72" height="8" fill="#3a3a44"/>
    <path d="M286 470 l10 -28 h18" stroke="#7a5a33" stroke-width="4" fill="none"/>
    <!-- SubVocal-1 : petite oreillette nacrée posée contre l'oreille du buste -->
    <g class="hs-item" data-item="subvocal"><path d="M366 438 q14 -2 16 10 q2 12 -10 14 q-8 0 -8 -8" fill="#f4efe6" stroke="#a77d48" stroke-width="3"/><circle cx="374" cy="448" r="3" fill="#d4af37"/></g>
    <!-- lampadaire -->
    <rect x="1046" y="390" width="8" height="230" fill="#5c6470"/><path d="M1020 390 h60 l-12 -34 h-36z" fill="#d4af37" stroke="#14110f" stroke-width="3"/><circle cx="1050" cy="420" r="110" fill="url(#hs-lamp)"/>
    <!-- portemanteau + trench + Sceau Agora -->
    <rect x="1198" y="210" width="10" height="420" fill="#5c3a26"/><rect x="1170" y="626" width="66" height="10" fill="#5c3a26"/><path d="M1180 214 h46" stroke="#5c3a26" stroke-width="8"/>
    <path d="M1160 240 q43 -20 86 0 l14 220 h-114z" fill="#9a7a52" stroke="#14110f" stroke-width="3"/><path d="M1203 240 v220" stroke="#7a5a33" stroke-width="3"/>
    <g class="hs-item" data-item="sceau-agora"><path d="M1203 316 l15 9 v18 l-15 9 l-15 -9 v-18z" fill="#bfe8f0" stroke="#d4af37" stroke-width="3"/><path d="M1196 330 h14 M1203 322 v16" stroke="#d4af37" stroke-width="2"/><path d="M1203 300 v16" stroke="#d4af37" stroke-width="2"/></g>
    <!-- terminal de correspondance -->
    <rect x="1080" y="560" width="96" height="70" fill="#5c3a26" stroke="#14110f" stroke-width="3"/><rect x="1092" y="520" width="72" height="44" fill="#3a3a44" stroke="#14110f" stroke-width="3"/><rect x="1100" y="528" width="56" height="26" fill="#1f7f95"/>
    <!-- plante -->
    <path d="M960 600 h34 l-6 40 h-22z" fill="#a8642d" stroke="#14110f" stroke-width="3"/><path d="M977 600 q-40 -40 -20 -80 M977 600 q30 -50 10 -90 M977 600 q50 -20 40 -60" stroke="#4f9a4a" stroke-width="10" fill="none" stroke-linecap="round"/>
    <!-- canapé, tapis, table basse, Chambre Miroir -->
    <ellipse cx="640" cy="810" rx="330" ry="70" fill="#6a2a2e" opacity=".85"/>
    <rect x="560" y="600" width="340" height="110" rx="18" fill="#3b4a66" stroke="#14110f" stroke-width="4"/><rect x="580" y="650" width="300" height="50" rx="10" fill="#4b5d80"/>
    <path d="M730 718 l-70 -150 h140z" fill="url(#hs-cone)"/>
    <g opacity=".45"><circle cx="730" cy="566" r="18" fill="#b8f6ff"/><path d="M706 640 q24 -70 48 0z" fill="#b8f6ff"/></g>
    <rect x="630" y="732" width="200" height="16" fill="#8a5a3b" stroke="#14110f" stroke-width="3"/><rect x="646" y="748" width="10" height="40" fill="#5c3a26"/><rect x="804" y="748" width="10" height="40" fill="#5c3a26"/>
    <rect x="770" y="716" width="30" height="16" fill="#e9e3d6" stroke="#14110f" stroke-width="2"/>
    <g class="hs-item" data-item="chambre-miroir"><ellipse cx="730" cy="726" rx="20" ry="7" fill="#a77d48" stroke="#14110f" stroke-width="3"/><circle cx="730" cy="718" r="9" fill="#b8f6ff" stroke="#7a5a33" stroke-width="3"/><circle cx="730" cy="718" r="4" fill="#fff"/></g>
    <!-- chat -->
    <path d="M490 800 q30 -40 60 0 q-30 14 -60 0z" fill="#e0a050" stroke="#14110f" stroke-width="3"/><path d="M548 790 l6 -12 4 14" fill="#e0a050" stroke="#14110f" stroke-width="2"/>
    <!-- bureau d'ingénierie, plans flottants, A.E.G.I.S. -->
    <rect x="1280" y="512" width="300" height="22" fill="#5c3a26" stroke="#14110f" stroke-width="3"/><rect x="1294" y="534" width="20" height="100" fill="#3a2418"/><rect x="1546" y="534" width="20" height="100" fill="#3a2418"/>
    <g opacity=".8" stroke="#4fd9e8" stroke-width="3" fill="none"><rect x="1300" y="330" width="110" height="70"/><path d="M1312 380 l20 -26 l22 14 l26 -30"/><circle cx="1500" cy="370" r="38"/><path d="M1462 370 h76 M1500 332 v76"/><rect x="1440" y="420" width="120" height="40"/></g>
    <rect x="1320" y="490" width="70" height="22" fill="#e9e3d6" stroke="#14110f" stroke-width="2"/>
    <g class="hs-item" data-item="aegis"><path d="M1420 512 h24 l-4 -14 h-16z" fill="#d4af37" stroke="#14110f" stroke-width="2"/><circle cx="1432" cy="484" r="15" fill="#2b2b33" stroke="#d4af37" stroke-width="3"/><circle cx="1432" cy="484" r="6" fill="#f3d77a"/><circle cx="1432" cy="484" r="30" fill="url(#hs-holo)" opacity=".5"/><path d="M1462 506 h30 M1466 506 q-4 -10 6 -10 q10 0 8 10 M1484 506 q-2 -10 8 -10 q10 0 6 10" stroke="#8a93a8" stroke-width="2" fill="none"/></g>
  </g>`;
}

const GAMES = {
  hidden(ctx) {
    const { works, stage, state } = ctx;
    const ns = 'http://www.w3.org/2000/svg';
    const wrap = h('div', { class: 'hs-wrap' });
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${SCENE_W} ${SCENE_H}`);
    svg.setAttribute('class', 'hs-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Fresque de l\'atelier de 2038 : bibliothèque, fenêtre sur Paris, établi, salon, portemanteau et bureau d\'ingénierie');
    svg.innerHTML = `${hiddenSceneSvg()}
      <clipPath id="hs-loupe-clip"><circle id="hs-loupe-circle" cx="-200" cy="-200" r="120"/></clipPath>
      <g clip-path="url(#hs-loupe-clip)"><use id="hs-loupe-use" href="#archive-scene"/></g>
      <circle id="hs-loupe-ring" cx="-200" cy="-200" r="120" fill="none" stroke="#d4af37" stroke-width="8"/>
      <g id="hs-found"></g>`;
    const circle = svg.querySelector('#hs-loupe-circle');
    const ring = svg.querySelector('#hs-loupe-ring');
    const use = svg.querySelector('#hs-loupe-use');
    const foundLayer = svg.querySelector('#hs-found');
    const meter = h('meter', { min: 0, max: 100, value: 0, class: 'radar-meter', 'aria-label': 'Signal du radar' });
    const radarLabel = h('span', { class: 'radar-label' }, 'Radar : —');
    const radar = h('div', { class: 'radar', 'aria-hidden': 'true' }, h('span', { class: 'radar-dot' }), meter, radarLabel);
    const hotspots = h('div', { class: 'hs-hotspots' });
    wrap.append(svg, hotspots);
    stage.append(radar, wrap, h('p', { class: 'game-hint' }, 'Clavier : Tab parcourt les zones de la fresque, Entrée les inspecte.'));

    const unfound = () => works.filter((w) => TARGETS[w.id] && !state.isRestored(w.id));
    function mark(work) {
      const t = TARGETS[work.id];
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', t.x);
      c.setAttribute('cy', t.y);
      c.setAttribute('r', t.r + 6);
      c.setAttribute('class', 'hs-mark');
      foundLayer.append(c);
    }
    works.filter((w) => state.isRestored(w.id)).forEach(mark);

    function tryAt(x, y) {
      const hit = unfound().find((w) => Math.hypot(TARGETS[w.id].x - x, TARGETS[w.id].y - y) <= TARGETS[w.id].r);
      if (hit) {
        mark(hit);
        ctx.restore(hit);
        ctx.say(`Synchronisation ! ${hit.title} retrouvé : ${hit.clue}`);
        hotspots.querySelector(`[data-item="${hit.id}"]`)?.setAttribute('disabled', '');
        return;
      }
      const decoy = DECOYS.find((d) => Math.hypot(d.x - x, d.y - y) <= d.r);
      sound.bump?.();
      ctx.say(decoy ? decoy.text : `Rien ici. ${signalText(signal(x, y))}`);
    }

    function signal(x, y) {
      const list = unfound();
      if (!list.length) return 0;
      const d = Math.min(...list.map((w) => Math.hypot(TARGETS[w.id].x - x, TARGETS[w.id].y - y)));
      return Math.max(0, Math.min(100, Math.round(100 - d / 7)));
    }
    const signalText = (s) => (s > 80 ? 'Le radar s\'affole : c\'est tout près !' : s > 55 ? 'Le radar bipe plus vite : tu chauffes.' : s > 30 ? 'Signal faible…' : 'Aucun signal par ici.');

    let lastBeep = 0;
    function toScene(e) {
      const r = svg.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * SCENE_W, y: ((e.clientY - r.top) / r.height) * SCENE_H };
    }
    function move(e) {
      const { x, y } = toScene(e);
      for (const el of [circle, ring]) {
        el.setAttribute('cx', x);
        el.setAttribute('cy', y);
      }
      use.setAttribute('transform', `translate(${x} ${y}) scale(2) translate(${-x} ${-y})`);
      const s = signal(x, y);
      meter.value = s;
      radarLabel.textContent = `Radar : ${s > 80 ? 'très fort' : s > 55 ? 'fort' : s > 30 ? 'faible' : 'calme'}`;
      radar.style.setProperty('--beat', `${Math.max(0.15, 1.2 - s / 90)}s`);
      const now = performance.now();
      if (s > 55 && now - lastBeep > 1400 - s * 12) {
        lastBeep = now;
        sound.blip?.();
      }
    }
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('click', (e) => {
      const { x, y } = toScene(e);
      tryAt(x, y);
    });

    // Zones focusables (clavier, lecteur d'écran) : les 4 cachettes et des leurres
    const zones = [
      ...works.filter((w) => TARGETS[w.id]).map((w) => ({ ...TARGETS[w.id], id: w.id })),
      ...DECOYS,
    ].sort((a, b) => a.x - b.x);
    zones.forEach((z, i) => {
      hotspots.append(h('button', {
        type: 'button', class: 'hs-hotspot', 'data-item': z.id ?? null, disabled: z.id && state.isRestored(z.id) ? true : null,
        style: { left: `${((z.x - z.r) / SCENE_W) * 100}%`, top: `${((z.y - z.r) / SCENE_H) * 100}%`, width: `${((2 * z.r) / SCENE_W) * 100}%`, height: `${((2 * z.r) / SCENE_H) * 100}%` },
        'aria-label': `Zone ${i + 1} : ${z.zone}`,
        onclick: (e) => {
          if (e.detail !== 0) return; // clic souris : géré par la fresque (position précise)
          tryAt(z.x, z.y);
        },
      }));
    });
    hotspots.addEventListener('click', (e) => {
      if (e.detail === 0) return;
      const { x, y } = toScene(e);
      tryAt(x, y);
    });
    hotspots.addEventListener('pointermove', move);
    return null;
  },

  // ------------------------------------------------------------------ 2. Réparation de brin ADN
  dna(ctx) {
    const { works, stage, state } = ctx;
    const top = ['A', 'T', 'G', 'C', 'C', 'G', 'T', 'A', 'G', 'C'];
    const pair = { A: 'T', T: 'A', C: 'G', G: 'C' };
    // une base manquante par souvenir (ordre chronologique), réparties sur le brin
    const gaps = works.length >= 4 ? [1, 3, 6, 8].slice(0, works.length) : [[4], [2, 7], [1, 4, 8]][works.length - 1] || [];
    const strand = h('div', { class: 'dna', role: 'group', 'aria-label': 'Brin d\'ADN à réparer' });
    top.forEach((b, i) => {
      const k = gaps.indexOf(i);
      const work = works[k];
      const fixed = k < 0 || state.isRestored(work.id);
      const bottom = fixed
        ? h('span', { class: `base base--${pair[b]}` }, pair[b])
        : h('div', { class: 'base-gap', role: 'group', 'aria-label': `Base manquante en face de ${b}` },
          h('span', { class: 'base base--missing', 'aria-hidden': 'true' }, '?'),
          h('div', { class: 'base-choices' }, ['A', 'T', 'C', 'G'].map((c) => h('button', {
            type: 'button', class: `base-choice base--${c}`, 'aria-label': `Placer ${c} en face de ${b}`,
            onclick: (e) => {
              if (c === pair[b]) {
                e.currentTarget.closest('.base-gap').replaceWith(h('span', { class: `base base--${c} is-new` }, c));
                ctx.restore(work);
              } else {
                sound.wrong?.();
                ctx.say(`${c} ne s'apparie pas avec ${b}. Rappel : A avec T, C avec G.`);
              }
            },
          }, c))));
      strand.append(h('div', { class: 'base-pair' }, h('span', { class: `base base--${b}` }, b), h('span', { class: 'base-link', 'aria-hidden': 'true' }), bottom));
    });
    stage.append(strand, h('p', { class: 'game-hint' }, 'A ↔ T · C ↔ G'));
    return null;
  },

  // ------------------------------------------------------------------ 3. Alignement du faisceau
  beam(ctx) {
    const { works, stage, state } = ctx;
    const COLS = 7;
    const ROWS = 5;
    const source = { c: 0, r: 3 };
    const receiver = { c: 6, r: 4 };
    const mirrors = [
      { c: 2, r: 3, want: '/' }, { c: 2, r: 1, want: '/' }, { c: 5, r: 1, want: '\\' }, { c: 5, r: 4, want: '\\' },
    ].map((m, k) => ({ ...m, k, cur: state.isRestored(works[k].id) ? m.want : (m.want === '/' ? '\\' : '/') }));
    const grid = h('div', { class: 'beam-grid', style: { '--cols': COLS, '--rows': ROWS } });
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'beam-svg');
    svg.setAttribute('viewBox', `0 0 ${COLS * 10} ${ROWS * 10}`);
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(ns, 'polyline');
    line.setAttribute('class', 'beam-line');
    svg.append(line);
    const cells = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const m = mirrors.find((x) => x.c === c && x.r === r);
        let cell;
        if (m) {
          cell = h('button', {
            type: 'button', class: 'beam-cell beam-mirror', 'data-k': m.k,
            onclick: () => {
              if (state.isRestored(works[m.k].id)) return;
              m.cur = m.cur === '/' ? '\\' : '/';
              sound.flip?.();
              trace();
            },
          }, h('span', { class: 'mirror-glyph', 'aria-hidden': 'true' }));
        } else if (c === source.c && r === source.r) cell = h('div', { class: 'beam-cell beam-source', title: 'Voile Solaire' }, '☀');
        else if (c === receiver.c && r === receiver.r) cell = h('div', { class: 'beam-cell beam-receiver', title: 'Station de réception' }, '📡');
        else cell = h('div', { class: 'beam-cell' });
        cells.push(cell);
        grid.append(cell);
      }
    }
    grid.append(svg);
    stage.append(h('div', { class: 'beam-wrap' }, grid), h('p', { class: 'game-hint' }, 'Clique sur un miroir (ou Tab puis Entrée) pour le faire pivoter.'));

    function trace() {
      let c = source.c;
      let r = source.r;
      let dx = 1;
      let dy = 0;
      const pts = [[c * 10 + 5, r * 10 + 5]];
      const hitMirrors = [];
      for (let steps = 0; steps < 40; steps += 1) {
        c += dx;
        r += dy;
        if (c < 0 || r < 0 || c >= COLS || r >= ROWS) {
          pts.push([(c - dx) * 10 + 5 + dx * 5, (r - dy) * 10 + 5 + dy * 5]);
          break;
        }
        pts.push([c * 10 + 5, r * 10 + 5]);
        if (c === receiver.c && r === receiver.r) {
          hitMirrors.push('receiver');
          break;
        }
        const m = mirrors.find((x) => x.c === c && x.r === r);
        if (m) {
          hitMirrors.push(m);
          [dx, dy] = m.cur === '/' ? [-dy, -dx] : [dy, dx];
        }
      }
      line.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      // Un miroir est aligné quand le faisceau le traverse vers le suivant (ou vers le récepteur)
      hitMirrors.forEach((m, i) => {
        if (m === 'receiver') return;
        const next = hitMirrors[i + 1];
        const ok = m.cur === m.want && next && (next === 'receiver' || next.k === m.k + 1);
        if (ok && !state.isRestored(works[m.k].id)) ctx.restore(works[m.k]);
      });
      mirrors.forEach((m) => {
        const cell = cells[m.r * COLS + m.c];
        cell.dataset.dir = m.cur === '/' ? 'slash' : 'back';
        const lit = hitMirrors.includes(m);
        cell.classList.toggle('is-lit', lit);
        cell.classList.toggle('is-locked', state.isRestored(works[m.k].id));
        cell.setAttribute('aria-label', `Miroir relais ${m.k + 1}, orienté ${m.cur === '/' ? 'en barre oblique' : 'en barre oblique inversée'}${lit ? ', touché par le faisceau' : ''}${state.isRestored(works[m.k].id) ? ', aligné' : ''}`);
      });
      cells[receiver.r * COLS + receiver.c].classList.toggle('is-lit', hitMirrors.includes('receiver'));
    }
    trace();
    return null;
  },

  // ------------------------------------------------------------------ 4. Sceller la capsule temporelle
  capsule(ctx) {
    const { works, stage, state } = ctx;
    let picked = null;
    const shuffled = [...works].sort((a, b) => ((a.id.length * 7) % 5) - ((b.id.length * 7) % 5) || a.id.localeCompare(b.id));
    const cards = h('ul', { class: 'capsule-cards', 'aria-label': 'Souvenirs à ranger' });
    const slots = h('ol', { class: 'capsule-slots', 'aria-label': 'Compartiments de la capsule' });
    function render() {
      cards.replaceChildren(...shuffled.filter((w) => !state.isRestored(w.id)).map((w) => h('li', {}, h('button', {
        type: 'button', class: `capsule-card${picked === w ? ' is-picked' : ''}`, 'aria-pressed': String(picked === w),
        onclick: () => {
          picked = picked === w ? null : w;
          render();
          ctx.say(picked ? `« ${w.title} » en main : choisis son compartiment.` : '');
        },
      }, h('span', { class: 'capsule-icon', 'aria-hidden': 'true' }, w.icon), h('span', {}, w.title)))));
      slots.replaceChildren(...works.map((w) => {
        const done = state.isRestored(w.id);
        return h('li', {}, h('button', {
          type: 'button', class: `capsule-slot${done ? ' is-filled' : ''}`, disabled: done,
          'aria-label': done ? `Compartiment ${w.year} : ${w.title}` : `Compartiment ${w.year}, vide`,
          onclick: () => {
            if (!picked) {
              ctx.say('Choisis d\'abord un souvenir, puis son compartiment.');
              return;
            }
            if (picked === w) {
              picked = null;
              ctx.restore(w);
              render();
            } else {
              sound.wrong?.();
              ctx.say(`Pas ${w.year} pour « ${picked.title} ». Indice : ${picked.real ? 'c\'est un fait réel, avant 2026' : 'c\'est une invention imaginée après 2026'}.`);
            }
          },
        }, h('span', { class: 'capsule-year' }, String(w.year)), done ? h('span', { class: 'capsule-in' }, `${w.icon} ${w.title}`) : h('span', { class: 'capsule-empty' }, 'vide')));
      }));
    }
    render();
    stage.append(h('div', { class: 'capsule-wrap' }, slots, cards));
    return null;
  },
};
