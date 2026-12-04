// Musique d'ambiance : « Positive Chill Hop » (zephiramusic), jouée en boucle sans fin.
// Les navigateurs interdisent le son avant un geste du visiteur : la musique démarre au premier clic ou à la première touche.
const SRC = 'assets/audio/positive-chill-hop.mp3';
const VOLUME = 0.32;

export function createMusic({ isOn }) {
  const audio = new Audio(SRC);
  audio.loop = true; // boucle infinie
  audio.preload = 'auto';
  audio.volume = VOLUME;
  let unlocked = false;

  // Filet de sécurité : si un navigateur ignore `loop`, on relance la piste à la fin
  audio.addEventListener('ended', () => {
    if (!isOn()) return;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  });

  function sync() {
    if (isOn() && unlocked) {
      if (audio.paused) audio.play().catch(() => {});
    } else if (!audio.paused) {
      audio.pause();
    }
  }

  const onGesture = () => {
    unlocked = true;
    removeEventListener('pointerdown', onGesture, true);
    removeEventListener('keydown', onGesture, true);
    sync();
  };
  addEventListener('pointerdown', onGesture, true);
  addEventListener('keydown', onGesture, true);

  // Onglet masqué : on coupe ; de retour, la musique reprend là où elle s'était arrêtée
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else sync();
  });

  return { sync, get playing() { return !audio.paused; } };
}
