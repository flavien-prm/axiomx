// Fiche d'une œuvre : la carte face cachée (souvenir effacé) qui se retourne une fois l'énigme résolue,
// puis le cartel complet, adapté au visiteur par le Croupier-guide.
import { h } from '../ui/dom.js';
import { renderPuzzle } from './puzzles.js';
import { speakButton, stopSpeaking } from '../a11y/speech.js';
import { maskTitle } from '../game/rooms.js';
import { sound } from '../ui/sound.js';
import { announce } from '../a11y/announcer.js';

const RARITY = { commune: 'Commune', rare: 'Rare', legendaire: 'Légendaire' };

export function createWorkDialog({ dialog, content, state, guide, onRestored, onClose }) {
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
    onClose?.(work);
  });

  function flipCard(work, flipped) {
    return h('div', { class: `flip-card${flipped ? ' is-flipped' : ''}` },
      h('div', { class: 'flip-inner' },
        h('div', { class: 'flip-face flip-front', 'aria-hidden': flipped ? 'true' : null },
          h('span', { class: 'flip-art', 'aria-hidden': 'true' }, work.icon),
          h('span', { class: 'flip-mask' }, maskTitle(work.title))),
        h('div', { class: `flip-face flip-back rarity--${work.rarity}`, 'aria-hidden': flipped ? null : 'true' },
          h('span', { class: 'flip-art', role: 'img', 'aria-label': work.alt }, work.icon),
          h('span', { class: 'flip-title' }, work.title),
          h('span', { class: 'flip-year' }, String(work.year)))));
  }

  function cartel(work) {
    const card = guide.adaptCard(work);
    const roomName = content.roomName(work.room);
    const speech = () => [
      `${work.title}, ${work.year}.`, card.body,
      card.details && card.level !== 'essentiel' ? card.details : '',
      `Héritage : ${work.heritage.label}, ${work.heritage.year}. ${work.heritage.fact}`,
    ].join(' ');
    const details = card.details
      ? (card.level === 'complet'
        ? h('p', {}, card.details)
        : h('details', {}, h('summary', {}, 'Pour aller plus loin'), h('p', {}, card.details)))
      : null;
    const notes = [card.context, card.link].filter(Boolean);
    return h('div', { class: 'cartel' },
      h('p', { class: 'cartel-meta' }, `${roomName} · `, h('span', { class: `rarity-badge rarity--${work.rarity}` }, RARITY[work.rarity])),
      h('h2', { id: 'work-title', class: 'cartel-title' }, work.title),
      h('p', { class: 'cartel-year' }, String(work.year)),
      h('p', { class: 'cartel-inventors' }, h('strong', {}, 'Inventeurs : '), work.inventors),
      h('p', { class: 'cartel-body' }, card.body),
      details,
      h('p', { class: 'cartel-heritage' }, h('strong', {}, 'Héritage : '), `${work.heritage.label}, ${work.heritage.year}.`),
      h('p', { class: 'cartel-fact' }, work.heritage.fact),
      notes.length ? h('aside', { class: 'croupier-note', 'aria-label': 'Note du Croupier-guide' },
        h('img', { src: 'assets/tiles/croupier.png', alt: '' }),
        h('p', {}, notes.join(' '))) : null,
      speakButton(speech));
  }

  function showCartel(work, { justRestored = false } = {}) {
    const card = flipCard(work, !justRestored);
    body.replaceChildren(card, cartel(work));
    // « Objet obtenu » façon Zelda : fond assombri, rayons qui tournent, la carte s'élève
    dialog.classList.toggle('is-item-get', justRestored);
    if (justRestored) {
      // La carte se retourne (instantané si les animations sont réduites, voir CSS)
      setTimeout(() => card.classList.add('is-flipped'), 60);
      sound.flip();
    }
    readStart = performance.now();
    body.querySelector('#work-title').setAttribute('tabindex', '-1');
    body.querySelector('#work-title').focus();
  }

  function showPuzzle(work) {
    dialog.classList.remove('is-item-get');
    body.replaceChildren(
      flipCard(work, false),
      h('h2', { id: 'work-title', class: 'cartel-title' }, 'Souvenir effacé, à restaurer'),
      h('p', { class: 'muted' }, `Salle : ${content.roomName(work.room)} · Cartel abîmé : « ${maskTitle(work.title)} »`),
      renderPuzzle(work, {
        guide, state, content,
        onSolved: ({ firstTry }) => {
          const result = state.restore(work, { firstTry });
          showCartel(work, { justRestored: true });
          announce(`Souvenir restauré : ${work.title}, ${work.year}. Plus ${result.gained} jetons de mémoire.`);
          onRestored?.(work, result);
        },
      }),
    );
  }

  return {
    open(work) {
      current = work;
      if (state.isRestored(work.id)) showCartel(work);
      else showPuzzle(work);
      if (!dialog.open) dialog.showModal();
    },
    /** Utilisé quand une œuvre est restaurée hors de la fiche (objet rapporté à un PNJ). */
    reveal(work) {
      current = work;
      showCartel(work, { justRestored: true });
      if (!dialog.open) dialog.showModal();
    },
    cartel,
    get current() {
      return current;
    },
  };
}
