import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

// Evita que un error de render deje toda la app en blanco.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('Kalen render error:', error)
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="min-h-dvh flex flex-col items-center justify-center gap-4 px-6 text-center"
          style={{ background: 'var(--bg-base)', color: 'var(--text-primary)' }}
        >
          <p className="font-display text-3xl uppercase" style={{ color: 'var(--accent)' }}>Algo salió mal</p>
          <p className="font-grotesk text-sm" style={{ color: 'var(--text-muted)' }}>
            Ocurrió un error al mostrar esta pantalla.
          </p>
          <pre className="font-mono text-[10px] max-w-md overflow-auto p-3 rounded-xl border-2"
            style={{ borderColor: 'var(--text-primary)', background: 'var(--bg-surface2)', color: 'var(--text-dim)' }}>
            {this.state.error.message}
          </pre>
          <button
            onClick={() => { this.setState({ error: null }); location.reload() }}
            className="px-5 py-3 rounded-xl font-display uppercase tracking-wider text-sm border-[3px]"
            style={{ background: 'var(--accent)', color: 'var(--ink)', borderColor: 'var(--text-primary)' }}
          >
            Recargar
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
