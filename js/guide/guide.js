// Façade du « Croupier-guide du futur ». Le reste du code ne parle qu'à ce module.
// Fournisseur local par défaut ; un fournisseur API (proxy serveur) peut reformuler les textes.
import { buildProfile } from './profile.js';
import { LocalGuideProvider, seeded } from './local-provider.js';
import { ApiGuideProvider } from './api-provider.js';

export function createGuide(state) {
  const local = new LocalGuideProvider(state.content);
  const endpoint = document.querySelector('meta[name="guide-endpoint"]')?.content?.trim();
  const api = endpoint ? new ApiGuideProvider(endpoint, local) : null;
  let bluffCounter = 0;

  const profile = () => buildProfile(state);
  const polish = async (text) => (api ? api.rephrase(text, profile()) : text);

  return {
    name: state.content.guide.name,
    profile,

    /** Choisit (en secret) la salle sur laquelle la roulette va tomber. */
    chooseNextRoom() {
      const candidates = state.lockedRooms();
      if (!candidates.length) return null;
      return local.chooseRoom(profile(), candidates);
    },

    adaptCard: (work) => local.adaptCard(work, profile()),
    hint: (work, puzzle, attempt, ctx) => local.hint(work, puzzle, attempt, ctx, profile()),
    heritageOptions: (work) => local.heritageOptions(work, seeded(state.data.seed + work.year)),
    makeBluff(work) {
      bluffCounter += 1;
      return local.makeBluff(work, profile(), seeded(state.data.seed + bluffCounter * 131 + work.year));
    },
    message: (key, vars) => local.message(key, vars, profile()),
    idleTip: (i) => local.idleTip(profile(), i),
    polish,
  };
}
