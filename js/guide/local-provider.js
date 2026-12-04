// Fournisseur local du Croupier-guide : un moteur de recommandation à base de règles pondérées
// et de modèles de phrases (data/guide.json). Aucun appel réseau, résultat déterministe pour un profil donné.

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const WEIGHTS = { novelty: 0.35, affinity: 0.25, comfort: 0.2, story: 0.2 };

export class LocalGuideProvider {
  constructor(content) {
    this.content = content;
    this.t = content.guide;
  }

  /** Remplit un modèle {text, falc} avec des variables. */
  say(template, vars = {}, falc = false) {
    const raw = (falc && template.falc) || template.text;
    return raw.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  }

  tagLabel(tag) {
    return this.t.tagLabels[tag] ?? tag;
  }

  list(labels) {
    if (labels.length <= 1) return labels.join('');
    return `${labels.slice(0, -1).join(', ')} et ${labels.at(-1)}`;
  }

  // ------------------------------------------------------------ roulette
  /**
   * Score de pertinence de chaque salle encore verrouillée :
   *   nouveauté  (0.35) part des thèmes de la salle jamais vus → parcours complémentaire
   *   affinité   (0.25) intérêt max du visiteur pour un thème de la salle (temps de lecture)
   *   confort    (0.20) proximité entre la difficulté de la salle et le niveau estimé du visiteur
   *   récit      (0.20) bonus aux trois grandes salles tant qu'elles ne sont pas toutes ouvertes
   * + une petite variation reproductible (±0.03) pour départager les ex æquo.
   */
  scoreRoom(room, profile) {
    const novelty = room.tags.filter((t) => !profile.tagsSeen.has(t)).length / room.tags.length;
    const affinity = Math.max(0, ...room.tags.map((t) => profile.interest[t] ?? 0));
    const level = 1 + 2 * profile.successRate; // 1 = en difficulté, 3 = très à l'aise
    const comfort = 1 - Math.abs(room.difficulty - level) / 2;
    const story = room.main && profile.mainUnlocked < 3 ? 1 : 0;
    const jitter = (seeded(profile.seed + profile.spins * 7919 + hash(room.id))() - 0.5) * 0.06;
    const factors = {
      novelty: WEIGHTS.novelty * novelty,
      affinity: WEIGHTS.affinity * affinity,
      comfort: WEIGHTS.comfort * comfort,
      story: WEIGHTS.story * story,
    };
    const score = Object.values(factors).reduce((a, b) => a + b, 0) + jitter;
    return { room, score, factors };
  }

  chooseRoom(profile, candidates) {
    const ranking = candidates.map((r) => this.scoreRoom(r, profile)).sort((a, b) => b.score - a.score);
    const best = ranking[0];
    return { roomId: best.room.id, ranking, explanation: this.explainChoice(best, profile) };
  }

  explainChoice({ room, factors }, profile) {
    const r = this.t.spinReasons;
    const falc = profile.falc;
    if (profile.spins === 0) return this.say(r.first, { room: room.name }, falc);
    const dominant = Object.entries(factors).sort((a, b) => b[1] - a[1])[0][0];
    const seenRooms = profile.unlocked.map((id) => this.content.roomsById[id]);
    const vars = {
      room: room.name,
      seen: this.list(seenRooms.map((s) => this.tagLabel(s.tags[0]))),
      missing: this.list(room.tags.filter((t) => !profile.tagsSeen.has(t)).slice(0, 2).map((t) => this.tagLabel(t))) || this.tagLabel(room.tags[0]),
      interest: this.tagLabel(profile.topInterest ?? room.tags[0]),
    };
    if (dominant === 'story') return this.say(r.story, vars, falc);
    if (dominant === 'affinity' && profile.topInterest) return this.say(r.affinity, vars, falc);
    if (dominant === 'comfort' && profile.attempts >= 3) {
      return this.say(profile.successRate < 0.6 ? r.comfort : r.challenge, vars, falc);
    }
    return this.say(r.complement, vars, falc);
  }

  // ------------------------------------------------------------ cartes
  /**
   * Adapte une carte au visiteur : version FALC, niveau de détail selon son rythme de lecture,
   * lien avec l'œuvre déjà restaurée la plus proche (étiquettes communes).
   */
  adaptCard(work, profile) {
    const falc = profile.falc;
    let level = 'standard';
    if (falc) level = 'falc';
    else if (profile.readCount >= 2 && profile.avgReadMs > 20000) level = 'complet';
    else if (profile.readCount >= 3 && profile.avgReadMs < 6000) level = 'essentiel';

    // Récit enrichi (plusieurs paragraphes) quand il existe ; rythme rapide : seulement le premier paragraphe
    const story = !falc && work.story?.length ? (level === 'essentiel' ? work.story.slice(0, 1) : work.story) : null;
    const body = falc ? work.falc : story ? story.join(' ') : work.why;
    const details = level === 'complet' || level === 'standard' ? work.details : null;

    let link = null;
    const candidates = profile.restoredWorks
      .filter((w) => w.id !== work.id)
      .map((w) => ({ w, shared: w.tags.filter((t) => work.tags.includes(t)) }))
      .filter((c) => c.shared.length)
      .sort((a, b) => b.shared.length - a.shared.length || (a.w.room === work.room) - (b.w.room === work.room));
    if (candidates.length) {
      const { w, shared } = candidates[0];
      link = this.say(this.t.link, {
        other: w.title, year: w.year, room: this.content.roomName(w.room), tag: this.tagLabel(shared[0]),
      }, falc);
    }
    return { level, body, story, details, link, context: this.contextualize(work, profile) };
  }

