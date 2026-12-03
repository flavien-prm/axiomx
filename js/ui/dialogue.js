// Boîte de dialogue RPG en bas de l'écran : déploiement, texte tapé à la machine, pages, curseur ▼.
// Accessibilité : le texte complet part tout de suite dans une zone aria-live ; le texte tapé est aria-hidden.
import { sound } from './sound.js';

const PAGE = 170; // caractères par page environ

/** Découpe un texte en pages, aux fins de phrase si possible. */
function paginate(text) {
  const sentences = text.match(/[^.!?…»]+[.!?…»]*\s*/g) ?? [text];
  const pages = [];
  let cur = '';
  for (const s of sentences) {
    if (cur && (cur + s).length > PAGE) {
      pages.push(cur.trim());
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) pages.push(cur.trim());
  return pages;
}

export function createDialogue({ box, isReduced }) {
  const speakerEl = box.querySelector('[data-speaker]');
  const imgEl = box.querySelector('[data-speaker-img]');
  const typedEl = box.querySelector('[data-dialogue-typed]');
  const liveEl = box.querySelector('[data-dialogue]');
  const nextBtn = box.querySelector('[data-dialogue-next]');
  let pages = [];
  let page = 0;
  let shown = 0;
  let timer = null;
  let doneAt = 0;

  const typing = () => shown < (pages[page]?.length ?? 0);

  function tick() {
    const text = pages[page];
    shown = Math.min(text.length, shown + 2);
    typedEl.textContent = text.slice(0, shown);
    if (shown % 6 === 0) sound.blip?.();
    if (typing()) timer = setTimeout(tick, 22);
    else finishPage();
  }

  function finishPage() {
    clearTimeout(timer);
    shown = pages[page].length;
    typedEl.textContent = pages[page];
    box.classList.add('is-ready');
    nextBtn.setAttribute('aria-label', page < pages.length - 1 ? 'Suite du dialogue' : 'Fermer le dialogue');
    doneAt = performance.now();
  }

  function showPage(i) {
    page = i;
    shown = 0;
    box.classList.remove('is-ready');
    box.dataset.more = i < pages.length - 1 ? 'true' : 'false';
    clearTimeout(timer);
    if (isReduced()) finishPage();
    else tick();
  }

  function close() {
    clearTimeout(timer);
    box.classList.remove('is-open');
    box.hidden = true;
    pages = [];
  }

  /** Avance : termine la page en cours, passe à la suivante, ou ferme. Renvoie false si la boîte était fermée. */
  function advance() {
    if (box.hidden) return false;
    if (typing()) finishPage();
    else if (page < pages.length - 1) showPage(page + 1);
    else close();
    return true;
  }

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    advance();
  });
  box.addEventListener('click', () => advance());

  return {
    say(text, { speaker, img }) {
      speakerEl.textContent = speaker;
      imgEl.src = img;
      imgEl.classList.toggle('is-strip', /npc-/.test(img)); // PNJ : bande de 6 images, on n'en montre qu'une
      imgEl.classList.toggle('is-sheet', /assets\/npc\//.test(img)); // PNJ RPG : planche 3 × 4, image de face
      liveEl.textContent = `${speaker} : ${text}`;
      pages = paginate(text);
      const wasHidden = box.hidden;
      box.hidden = false;
      if (wasHidden) {
        box.classList.remove('is-open');
        void box.offsetWidth; // relance l'animation de déploiement
      }
      box.classList.add('is-open');
      showPage(0);
    },
    advance,
    close,
    get open() {
      return !box.hidden;
    },
    /** Le joueur s'éloigne : la boîte se range si la dernière page est lue depuis un moment. */
    onPlayerMove() {
      if (!box.hidden && !typing() && page === pages.length - 1 && performance.now() - doneAt > 1500) close();
    },
  };
}
