import { useEffect, useId } from 'react'
import './Modal.css'

export default function Modal({
  abierto,
  titulo,
  onCerrar,
  children,
  ancho = 'md',
  bloqueado = false,
  cerrarFuera = true,
}) {
  const tituloId = useId()

  useEffect(() => {
    if (!abierto) return undefined

    const alPresionar = (e) => {
      if (e.key === 'Escape' && cerrarFuera && !bloqueado) onCerrar()
    }
    document.addEventListener('keydown', alPresionar)

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', alPresionar)
      document.body.style.overflow = overflowAnterior
    }
  }, [abierto, bloqueado, cerrarFuera, onCerrar])

  if (!abierto) return null

  return (
    <div
      className="modal-fondo modal-fondo--global"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && cerrarFuera && !bloqueado) onCerrar()
      }}
    >
      <div className={`modal modal--${ancho}`} role="dialog" aria-modal="true" aria-labelledby={tituloId}>
        <header className="modal__cabecera">
          <h2 id={tituloId}>{titulo}</h2>
          <button
            type="button"
            className="btn-icono"
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>
        <div className="modal__cuerpo">{children}</div>
      </div>
    </div>
  )
}