// Énigmes des œuvres : chaque énigme est un <form> HTML (le « terminal d'énigme »).
// Pas de game over : en cas d'erreur, le Croupier donne un indice progressif et on réessaie.
import { h } from '../ui/dom.js';
import { sound } from '../ui/sound.js';
import { roomWorks } from '../game/rooms.js';

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function renderPuzzle(work, { guide, state, content, onSolved }) {
  const puzzle = work.puzzle;
  let attempt = 0;
  const hintBox = h('p', { class: 'hint', 'aria-live': 'polite' });
  const wrap = h('div', { class: `puzzle puzzle--${puzzle.type}` });

  const fail = (ctx = {}) => {
    attempt += 1;
    state.recordAttempt(work, false);
    sound.wrong();
    const hint = guide.hint(work, puzzle, attempt, ctx);
    hintBox.replaceChildren(h('img', { src: 'assets/tiles/croupier.png', alt: '', class: 'hint-portrait' }), h('span', {}, hint.text));
    return hint;
  };
  const succeed = () => {
    state.recordAttempt(work, true);
    onSolved({ firstTry: attempt === 0 });
  };

  const builders = { choice, heritage, bluff, order, sort, fetch };
  wrap.append(builders[puzzle.type](), hintBox);
  return wrap;

  // ------------------------------------------------------------ question à choix
  function choiceForm(question, options, isCorrect) {
    const name = `q-${work.id}`;
    const form = h('form', { class: 'puzzle-form' },
      h('fieldset', {},
        h('legend', {}, question),
        options.map((opt, i) => h('label', { class: 'option' },
          h('input', { type: 'radio', name, value: String(i), required: true }), ` ${opt.label}`))),
      h('button', { type: 'submit', class: 'button-casino' }, 'Valider'));
    const eliminated = new Set();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const i = Number(new FormData(form).get(name));
      if (isCorrect(i)) return succeed();
      eliminated.add(i);
      const wrongOptions = options
        .map((o, idx) => ({ ...o, idx }))
        .filter((o) => !isCorrect(o.idx) && !eliminated.has(o.idx));
      const hint = fail({ wrongOptions });
      const input = form.querySelectorAll('input')[i];
      input.disabled = true;
      input.checked = false;
      input.parentElement.classList.add('is-wrong');
      if (hint.eliminate) {
        const other = form.querySelectorAll('input')[hint.eliminate.idx];
        other.disabled = true;
        other.parentElement.classList.add('is-wrong');
        eliminated.add(hint.eliminate.idx);
      }
      form.querySelector('input:not(:disabled)')?.focus();
    });
    return form;
  }

  function choice() {
    const options = puzzle.options.map((label) => ({ label }));
    return choiceForm(puzzle.question, options, (i) => i === puzzle.answer);
  }

  // ------------------------------------------------------------ retrouver l'héritage
  function heritage() {
    const options = guide.heritageOptions(work);
    return choiceForm(`Quelle découverte d'aujourd'hui a rendu possible « ${work.title} » ?`, options, (i) => options[i]?.correct);
  }

  // ------------------------------------------------------------ Vrai ou bluff ?
  function bluff() {
    const box = h('div', { class: 'bluff' });
    const deal = () => {
      const b = guide.makeBluff(work);
      const answer = (saidTrue) => {
        const v = b.verdict(saidTrue);
        state.data.profile[v.right ? 'bluffCaught' : 'bluffFooled'] += 1;
        if (v.right) {
          box.querySelectorAll('button').forEach((btn) => { btn.disabled = true; });
          box.append(h('p', { class: 'bluff-verdict is-right', role: 'status' }, v.text));
          setTimeout(succeed, 1400);
        } else {
          fail();
          hintBox.append(h('span', {}, ` ${v.text} Nouvelle donne !`));
          deal();
        }
      };
      box.replaceChildren(
        h('p', { class: 'bluff-intro' }, h('strong', {}, 'Vrai ou bluff ? '), b.intro),
        h('blockquote', { class: 'bluff-statement' }, b.statement),
        h('div', { class: 'bluff-actions' },
          h('button', { type: 'button', class: 'button-casino', onclick: () => answer(true) }, 'C\'est vrai'),
          h('button', { type: 'button', class: 'button-bluff', onclick: () => answer(false) }, 'C\'est du bluff !')),
      );
    };
    deal();
    return box;
  }

  // ------------------------------------------------------------ remettre dans l'ordre sur la frise
  function order() {
    const pool = roomWorks(content, state, work.room).filter((w) => w.id !== work.id);
    const items = shuffle([work, ...shuffle(pool).slice(0, 2)]);
    const sorted = [...items].sort((a, b) => a.year - b.year);
    if (items.every((w, i) => w === sorted[i])) items.reverse();
    const list = h('ol', { class: 'order-list' });
    const draw = () => {
      list.replaceChildren(...items.map((w, i) => h('li', {},
        h('span', { class: 'order-title' }, `${w.icon} ${w.title}`),
        h('span', { class: 'order-buttons' },
          h('button', { type: 'button', 'aria-label': `Monter « ${w.title} »`, disabled: i === 0, onclick: () => move(i, -1) }, '▲'),
          h('button', { type: 'button', 'aria-label': `Descendre « ${w.title} »`, disabled: i === items.length - 1, onclick: () => move(i, 1) }, '▼')))));
    };
    const move = (i, d) => {
      [items[i], items[i + d]] = [items[i + d], items[i]];
      draw();
      list.querySelectorAll('li')[i + d].querySelector(`button:nth-child(${d < 0 ? 1 : 2})`)?.focus();
    };
    draw();
    const form = h('form', { class: 'puzzle-form' },
      h('p', { class: 'puzzle-question' }, 'Remets ces œuvres dans l\'ordre de la frise, de la plus ancienne à la plus récente.'),
      list,
      h('button', { type: 'submit', class: 'button-casino' }, 'Valider l\'ordre'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (items.every((w, i) => w.year === sorted[i].year)) return succeed();
      fail({ first: sorted[0].title });
    });
    return form;
  }

  // ------------------------------------------------------------ trier (salle Terre)
  function sort() {
    const form = h('form', { class: 'puzzle-form' },
      h('p', { class: 'puzzle-question' }, puzzle.intro),
      puzzle.items.map((item, i) => h('p', { class: 'sort-row' },
        h('label', { for: `sort-${i}` }, item.label),
        h('select', { id: `sort-${i}`, name: `sort-${i}`, required: true },
          h('option', { value: '' }, '— Choisir —'),
          puzzle.bins.map((bin, b) => h('option', { value: String(b) }, bin))))),
      h('button', { type: 'submit', class: 'button-casino' }, 'Nourrir les drones'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const rows = puzzle.items.map((item, i) => ({ item, select: form[`sort-${i}`] }));
      rows.forEach(({ item, select }) => select.setAttribute('aria-invalid', String(Number(select.value) !== item.bin)));
      if (rows.every(({ item, select }) => Number(select.value) === item.bin)) return succeed();
      fail();
      rows.find(({ item, select }) => Number(select.value) !== item.bin)?.select.focus();
    });
    return form;
  }

  // ------------------------------------------------------------ objet à rapporter à un PNJ
  function fetch() {
    const npc = content.roomsById[work.room].npcs.find((n) => n.id === puzzle.npc);
    const has = state.hasItem(puzzle.item);
    return h('div', { class: 'puzzle-form' },
      h('p', { class: 'puzzle-question' }, has
        ? `Tu as ${puzzle.itemLabel} ! Va la rapporter à ${npc.name.split(',')[0]}.`
        : `Pour restaurer ce souvenir, retrouve ${puzzle.itemLabel} et rapporte-la à ${npc.name.split(',')[0]}.`),
      h('p', { class: 'muted' }, puzzle.hints[0]));
  }
}
