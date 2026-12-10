export default function Campo({ id, etiqueta, requerido = false, error, ayuda, className = '', children }) {
  return (
    <div className={`campo ${className}`}>
      {etiqueta && (
        <label htmlFor={id} className="campo__etiqueta">
          {etiqueta}
          {requerido && (
            <span className="campo__requerido" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p className="campo__error" role="alert">
          {error}
        </p>
      ) : ayuda ? (
        <p className="campo__ayuda">{ayuda}</p>
      ) : null}
    </div>
  )
}