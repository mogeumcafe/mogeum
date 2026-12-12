import { signal } from '@preact/signals';

/** Options expérimentales, désactivées par défaut, mémorisées sur l'appareil. */
export type ExpKey = 'pill' | 'tail';
const read = (k: ExpKey) => { try { return localStorage.getItem('mogeum-exp-' + k) === '1'; } catch { return false; } };
export const experimental = signal<Record<ExpKey, boolean>>({ pill: read('pill'), tail: read('tail') });
export function setExperimental(k: ExpKey, on: boolean) {
  experimental.value = { ...experimental.value, [k]: on };
  try { localStorage.setItem('mogeum-exp-' + k, on ? '1' : '0'); } catch { /* indisponible */ }
}
