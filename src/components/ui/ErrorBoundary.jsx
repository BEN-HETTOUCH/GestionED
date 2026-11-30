import React from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import Button from '@/components/ui/Button'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    window.location.href = '/'
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-surface)] text-[var(--color-text-primary)]">
          <div className="max-w-md w-full p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 backdrop-blur-xl shadow-2xl text-center space-y-5">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-danger-500/10 text-danger-500 flex items-center justify-center ring-8 ring-danger-500/5">
              <AlertTriangle className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h1 className="font-heading text-xl font-bold">
                Une erreur inattendue est survenue
              </h1>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                L'application a rencontré un problème imprévu. Vous pouvez actualiser la page ou revenir au tableau de bord.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3 rounded-xl bg-danger-500/10 border border-danger-500/20 text-[11px] font-mono text-danger-600 dark:text-danger-400 text-left overflow-auto max-h-24">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={this.handleGoHome}>
                <Home className="h-4 w-4 mr-1.5" />
                Accueil
              </Button>
              <Button variant="primary" size="sm" onClick={this.handleReload}>
                <RefreshCw className="h-4 w-4 mr-1.5" />
                Recharger
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
