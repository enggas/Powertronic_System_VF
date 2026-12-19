import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import {
  listarUsuarios,
  guardarUsuario,
  crearUsuarioConAuth,
  cambiarEstadoUsuario,
  listarRoles,
  listarSucursales,
} from '../services/adminService'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

export default function AdminUsuariosPage() {
  const toast = useToast()
  const { esAdmin, perfil } = useSesion()
  const [usuarios, setUsuarios] = useState([])
  const [roles, setRoles] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  // Formulario
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState({
    nombre: '',
    apellidos: '',
    email: '',
    password: '',
    id_rol: '',
    id_sucursal: '',
    telefono: '',
    direccion: '',
    estado: true,
  })
  const [guardando, setGuardando] = useState(false)

  // Confirmación
  const [confirmacion, setConfirmacion] = useState(null) // { accion, id, nombre, nuevoEstado }
  const [procesando, setProcesando] = useState(false)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [usuariosData, rolesData, sucursalesData] = await Promise.all([
        listarUsuarios(),
        listarRoles(),
        listarSucursales(),
      ])
      setUsuarios(usuariosData)
      setRoles(rolesData)
      setSucursales(sucursalesData)
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron cargar los usuarios.'))
      toast.error(mensajeError(err, 'No se pudieron cargar los usuarios.'))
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
      nombre: '',
      apellidos: '',
      email: '',
      password: '',
      id_rol: '',
      id_sucursal: '',
      telefono: '',
      direccion: '',
      estado: true,
    })
    setEditandoId(null)
  }, [])

  const abrirNuevo = useCallback(() => {
    limpiarFormulario()
    setFormularioAbierto(true)
  }, [limpiarFormulario])

  const abrirEditar = useCallback((usuario) => {
    setForm({
      nombre: usuario.nombre || '',
      apellidos: usuario.apellidos || '',
      email: '',
      password: '',
      id_rol: usuario.roles?.id_rol ?? '',
      id_sucursal: usuario.id_sucursal ?? '',
      telefono: usuario.telefono || '',
      direccion: usuario.direccion || '',
      estado: usuario.estado !== false,
    })
    setEditandoId(usuario.id_perfil)
    setFormularioAbierto(true)
  }, [])

  const cerrarFormulario = useCallback(() => {
    setFormularioAbierto(false)
    limpiarFormulario()
  }, [limpiarFormulario])

  const guardarUsuarioAsync = async () => {
    if (editandoId && editandoId === perfil?.id_perfil) {
      if (Number(form.id_rol) !== Number(perfil.roles?.id_rol)) {
        setError('No puede cambiar su propio rol.')
        return
      }
      if (!form.estado) {
        setError('No puede desactivar su propio usuario.')
        return
      }
    }

    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio.')
      return
    }
    if (!form.apellidos.trim()) {
      setError('Los apellidos son obligatorios.')
      return
    }
    if (!form.id_rol) {
      setError('Debe seleccionar un rol.')
      return
    }

    const esNuevo = !editandoId

    // Validaciones para nuevo usuario
    if (esNuevo) {
      if (!form.email.trim()) {
        setError('El correo electrónico es obligatorio.')
        return
      }
      if (!form.password.trim()) {
        setError('La contraseña es obligatoria.')
        return
      }
      if (form.password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.')
        return
      }
      // Validar formato de email básico
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
        setError('El correo electrónico no tiene un formato válido.')
        return
      }
    }

    // Si el rol es Administrador, no se asigna sucursal
    const rolSeleccionado = roles.find((r) => r.id_rol === Number(form.id_rol))
    const esAdminRol = rolSeleccionado?.nombre === 'Administrador'

    if (!esAdminRol && !form.id_sucursal) {
      setError('La sucursal es obligatoria para este rol.')
      return
    }

    const datos = {
      ...form,
      id_sucursal: esAdminRol ? '' : form.id_sucursal,
    }

    setGuardando(true)
    setError('')
    try {
      if (esNuevo) {
        await crearUsuarioConAuth(datos)
        toast.exito('Usuario registrado correctamente.')
      } else {
        await guardarUsuario(datos, editandoId)
        toast.exito('Usuario actualizado correctamente.')
      }
      cerrarFormulario()
      recargar()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar el usuario.'))
      toast.error(mensajeError(err, 'No se pudo guardar el usuario.'))
    } finally {
      setGuardando(false)
    }
  }

  const solicitarCambioEstado = useCallback(
    (usuario) => {
      if (usuario.id_perfil === perfil?.id_perfil) {
        toast.info('No puede desactivar su propio usuario.')
        return
      }
      setConfirmacion({
        accion: 'estado',
        id: usuario.id_perfil,
        nombre: `${usuario.nombre} ${usuario.apellidos}`,
        nuevoEstado: !usuario.estado,
      })
    },
    [perfil?.id_perfil, toast],
  )

  const cerrarConfirmacion = useCallback(() => setConfirmacion(null), [])

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) return
    setProcesando(true)
    try {
      if (confirmacion.accion === 'estado') {
        await cambiarEstadoUsuario(confirmacion.id, confirmacion.nuevoEstado)
        toast.exito(
          confirmacion.nuevoEstado
            ? 'Usuario activado.'
            : 'Usuario desactivado.'
        )
      } else {
        // Desactivar en lugar de eliminar físicamente para conservar historial
        await cambiarEstadoUsuario(confirmacion.id, false)
        toast.exito('Usuario desactivado.')
      }
      cerrarConfirmacion()
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo completar la acción.'))
    } finally {
      setProcesando(false)
    }
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando usuarios…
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

  const opcionesRol = roles.map((r) => ({
    value: String(r.id_rol),
    label: r.nombre,
  }))

  const opcionesSucursal = sucursales.filter((s) => s.estado).map((s) => ({
    value: String(s.id_sucursal),
    label: s.nombre_sucursal,
  }))

  const rolSeleccionado = roles.find((r) => r.id_rol === Number(form.id_rol))
  const esAdminRol = rolSeleccionado?.nombre === 'Administrador'
  const editandoMiPerfil = Boolean(editandoId) && editandoId === perfil?.id_perfil

  // Textos del modal de confirmación. Se calculan con seguridad porque
  // React evalúa estas props aunque el modal esté cerrado (confirmacion = null).
  const tituloConfirmacion = confirmacion
    ? confirmacion.accion === 'estado'
      ? `${confirmacion.nuevoEstado ? 'Activar' : 'Desactivar'} usuario`
      : 'Desactivar usuario'
    : ''

  const mensajeConfirmacion = confirmacion
    ? confirmacion.accion === 'estado'
      ? `¿${confirmacion.nuevoEstado ? 'Activar' : 'Desactivar'} a “${confirmacion.nombre}”?`
      : `¿Desactivar a “${confirmacion.nombre}”? Se conservará su historial.`
    : ''

  const textoBotonConfirmacion =
    confirmacion?.accion === 'estado' && confirmacion.nuevoEstado ? 'Activar' : 'Desactivar'

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Administración</p>
          <h1 className="modulo__titulo">Usuarios</h1>
          <p className="modulo__descripcion">
            Empleados del sistema, sus roles y sucursal asignada.
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
            + Nuevo usuario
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

      {!usuarios.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>Aún no hay usuarios registrados</h3>
          <p>Registre su primer empleado para comenzar.</p>
          {esAdmin && (
            <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
              + Nuevo usuario
            </button>
          )}
        </div>
      )}

      {usuarios.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                <th scope="col">Rol</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Teléfono</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const rolNombre = u.roles?.nombre ?? 'Sin rol'
                const sucursalNombre = u.sucursal?.nombre_sucursal ?? '—'
                return (
                  <tr key={u.id_perfil} className={u.estado ? '' : 'fila--inactiva'}>
                    <td data-label="Nombre" className="td-principal">
                      <strong>{u.nombre} {u.apellidos}</strong>
                    </td>
                    <td data-label="Rol">{rolNombre}</td>
                    <td data-label="Sucursal">{sucursalNombre}</td>
                    <td data-label="Teléfono">{u.telefono || '—'}</td>
                    <td data-label="Estado">
                      <span
                        className={`badge ${u.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {u.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td data-label="Acciones">
                      <div className="tabla__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirEditar(u)}
                          disabled={guardando || procesando}
                        >
                          Editar
                        </button>
                        {u.id_perfil === perfil?.id_perfil ? (
                          <span className="texto-gris">Sesión actual</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--texto btn--sm"
                            onClick={() => solicitarCambioEstado(u)}
                            disabled={guardando || procesando}
                          >
                            {u.estado ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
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
        titulo={editandoId ? 'Editar usuario' : 'Nuevo usuario'}
        onCerrar={cerrarFormulario}
        ancho="md"
        cerrarFuera={false}
        bloqueado={guardando}
      >
        <form className="campo" onSubmit={(e) => {
          e.preventDefault()
          guardarUsuarioAsync()
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="campo">
              <label className="campo__etiqueta">
                Nombre <span className="campo__requerido">*</span>
              </label>
              <input
                className="input"
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                required
              />
            </div>
            <div className="campo">
              <label className="campo__etiqueta">
                Apellidos <span className="campo__requerido">*</span>
              </label>
              <input
                className="input"
                type="text"
                value={form.apellidos}
                onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                required
              />
            </div>

            {!editandoId && (
              <>
                <div className="campo col-completa">
                  <label className="campo__etiqueta">
                    Correo electrónico <span className="campo__requerido">*</span>
                  </label>
                  <input
                    className="input"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                    placeholder="usuario@ejemplo.com"
                    autoComplete="email"
                  />
                </div>
                <div className="campo col-completa">
                  <label className="campo__etiqueta">
                    Contraseña <span className="campo__requerido">*</span>
                  </label>
                  <input
                    className="input"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    autoComplete="new-password"
                  />
                  <p className="campo__ayuda">Mínimo 6 caracteres. El usuario podrá cambiarla después.</p>
                </div>
              </>
            )}

            <div className="campo col-completa">
              <label className="campo__etiqueta">Rol <span className="campo__requerido">*</span></label>
              <select
                className="input"
                value={form.id_rol}
                onChange={(e) => setForm({ ...form, id_rol: e.target.value })}
                disabled={editandoMiPerfil}
                required
              >
                <option value="">Seleccione un rol</option>
                {opcionesRol.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {editandoMiPerfil && (
                <p className="campo__ayuda">No puede cambiar su propio rol.</p>
              )}
            </div>
            {!esAdminRol && (
              <div className="campo col-completa">
                <label className="campo__etiqueta">
                  Sucursal <span className="campo__requerido">*</span>
                </label>
                <select
                  className="input"
                  value={form.id_sucursal}
                  onChange={(e) => setForm({ ...form, id_sucursal: e.target.value })}
                  required
                >
                  <option value="">Seleccione una sucursal</option>
                  {opcionesSucursal.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <p className="campo__ayuda">
                  Obligatorio para todos los roles excepto Administrador.
                </p>
              </div>
            )}
            {esAdminRol && (
              <div className="campo col-completa">
                <label className="campo__etiqueta">Sucursal</label>
                <select className="input" disabled value="">
                  <option value="">Sin asignar (Administrador)</option>
                </select>
                <p className="campo__ayuda">
                  El Administrador no tiene sucursal asignada.
                </p>
              </div>
            )}
            <div className="campo">
              <label className="campo__etiqueta">Teléfono</label>
              <input
                className="input"
                type="text"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="Ej. 8888-1234"
              />
            </div>
            <div className="campo col-completa">
              <label className="campo__etiqueta">Dirección</label>
              <input
                className="input"
                type="text"
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                placeholder="Ej. Calle principal, Managua"
              />
            </div>
          </div>

          <div className="campo" style={{ marginTop: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', color: 'var(--gris-700)' }}>
              <input
                type="checkbox"
                checked={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.checked })}
                disabled={editandoMiPerfil}
              />
              {form.estado ? 'Usuario activo' : 'Usuario inactivo'}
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
              {guardando ? 'Guardando…' : 'Guardar usuario'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        abierto={Boolean(confirmacion)}
        titulo={tituloConfirmacion}
        mensaje={mensajeConfirmacion}
        textoConfirmar={textoBotonConfirmacion}
        peligro={true}
        procesando={procesando}
        onConfirmar={ejecutarConfirmacion}
        onCancelar={cerrarConfirmacion}
      />
    </section>
  )
}