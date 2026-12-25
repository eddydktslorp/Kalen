// ---- MarqueeStrip: cinta de texto en movimiento tipo fanzine ----
interface MarqueeStripProps {
  text: string
  accent?: boolean
  reverse?: boolean
}

export function MarqueeStrip({ text, accent = false, reverse = false }: MarqueeStripProps) {
  // Se repite lo suficiente para cubrir pantallas anchas; el track tiene 2 copias
  // idénticas y se desplaza -50% para un bucle perfecto.
  const unit = `${text}  ✦  `
  const content = unit.repeat(6)
  return (
    <div
      className="relative overflow-hidden py-2 border-y-[3px] select-none"
      style={{
        borderColor: 'var(--text-primary)',
        background: accent ? 'var(--accent)' : 'var(--bg-surface2)',
        color: accent ? 'var(--ink)' : 'var(--text-primary)',
      }}
    >
      <div className="marquee-track font-display text-sm uppercase tracking-widest" data-reverse={reverse ? 'true' : 'false'}>
        <span className="pr-8 whitespace-nowrap">{content}</span>
        <span className="pr-8 whitespace-nowrap" aria-hidden="true">{content}</span>
      </div>
    </div>
  )
}

// ---- BarcodeTag: etiqueta tipo código de barras ----
export function BarcodeTag({ label }: { label: string }) {
  const bars = Array.from({ length: 24 }, (_, i) => (i * 7 + 3) % 5 + 1)
  return (
    <div className="inline-flex items-center gap-2 max-w-full">
      <div className="flex items-end gap-[1px] h-4 shrink-0" aria-hidden="true">
        {bars.map((w, i) => (
          <span key={i} style={{ width: w, height: '100%', background: 'var(--text-primary)', display: 'inline-block' }} />
        ))}
      </div>
      <span className="font-mono text-[10px] uppercase tracking-widest truncate" style={{ color: 'var(--text-dim)' }}>{label}</span>
    </div>
  )
}

// ---- TapeLabel: cinta adhesiva de color con texto ----
export function TapeLabel({ children, accent = 'pink' }: { children: React.ReactNode; accent?: 'pink' | 'cyan' | 'acid' }) {
  const bg = accent === 'cyan' ? 'var(--accent-2)' : accent === 'acid' ? 'var(--accent-3)' : 'var(--accent)'
  return (
    <span
      className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 -rotate-2 max-w-full truncate"
      style={{ background: bg, color: 'var(--ink)', boxShadow: '2px 2px 0 var(--text-primary)' }}
    >
      {children}
    </span>
  )
}
