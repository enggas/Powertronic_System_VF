import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Modal from '../../admin/components/Modal'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda } from '../../productos/utils/formato'
import EquipoForm from '../components/EquipoForm'
import MonitorForm from '../components/MonitorForm'
import MouseForm from '../components/MouseForm'
import { MENSAJE_UNIDAD_BLOQUEADA } from '../services/bloqueoService'
import { agregarUnidades, cambiarEstado, listarUnidades } from '../services/unidadesService'
import { ESTADOS_UNIDAD } from '../utils/estados'
import '../../productos/productos.css'

export default function UnidadesPage() {
  const id = Number(useParams().id)
  const toast = useToast()
  const { rol, esAdmin } = useSesion()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cantidad, setCantidad] = useState('1')
  const [ocupado, setOcupado] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState('')
  const [editando, setEditando] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const cerrar = useCallback(() => setEditando(null), [])
  const cerrarDetalle = useCallback(() => setDetalle(null), [])
  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const puedeCambiar = ['Administrador', 'Vendedor', 'Tecnico'].includes(rol)

  useEffect(() => {
    let activo = true
    listarUnidades(id)
      .then((d) => activo && setDatos(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar las unidades.')))
    return () => {
      activo = false
    }
  }, [id, version])

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    try {
      await accion()
      toast.exito(mensaje)
      setVersion((v) => v + 1)
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setOcupado(false)
    }
  }

  const guardado = () => {
    cerrar()
    recargar()
  }

  const agregar = (e) => {
    e.preventDefault()
    ejecutar(() => agregarUnidades(datos.tipo, id, Number(cantidad)), 'Unidades agregadas.')
  }

  const unidades = (datos?.unidades ?? []).map((u, i) => ({ ...u, numero: i + 1 }))
  const visibles = unidades.filter((u) => !filtroEstado || u.estado === filtroEstado)
  const disponibles = unidades.filter((u) => u.estado === 'disponible').length
  const bloqueadas = unidades.filter((u) => u.bloqueada).length

  const etiquetaDetalle =
    datos?.tipo === 'equipo' ? 'Componentes' : datos?.tipo === 'mouse' ? 'Especificaciones' : 'Pulgadas'

  const detalleUnidad = (u) => {
    if (datos.tipo === 'equipo') return u.num_componentes
    if (datos.tipo === 'mouse') {
      return (
        [u.forma, u.tipo, u.color_info?.nombre, u.sucursal_info?.nombre_sucursal].filter(Boolean).join(' · ') ||
        'Sin especificar'
      )
    }
    return u.pulgadas ?? '—'
  }

  return (
    <section>
      <Link to="/productos" className="btn btn--secundario btn--sm">← Volver a productos</Link>

      {error && <p className="alerta alerta--error" role="alert">{error}</p>}
      {!datos && !error && <div className="cargando">Cargando unidades…</div>}

      {datos && (
        <>
          <div className="pagina-cabecera">
            <div>
              <h1>{datos.nombre}</h1>
              <p>
                {disponibles} disponibles de {unidades.length}
                {bloqueadas > 0 && ` · ${bloqueadas} bloqueada${bloqueadas === 1 ? '' : 's'} por factura`}
              </p>
            </div>
            {esAdmin && (
              <form className="fila-crear" onSubmit={agregar}>
                <input
                  type="number"
                  className="input"
                  min="1"
                  max="500"
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  aria-label="Cantidad de unidades a agregar"
                />
                <button type="submit" className="btn btn--primario" disabled={ocupado}>
                  Agregar unidades
                </button>
              </form>
            )}
          </div>

          {unidades.length === 0 ? (
            <div className="tarjeta estado-vacio">
              <p>Este producto aún no tiene unidades.</p>
            </div>
          ) : (
            <>
              <div className="filtros-unidades">
                <select
                  className="input"
                  aria-label="Filtrar unidades por estado"
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                >
                  <option value="">Todos los estados</option>
                  {Object.entries(ESTADOS_UNIDAD).map(([valor, texto]) => (
                    <option key={valor} value={valor}>{texto}</option>
                  ))}
                </select>
                <span className="filtros-unidades__resumen">
                  Mostrando {visibles.length} de {unidades.length} unidades
                </span>
                {filtroEstado && (
                  <button type="button" className="btn btn--texto btn--sm" onClick={() => setFiltroEstado('')}>
                    Limpiar filtro
                  </button>
                )}
              </div>

              {visibles.length === 0 ? (
                <div className="tarjeta estado-vacio">
                  <p>Ninguna unidad coincide con el estado seleccionado.</p>
                  <button type="button" className="btn btn--secundario" onClick={() => setFiltroEstado('')}>
                    Ver todas
                  </button>
                </div>
              ) : (
                <div className="tabla-contenedor">
                  <table className="tabla">
                    <thead>
                      <tr>
                        <th>Unidad</th>
                        <th>Serial</th>
                        <th>{etiquetaDetalle}</th>
                        <th className="num">Precio</th>
                        <th>Estado</th>
                        {esAdmin && <th>Acciones</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {visibles.map((u) => (
                        <tr key={u.id}>
                          <td data-label="Unidad">#{u.numero}</td>
                          <td data-label="Serial">{u.codigo_serial || 'Sin serial'}</td>
                          <td data-label={etiquetaDetalle}>{detalleUnidad(u)}</td>
                          <td data-label="Precio" className="num">{formatoMoneda(u.precio_venta)}</td>
                          <td data-label="Estado">
                            <select
                              className="input"
                              value={u.estado}
                              disabled={!puedeCambiar || ocupado || u.bloqueada}
                              title={u.bloqueada ? MENSAJE_UNIDAD_BLOQUEADA : undefined}
                              aria-label={`Estado de la unidad ${u.numero}`}
                              onChange={(e) =>
                                ejecutar(() => cambiarEstado(datos.tipo, u.id, e.target.value), 'Estado actualizado.')
                              }
                            >
                              {Object.entries(ESTADOS_UNIDAD).map(([valor, texto]) => (
                                <option key={valor} value={valor}>{texto}</option>
                              ))}
                            </select>
                          </td>
                          {esAdmin && (
                            <td className="td-acciones">
                              <div className="acciones-fila">
                                <button
                                  type="button"
                                  className="btn btn--texto btn--sm"
                                  onClick={() => setDetalle(u)}
                                >
                                  Ver
                                </button>
                                {u.bloqueada ? (
                                  <button
                                    type="button"
                                    className="btn btn--texto btn--texto-peligro btn--sm"
                                    title={MENSAJE_UNIDAD_BLOQUEADA}
                                    onClick={() => toast.info(MENSAJE_UNIDAD_BLOQUEADA)}
                                  >
                                    🔒 Bloqueada
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn--primario btn--sm"
                                    onClick={() => setEditando(u)}
                                  >
                                    Editar
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}

      <Modal
        abierto={Boolean(editando)}
        titulo={`Editar ${datos?.tipo ?? 'unidad'} #${editando?.numero ?? ''}`}
        onCerrar={cerrar}
        ancho="lg"
        cerrarFuera={false}
      >
        {editando && datos.tipo === 'monitor' && (
          <MonitorForm key={editando.id} monitor={editando} onCancelar={cerrar} onGuardado={guardado} />
        )}
        {editando && datos.tipo === 'equipo' && (
          <EquipoForm
            key={editando.id}
            equipo={editando}
            onCancelar={cerrar}
            onGuardado={guardado}
            onCambio={recargar}
          />
        )}
        {editando && datos.tipo === 'mouse' && (
          <MouseForm
            key={editando.id}
            mouse={editando}
            colores={datos.colores}
            sucursales={datos.sucursales}
            sucursalDefecto={datos.sucursalDefecto}
            colorDefecto={datos.colorDefecto}
            onCancelar={cerrar}
            onGuardado={guardado}
          />
        )}
      </Modal>

      <Modal
        abierto={Boolean(detalle)}
        titulo={`Detalle de ${datos?.tipo ?? 'unidad'} #${detalle?.numero ?? ''}`}
        onCerrar={cerrarDetalle}
        ancho="lg"
      >
        {detalle && datos.tipo === 'monitor' && (
          <MonitorForm key={detalle.id} monitor={detalle} soloLectura onCancelar={cerrarDetalle} />
        )}
        {detalle && datos.tipo === 'equipo' && (
          <EquipoForm key={detalle.id} equipo={detalle} soloLectura onCancelar={cerrarDetalle} />
        )}
        {detalle && datos.tipo === 'mouse' && (
          <MouseForm
            key={detalle.id}
            mouse={detalle}
            colores={datos.colores}
            sucursales={datos.sucursales}
            sucursalDefecto={datos.sucursalDefecto}
            colorDefecto={datos.colorDefecto}
            soloLectura
            onCancelar={cerrarDetalle}
          />
        )}
      </Modal>
    </section>
  )
}
