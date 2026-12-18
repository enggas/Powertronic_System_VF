import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearOrden } from '../services/ordenesReparacionService'
import { listarClientes } from '../../vendedor/services/clientesService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function OrdenForm({ onCreada }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [clientes, setClientes] = useState([])
  const [cargandoClientes, setCargandoClientes] = useState(true)
  const [form, setForm] = useState({ idCliente: '' })

  useEffect(() => {
    let activo = true
    listarClientes()
      .then((c) => {
        if (activo) {
          setClientes(c)
          setCargandoClientes(false)
        }
      })
      .catch((e) => {
        if (activo) {
          setCargandoClientes(false)
          setError(mensajeError(e, 'No se pudieron cargar los clientes.'))
        }
      })
    return () => {
      activo = false
    }
  }, [])

  const cambiar = (campo, valor) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const orden = await crearOrden(form.idCliente ? Number(form.idCliente) : null)
      toast.exito('Orden de reparación creada correctamente.')
      if (onCreada) onCreada(orden)
      navigate(`/tecnico/ordenes/${orden.id_reparacion}`)
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la orden.'))
    } finally {
      setGuardando(false)
    }
  }

  if (cargandoClientes) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando clientes…
      </div>
    )
  }

  return (
    <form onSubmit={guardar} className="formulario">
      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="campo-formulario">
        <label className="etiqueta-campo">Cliente</label>
        <select
          className="input"
          value={form.idCliente}
          onChange={(e) => cambiar('idCliente', e.target.value)}
        >
          <option value="">Sin cliente (opcional)</option>
          {clientes.map((c) => (
            <option key={c.cliente_id} value={c.cliente_id}>
              {c.nombres} {c.apellidos || ''}{c.empresa ? ` — ${c.empresa}` : ''}
            </option>
          ))}
        </select>
        <p className="texto-ayuda">Asocie un cliente a esta orden de reparación (opcional al crear, puede completarse después).</p>
      </div>

      <p className="texto-ayuda">
        Se creará una orden de reparación vacía. El número de orden se asignará al crearla.
        Complete los datos del equipo, diagnóstico y repuestos desde el detalle de la orden.
      </p>
      <div className="acciones-modal" style={{ marginTop: '1rem' }}>
        <Link to="/tecnico/ordenes" className="btn btn--secundario btn--sm" disabled={guardando}>
          Cancelar
        </Link>
        <button type="submit" className="btn btn--primario btn--sm" disabled={guardando}>
          {guardando ? 'Creando…' : 'Crear orden'}
        </button>
      </div>
    </form>
  )
}



