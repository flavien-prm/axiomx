// Progression et mémoire du musée : un seul objet sérialisable, sauvegardé en local.
import { loadSave, writeSave } from './store.js';

export const DONE_RATIO = 1; // une galerie est « terminée » quand tous ses souvenirs sont restaurés

function freshState(prefs) {
  return {
    version: 2,
    introSeen: false,
    unlocked: [], // salles ouvertes par la roulette, dans l'ordre
    restored: {}, // idŒuvre -> { at, attempts }
    tokens: 0, // jetons de mémoire gagnés (jamais dépensés)
    frames: ['simple'],
    frame: 'simple',
    announcedDone: [],
    jackpots: [],
    spins: 0,
    ephemeralVisits: 0,
    inventory: [],
    switches: {}, // leviers, portes à code…
    pinguTokens: [],
    panicBest: 0,
    myAchievement: null,
    bluffWon: [],
    finalSeen: false,
    secretFound: false, // la roulette est tombée sur « ??? » : la salle secrète est ouverte
    secretSeen: [], // vitrines de la salle secrète déjà lues
    parlorWins: [], // mini-jeux des tableaux de la salle secrète déjà gagnés
    profile: { roomTime: {}, readTime: {}, fails: {}, attempts: 0, firstTry: 0, bluffCaught: 0, bluffFooled: 0 },
    prefs: prefs ?? { falc: false, textScale: 1, contrast: false, reduceMotion: null, sound: false, music: true, touch: null },
    seed: Math.floor(Math.random() * 1e9),
  };
}

export class MuseumState extends EventTarget {
  constructor(content) {
    super();
    this.content = content;
    const saved = loadSave();
    // Version 2 : nouveau plan du musée (grand hall + 4 galeries) ; une ancienne sauvegarde repart de zéro en gardant les préférences
    this.data = saved?.version === 2 ? { ...freshState(), ...saved } : freshState(saved?.prefs);
    this.saveTimer = 0;
  }

