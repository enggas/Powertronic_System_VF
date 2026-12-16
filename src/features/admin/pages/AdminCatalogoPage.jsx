import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useToast } from '../hooks/useToast'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import {
  listarCatalogo,
  guardarCatalogo,
  cambiarEstadoCatalogo,
} from '../services/adminService'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

const ID_CAMPO = {
  marcas: 'id_marca',
  categorias: 'id_categoria',
  colores: 'id_color',
  tiposPago: 'id_tipo_pago',
}

const CATALOGOS_CONFIG = {
  marcas: { titulo: 'Marcas', descripcion: true, conEstado: true },
  categorias: { titulo: 'Categorías', descripcion: true, conEstado: true },
  colores: { titulo: 'Colores', descripcion: true, conEstado: false },
  tiposPago: { titulo: 'Tipos de pago', descripcion: true, conEstado: true },
}

export default function AdminCatalogoPage() {
  const { catalogo } = useParams()
  const toast = useToast()
  const config = CATALOGOS_CONFIG[catalogo]
  const idCampo = ID_CAMPO[catalogo]
  const catalogoInvalido = !config || !idCampo

  const [items, setItems] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  // Formulario
  const [formularioAbierto, setFormularioAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState({ nombre: '', descripcion: '', estado: true })
  const [guardando, setGuardando] = useState(false)

  // Confirmación
  const [confirmacion, setConfirmacion] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    if (catalogoInvalido) return
    setCargando(true)
    setError('')
    try {
      const data = await listarCatalogo(catalogo)
      setItems(data)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar los datos del catálogo.')
      setError(msg)
      toast.error(msg)
    } finally {
      setCargando(false)
    }
  }, [catalogo, toast, catalogoInvalido])

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDatos()
    }, 0)
    return () => clearTimeout(timer)
  }, [cargarDatos, version])

  const limpiarFormulario = useCallback(() => {
    setForm({ nombre: '', descripcion: '', estado: true })
    setEditandoId(null)
  }, [])

  const abrirNuevo = useCallback(() => {
    limpiarFormulario()
    setFormularioAbierto(true)
  }, [limpiarFormulario])

  const abrirEditar = useCallback((item) => {
    setForm({
      nombre: item.nombre || '',
      descripcion: item.descripcion || '',
      estado: item.estado !== false,
    })
    setEditandoId(item[idCampo])
    setFormularioAbierto(true)
  }, [idCampo])

  const cerrarFormulario = useCallback(() => {
    setFormularioAbierto(false)
    limpiarFormulario()
  }, [limpiarFormulario])

  const guardarCatalogoAsync = async () => {
    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio.')
      return
    }

    const datos = {
      nombre: form.nombre.trim(),
      descripcion: config.descripcion ? (form.descripcion.trim() || null) : undefined,
      estado: config.conEstado ? form.estado : undefined,
    }

    setGuardando(true)
    setError('')
    try {
      await guardarCatalogo(catalogo, datos, editandoId || null)
      toast.exito(
        editandoId ? 'Registro actualizado correctamente.' : 'Registro creado correctamente.'
      )
      cerrarFormulario()
      recargar()
    } catch (err) {
      const msg = mensajeError(err, 'No se pudo guardar el registro.')
      setError(msg)
      toast.error(msg)
    } finally {
      setGuardando(false)
    }
  }

  const solicitarCambioEstado = useCallback((item) => {
    if (!config.conEstado) return
    setConfirmacion({
      accion: 'estado',
      id: item[idCampo],
      nombre: item.nombre,
      nuevoEstado: !item.estado,
    })
  }, [config.conEstado, idCampo])

  const cerrarConfirmacion = useCallback(() => setConfirmacion(null), [])

  const ejecutarConfirmacion = async () => {
    if (!confirmacion) return
    setProcesando(true)
    try {
      await cambiarEstadoCatalogo(catalogo, confirmacion.id, confirmacion.nuevoEstado)
      toast.exito(
        confirmacion.nuevoEstado ? 'Registro activado.' : 'Registro desactivado.'
      )
      cerrarConfirmacion()
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cambiar el estado del registro.'))
    } finally {
      setProcesando(false)
    }
  }

  if (catalogoInvalido) {
    return (
      <section className="modulo">
        <div className="alerta alerta--error" role="alert">
          <span>Catálogo no válido.</span>
        </div>
      </section>
    )
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando {config.titulo}…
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

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Catálogos</p>
          <h1 className="modulo__titulo">{config.titulo}</h1>
          <p className="modulo__descripcion">
            Administre los registros del catálogo de {config.titulo.toLowerCase()}.
          </p>
        </div>
        <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
          + Nuevo {config.titulo.slice(0, -1)}
        </button>
      </header>

      {error && !cargando && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={cargarDatos}>
            Reintentar
          </button>
        </div>
      )}

      {!items.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>Aún no hay {config.titulo.toLowerCase()} registrados</h3>
          <p>Registre el primer elemento para comenzar.</p>
          <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
            + Nuevo {config.titulo.slice(0, -1)}
          </button>
        </div>
      )}

      {items.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Nombre</th>
                {config.descripcion && <th scope="col">Descripción</th>}
                {config.conEstado && <th scope="col">Estado</th>}
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item[idCampo]} className={config.conEstado && item.estado ? '' : 'fila--inactiva'}>
                  <td data-label="Nombre" className="td-principal">
                    <strong>{item.nombre}</strong>
                  </td>
                  {config.descripcion && (
                    <td data-label="Descripción">{item.descripcion || '—'}</td>
                  )}
                  {config.conEstado && (
                    <td data-label="Estado">
                      <span
                        className={`badge ${item.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {item.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  )}
                  <td data-label="Acciones">
                    <div className="tabla__acciones">
                      <button
                        type="button"
                        className="btn btn--texto btn--sm"
                        onClick={() => abrirEditar(item)}
                        disabled={guardando || procesando}
                      >
                        Editar
                      </button>
                      {config.conEstado && (
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => solicitarCambioEstado(item)}
                          disabled={guardando || procesando}
                        >
                          {item.estado ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        abierto={formularioAbierto}
        titulo={editandoId ? `Editar ${config.titulo}` : `Nuevo ${config.titulo}`}
        onCerrar={cerrarFormulario}
        ancho="md"
        cerrarFuera={false}
        bloqueado={guardando}
      >
        <form onSubmit={(e) => {
          e.preventDefault()
          guardarCatalogoAsync()
        }}>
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
              placeholder={`Nombre de ${config.titulo.toLowerCase()}`}
            />
          </div>

          {config.descripcion && (
            <div className="campo">
              <label className="campo__etiqueta">Descripción</label>
              <input
                className="input"
                type="text"
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder={`Descripción de ${config.titulo.toLowerCase()}`}
              />
            </div>
          )}

          {config.conEstado && (
            <div className="campo" style={{ marginTop: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', color: 'var(--gris-700)' }}>
                <input
                  type="checkbox"
                  checked={form.estado}
                  onChange={(e) => setForm({ ...form, estado: e.target.checked })}
                />
                {form.estado ? 'Registro activo' : 'Registro inactivo'}
              </label>
            </div>
          )}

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
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      {config.conEstado && (
        <ConfirmModal
          abierto={Boolean(confirmacion)}
          titulo={
            confirmacion?.nuevoEstado ? 'Activar registro' : 'Desactivar registro'
          }
          mensaje={`¿${confirmacion?.nuevoEstado ? 'Activar' : 'Desactivar'} el registro “${confirmacion?.nombre}”?`}
          textoConfirmar={confirmacion?.nuevoEstado ? 'Activar' : 'Desactivar'}
          peligro={true}
          procesando={procesando}
          onConfirmar={ejecutarConfirmacion}
          onCancelar={cerrarConfirmacion}
        />
      )}
    </section>
  )
}