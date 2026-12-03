// Mode « Visite libre » : tout le musée consultable sans jeu, au clavier ou au lecteur d'écran.
// Toutes les œuvres sont lisibles, même celles qui ne sont pas encore restaurées en jeu.
import { h } from '../ui/dom.js';
import { achievementForm } from './creators.js';
import { workArt } from '../casino/work-dialog.js';

export function createFreeTour({ section, content, state, guide, workDialog }) {
  const nav = section.querySelector('[data-free-nav]');
  const view = section.querySelector('[data-free-view]');
  const order = content.works.map((w) => w.id);
  let currentId = null;

  function renderNav() {
    nav.replaceChildren(
      ...content.rooms.map((room) => h('section', { class: 'free-room' },
        h('h3', {}, room.name),
        h('p', { class: 'muted' }, state.prefs.falc ? room.falc : room.theme),
        h('ul', {}, content.worksByRoom[room.id].map((w) => h('li', {},
          h('a', {
            href: `#oeuvre-${w.id}`,
            'aria-current': currentId === w.id ? 'true' : null,
            onclick: (e) => {
              e.preventDefault();
              show(w.id);
            },
          }, `${w.year} · ${w.title}`, state.isRestored(w.id) ? h('span', { class: 'visually-hidden' }, ' (restaurée en jeu)') : null)))))),
      h('section', { class: 'free-room' },
        h('h3', {}, content.finalRoom.name),
        h('ul', {}, h('li', {}, h('a', {
          href: '#pavillon',
          onclick: (e) => {
            e.preventDefault();
            showFinal();
          },
        }, "Le livre d'or et le message de Tux")))),
    );
  }

  function show(id) {
    currentId = id;
    const work = content.worksById[id];
    const i = order.indexOf(id);
    const prev = content.worksById[order[(i - 1 + order.length) % order.length]];
    const next = content.worksById[order[(i + 1) % order.length]];
    view.replaceChildren(
      h('div', { class: 'free-work-art' }, workArt(work, { big: true })),
      workDialog.cartel(work),
      h('nav', { class: 'free-pager', 'aria-label': 'Œuvre précédente ou suivante' },
        h('button', { type: 'button', onclick: () => show(prev.id) }, `← ${prev.title}`),
        h('button', { type: 'button', onclick: () => show(next.id) }, `${next.title} →`)),
    );
    // L'identifiant « work-title » appartient à la fiche modale : on le rend unique ici
    view.querySelector('#work-title')?.setAttribute('id', 'free-work-title');
    renderNav();
    view.focus();
  }

  function showFinal() {
    currentId = null;
    view.replaceChildren(
      h('h3', { id: 'free-work-title' }, content.finalRoom.name),
      h('p', {}, content.finalRoom.description ?? content.finalRoom.theme ?? ''),
      h('blockquote', { class: 'final-quote' }, `« ${content.finalRoom.message} »`),
      achievementForm(state),
    );
    renderNav();
    view.focus();
  }

  return {
    open(workId) {
      renderNav();
      if (workId) show(workId);
      else if (!view.childElementCount) {
        view.replaceChildren(h('p', {}, 'Choisis une œuvre dans la liste, ou laisse le hasard décider avec « Visite surprise ».'),
          h('p', { class: 'muted' }, guide.message('intro')));
      }
    },
    surprise() {
      const pick = content.works[Math.floor(Math.random() * content.works.length)];
      show(pick.id);
    },
  };
}
