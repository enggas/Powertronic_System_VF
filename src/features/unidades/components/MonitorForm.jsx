import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import Campo from '../../productos/components/Campo'
import { PUERTOS_MONITOR } from '../../productos/utils/constantes'
import { mensajeError } from '../../productos/utils/errores'
import { copiarFichaMonitor, guardarMonitor, obtenerPuertos } from '../services/unidadesService'

const numero = (v) => (v === '' ? null : Number(v))

export default function MonitorForm({ monitor, onCancelar, onGuardado, soloLectura = false }) {
  const toast = useToast()
  const [form, setForm] = useState({
    codigo_serial: monitor.codigo_serial ?? '',
    pulgadas: monitor.pulgadas ?? '',
    consumo: monitor.consumo ?? '',
    observaciones: monitor.observaciones ?? '',
    precio_manual: monitor.precio_manual ?? '',
  })
  const [puertos, setPuertos] = useState(null) // null = cargando
  const [copiar, setCopiar] = useState(false)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    obtenerPuertos(monitor.id)
      .then(setPuertos)
      .catch((e) => toast.error(mensajeError(e, 'No se pudieron cargar los puertos.')))
  }, [monitor.id, toast])

  const campo = (nombre, props) => ({
    id: `mon-${nombre}`,
    className: 'input',
    value: form[nombre],
    onChange: (e) => setForm((f) => ({ ...f, [nombre]: e.target.value })),
    ...props,
  })

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    try {
      await guardarMonitor(monitor.id, {
        ...form,
        pulgadas: numero(form.pulgadas),
        precio_manual: numero(form.precio_manual),
        puertos,
      })
      const copiados = copiar ? await copiarFichaMonitor(monitor.id) : 0
      toast.exito(copiar ? `Monitor guardado y ficha copiada a ${copiados} más.` : 'Monitor guardado.')
      onGuardado()
    } catch (err) {
      toast.error(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="form-producto" onSubmit={guardar}>
      <fieldset className="seccion" disabled={guardando || soloLectura}>
        <legend>Esta unidad</legend>
        <div className="grid grid--2">
          <Campo id="mon-codigo_serial" etiqueta="Código serial">
            <input {...campo('codigo_serial', { maxLength: 100, autoFocus: true })} />
          </Campo>
          <Campo id="mon-precio_manual" etiqueta="Precio propio (C$)" ayuda="Vacío = precio del modelo.">
            <input {...campo('precio_manual', { type: 'number', min: 0, step: '0.01' })} />
          </Campo>
          <Campo id="mon-observaciones" etiqueta="Observaciones" className="col-completa">
            <input {...campo('observaciones', { maxLength: 200 })} />
          </Campo>
        </div>
      </fieldset>

      <fieldset className="seccion" disabled={guardando || soloLectura}>
        <legend>Ficha técnica</legend>
        <div className="grid grid--2">
          <Campo id="mon-pulgadas" etiqueta="Pulgadas">
            <input {...campo('pulgadas', { type: 'number', min: 1, step: 1 })} />
          </Campo>
          <Campo id="mon-consumo" etiqueta="Consumo">
            <input {...campo('consumo', { maxLength: 50, placeholder: 'Ej. 25 W' })} />
          </Campo>
        </div>

        <p className="subtitulo">Puertos y accesorios</p>
        {puertos === null ? (
          <p>Cargando puertos…</p>
        ) : (
          <div className="chips">
            {PUERTOS_MONITOR.map((p) => {
              const clave = p.campo.toLowerCase()
              return (
                <label key={clave} className={`chip ${puertos[clave] ? 'chip--activo' : ''}`}>
                  <input
                    type="checkbox"
                    checked={Boolean(puertos[clave])}
                    onChange={() => setPuertos((a) => ({ ...a, [clave]: !a[clave] }))}
                  />
                  {p.etiqueta}
                </label>
              )
            })}
          </div>
        )}
      </fieldset>

      {!soloLectura && (
        <label className="interruptor">
          <input type="checkbox" checked={copiar} onChange={(e) => setCopiar(e.target.checked)} />
          <span>Reemplazar la ficha técnica de los demás monitores disponibles de este modelo</span>
        </label>
      )}

      <div className="form-pie">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
          {soloLectura ? 'Cerrar' : 'Cancelar'}
        </button>
        {!soloLectura && (
          <button type="submit" className="btn btn--primario" disabled={guardando || puertos === null}>
            {guardando ? 'Guardando…' : 'Guardar monitor'}
          </button>
        )}
      </div>
    </form>
  )
}