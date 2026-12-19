import { useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import Campo from '../../productos/components/Campo'
import { mensajeError } from '../../productos/utils/errores'
import { guardarEquipo } from '../services/equiposService'
import ComponentesTab from './ComponentesTab'

const PESTANAS = { datos: 'Datos', componentes: 'Componentes' }

export default function EquipoForm({ equipo, onCancelar, onGuardado, onCambio, soloLectura = false }) {
  const toast = useToast()
  const [pestana, setPestana] = useState('datos')
  const [f, setF] = useState({
    codigo_serial: equipo.codigo_serial ?? '',
    observaciones: equipo.observaciones ?? '',
    precio_manual: equipo.precio_manual ?? '',
  })
  const [guardando, setGuardando] = useState(false)

  const campo = (nombre, props) => ({
    id: `eq-${nombre}`,
    className: 'input',
    value: f[nombre],
    disabled: soloLectura || guardando,
    onChange: (e) => setF((a) => ({ ...a, [nombre]: e.target.value })),
    ...props,
  })

  const guardar = async (e) => {
    e.preventDefault()
    if (soloLectura) return
    setGuardando(true)
    try {
      await guardarEquipo(equipo.id, {
        codigo_serial: f.codigo_serial.trim() || null,
        observaciones: f.observaciones.trim() || null,
        precio_manual: f.precio_manual === '' ? null : Number(f.precio_manual),
      })
      toast.exito('Equipo guardado.')
      onGuardado()
    } catch (err) {
      toast.error(mensajeError(err, err.message))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="form-producto">
      <div className="acciones-fila" role="tablist">
        {Object.entries(PESTANAS).map(([clave, texto]) => (
          <button key={clave} type="button" role="tab" aria-selected={pestana === clave}
            className={`btn ${pestana === clave ? 'btn--primario' : 'btn--secundario'}`}
            onClick={() => setPestana(clave)}>
            {texto}
          </button>
        ))}
      </div>

      {pestana === 'componentes' ? (
        <ComponentesTab idEquipo={equipo.id} onCambio={onCambio} soloLectura={soloLectura} />
      ) : (
        <form onSubmit={guardar}>
          <div className="grid grid--2">
            <Campo id="eq-codigo_serial" etiqueta="Serial del gabinete o equipo">
              <input {...campo('codigo_serial', { maxLength: 100 })} />
            </Campo>
            <Campo id="eq-precio_manual" etiqueta="Precio fijo (C$)" ayuda="Vacío = modelo + mejoras.">
              <input {...campo('precio_manual', { type: 'number', min: 0, step: '0.01' })} />
            </Campo>
            <Campo id="eq-observaciones" etiqueta="Observaciones" className="col-completa">
              <input {...campo('observaciones', { maxLength: 200 })} />
            </Campo>
          </div>
          <div className="form-pie">
            <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
              {soloLectura ? 'Cerrar' : 'Cancelar'}
            </button>
            {!soloLectura && (
              <button type="submit" className="btn btn--primario" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar equipo'}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
