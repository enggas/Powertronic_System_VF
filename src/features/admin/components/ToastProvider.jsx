import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from '../hooks/toastContext'

const ICONOS = { exito: '✓', error: '!', info: 'i' }

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const contador = useRef(0)

  const cerrar = useCallback((id) => {
    setToasts((lista) => lista.filter((t) => t.id !== id))
  }, [])

  const mostrar = useCallback(
    (tipo, mensaje, duracion = 4000) => {
      contador.current += 1
      const id = contador.current
      setToasts((lista) => [...lista.slice(-3), { id, tipo, mensaje }])
      setTimeout(() => cerrar(id), duracion)
    },
    [cerrar],
  )

  const valor = useMemo(
    () => ({
      exito: (mensaje) => mostrar('exito', mensaje),
      error: (mensaje) => mostrar('error', mensaje, 6000),
      info: (mensaje) => mostrar('info', mensaje, 6000),
    }),
    [mostrar],
  )

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="toast-zona" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tipo}`}>
            <span className="toast__icono" aria-hidden="true">
              {ICONOS[t.tipo]}
            </span>
            <p>{t.mensaje}</p>
            <button
              type="button"
              className="toast__cerrar"
              onClick={() => cerrar(t.id)}
              aria-label="Cerrar notificación"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}