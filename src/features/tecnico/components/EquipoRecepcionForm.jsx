import { useState, useEffect } from 'react'
import { listarClientes } from '../../vendedor/services/clientesService'
import { guardarDatosEquipo } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function EquipoRecepcionForm({ idReparacion, datosActual, onGuardado }) {
  const toast = useToast()
  const [clientes, setClientes] = useState([])
  const [cargandoClientes, setCargandoClientes] = useState(true)
  const [form, setForm] = useState({
    idCliente: String(datosActual?.id_cliente ?? ''),
    datosEquipo: datosActual?.datos_equipo ?? '',
    problemaReportado: datosActual?.problema_reportado ?? '',
    accesorios: datosActual?.accesorios ?? '',
  })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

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
      await guardarDatosEquipo(idReparacion, {
        idCliente: form.idCliente ? Number(form.idCliente) : null,
        datosEquipo: form.datosEquipo.trim() || null,
        problemaReportado: form.problemaReportado.trim() || null,
        accesorios: form.accesorios.trim() || null,
      })
      toast.exito('Datos del equipo guardados correctamente.')
      if (onGuardado) onGuardado()
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron guardar los datos del equipo.'))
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
        <label className="etiqueta-campo">Cliente <span className="requerido">*</span></label>
        <select
          className="input"
          value={form.idCliente}
          onChange={(e) => cambiar('idCliente', e.target.value)}
          required
        >
          <option value="">Seleccione un cliente</option>
          {clientes.map((c) => (
            <option key={c.cliente_id} value={c.cliente_id}>
              {c.nombres} {c.apellidos || ''}{c.empresa ? ` — ${c.empresa}` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="campo-formulario">
        <label className="etiqueta-campo">Datos del equipo</label>
        <textarea
          className="input input--area"
          placeholder="Marca, modelo, serial, tipo de equipo, especificaciones (procesador, RAM, almacenamiento, puertos)…"
          value={form.datosEquipo}
          onChange={(e) => cambiar('datosEquipo', e.target.value)}
          rows={3}
        />
        <p className="texto-ayuda">Registre la información completa del equipo recibido.</p>
      </div>

      <div className="campo-formulario">
        <label className="etiqueta-campo">Problema reportado por el cliente <span className="requerido">*</span></label>
        <textarea
          className="input input--area"
          placeholder="Describa el problema que reporta el cliente…"
          value={form.problemaReportado}
          onChange={(e) => cambiar('problemaReportado', e.target.value)}
          rows={3}
          required
        />
      </div>

      <div className="campo-formulario">
        <label className="etiqueta-campo">Accesorios entregados</label>
        <textarea
          className="input input--area"
          placeholder="Cargador, mouse, batería, funda, etc.…"
          value={form.accesorios}
          onChange={(e) => cambiar('accesorios', e.target.value)}
          rows={2}
        />
        <p className="texto-ayuda">Opcional. Puede dejar vacío si no hay accesorios.</p>
      </div>

      <div className="acciones-modal" style={{ marginTop: '0' }}>
        <button type="button" className="btn btn--secundario btn--sm" onClick={() => window.location.reload()}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primario btn--sm" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar recepción'}
        </button>
      </div>
    </form>
  )
}



