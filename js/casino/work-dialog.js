// Fiche d'une œuvre : le tableau en grand et son cartel complet, adapté au visiteur par le Croupier-guide.
// Quand l'œuvre vient d'être restaurée : effet « objet obtenu » (rayons dorés, le voile se lève).
import { h } from '../ui/dom.js';
import { speakButton, stopSpeaking } from '../a11y/speech.js';
import { sound } from '../ui/sound.js';

const RARITY = { commune: 'Commune', rare: 'Rare', legendaire: 'Légendaire' };

/** Le tableau : image fournie, ou toile composée (icône sur fond de la galerie). */
export function workArt(work, { big = true } = {}) {
  return h('figure', { class: `work-art-frame rarity--${work.rarity}` },
    work.image
      ? h('img', { class: 'work-art-img', src: big ? work.image : work.image.replace('.jpg', '-mini.jpg'), alt: work.alt, decoding: 'async' })
      : h('div', { class: `work-art-canvas painting-canvas--${work.room}`, role: 'img', 'aria-label': work.alt }, h('span', { 'aria-hidden': 'true' }, work.icon)),
    h('figcaption', { class: 'work-art-caption' }, `${work.title} · ${work.year}`));
}

export function createWorkDialog({ dialog, content, state, guide, onClose }) {
  const body = dialog.querySelector('[data-work-content]');
  let current = null;
  let readStart = 0;

  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    stopSpeaking();
    if (current && readStart) state.addTime('readTime', current.id, performance.now() - readStart);
    readStart = 0;
    const work = current;
    current = null;
    dialog.classList.remove('is-item-get');
    onClose?.(work);
  });

  function cartel(work) {
    const card = guide.adaptCard(work);
    const roomName = content.roomName(work.room);
    const speech = () => [
      `${work.title}, ${work.year}.`, work.subtitle ?? '', card.body,
      card.details && card.level !== 'essentiel' ? card.details : '',
      `Héritage : ${work.heritage.label}, ${work.heritage.year}. ${work.heritage.fact}`,
    ].join(' ');
    const details = card.details
      ? (card.level === 'complet'
        ? h('p', { class: 'cartel-details' }, h('strong', {}, 'Détail technique : '), card.details)
        : h('details', {}, h('summary', {}, 'Détail technique'), h('p', {}, card.details)))
      : null;
    const notes = [card.context, card.link].filter(Boolean);
    return h('div', { class: 'cartel' },
      h('p', { class: 'cartel-meta' }, `${roomName} · `, h('span', { class: `rarity-badge rarity--${work.rarity}` }, RARITY[work.rarity]),
        ' ', h('span', { class: `truth-badge ${work.real ? 'is-real' : 'is-future'}` }, work.real ? 'Fait réel' : 'Anticipation')),
      h('h2', { id: 'work-title', class: 'cartel-title' }, work.title),
      work.subtitle ? h('p', { class: 'cartel-subtitle' }, work.subtitle) : null,
      h('p', { class: 'cartel-year' }, String(work.year)),
      h('p', { class: 'cartel-inventors' }, h('strong', {}, work.real ? 'Inventeurs : ' : 'Créateurs (2046) : '), work.inventors),
      card.story
        ? h('div', { class: 'cartel-story' }, card.story.map((p) => h('p', { class: 'cartel-body' }, p)))
        : h('p', { class: 'cartel-body' }, card.body),
      details,
      h('p', { class: 'cartel-heritage' }, h('strong', {}, 'Héritage réel : '), `${work.heritage.label}, ${work.heritage.year}.`),
      h('p', { class: 'cartel-fact' }, work.heritage.fact),
      notes.length ? h('aside', { class: 'croupier-note', 'aria-label': 'Note du Croupier-guide' },
        h('img', { src: 'assets/tiles/croupier.png', alt: '' }),
        h('p', {}, notes.join(' '))) : null,
      speakButton(speech));
  }

  function show(work, { justRestored = false } = {}) {
    current = work;
    body.replaceChildren(h('div', { class: 'work-sheet' }, workArt(work), cartel(work)));
    dialog.classList.toggle('is-item-get', justRestored);
    if (justRestored) sound.flip();
    readStart = performance.now();
    const title = body.querySelector('#work-title');
    title.setAttribute('tabindex', '-1');
    if (!dialog.open) dialog.showModal();
    title.focus();
  }

  return {
    open: (work) => show(work),
    reveal: (work) => show(work, { justRestored: true }),
    cartel,
    get current() {
      return current;
    },
  };
}
