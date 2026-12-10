import { useState } from 'react'
import Campo from './Campo'
import { claseInput } from '../utils/estilos'

export default function SelectConCrear({
  id,
  etiqueta,
  textoNuevo,
  valor,
  opciones,
  onCambiar,
  onCrear,
  error,
  requerido = false,
  placeholder = 'Sin especificar',
}) {
  const [creando, setCreando] = useState(false)
  const [nuevo, setNuevo] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cancelar = () => {
    setCreando(false)
    setNuevo('')
  }

  const confirmar = async () => {
    const nombre = nuevo.trim()
    if (!nombre) return
    setGuardando(true)
    const item = await onCrear(nombre)
    setGuardando(false)
    if (item) {
      onCambiar(String(item.id))
      cancelar()
    }
  }

  return (
    <Campo id={id} etiqueta={etiqueta} error={error} requerido={requerido}>
      {creando ? (
        <div className="fila-crear">
          <input
            id={id}
            className="input"
            value={nuevo}
            onChange={(e) => setNuevo(e.target.value)}
            placeholder={textoNuevo}
            maxLength={80}
            autoFocus
            disabled={guardando}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                confirmar()
              }
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                cancelar()
              }
            }}
          />
          <button
            type="button"
            className="btn btn--primario btn--sm"
            onClick={confirmar}
            disabled={guardando || !nuevo.trim()}
          >
            {guardando ? 'Guardando…' : 'Agregar'}
          </button>
          <button type="button" className="btn btn--secundario btn--sm" onClick={cancelar} disabled={guardando}>
            Cancelar
          </button>
        </div>
      ) : (
        <div className="fila-crear">
          <select
            id={id}
            className={claseInput(error)}
            value={valor}
            onChange={(e) => onCambiar(e.target.value)}
            aria-invalid={Boolean(error)}
          >
            <option value="">{placeholder}</option>
            {opciones.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nombre}
              </option>
            ))}
          </select>
          {onCrear && (
            <button
              type="button"
              className="btn btn--secundario btn--sm"
              onClick={() => setCreando(true)}
              title={textoNuevo}
            >
              + Nueva
            </button>
          )}
        </div>
      )}
    </Campo>
  )
}