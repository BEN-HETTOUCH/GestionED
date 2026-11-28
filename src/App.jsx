// Clean App shell — components will be added in subsequent tasks
function App() {
  return (
    <div className="min-h-screen bg-[var(--color-surface)] text-[var(--color-text-primary)]">
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <h1 className="font-heading text-4xl font-bold text-gradient-primary">
            GestionED
          </h1>
          <p className="text-[var(--color-text-secondary)]">
            Gestion Électronique des Documents
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
