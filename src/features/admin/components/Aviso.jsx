import { useEffect } from 'react'

// Mensaje temporal de feedback. Se cierra solo a los 3.5 s o con la X.
export default function Aviso({ mensaje, onCerrar }) {
  useEffect(() => {
    if (!mensaje) return undefined
    const temporizador = setTimeout(onCerrar, 3500)
    return () => clearTimeout(temporizador)
  }, [mensaje, onCerrar])

  if (!mensaje) return null

  return (
    <div className="aviso" role="status" aria-live="polite">
      <span>{mensaje}</span>
      <button type="button" className="aviso__cerrar" onClick={onCerrar} aria-label="Cerrar aviso">
        ✕
      </button>
    </div>
  )
}