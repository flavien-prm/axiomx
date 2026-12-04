// Le Terminal des Créateurs (Pavillon Éphémère) : livre d'or, crédits interactifs et récapitulatif.
import { h } from '../ui/dom.js';
import { renderTimeline } from './timeline.js';

export function achievementForm(state, onSaved) {
  const mine = state.data.myAchievement;
  const years = Array.from({ length: 21 }, (_, i) => 2026 + i);
  const form = h('form', { class: 'achievement-form' },
    h('p', {}, 'Signe le livre d\'or : écris ta propre réussite pour 2046. Elle rejoindra la Capsule Temporelle, ta collection et la frise (sauvegardée dans ce navigateur).'),
    h('label', { for: 'ach-title' }, 'Titre de ta réussite'),
    h('input', { id: 'ach-title', name: 'title', required: true, maxlength: '80', value: mine?.title ?? '' }),
    h('label', { for: 'ach-year' }, 'Année'),
    h('select', { id: 'ach-year', name: 'year' }, years.map((y) => h('option', { value: String(y), selected: (mine?.year ?? 2046) === y }, String(y)))),
    h('label', { for: 'ach-text' }, 'En une phrase : pourquoi est-ce important ?'),
    h('textarea', { id: 'ach-text', name: 'text', rows: '3', maxlength: '240', required: true }, mine?.text ?? ''),
    h('button', { type: 'submit', class: 'button-casino' }, mine ? 'Mettre à jour ma page du livre d\'or' : 'Signer le livre d\'or'),
    h('p', { class: 'form-status', role: 'status' }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    state.data.myAchievement = {
      title: String(data.get('title')).trim(),
      year: Number(data.get('year')),
      text: String(data.get('text')).trim(),
    };
    state.commit('achievement');
    form.querySelector('.form-status').textContent = 'Merci ! Ta réussite rejoint la capsule et la frise. Le musée de 2046 commence avec toi.';
    onSaved?.();
  });
  return form;
}

export function recap(content, state) {
  const pct = Math.round(state.memoryRatio() * 100);
  return h('div', { class: 'recap' },
    h('p', { class: 'recap-score' }, h('strong', {}, `Mémoire du musée : ${pct} %`), ` · ${state.data.tokens} jetons de mémoire · ${Object.keys(state.data.restored).length} souvenirs restaurés`),
    renderTimeline(content, state));
}

const CREDITS = [
  ['Conception, code et contenus', 'L\'équipe ChronoMuseum, Nuit de l\'Info 2026'],
  ['Tux (mascotte)', 'Créé par Larry Ewing avec The GIMP (1996). Sprite RPG : dessin original de l\'équipe. Portraits : sprites TuxMath (Tux4Kids), extraits par sonicfan32.'],
  ['Intérieurs et personnages', 'Pack « Modern Interiors » (version gratuite) de LimeZu, usage non commercial. Personnages recolorés par l\'équipe.'],
  ['Décors des mondes, sols, objets clés', 'Pixel art original de l\'équipe (CC0), dessiné par programme.'],
  ['Tableaux des galeries', 'Illustrations fournies par l\'équipe (générées par IA, retouchées et cadrées).'],
  ['Polices', 'Press Start 2P, VT323 et Crimson Pro (SIL Open Font License).'],
  ['Musique', '« Positive Chill Hop » de zephiramusic, jouée en boucle.'],
  ['Sons', 'Synthétisés en direct avec la Web Audio API.'],
  ['Licence', 'Code sous licence MIT. Les ressources tierces ci-dessus gardent leurs propres conditions (pack LimeZu : usage non commercial).'],
];

export function creatorsTerminal(content, state, { onSaved } = {}) {
  const panels = {
    livre: () => achievementForm(state, onSaved),
    credits: () => h('dl', { class: 'credits' }, CREDITS.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
    recap: () => recap(content, state),
  };
  const view = h('div', { class: 'terminal-view', tabindex: '-1' });
  const tabs = h('div', { class: 'terminal-tabs', role: 'toolbar', 'aria-label': 'Rubriques du terminal' });
  function show(id) {
    view.replaceChildren(panels[id]());
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.panel === id));
  }
  for (const [id, label] of [['livre', 'Livre d\'or'], ['credits', 'Crédits'], ['recap', 'Ma visite']]) {
    tabs.append(h('button', { type: 'button', 'data-panel': id, onclick: () => show(id) }, label));
  }
  show('livre');
  return h('div', { class: 'creators-terminal' },
    h('p', { class: 'terminal-boot', 'aria-hidden': 'true' }, '> TERMINAL DES CRÉATEURS · ARCHIVES 2026 · OK'),
    h('blockquote', { class: 'final-quote' }, `« ${content.finalRoom.message} »`),
    tabs, view);
}
