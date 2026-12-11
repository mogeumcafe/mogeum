/** Logo 모금 + tasse dessous (CLAUDE.md §2.4). Toujours en haut à gauche des écrans. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 160 150" width={size} height={(size * 150) / 160} fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="모금">
      <g transform="translate(8 0)"><rect x="14" y="6" width="38" height="26" rx="9" /><path d="M33 42v9M12 63h42" /><path d="M92 8h36v16M88 38h44" /><rect x="96" y="46" width="28" height="20" rx="7" /></g>
      <path d="M52 92h56v16a24 24 0 0 1-24 24h-8a24 24 0 0 1-24-24z" />
      <ellipse cx="80" cy="95" rx="24" ry="4.5" fill="#FF8A5C" stroke="none" />
      <path d="M108 98h4a9 9 0 0 1 0 18h-5" />
    </svg>
  );
}

export function LogoBar() {
  return (
    <div class="logo-bar" aria-hidden="false">
      <LogoMark />
      <span>MOGEUM</span>
    </div>
  );
}
