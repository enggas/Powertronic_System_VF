import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import {
  listarReparaciones,
  obtenerReparacion,
  cambiarEstadoReparacion,
  editarCostosReparacion,
  actualizarFechaEntregaReparacion,
  ESTADOS_REPARACION,
  listarSucursales,
} from '../services/adminService'
import { formatoMoneda, formatoFecha } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import AsignarFacturaReparacionModal from '../../facturas/components/AsignarFacturaReparacionModal'
import '../admin.css'

const ESTADO_LABEL = {
  pendiente: 'Pendiente',
  diagnostico: 'Diagnóstico',
  en_proceso: 'En proceso',
  completado: 'Completado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

const ESTADO_BADGE = {
  pendiente: 'badge',
  diagnostico: 'badge badge--azul',
  en_proceso: 'badge badge--oscuro',
  completado: 'badge badge--exito',
  entregado: 'badge',
  cancelado: 'badge badge--error',
}

export default function AdminReparacionesPage() {
  const toast = useToast()
  useSesion()
  const [reparaciones, setReparaciones] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')
  const [estadoSeleccionado, setEstadoSeleccionado] = useState('')

  // Modal detalle / edición
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const [reparacionSeleccionada, setReparacionSeleccionada] = useState(null)
  const [nuevoEstado, setNuevoEstado] = useState('')
  const [costoCs, setCostoCs] = useState('')
  const [costoD, setCostoD] = useState('')
  const [fechaEntrega, setFechaEntrega] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [guardarError, setGuardarError] = useState('')
  const [ordenParaAsignar, setOrdenParaAsignar] = useState(null)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [sucursalesData] = await Promise.all([listarSucursales()])
      setSucursales(sucursalesData)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar las sucursales.')
      setError(msg)
      toast.error(msg)
    }
    try {
      const filtros = {}
      if (sucursalSeleccionada) filtros.idSucursal = sucursalSeleccionada
      if (estadoSeleccionado) filtros.estado = estadoSeleccionado
      const data = await listarReparaciones(filtros)
      setReparaciones(data)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar las reparaciones.')
      setError(msg)
      toast.error(msg)
    } finally {
      setCargando(false)
    }
  }, [sucursalSeleccionada, estadoSeleccionado, toast])

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDatos()
    }, 0)
    return () => clearTimeout(timer)
  }, [cargarDatos, version])

  const abrirDetalle = async (id) => {
    setGuardarError('')
    try {
      const rep = await obtenerReparacion(id)
      setReparacionSeleccionada(rep)
      setNuevoEstado(rep.estado)
      setCostoCs(String(rep.costo_cs || 0))
      setCostoD(String(rep.costo_d || 0))
      setFechaEntrega(rep.fecha_entrega ? rep.fecha_entrega.slice(0, 10) : '')
      setDetalleAbierto(true)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar los detalles de la reparación.'))
    }
  }

  const cerrarDetalle = () => {
    setDetalleAbierto(false)
    setReparacionSeleccionada(null)
    setNuevoEstado('')
    setCostoCs('')
    setCostoD('')
    setFechaEntrega('')
    setGuardarError('')
  }

  const guardarCambios = async () => {
    if (!reparacionSeleccionada) return
    setGuardarError('')
    setGuardando(true)
    try {
      if (nuevoEstado && nuevoEstado !== reparacionSeleccionada.estado) {
        await cambiarEstadoReparacion(reparacionSeleccionada.id_reparacion, nuevoEstado)
      }

      await editarCostosReparacion(
        reparacionSeleccionada.id_reparacion,
        costoCs,
        costoD
      )

      // La fecha de entrega editada a mano prevalece sobre la automática.
      const fechaOriginal = reparacionSeleccionada.fecha_entrega
        ? reparacionSeleccionada.fecha_entrega.slice(0, 10)
        : ''
      if (fechaEntrega !== fechaOriginal) {
        await actualizarFechaEntregaReparacion(reparacionSeleccionada.id_reparacion, fechaEntrega || null)
      }

      toast.exito('Cambios guardados correctamente.')
      cerrarDetalle()
      recargar()
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron guardar los cambios.')
      setGuardarError(msg)
      toast.error(msg)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando reparaciones…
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
          <p className="modulo__grupo">Reparaciones</p>
          <h1 className="modulo__titulo">Órdenes de reparación</h1>
          <p className="modulo__descripcion">
            Supervisión de órdenes, estados, costos y entregas del taller.
          </p>
        </div>
      </header>

      <div className="filtros-reparaciones" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <label className="visualmente-oculto" htmlFor="filtro-sucursal-rep">Filtrar por sucursal</label>
        <select
          id="filtro-sucursal-rep"
          className="input"
          style={{ maxWidth: '280px' }}
          value={sucursalSeleccionada}
          onChange={(e) => setSucursalSeleccionada(e.target.value)}
        >
          <option value="">Todas las sucursales</option>
          {sucursales.map((s) => (
            <option key={s.id_sucursal} value={s.id_sucursal}>
              {s.nombre_sucursal}
            </option>
          ))}
        </select>

        <label className="visualmente-oculto" htmlFor="filtro-estado-rep">Filtrar por estado</label>
        <select
          id="filtro-estado-rep"
          className="input"
          style={{ maxWidth: '220px' }}
          value={estadoSeleccionado}
          onChange={(e) => setEstadoSeleccionado(e.target.value)}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS_REPARACION).map(([clave, valor]) => (
            <option key={clave} value={clave}>
              {valor}
            </option>
          ))}
        </select>

        <button type="button" className="btn btn--secundario btn--sm" onClick={cargarDatos}>
          Actualizar
        </button>
      </div>

      {error && !cargando && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {!reparaciones.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>No hay órdenes de reparación</h3>
          <p>No se encontraron reparaciones con los filtros seleccionados.</p>
        </div>
      )}

      {reparaciones.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Equipo</th>
                <th scope="col">Cliente</th>
                <th scope="col">Técnico</th>
                <th scope="col">Sucursal</th>
                <th scope="col" className="num">Costo (C$)</th>
                <th scope="col">Fecha orden</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reparaciones.map((r) => {
                const clienteNombre = r.cliente
                  ? `${r.cliente.nombres} ${r.cliente.apellidos || ''}`.trim()
                  : '—'
                const tecnicoNombre = r.tecnico
                  ? `${r.tecnico.nombre} ${r.tecnico.apellidos || ''}`.trim()
                  : '—'
                const badgeClass = ESTADO_BADGE[r.estado] || 'badge'
                return (
                  <tr key={r.id_reparacion}>
                    <td data-label="Orden" className="td-principal">
                      <strong>#{r.id_reparacion}</strong>
                    </td>
                    <td data-label="Equipo">
                      {r.datos_equipo || 'Sin equipo especificado'}
                    </td>
                    <td data-label="Cliente">{clienteNombre}</td>
                    <td data-label="Técnico">{tecnicoNombre}</td>
                    <td data-label="Sucursal">{r.sucursal?.nombre_sucursal || '—'}</td>
                    <td data-label="Costo (C$)" className="num">
                      {formatoMoneda(r.costo_cs)}
                    </td>
                    <td data-label="Fecha orden">
                      {formatoFecha(r.fecha_orden)}
                    </td>
                    <td data-label="Estado">
                      <span className={badgeClass}>{ESTADO_LABEL[r.estado] || r.estado}</span>
                    </td>
                    <td data-label="Acciones">
                      <div className="tabla__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirDetalle(r.id_reparacion)}
                          disabled={detalleAbierto || guardando}
                        >
                          Ver / Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => setOrdenParaAsignar(r)}
                          disabled={detalleAbierto || guardando}
                          title={
                            r.id_factura
                              ? 'Reasignar esta orden a otra factura (solo Administrador)'
                              : 'Asignar esta orden a una factura existente'
                          }
                        >
                          {r.id_factura ? 'Reasignar factura' : 'Asignar factura'}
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

      {/* Modal: Detalle y edición de reparación */}
      <Modal
        abierto={detalleAbierto}
        titulo={`Orden #{reparacionSeleccionada?.id_reparacion}`}
        onCerrar={cerrarDetalle}
        ancho="lg"
        cerrarFuera={false}
        bloqueado={guardando}
      >
        {reparacionSeleccionada && (
          <>
            <div className="campo" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Orden</p>
                  <p>#{reparacionSeleccionada.id_reparacion}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Estado actual</p>
                  <p>
                    <span className={`badge ${ESTADO_BADGE[reparacionSeleccionada.estado] || 'badge'}`}>
                      {ESTADO_LABEL[reparacionSeleccionada.estado] || reparacionSeleccionada.estado}
                    </span>
                  </p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Fecha de orden</p>
                  <p>{formatoFecha(reparacionSeleccionada.fecha_orden)}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Fecha de entrega</p>
                  <p>{reparacionSeleccionada.fecha_entrega ? formatoFecha(reparacionSeleccionada.fecha_entrega) : '—'}</p>
                </div>
              </div>
            </div>

            {/* Equipo, problema reportado y accesorios (datos reales de recepcion) */}
            <div className="campo" style={{ marginBottom: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
                Equipo y motivo de la reparación
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Equipo</p>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{reparacionSeleccionada.datos_equipo || '—'}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Problema reportado</p>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{reparacionSeleccionada.problema_reportado || '—'}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Accesorios recibidos</p>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{reparacionSeleccionada.accesorios || '—'}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Factura / Sucursal</p>
                  <p>
                    {reparacionSeleccionada.num_factura
                      ? `Factura ${reparacionSeleccionada.num_factura}`
                      : 'Sin factura asociada'}
                    {reparacionSeleccionada.sucursal?.nombre_sucursal
                      ? ` · ${reparacionSeleccionada.sucursal.nombre_sucursal}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="campo">
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Información del cliente y técnico</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Cliente</p>
                  <p style={{ fontWeight: '600' }}>
                    {reparacionSeleccionada.cliente
                      ? `${reparacionSeleccionada.cliente.nombres} ${reparacionSeleccionada.cliente.apellidos || ''}`.trim()
                      : '—'}
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Técnico</p>
                  <p style={{ fontWeight: '600' }}>
                    {reparacionSeleccionada.tecnico
                      ? `${reparacionSeleccionada.tecnico.nombre} ${reparacionSeleccionada.tecnico.apellidos || ''}`.trim()
                      : '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="campo" style={{ marginTop: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>Cambiar estado de la reparación</p>
              <div className="campo">
                <label className="campo__etiqueta">Nuevo estado</label>
                <select
                  className="input"
                  value={nuevoEstado}
                  onChange={(e) => setNuevoEstado(e.target.value)}
                >
                  {Object.entries(ESTADOS_REPARACION).map(([clave, valor]) => (
                    <option key={clave} value={clave}>
                      {valor}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="campo" style={{ marginTop: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>Costos de reparación</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="campo">
                  <label className="campo__etiqueta">Costo en córdobas (C$)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={costoCs}
                    onChange={(e) => setCostoCs(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="campo">
                  <label className="campo__etiqueta">Costo en dólares (US$)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={costoD}
                    onChange={(e) => setCostoD(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="campo" style={{ marginTop: '0.75rem' }}>
                <label className="campo__etiqueta">Fecha de entrega</label>
                <input
                  className="input"
                  type="date"
                  value={fechaEntrega}
                  onChange={(e) => setFechaEntrega(e.target.value)}
                />
                <p className="campo__ayuda">
                  Si marca la reparación como "Entregado" y no hay fecha, el sistema la registrará automáticamente.
                </p>
              </div>
            </div>

            <div className="campo" style={{ marginTop: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
                Solución aplicada y repuestos utilizados
              </p>
              {reparacionSeleccionada.detalle_reparacion && reparacionSeleccionada.detalle_reparacion.length > 0 ? (
                <table className="tabla" style={{ width: '100%', marginTop: '0.5rem' }}>
                  <thead>
                    <tr>
                      <th scope="col">Solución / Trabajo realizado</th>
                      <th scope="col">Repuesto</th>
                      <th scope="col" className="num">Cantidad</th>
                      <th scope="col" className="num">Costo unit. (C$)</th>
                      <th scope="col" className="num">Subtotal (C$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reparacionSeleccionada.detalle_reparacion.map((d) => {
                      const cantidad = Number(d.cantidad) || 1
                      const costoUnitario = Number(d.costo_repuesto_cs) || 0
                      const repuesto = d.repuesto
                        ? `${d.repuesto.nombre_componente}${d.repuesto.codigo_serial ? ` (${d.repuesto.codigo_serial})` : ''}`
                        : d.id_repuesto
                          ? `Componente #${d.id_repuesto}`
                          : '—'
                      return (
                        <tr key={d.id_det_reparacion}>
                          <td data-label="Solución / Trabajo realizado">
                            {d.det_reparacion || d.datos_producto || '—'}
                          </td>
                          <td data-label="Repuesto">{repuesto}</td>
                          <td data-label="Cantidad" className="num">{cantidad}</td>
                          <td data-label="Costo unit. (C$)" className="num">{formatoMoneda(costoUnitario)}</td>
                          <td data-label="Subtotal (C$)" className="num">{formatoMoneda(cantidad * costoUnitario)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'right', fontWeight: '600' }}>
                        Total repuestos
                      </td>
                      <td className="num" style={{ fontWeight: '700' }}>
                        {formatoMoneda(
                          reparacionSeleccionada.detalle_reparacion.reduce(
                            (suma, d) => suma + (Number(d.cantidad) || 1) * (Number(d.costo_repuesto_cs) || 0),
                            0,
                          ),
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              ) : (
                <p style={{ color: 'var(--gris-500)', fontStyle: 'italic' }}>Sin repuestos registrados.</p>
              )}
            </div>

            {/* Diagnóstico de la recepción */}
            {reparacionSeleccionada.diagnostico && (
              <div className="campo" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--gris-200)' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Diagnóstico registrado en recepción</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Observaciones</p>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{reparacionSeleccionada.diagnostico.observaciones}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Hallazgos</p>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{reparacionSeleccionada.diagnostico.hallazgos}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Tiempo estimado</p>
                    <p>{reparacionSeleccionada.diagnostico.tiempo_estimado ? `${reparacionSeleccionada.diagnostico.tiempo_estimado} horas` : '—'}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Fecha de diagnóstico</p>
                    <p>{formatoFecha(reparacionSeleccionada.diagnostico.fecha_diagnostico)}</p>
                  </div>
                </div>
              </div>
            )}

            {guardarError && (
              <div className="alerta alerta--error" role="alert" style={{ marginTop: '1rem' }}>
                <span>{guardarError}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn--secundario" onClick={cerrarDetalle} disabled={guardando}>
                Cerrar
              </button>
              <button type="button" className="btn btn--primario" onClick={guardarCambios} disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar cambios'}
              </button>
            </div>
          </>
        )}
      </Modal>

      {ordenParaAsignar && (
        <AsignarFacturaReparacionModal
          abierto
          orden={ordenParaAsignar}
          onCerrar={() => setOrdenParaAsignar(null)}
          onAsignada={recargar}
        />
      )}
    </section>
  )
}
