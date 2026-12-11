import type { Fx } from '../domain/contexts';

interface P { cls: string; x: number; top: number; w: number; h: number; bg: string; d: number; dl: number; dx: number; rot: number }
function gen(n: number, cls: string, wf: (i: number) => number, hf: (i: number) => number, bg: (i: number) => string, dur: number, dxf: (i: number) => number): P[] {
  return Array.from({ length: n }, (_, i) => ({
    cls, x: Math.round(4 + (i * 83) / n + (((i * 37) % 11) / 11) * 6), top: 0, w: wf(i), h: hf(i), bg: bg(i),
    d: +(dur + ((i * 7) % 5) * 0.6).toFixed(1), dl: -(((i * 13) % 9) * 0.7), dx: dxf(i), rot: i % 2 ? 200 : -160
  }));
}

export function particles(fx: Fx): P[] {
  switch (fx) {
    case 'rain': return gen(16, 'rain', () => 2, () => 18, () => '', 1.1, () => -30);
    case 'snow': return gen(18, 'snow', (i) => 3 + (i % 3) * 2, (i) => 3 + (i % 3) * 2, () => '', 6, (i) => (i % 2 ? 30 : -30));
    case 'petal': return gen(14, 'petal', (i) => 9 + (i % 3) * 3, (i) => 9 + (i % 3) * 3, (i) => ['#FFB4D1', '#FFC8A8', '#FFE08A', '#B9A6FF'][i % 4], 7, (i) => (i % 2 ? 60 : -40));
    case 'stars': return gen(10, 'star', (i) => 4 + (i % 3) * 2, (i) => 4 + (i % 3) * 2, () => '', 3, () => 0).map((p, i) => ({ ...p, top: 40 + ((i * 47) % 240) }));
    default: return [];
  }
}

/** Calques de météo animée de l'accueil. Masqués en mouvements réduits (CSS .rm .pt). */
export function WeatherFx({ fx }: { fx: Fx }) {
  const ps = particles(fx);
  return (
    <div class="fx" aria-hidden="true">
      {fx === 'sun' && (
        <svg class="fx-sun" width="210" height="210" viewBox="0 0 210 210"><g class="sunray"><g stroke="#FFC857" stroke-width="7" stroke-linecap="round" opacity=".85"><path d="M105 8v26M105 176v26M8 105h26M176 105h26M36 36l18 18M156 156l18 18M36 174l18-18M156 54l18-18" /></g></g><circle cx="105" cy="105" r="46" fill="#FFD76A" /></svg>
      )}
      {(fx === 'bats' || fx === 'stars') && <svg class="fx-moon" width="110" height="110" viewBox="0 0 110 110"><path d="M70 12a44 44 0 1 0 28 66a36 36 0 1 1-28-66z" fill="#FFE9A8" /></svg>}
      {fx === 'rain' && <svg class="fx-cloud cloudy" width="230" height="90" viewBox="0 0 230 90"><g fill="#fff" opacity=".9"><ellipse cx="70" cy="58" rx="56" ry="24" /><circle cx="60" cy="40" r="28" /><circle cx="110" cy="44" r="32" /><ellipse cx="150" cy="60" rx="50" ry="22" /></g></svg>}
      {ps.map((p) => <div class={`pt ${p.cls}`} style={`left:${p.x}%;top:${p.top}px;width:${p.w}px;height:${p.h}px;${p.bg ? `background:${p.bg};` : ''}animation-duration:${p.d}s;animation-delay:${p.dl}s;--dx:${p.dx}px;--rot:${p.rot}deg`} />)}
      {fx === 'bats' && [100, 150].map((t, i) => <svg class="bat" style={`top:${t}px;animation-delay:${-i * 4}s`} width={i ? 30 : 40} height={i ? 16 : 22} viewBox="0 0 40 22"><path d="M20 8c-4-6-10-6-18-2 4 0 6 3 6 6 3-3 8-3 12 0 4-3 9-3 12 0 0-3 2-6 6-6-8-4-14-4-18 2z" fill="#2A2438" /></svg>)}
    </div>
  );
}
