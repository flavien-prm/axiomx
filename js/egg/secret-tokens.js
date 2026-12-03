// Les trois jetons Tux cachés : dans le village (derrière les sapins), dans l'interface (le journal de bord du menu,
// le « prompt de l'obscure IA ») et dans la Galerie des Heureux Hasards (placard à code).
// Une fois les trois réunis, une porte secrète apparaît dans le hub.
import { announce } from '../a11y/announcer.js';
import { sound } from '../ui/sound.js';

export const TOKEN_PLACES = {
  village: 'derrière les ifs taillés de la cour',
  footer: 'dans le journal de bord du menu ☰ (rubrique « À propos »)',
  hasards: 'dans le placard du chat de la Galerie des Heureux Hasards',
};

export function createSecretTokens({ state, say }) {
  function collect(id) {
    if (!state.collectPinguToken(id)) return;
    sound.chip();
    const count = state.data.pinguTokens.length;
    const msg = count >= 3
      ? 'Trois jetons Tux ! Une porte secrète vient d\'apparaître dans le Casino du Futur…'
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
