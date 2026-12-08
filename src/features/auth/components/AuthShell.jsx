export default function AuthShell({ titulo, subtitulo, children }) {
  return (
    <main className="auth">
      <aside className="auth__brand">
        <div className="auth__logo" aria-hidden="true">⚡</div>
        <h1 className="auth__brand-title">Powertronic</h1>
        <p className="auth__brand-text">
          Gestión de inventario, ventas y reparaciones en un solo lugar.
        </p>
      </aside>

      <section className="auth__panel">
        <div className="auth__card">
          <h2 className="auth__title">{titulo}</h2>
          {subtitulo && <p className="auth__subtitle">{subtitulo}</p>}
          {children}
        </div>
      </section>
    </main>
  )
}