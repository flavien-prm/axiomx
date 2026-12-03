// Emplacement pour un fournisseur IA distant.
// Le navigateur n'appelle JAMAIS directement une API d'IA avec une clé : il appelle un proxy serveur
// (URL dans <meta name="guide-endpoint">) qui, lui, détient la clé. Si le proxy est absent, lent ou en
// erreur, on retombe sur le moteur local : la visite ne dépend jamais du réseau.
//
// Contrat attendu du proxy : POST { task, payload } -> 200 { text }
//   task "rephrase" : reformuler un texte du Croupier pour ce visiteur (payload : { text, profile })
// Le choix de la salle et la validation des énigmes restent locaux (déterministes et vérifiables).

const TIMEOUT_MS = 2500;

export class ApiGuideProvider {
  constructor(endpoint, fallback) {
    this.endpoint = endpoint;
    this.fallback = fallback;
  }

  async rephrase(text, profile) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'rephrase', payload: { text, profile: { falc: profile.falc, readCount: profile.readCount } } }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(String(res.status));
      const { text: out } = await res.json();
      return typeof out === 'string' && out.trim() ? out : text;
    } catch {
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
}
