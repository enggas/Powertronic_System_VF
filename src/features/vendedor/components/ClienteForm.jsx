import { useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import Campo from '../../productos/components/Campo'
import { mensajeError } from '../../productos/utils/errores'
import { claseInput } from '../../productos/utils/estilos'
import { guardarCliente } from '../services/clientesService'

const CAMPOS = [
  { nombre: 'nombres', etiqueta: 'Nombres', max: 120, requerido: true },
  { nombre: 'apellidos', etiqueta: 'Apellidos', max: 120 },
  { nombre: 'empresa', etiqueta: 'Empresa', max: 150 },
  { nombre: 'telefono', etiqueta: 'Teléfono', max: 30, tipo: 'tel' },
  { nombre: 'direccion', etiqueta: 'Dirección', max: 255, completa: true },
]

const soloDigitos = (v) => String(v ?? '').replace(/\D/g, '')

export default function ClienteForm({ cliente, existentes = [], onGuardado, onCancelar }) {
  const toast = useToast()
  const [datos, setDatos] = useState(() =>
    Object.fromEntries(CAMPOS.map((c) => [c.nombre, cliente?.[c.nombre] ?? ''])),
  )
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const telefono = soloDigitos(datos.telefono)
  const repetido =
    telefono.length >= 8 &&
    existentes.find((c) => c.cliente_id !== cliente?.cliente_id && soloDigitos(c.telefono) === telefono)

  const guardar = async (e) => {
    e.preventDefault()
    if (!datos.nombres.trim()) {
      setError('El nombre es obligatorio.')
      return
    }
    setGuardando(true)
    try {
      const limpios = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.trim() || null]))
      const guardado = await guardarCliente(limpios, cliente?.cliente_id)
      toast.exito(cliente ? 'Cliente actualizado.' : 'Cliente registrado.')
      onGuardado(guardado)
    } catch (err) {
      toast.error(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} noValidate>
      <div className="grid grid--2">
        {CAMPOS.map((c) => (
          <Campo
            key={c.nombre}
            id={`cli-${c.nombre}`}
            etiqueta={c.etiqueta}
            requerido={c.requerido}
            error={c.requerido ? error : undefined}
            className={c.completa ? 'col-completa' : ''}
          >
            <input
              id={`cli-${c.nombre}`}
              type={c.tipo ?? 'text'}
              className={claseInput(c.requerido && error)}
              maxLength={c.max}
              value={datos[c.nombre]}
              disabled={guardando}
              onChange={(e) => {
                setDatos((d) => ({ ...d, [c.nombre]: e.target.value }))
                if (c.requerido) setError('')
              }}
            />
          </Campo>
        ))}
      </div>

      {repetido && (
        <p className="alerta alerta--aviso" role="status">
          Ya existe un cliente con este teléfono: {repetido.nombres} {repetido.apellidos}
        </p>
      )}

      <div className="acciones-modal">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar cliente'}
        </button>
      </div>
    </form>
  )
}