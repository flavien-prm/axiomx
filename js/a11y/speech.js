// Lecture audio des cartels avec la synthèse vocale du navigateur (Web Speech API).
export const speechSupported = 'speechSynthesis' in window;

function frenchVoice() {
  return speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('fr')) ?? null;
}

export function speak(text, { onEnd } = {}) {
  if (!speechSupported) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  const voice = frenchVoice();
  if (voice) u.voice = voice;
  u.rate = 0.95;
  if (onEnd) u.onend = onEnd;
  speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking() {
  if (speechSupported) speechSynthesis.cancel();
}

/** Bouton « Écouter » réutilisable : bascule lecture/arrêt et met à jour aria-pressed. */
export function speakButton(getText) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'button-speak';
  btn.setAttribute('aria-pressed', 'false');
  btn.textContent = '🔊 Écouter';
  if (!speechSupported) {
    btn.disabled = true;
    btn.title = 'La synthèse vocale n\'est pas disponible dans ce navigateur';
    return btn;
  }
  btn.addEventListener('click', () => {
    if (btn.getAttribute('aria-pressed') === 'true') {
      stopSpeaking();
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = '🔊 Écouter';
      return;
    }
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = '⏹ Arrêter la lecture';
    speak(getText(), {
      onEnd: () => {
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = '🔊 Écouter';
      },
    });
  });
  return btn;
}
