import { useState } from 'react'
import Campo from '../../../productos/components/Campo'

export default function AsignarComponenteForm({ pieza, equipos, ocupado, onAsignar, onCancelar }) {
  const [idEquipo, setIdEquipo] = useState('')
  const [mejora, setMejora] = useState(false)
  const [error, setError] = useState('')

  const enviar = (e) => {
    e.preventDefault()
    if (!idEquipo) {
      setError('Seleccione el equipo al que se asignará la pieza.')
      return
    }
    onAsignar({ idEquipo: Number(idEquipo), mejora })
  }

  return (
    <form className="tarjeta" onSubmit={enviar}>
      <p>
        <strong>{pieza.nombre_componente}</strong>
        {pieza.codigo_serial ? ` · Serial ${pieza.codigo_serial}` : ''}
      </p>

      {equipos.length === 0 ? (
        <>
          <p className="alerta alerta--aviso">
            No hay equipos prearmados disponibles para asignar esta pieza.
          </p>
          <div className="form-pie">
            <button type="button" className="btn btn--secundario" onClick={onCancelar}>
              Cerrar
            </button>
          </div>
        </>
      ) : (
        <>
          <Campo id="asignar-equipo" etiqueta="Equipo prearmado" requerido>
            <select
              id="asignar-equipo"
              className="input"
              required
              value={idEquipo}
              onChange={(e) => {
                setIdEquipo(e.target.value)
                setError('')
              }}
            >
              <option value="">Seleccione un equipo</option>
              {equipos.map((e) => (
                <option key={e.id_prod_pre} value={e.id_prod_pre}>
                  {e.producto?.nombre_prod ?? 'Equipo'} · #{e.id_prod_pre} · {e.codigo_serial || 'sin serial'}
                </option>
              ))}
            </select>
          </Campo>

          <label className="interruptor">
            <input
              type="checkbox"
              checked={mejora}
              onChange={(e) => setMejora(e.target.checked)}
            />
            <span>Es una mejora (suma al precio del equipo)</span>
          </label>

          {error && <p className="alerta alerta--error" role="alert">{error}</p>}

          <div className="form-pie">
            <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={ocupado}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario" disabled={ocupado}>
              {ocupado ? 'Asignando…' : 'Asignar al equipo'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}
