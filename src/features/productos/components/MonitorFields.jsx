import Campo from './Campo'
import { PUERTOS_MONITOR } from '../utils/constantes'
import { claseInput } from '../utils/estilos'

export default function MonitorFields({ monitor, errores, deshabilitado, onCambiar, onTogglePuerto }) {
  const errorPulgadas = errores['monitor.pulgadas']

  return (
    <fieldset className="seccion" disabled={deshabilitado}>
      <legend>Datos del monitor</legend>

      <div className="grid grid--3">
        <Campo id="mon-pulgadas" etiqueta="Pulgadas" error={errorPulgadas}>
          <input
            id="mon-pulgadas"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            className={claseInput(errorPulgadas)}
            value={monitor.pulgadas}
            onChange={(e) => onCambiar('pulgadas', e.target.value)}
            placeholder="Ej. 24"
            aria-invalid={Boolean(errorPulgadas)}
          />
        </Campo>

        <Campo id="mon-consumo" etiqueta="Consumo">
          <input
            id="mon-consumo"
            className="input"
            value={monitor.consumo}
            onChange={(e) => onCambiar('consumo', e.target.value)}
            placeholder="Ej. 25 W"
            maxLength={50}
          />
        </Campo>

        <Campo id="mon-observaciones" etiqueta="Observaciones del monitor">
          <input
            id="mon-observaciones"
            className="input"
            value={monitor.observaciones}
            onChange={(e) => onCambiar('observaciones', e.target.value)}
            placeholder="Ej. Panel IPS, 75 Hz"
            maxLength={200}
          />
        </Campo>
      </div>

      <p className="subtitulo">Puertos y accesorios</p>
      <div className="chips">
        {PUERTOS_MONITOR.map((p) => {
          const activo = monitor.puertos[p.campo]
          return (
            <label key={p.campo} className={`chip ${activo ? 'chip--activo' : ''}`}>
              <input type="checkbox" checked={activo} onChange={() => onTogglePuerto(p.campo)} />
              {p.etiqueta}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}