  contextualize(work, profile) {
    return this.say(this.t.heritage, {
      heritage: work.heritage.label, hyear: work.heritage.year, year: work.year, gap: work.year - work.heritage.year,
    }, profile.falc);
  }

  // ------------------------------------------------------------ indices progressifs
  /**
   * attempt 1 : encouragement + premier indice de la fiche
   * attempt 2 : deuxième indice, et une mauvaise option retirée
   * attempt 3+: indice factuel (année de l'héritage, premier élément de la frise), une autre option retirée
   */
  hint(work, puzzle, attempt, ctx = {}, profile = {}) {
    const h = this.t.hints;
    const falc = profile.falc;
    const hints = puzzle.hints ?? [];
    const out = { text: this.say(h.retry, {}, falc), eliminate: null };
    if (attempt === 1 && hints[0]) out.text += ` ${hints[0]}`;
    if (attempt === 2) out.text += ` ${hints[1] ?? hints[0] ?? ''}`;
    if (attempt >= 3) {
      out.text += ' ';
      out.text += puzzle.type === 'order' && ctx.first
        ? this.say(h.order, { first: ctx.first }, falc)
        : this.say(h.year, { hyear: work.heritage.year }, falc);
    }
    if (attempt >= 2 && ctx.wrongOptions?.length) {
      const option = ctx.wrongOptions[0];
      out.eliminate = option;
      out.text += ` ${this.say(h.eliminate, { option: option.label }, falc)}`;
    }
    return out;
  }

  /** Distracteurs pour « retrouver l'héritage » : héritages d'autres œuvres, de préférence d'une autre époque. */
  heritageOptions(work, rand) {
    const others = this.content.works
      .filter((w) => w.id !== work.id && w.heritage.label !== work.heritage.label)
      .sort(() => rand() - 0.5)
      .slice(0, 2)
      .map((w) => ({ label: `${w.heritage.label} (${w.heritage.year})`, correct: false }));
    const options = [{ label: `${work.heritage.label} (${work.heritage.year})`, correct: true }, ...others];
    return options.sort(() => rand() - 0.5);
  }

  // ------------------------------------------------------------ Vrai ou bluff ?
  /**
   * Le Croupier bluffe plus souvent si le visiteur le démasque facilement, moins s'il se fait avoir :
   * probabilité de bluff = 0.5 + 0.1 × (démasqués − piégés), bornée entre 0.3 et 0.7.
   */
  makeBluff(work, profile, rand) {
    const b = this.t.bluff;
    const falc = profile.falc;
    const pBluff = Math.min(0.7, Math.max(0.3, 0.5 + 0.1 * (profile.bluffCaught - profile.bluffFooled)));
    const isBluff = rand() < pBluff;
    const vars = { title: work.title, heritage: work.heritage.label, hyear: work.heritage.year };
    let statement;
    if (!isBluff) statement = this.say(b.true, vars, falc);
    else if (rand() < 0.5) {
      const shift = (3 + Math.floor(rand() * 10)) * (rand() < 0.5 ? -1 : 1);
      statement = this.say(b.wrongYear, { ...vars, fakeYear: work.heritage.year + shift }, falc);
    } else {
      const other = this.content.works.filter((w) => w.heritage.label !== work.heritage.label)[Math.floor(rand() * (this.content.works.length - 1))];
      statement = this.say(b.wrongHeritage, { ...vars, fakeHeritage: `${other.heritage.label}, en ${other.heritage.year}` }, falc);
    }
    const say = this.say.bind(this);
    return {
      intro: say(b.intro, {}, falc),
      statement,
      isTrue: !isBluff,
      verdict(saidTrue) {
        const right = saidTrue === !isBluff;
        const key = isBluff ? (right ? 'caught' : 'missedBluff') : (right ? 'trusted' : 'fooled');
        return { right, text: say(b[key], { fact: work.heritage.fact }, falc) };
      },
    };
  }

  // ------------------------------------------------------------ messages de parcours
  message(key, vars = {}, profile = {}) {
    const tpl = this.t[key];
    return tpl ? this.say(tpl, vars, profile.falc) : '';
  }

  idleTip(profile, index) {
    const tips = this.t.idle;
    return this.say(tips[index % tips.length], {}, profile.falc);
  }
}
