import type { ComponentChildren } from 'preact';

export function Segmented({ value, onChange, options, small }: { value: string; onChange: (v: string) => void; options: [string, string][]; small?: boolean }) {
  return (
    <div class={`seg ${small ? 'seg-s' : ''}`} role="group">
      {options.map(([v, label]) => <button aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>)}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} class="switch-btn" onClick={() => onChange(!checked)}><span class="switch" /></button>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ComponentChildren }) {
  return (
    <>
      <button class={`scrim ${open ? 'on' : ''}`} aria-label="Fermer" tabIndex={open ? 0 : -1} onClick={onClose} />
      <div class={`sheet glass strong ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label={title} aria-hidden={!open}>
        <div class="grab" />
        {children}
      </div>
    </>
  );
}
