import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import {
  listarSucursales,
  guardarSucursal,
  cambiarEstadoSucursal,
  listarUsuarios,
} from '../services/adminService'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

export default function AdminSucursalesPage() {
  const toast = useToast()
  const { esAdmin } = useSesion()
  const [sucursales, setSucursales] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  // Formulario
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState({
    nombre_sucursal: '',
    direccion: '',
    telefono: '',
    email: '',
    ciudad: '',
    encargado: '',
    estado: true,
  })
  const [guardando, setGuardando] = useState(false)

  // Confirmación
  const [confirmacion, setConfirmacion] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [sucursalesData, usuariosData] = await Promise.all([
        listarSucursales(),
        listarUsuarios(),
      ])
      setSucursales(sucursalesData)
      setUsuarios(usuariosData.filter((u) => u.estado))
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron cargar las sucursales.'))
      toast.error(mensajeError(err, 'No se pudieron cargar las sucursales.'))
    } finally {
      setCargando(false)
    }
  }, [toast])

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDatos()
    }, 0)
    return () => clearTimeout(timer)
  }, [cargarDatos, version])

  const limpiarFormulario = useCallback(() => {
    setForm({
      nombre_sucursal: '',
      direccion: '',
      telefono: '',
      email: '',
      ciudad: '',
      encargado: '',
      estado: true,
    })
    setEditandoId(null)
  }, [])

  const abrirNuevo = useCallback(() => {
    limpiarFormulario()
    setFormularioAbierto(true)
  }, [limpiarFormulario])

  const abrirEditar = useCallback((sucursal) => {
    setForm({
      nombre_sucursal: sucursal.nombre_sucursal || '',
      direccion: sucursal.direccion || '',
      telefono: sucursal.telefono || '',
      email: sucursal.email || '',
      ciudad: sucursal.ciudad || '',
      encargado: String(sucursal.encargado ?? ''),
      estado: sucursal.estado !== false,
    })
    setEditandoId(sucursal.id_sucursal)
    setFormularioAbierto(true)
  }, [])

  const cerrarFormulario = useCallback(() => {
    setFormularioAbierto(false)
    limpiarFormulario()
  }, [limpiarFormulario])

  const guardarSucursalAsync = async () => {
    if (!form.nombre_sucursal.trim()) {
      setError('El nombre de la sucursal es obligatorio.')
      return
    }
    if (!form.encargado) {
      setError('Debe asignar un encargado. Es obligatorio.')
      return
    }

    const datos = {
      ...form,
      encargado: Number(form.encargado),
    }

    setGuardando(true)
    setError('')
    try {
      await guardarSucursal(datos, editandoId || null)
      toast.exito(editandoId ? 'Sucursal actualizada correctamente.' : 'Sucursal registrada correctamente.')
      cerrarFormulario()
      recargar()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar la sucursal.'))
      toast.error(mensajeError(err, 'No se pudo guardar la sucursal.'))
    } finally {
      setGuardando(false)
    }
  }

  const solicitarCambioEstado = useCallback((sucursal) => {
    setConfirmacion({
      accion: 'estado',
      id: sucursal.id_sucursal,
      nombre: sucursal.nombre_sucursal,
      nuevoEstado: !sucursal.estado,
    })
  }, [])

  const cerrarConfirmacion = useCallback(() => setConfirmacion(null), [])

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) return
    setProcesando(true)
    try {
      await cambiarEstadoSucursal(confirmacion.id, confirmacion.nuevoEstado)
      toast.exito(
        confirmacion.nuevoEstado ? 'Sucursal activada.' : 'Sucursal desactivada.'
      )
      cerrarConfirmacion()
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cambiar el estado de la sucursal.'))
    } finally {
      setProcesando(false)
    }
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando sucursales…
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="modulo">
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={cargarDatos}>
            Reintentar
          </button>
        </div>
      </section>
    )
  }

  const encargadosDisponibles = usuarios
    .filter((u) => u.estado)
    .map((u) => ({
      value: String(u.id_perfil),
      label: `${u.nombre} ${u.apellidos}` + (u.roles?.nombre ? ` (${u.roles.nombre})` : ''),
    }))

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Administración</p>
          <h1 className="modulo__titulo">Sucursales</h1>
          <p className="modulo__descripcion">
            Locales del negocio y su encargado asignado.
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
            + Nueva sucursal
          </button>
        )}
      </header>

      {error && !cargando && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={cargarDatos}>
            Reintentar
          </button>
        </div>
      )}

      {!sucursales.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>Aún no hay sucursales registradas</h3>
          <p>Registre su primera sucursal para comenzar.</p>
          {esAdmin && (
            <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
              + Nueva sucursal
            </button>
          )}
        </div>
      )}

      {sucursales.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Sucursal</th>
                <th scope="col">Dirección</th>
                <th scope="col">Teléfono</th>
                <th scope="col">Encargado</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sucursales.map((s) => {
                const encargadoNombre = s.encargado
                  ? `${s.encargado.nombre} ${s.encargado.apellidos}`
                  : 'Sin asignar'
                return (
                  <tr key={s.id_sucursal} className={s.estado ? '' : 'fila--inactiva'}>
                    <td data-label="Sucursal" className="td-principal">
                      <strong>{s.nombre_sucursal}</strong>
                    </td>
                    <td data-label="Dirección">{s.direccion || '—'}</td>
                    <td data-label="Teléfono">{s.telefono || '—'}</td>
                    <td data-label="Encargado">{encargadoNombre}</td>
                    <td data-label="Estado">
                      <span
                        className={`badge ${s.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {s.estado ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td data-label="Acciones">
                      <div className="tabla__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirEditar(s)}
                          disabled={guardando || procesando}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => solicitarCambioEstado(s)}
                          disabled={guardando || procesando}
                        >
                          {s.estado ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        abierto={formularioAbierto}
        titulo={editandoId ? 'Editar sucursal' : 'Nueva sucursal'}
        onCerrar={cerrarFormulario}
        ancho="md"
        cerrarFuera={false}
        bloqueado={guardando}
      >
        <form onSubmit={(e) => {
          e.preventDefault()
          guardarSucursalAsync()
        }}>
          <div className="campo">
            <label className="campo__etiqueta">
              Nombre de la sucursal <span className="campo__requerido">*</span>
            </label>
            <input
              className="input"
              type="text"
              value={form.nombre_sucursal}
              onChange={(e) => setForm({ ...form, nombre_sucursal: e.target.value })}
              required
              placeholder="Ej. Casa Matriz"
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta">Dirección</label>
            <input
              className="input"
              type="text"
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
              placeholder="Ej. Calle principal, Managua"
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta">Teléfono</label>
            <input
              className="input"
              type="text"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              placeholder="Ej. 2222-0000"
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta">Email de contacto</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Ej. sucursal@powertronic.com"
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta">Ciudad</label>
            <input
              className="input"
              type="text"
              value={form.ciudad}
              onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
              placeholder="Ej. Managua"
            />
          </div>

          <div className="campo">
            <label className="campo__etiqueta">
              Encargado <span className="campo__requerido">*</span>
            </label>
            <select
              className="input"
              value={form.encargado}
              onChange={(e) => setForm({ ...form, encargado: e.target.value })}
              required
            >
              <option value="">Seleccione un encargado</option>
              {encargadosDisponibles.map((e) => (
                <option key={e.value} value={e.value}>
                  {e.label}
                </option>
              ))}
            </select>
            <p className="campo__ayuda">
              El encargado es obligatorio y puede ser cualquier usuario del sistema.
            </p>
          </div>

          <div className="campo" style={{ marginTop: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', color: 'var(--gris-700)' }}>
              <input
                type="checkbox"
                checked={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.checked })}
              />
              {form.estado ? 'Sucursal activa' : 'Sucursal inactiva'}
            </label>
          </div>

          {error && (
            <div className="alerta alerta--error" role="alert" style={{ marginTop: '1rem' }}>
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn--secundario" onClick={cerrarFormulario} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar sucursal'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        abierto={Boolean(confirmacion)}
        titulo={
          confirmacion?.nuevoEstado ? 'Activar sucursal' : 'Desactivar sucursal'
        }
        mensaje={`¿${confirmacion?.nuevoEstado ? 'Activar' : 'Desactivar'} la sucursal “${confirmacion?.nombre}”?`}
        textoConfirmar={confirmacion?.nuevoEstado ? 'Activar' : 'Desactivar'}
        peligro={true}
        procesando={procesando}
        onConfirmar={ejecutarConfirmacion}
        onCancelar={cerrarConfirmacion}
      />
    </section>
  )
}
