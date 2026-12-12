import { useEffect } from 'preact/hooks';

/** Garde l'écran allumé tant que `on` est vrai (mains occupées). Sans effet si l'appareil ne le permet pas. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: { release: () => Promise<void> } | null = null; let dead = false;
    const ask = async () => { try { const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }; const l = await nav.wakeLock?.request('screen'); if (l) { if (dead) void l.release(); else lock = l; } } catch { /* refusé */ } };
    void ask();
    const vis = () => { if (document.visibilityState === 'visible') void ask(); };
    document.addEventListener('visibilitychange', vis);
    return () => { dead = true; document.removeEventListener('visibilitychange', vis); void lock?.release(); };
  }, [on]);
}
