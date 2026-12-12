/** Texte du lecteur « En lecture » (écran verrouillé, parfois îlot) pendant un chrono. */
export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Petit WAV mono 8 kHz de silence (octets PCM à zéro) : de quoi faire « jouer » un son sans rien entendre. */
export function silentWav(seconds = 1, rate = 8000): Uint8Array {
  const n = Math.round(seconds * rate);
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const tag = (o: number, s: string) => [...s].forEach((c, i) => b.set([c.charCodeAt(0)], o + i));
  tag(0, 'RIFF'); v.setUint32(4, 36 + n, true); tag(8, 'WAVE'); tag(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); tag(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44); // 8 bits non signés : 128 = silence
  return b;
}
