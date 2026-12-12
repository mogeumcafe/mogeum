import { useEffect } from 'preact/hooks';
import { silentWav } from '../domain/nowplaying';

const KEY = 'mogeum-nowplaying';
export const nowPlayingEnabled = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const setNowPlayingEnabled = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* indisponible */ } };

let audio: HTMLAudioElement | null = null;

function ensure(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!audio) {
    const blob = new Blob([silentWav(1) as BlobPart], { type: 'audio/wav' });
    audio = new Audio(URL.createObjectURL(blob)); audio.loop = true; audio.volume = 0.01;
  }
  return audio;
}

function setMeta(title: string, subtitle: string) {
  const ms = (navigator as unknown as { mediaSession?: MediaSession }).mediaSession;
  if (!ms || typeof MediaMetadata === 'undefined') return;
  ms.metadata = new MediaMetadata({ title, artist: subtitle, album: 'MOGEUM', artwork: [{ src: `${import.meta.env.BASE_URL}icon-512.png`, sizes: '512x512', type: 'image/png' }] });
  ms.playbackState = 'playing';
}

/**
 * EXPÉRIMENTAL. Tant que `on` est vrai et l'option activée, un son silencieux tourne et le lecteur système affiche
 * « titre · sous-titre » (temps écoulé). Attention : cela prend la place de la musique en cours pendant le chrono.
 */
export function useNowPlaying(on: boolean, title: string, subtitle: string) {
  const active = on && nowPlayingEnabled();
  useEffect(() => {
    if (!active) return;
    const a = ensure(); void a?.play().catch(() => { /* geste utilisateur requis */ });
    return () => {
      a?.pause();
      const ms = (navigator as unknown as { mediaSession?: MediaSession }).mediaSession;
      if (ms) { ms.metadata = null; ms.playbackState = 'none'; }
    };
  }, [active]);
  useEffect(() => { if (active) setMeta(title, subtitle); }, [active, title, subtitle]);
}
