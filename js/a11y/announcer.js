// Annonces pour les lecteurs d'écran (région aria-live dédiée).
let region;

export function announce(text) {
  region ??= document.querySelector('[data-announcer]');
  if (!region) return;
  region.textContent = '';
  // Le petit délai garantit que deux annonces identiques successives soient bien relues.
  setTimeout(() => { region.textContent = text; }, 60);
}
