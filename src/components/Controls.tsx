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
      <div class={`sheet glass strong ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label={title} aria-hidden={!open} {...(open ? {} : { inert: true })}>
        <div class="grab" />
        {children}
      </div>
    </>
  );
}

export function StepRow({ label, sub, value, onDec, onUp, wide }: { label: string; sub?: string; value: string; onDec: () => void; onUp: () => void; wide?: boolean }) {
  return (
    <div class="step-row">
      <span class="grow"><b>{label}</b>{sub && <span class="muted small">{sub}</span>}</span>
      <button class="sb" aria-label={`Diminuer ${label}`} onClick={onDec}>−</button>
      <span class="hd step-val" style={wide ? 'width:70px' : ''}>{value}</span>
      <button class="sb" aria-label={`Augmenter ${label}`} onClick={onUp}>+</button>
    </div>
  );
}

export function PageHead({ title, sub, back }: { title: string; sub?: string; back?: { href: string; label: string } }) {
  return (
    <div class="page-head sub-head">
      <div>
        {back && <a class="back-link" href={back.href}>‹ {back.label}</a>}
        {sub && <div class="muted small">{sub}</div>}
        <h1>{title}</h1>
      </div>
    </div>
  );
}
