// Profil du visiteur, calculé à partir de la progression sauvegardée.
// C'est l'entrée unique du Croupier-guide : il ne lit jamais l'état brut directement.

export function buildProfile(state) {
  const { content, data } = state;
  const p = data.profile;
  const restoredWorks = Object.keys(data.restored).map((id) => content.worksById[id]).filter(Boolean);

  // Thèmes déjà couverts : étiquettes des salles ouvertes + des œuvres restaurées.
  const tagsSeen = new Set();
  for (const id of data.unlocked) content.roomsById[id]?.tags.forEach((t) => tagsSeen.add(t));
  for (const w of restoredWorks) w.tags.forEach((t) => tagsSeen.add(t));

  // Intérêt par étiquette = temps de lecture des cartels de ce thème, normalisé entre 0 et 1.
  const raw = {};
  for (const [workId, ms] of Object.entries(p.readTime)) {
    const w = content.worksById[workId];
    if (w) w.tags.forEach((t) => { raw[t] = (raw[t] ?? 0) + ms; });
  }
  const maxRead = Math.max(1, ...Object.values(raw));
  const interest = Object.fromEntries(Object.entries(raw).map(([t, ms]) => [t, ms / maxRead]));

  const reads = Object.values(p.readTime);
  const fails = Object.values(p.fails).reduce((a, b) => a + b, 0);
  const successes = restoredWorks.length;

  return {
    seed: data.seed,
    spins: data.spins,
    unlocked: [...data.unlocked],
    mainUnlocked: data.unlocked.filter((id) => content.roomsById[id]?.main).length,
    restoredWorks,
    tagsSeen,
    interest,
    topInterest: Object.entries(interest).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    avgReadMs: reads.length ? reads.reduce((a, b) => a + b, 0) / reads.length : 0,
    readCount: reads.length,
    attempts: p.attempts,
    successRate: p.attempts ? successes / Math.max(successes, p.attempts) : 0.5,
    failsByRoom: { ...p.fails },
    totalFails: fails,
    bluffCaught: p.bluffCaught,
    bluffFooled: p.bluffFooled,
    falc: Boolean(data.prefs.falc),
  };
}
