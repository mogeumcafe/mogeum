/** Signal de fin d'étape : bip doux (WebAudio) + flash plein écran. La vibration n'existe pas sur iPhone en PWA. */
export function signal() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 660; g.gain.value = 0.12; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.35);
  } catch { /* son indisponible */ }
  const f = document.createElement('div'); f.className = 'flash-fx'; document.body.appendChild(f); setTimeout(() => f.remove(), 700);
}
