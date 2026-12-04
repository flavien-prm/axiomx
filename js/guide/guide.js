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

    /**
     * Probabilités réelles de la roulette, affichées à côté de la roue.
     * « ??? » (salle secrète) : chance fixe tant qu'elle n'est pas trouvée.
     * Le reste se partage entre les galeries fermées, pondéré par le score du Croupier-guide
     * (nouveauté, affinité, confort, récit). Galeries toutes ouvertes : le reste ne donne rien.
     */
    spinOdds() {
      const secretRoom = state.content.secretRoom;
      const secret = secretRoom && !state.data.secretFound ? secretRoom.chance : 0;
      const p = profile();
      const locked = state.lockedRooms();
      const ranking = locked.length ? local.chooseRoom(p, locked).ranking : [];
      const weights = ranking.map((e) => Math.max(0.05, e.score));
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      const odds = Object.fromEntries(state.content.rooms.map((r) => [r.id, 0]));
      ranking.forEach((e, i) => { odds[e.room.id] = (1 - secret) * (weights[i] / total); });
      return { odds, secret, nothing: locked.length ? 0 : 1 - secret, ranking, profile: p };
    },

    /** Tire le résultat d'un lancer selon spinOdds() : { kind: 'room' | 'secret' | 'nothing', roomId, explanation }. */
    drawSpin() {
      const { odds, secret, ranking, profile: p } = this.spinOdds();
      let r = Math.random();
      if (r < secret) return { kind: 'secret', roomId: state.content.secretRoom.id };
      r -= secret;
      for (const e of ranking) {
        r -= odds[e.room.id];
        if (r < 0) return { kind: 'room', roomId: e.room.id, explanation: local.explainChoice(e, p) };
      }
      if (ranking.length) { // arrondi flottant : dernière galerie
        const e = ranking.at(-1);
        return { kind: 'room', roomId: e.room.id, explanation: local.explainChoice(e, p) };
      }
      const open = state.content.rooms;
      return { kind: 'nothing', roomId: open[Math.floor(Math.random() * open.length)].id };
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
