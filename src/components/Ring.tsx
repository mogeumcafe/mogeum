interface RingDef { value: number; color: string; r: number }

/** Anneaux concentriques façon Santé. Le tracé s'anime via --c (stroke-dashoffset). */
export function Rings({ rings, size = 140, width = 10, delay = 0.6 }: { rings: RingDef[]; size?: number; width?: number; delay?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" style="transform:rotate(-90deg);flex:none">
      {rings.map((r) => <circle cx="60" cy="60" r={r.r} fill="none" stroke="var(--s2)" stroke-width={width} />)}
      {rings.map((r, i) => {
        const c = 2 * Math.PI * r.r;
        return <circle class="ring-draw" cx="60" cy="60" r={r.r} fill="none" stroke={r.color} stroke-width={width} stroke-linecap="round"
          stroke-dasharray={c} stroke-dashoffset={c * (1 - Math.min(1, Math.max(0, r.value)))} style={`--c:${c};animation-delay:${delay + i * 0.2}s`} />;
      })}
    </svg>
  );
}

/** Anneau simple (stock d'un sachet). */
export function StockRing({ value, color, size = 92, children }: { value: number; color: string; size?: number; children?: any }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <div style={`position:relative;width:${size}px;height:${size}px;margin:0 auto`}>
      <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden="true" style="transform:rotate(-90deg)">
        <circle cx="48" cy="48" r={r} fill="none" stroke="var(--s2)" stroke-width="7" />
        <circle class="ring-draw" cx="48" cy="48" r={r} fill="none" stroke={color} stroke-width="7" stroke-linecap="round" stroke-dasharray={c} stroke-dashoffset={c * (1 - Math.min(1, Math.max(0, value)))} style={`--c:${c};animation-delay:1s`} />
      </svg>
      <div style="position:absolute;inset:11px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--s2)">{children}</div>
    </div>
  );
}
