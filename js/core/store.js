// Sauvegarde locale. Toutes les lectures/écritures sont protégées : navigation privée,
// stockage plein ou bloqué ne doivent jamais casser la visite.
const KEY = 'casino-du-futur.v1';

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