  // ---------- persistance
  commit(reason = 'change') {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => writeSave(this.data), 150);
    this.dispatchEvent(new CustomEvent('change', { detail: { reason } }));
  }

  reset() {
    this.data = freshState(this.data.prefs);
    writeSave(this.data);
    this.dispatchEvent(new CustomEvent('change', { detail: { reason: 'reset' } }));
  }

  /** Mode test (?unlock=true) : toutes les salles ouvertes, toutes les œuvres restaurées, jetons Tux trouvés. */
  unlockAll() {
    const d = this.data;
    d.introSeen = true;
    d.unlocked = this.content.rooms.map((r) => r.id);
    d.spins = Math.max(d.spins, d.unlocked.length);
    for (const w of this.content.works) d.restored[w.id] ??= { at: Date.now(), attempts: 1 };
    d.pinguTokens = ['hall', 'footer', 'terre'];
    d.announcedDone = this.content.rooms.map((r) => r.id);
    d.jackpots = this.content.rooms.map((r) => r.id);
    d.tokens = Math.max(d.tokens, 120);
    d.secretFound = true;
    this.checkFrames();
    this.commit('unlock');
  }

  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }

  get prefs() {
    return this.data.prefs;
  }

  setPref(key, value) {
    this.data.prefs[key] = value;
    this.commit('prefs');
  }

  // ---------- salles
  isUnlocked(roomId) {
    if (roomId === 'hall') return true;
    if (roomId === this.content.finalRoom.id) return this.finalUnlocked();
    if (roomId === this.content.secretRoom?.id) return this.data.secretFound;
    return this.data.unlocked.includes(roomId);
  }

  lockedRooms() {
    return this.content.rooms.filter((r) => !this.data.unlocked.includes(r.id));
  }

  roomProgress(roomId) {
    const works = this.content.worksByRoom[roomId] ?? [];
    const done = works.filter((w) => this.data.restored[w.id]).length;
    const goal = this.content.goalOf(roomId);
    const ratio = goal ? Math.min(1, done / goal) : 0;
    return { done, goal, ratio, left: Math.max(0, Math.ceil(goal * DONE_RATIO) - done) };
  }

  isRoomDone(roomId) {
    return this.roomProgress(roomId).ratio >= DONE_RATIO;
  }

  finalUnlocked() {
    return this.content.rooms.every((r) => this.data.unlocked.includes(r.id) && this.isRoomDone(r.id));
  }

  /**
   * La roulette ne se relance que quand chaque galerie ouverte est restaurée.
   * Tant que la case « ??? » n'est pas sortie, elle reste jouable, même galeries toutes ouvertes.
   */
  spinStatus() {
    if (!this.lockedRooms().length && this.data.secretFound) return { ok: false, reason: 'allUnlocked' };
    const pending = this.data.unlocked.find((id) => !this.isRoomDone(id));
    if (pending) return { ok: false, reason: 'cannotSpin', room: pending, left: this.roomProgress(pending).left };
    return { ok: true };
  }

  unlockSecret() {
    if (this.data.secretFound) return;
    this.data.secretFound = true;
    this.data.spins += 1;
    this.commit('secret');
  }

  unlockRoom(roomId) {
    if (this.data.unlocked.includes(roomId)) return;
    this.data.unlocked.push(roomId);
    this.data.spins += 1;
    this.commit('unlock');
    this.emit('room-unlocked', { roomId });
  }

  memoryRatio() {
    const total = this.content.rooms.reduce((n, r) => n + this.content.goalOf(r.id), 0);
    const done = this.content.rooms.reduce((n, r) => n + Math.min(this.roomProgress(r.id).done, this.content.goalOf(r.id)), 0);
    return total ? done / total : 0;
  }

  // ---------- œuvres
  isRestored(workId) {
    return Boolean(this.data.restored[workId]);
  }

  recordAttempt(work, success) {
    const p = this.data.profile;
    p.attempts += 1;
    if (!success) p.fails[work.room] = (p.fails[work.room] ?? 0) + 1;
    this.commit('attempt');
  }

  /** Restaure une œuvre ; renvoie les jetons gagnés et les événements de salle. */
  restore(work, { firstTry = false } = {}) {
    if (this.isRestored(work.id)) return { gained: 0 };
    const t = this.content.rewards.tokens;
    const wasDone = this.isRoomDone(work.room);
    this.data.restored[work.id] = { at: Date.now() };
    if (firstTry) this.data.profile.firstTry += 1;
    let gained = t.restore + (firstTry ? t.firstTry : 0);
    const progress = this.roomProgress(work.room);
    const jackpot = progress.ratio >= 1 && !this.data.jackpots.includes(work.room);
    if (jackpot) {
      this.data.jackpots.push(work.room);
      gained += t.jackpot;
    }
    this.data.tokens += gained;
    const roomDone = !wasDone && progress.ratio >= DONE_RATIO;
    this.commit('restore');
    this.emit('restored', { work, gained, roomDone, jackpot });
    if (roomDone && this.finalUnlocked()) this.emit('final-unlocked', {});
    return { gained, roomDone, jackpot };
  }

  addTokens(n, reason) {
    this.data.tokens += n;
    this.commit(reason);
  }

  // ---------- temps passé (profil du visiteur pour le guide)
  addTime(bucket, key, ms) {
    const map = this.data.profile[bucket];
    map[key] = (map[key] ?? 0) + ms;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => writeSave(this.data), 1000);
  }

  // ---------- objets, interrupteurs, easter egg
  hasItem(id) {
    return this.data.inventory.includes(id);
  }

  addItem(id) {
    if (!this.hasItem(id)) this.data.inventory.push(id);
    this.commit('item');
  }

  removeItem(id) {
    this.data.inventory = this.data.inventory.filter((i) => i !== id);
    this.commit('item');
  }

  setSwitch(id, value = true) {
    this.data.switches[id] = value;
    this.commit('switch');
  }

  collectPinguToken(id) {
    if (this.data.pinguTokens.includes(id)) return false;
    this.data.pinguTokens.push(id);
    this.data.tokens += this.content.rewards.tokens.pinguToken;
    this.commit('pingu-token');
    this.emit('pingu-token', { id, count: this.data.pinguTokens.length });
    return true;
  }

  // ---------- cadres d'avatar
  checkFrames() {
    const fresh = [];
    for (const f of this.content.rewards.frames) {
      if (this.data.frames.includes(f.id)) continue;
      const u = f.unlock;
      const ok = (u.tokens !== undefined && this.data.tokens >= u.tokens)
        || (u.room === this.content.finalRoom.id && this.data.finalSeen)
        || (u.room && u.room !== this.content.finalRoom.id && this.isRoomDone(u.room));
      if (ok) {
        this.data.frames.push(f.id);
        fresh.push(f);
      }
    }
    if (fresh.length) this.commit('frames');
    return fresh;
  }
}
