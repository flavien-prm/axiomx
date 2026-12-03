// Les trois jetons Tux cachés : dans le Grand Hall (derrière le palmier), dans l'interface (le journal de bord du menu,
// le « prompt de l'obscure IA ») et dans la Galerie de la Terre (derrière la station de réception).
// Une fois les trois réunis, une porte secrète apparaît dans le Grand Hall.
import { announce } from '../a11y/announcer.js';
import { sound } from '../ui/sound.js';

export const TOKEN_PLACES = {
  hall: 'derrière le palmier du Grand Hall',
  footer: 'dans le journal de bord du menu ☰ (rubrique « À propos »)',
  terre: 'derrière la station de réception de la Galerie de la Terre',
};

export function createSecretTokens({ state, say }) {
  function collect(id) {
    if (!state.collectPinguToken(id)) return;
    sound.chip();
    const count = state.data.pinguTokens.length;
    const msg = count >= 3
      ? 'Trois jetons Tux ! Une porte secrète vient d\'apparaître dans le Grand Hall, à droite…'
      : `Jeton Tux trouvé ${TOKEN_PLACES[id]} (${count}/3). D'autres se cachent encore…`;
    say(msg);
    announce(msg);
    syncFooter();
  }

  function syncFooter() {
    const btn = document.querySelector('[data-pingu-token="footer"]');
    if (btn && state.data.pinguTokens.includes('footer')) {
      const span = document.createElement('span');
      span.className = 'footer-token is-found';
      span.textContent = 'obscure';
      btn.replaceWith(span);
    }
  }

  document.querySelector('[data-pingu-token="footer"]')?.addEventListener('click', () => collect('footer'));
  syncFooter();
  return { collect };
}
