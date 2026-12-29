import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import {
  listarFacturasAdmin,
  anularFactura,
  listarAbonosFactura,
  crearAbonoFactura,
  listarSucursales,
} from '../services/adminService'
import { obtenerDetalleFactura } from '../../facturas/services/facturaService'
import {
  normalizarArticulosFactura,
  puedeEditarFactura,
  calcularDesgloseFactura,
} from '../../facturas/utils/articulosFactura'
import DetalleReparacionesFactura from '../../facturas/components/DetalleReparacionesFactura'
import SelectorReparacionesFactura from '../../facturas/components/SelectorReparacionesFactura'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { formatoMoneda, formatoFecha } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

const dolares = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatoDolar = (valor) => dolares.format(Number(valor) || 0)

export default function AdminFacturasPage() {
  const toast = useToast()
  useSesion()
  const [facturas, setFacturas] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')

  // Modal detalle + abonos + anulación
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null)
  const [abonos, setAbonos] = useState([])
  const [abonoMonto, setAbonoMonto] = useState('')
  const [abonoError, setAbonoError] = useState('')
  const [saldoInfo, setSaldoInfo] = useState(null)

  // Anulación
  const [anulandoId, setAnulandoId] = useState(null)
  const [motivoAnulacion, setMotivoAnulacion] = useState('')
  const [facturaParaAnular, setFacturaParaAnular] = useState(null)

  // Asignación de reparaciones y PDF
  const [selectorAbierto, setSelectorAbierto] = useState(false)
  const [pdfPendiente, setPdfPendiente] = useState(false)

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
      const data = await listarFacturasAdmin(
        sucursalSeleccionada ? { idSucursal: sucursalSeleccionada } : undefined
      )
      setFacturas(data)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar las facturas.')
      setError(msg)
      toast.error(msg)
    } finally {
      setCargando(false)
    }
  }, [sucursalSeleccionada, toast])

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarDatos()
    }, 0)
    return () => clearTimeout(timer)
  }, [cargarDatos, version])

  const estadoFactura = (f) => {
    if (f.anulada) return { texto: 'Anulada', clase: 'estado--anulada' }
    if (f.cancelada) return { texto: 'Cancelada', clase: 'estado--cancelada' }
    return { texto: 'Activa', clase: 'estado--activa' }
  }

  const abrirDetalle = async (factura) => {
    setFacturaSeleccionada(factura)
    setDetalleAbierto(true)
    setAbonoMonto('')
    setAbonoError('')
    setMotivoAnulacion('')
    try {
      const [detalle, abonosData] = await Promise.all([
        obtenerDetalleFactura(factura.id_factura),
        listarAbonosFactura(factura.id_factura),
      ])
      // El detalle (con det_ventas, cliente, vendedor, sucursal y tipo de pago)
      // reemplaza a la fila de la lista para que el modal muestre los artículos.
      setFacturaSeleccionada(detalle)
      setAbonos(abonosData ?? [])
      // Calcular saldo simplificado
      const total = Number(detalle.total_cs || 0)
      const abonados = abonosData?.reduce((sum, a) => sum + (Number(a.abono_total) || 0), 0) ?? 0
      setSaldoInfo({ total, abonados, saldo: total - abonados })
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar los detalles de la factura.'))
    }
  }

  const cerrarDetalle = () => {
    setDetalleAbierto(false)
    setFacturaSeleccionada(null)
    setAbonos([])
    setAbonoMonto('')
    setAbonoError('')
    setSaldoInfo(null)
    setMotivoAnulacion('')
  }

  const registrarAbono = async () => {
    if (!facturaSeleccionada) return
    const monto = Number(abonoMonto)
    if (!monto || monto <= 0) {
      setAbonoError('Ingrese un monto válido mayor a 0.')
      return
    }
    if (!saldoInfo || monto > saldoInfo.saldo) {
      setAbonoError(`El monto excede el saldo pendiente (${formatoMoneda(saldoInfo.saldo)}).`)
      return
    }

    try {
      await crearAbonoFactura(facturaSeleccionada.id_factura, monto)
      toast.exito('Abono registrado correctamente.')
      setAbonoMonto('')
      setAbonoError('')
      const abonosData = await listarAbonosFactura(facturaSeleccionada.id_factura)
      setAbonos(abonosData ?? [])
      const total = Number(facturaSeleccionada.total_cs || 0)
      const abonados = abonosData.reduce((sum, a) => sum + (Number(a.abono_total) || 0), 0)
      setSaldoInfo({ total, abonados, saldo: total - abonados })
    } catch (err) {
      setAbonoError(mensajeError(err, 'No se pudo registrar el abono.'))
      toast.error(mensajeError(err, 'No se pudo registrar el abono.'))
    }
  }

  const descargarPdf = async () => {
    if (!facturaSeleccionada?.id_factura) return
    setPdfPendiente(true)
    try {
      const [{ generarPdfFactura }, detalleCompleto] = await Promise.all([
        import('../../facturas/utils/facturaPdf'),
        obtenerDetalleFactura(facturaSeleccionada.id_factura),
      ])
      const archivo = generarPdfFactura(detalleCompleto)
      toast.exito(`PDF descargado: ${archivo}`)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo generar el PDF de la factura.'))
    } finally {
      setPdfPendiente(false)
    }
  }

  const recargarDetalle = async () => {
    if (!facturaSeleccionada?.id_factura) return
    const detalle = await obtenerDetalleFactura(facturaSeleccionada.id_factura)
    setFacturaSeleccionada(detalle)
    const abonosData = await listarAbonosFactura(facturaSeleccionada.id_factura)
    setAbonos(abonosData ?? [])
    const total = Number(detalle.total_cs || 0)
    const abonados = abonosData?.reduce((sum, a) => sum + (Number(a.abono_total) || 0), 0) ?? 0
    setSaldoInfo({ total, abonados, saldo: total - abonados })
    recargar()
  }

  const solicitarAnulacion = (factura) => {
    setFacturaParaAnular(factura)
    setMotivoAnulacion('')
  }

  const ejecutarAnulacion = async () => {
    if (!facturaParaAnular) return
    if (!motivoAnulacion.trim()) {
      setError('El motivo de anulación es obligatorio.')
      return
    }
    setAnulandoId(facturaParaAnular.id_factura)
    try {
      await anularFactura(facturaParaAnular.id_factura, motivoAnulacion.trim())
      toast.exito('Factura anulada correctamente.')
      setAnulandoId(null)
      setMotivoAnulacion('')
      setFacturaParaAnular(null)
      if (detalleAbierto) cerrarDetalle()
      recargar()
    } catch (err) {
      setAnulandoId(null)
      toast.error(mensajeError(err, 'No se pudo anular la factura.'))
    }
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando facturas…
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

  // Conceptos de la factura en visualización, normalizados desde registros reales
  const articulosModal = normalizarArticulosFactura(facturaSeleccionada)
  const desgloseModal = calcularDesgloseFactura(facturaSeleccionada)
  const editableModal = puedeEditarFactura(facturaSeleccionada)

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Ventas</p>
          <h1 className="modulo__titulo">Facturas</h1>
          <p className="modulo__descripcion">
            Consulta, anulación y gestión de abonos de facturas de venta.
          </p>
        </div>
      </header>

      <div className="filtros-facturas" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <label className="visualmente-oculto" htmlFor="filtro-sucursal-factura">Filtrar por sucursal</label>
        <select
          id="filtro-sucursal-factura"
          className="input"
          style={{ maxWidth: '300px' }}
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
        <button type="button" className="btn btn--secundario btn--sm" onClick={cargarDatos}>
          Actualizar
        </button>
      </div>

      {error && !cargando && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {!facturas.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>No hay facturas registradas</h3>
          <p>Las facturas emitidas aparecerán aquí.</p>
        </div>
      )}

      {facturas.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">N° Factura</th>
                <th scope="col">Cliente</th>
                <th scope="col">Vendedor</th>
                <th scope="col" className="num">Total</th>
                <th scope="col">Fecha</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {facturas.map((f) => {
                const estado = estadoFactura(f)
                return (
                  <tr key={f.id_factura} className={f.anulada || f.cancelada ? 'fila--inactiva' : ''}>
                    <td data-label="N° Factura" className="td-principal">
                      <strong>{f.num_factura || '—'}</strong>
                    </td>
                    <td data-label="Cliente">
                      {f.cliente?.nombres || f.cliente?.empresa || '—'}
                    </td>
                    <td data-label="Vendedor">
                      {f.perfiles?.nombre || f.perfiles?.apellidos ? `${f.perfiles.nombre} ${f.perfiles.apellidos}` : '—'}
                    </td>
                    <td data-label="Total" className="num">
                      {formatoMoneda(f.total_cs)}
                    </td>
                    <td data-label="Fecha">
                      {formatoFecha(f.fecha_creacion)}
                    </td>
                    <td data-label="Sucursal">{f.sucursal?.nombre_sucursal || '—'}</td>
                    <td data-label="Estado">
                      <span className={`badge ${estado.clase}`}>{estado.texto}</span>
                    </td>
                    <td data-label="Acciones">
                      <div className="tabla__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirDetalle(f)}
                          disabled={detalleAbierto || anulandoId === f.id_factura}
                        >
                          Ver detalle
                        </button>
                        {!f.anulada && !f.cancelada && (
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => solicitarAnulacion(f)}
                            disabled={detalleAbierto || anulandoId === f.id_factura}
                          >
                            Anular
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

      {/* Modal: Detalle de factura, productos vendidos y abonos */}
      <Modal
        abierto={detalleAbierto}
        titulo={`Factura ${facturaSeleccionada?.num_factura || ''}`}
        onCerrar={cerrarDetalle}
        ancho="lg"
        cerrarFuera={false}
        bloqueado={Boolean(anulandoId)}
      >
        {facturaSeleccionada && (
          <>
            <div className="campo" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>N° Factura</p>
                  <p>{facturaSeleccionada.num_factura || '—'}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Cliente</p>
                  <p>
                    {(() => {
                      const c = facturaSeleccionada.cliente
                      const nombre = [c?.nombres, c?.apellidos].filter(Boolean).join(' ')
                      return (
                        <>
                          {nombre || c?.empresa || '—'}
                          {c?.empresa && nombre ? ` — ${c.empresa}` : ''}
                        </>
                      )
                    })()}
                  </p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Vendedor</p>
                  <p>
                    {(() => {
                      const v = facturaSeleccionada.perfiles
                      const nombre = [v?.nombre, v?.apellidos].filter(Boolean).join(' ')
                      return nombre || '—'
                    })()}
                  </p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Sucursal</p>
                  <p>{facturaSeleccionada.sucursal?.nombre_sucursal || '—'}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Fecha</p>
                  <p>{formatoFecha(facturaSeleccionada.fecha_creacion)}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>Tipo de pago</p>
                  <p>{facturaSeleccionada.tipo_pagos?.nombre || '—'}</p>
                </div>
              </div>
            </div>

            <div className="campo">
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Resumen de montos</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '0.75rem' }}>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Productos</p>
                  <p style={{ fontWeight: '600' }}>{formatoMoneda(desgloseModal.productos)}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Reparaciones (sin IVA)</p>
                  <p style={{ fontWeight: '600' }}>{formatoMoneda(desgloseModal.reparaciones)}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Subtotal</p>
                  <p style={{ fontWeight: '600' }}>{formatoMoneda(facturaSeleccionada.subtotal_cs)}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>IVA (15% productos)</p>
                  <p style={{ fontWeight: '600' }}>{formatoMoneda(facturaSeleccionada.iva)}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Total</p>
                  <p style={{ fontWeight: '700', color: 'var(--azul)' }}>{formatoMoneda(facturaSeleccionada.total_cs)}</p>
                </div>
                {Number(facturaSeleccionada.tasa_cambio) > 0 && (
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>
                      Total US$ (tasa {Number(facturaSeleccionada.tasa_cambio)})
                    </p>
                    <p style={{ fontWeight: '600' }}>{formatoDolar(facturaSeleccionada.total_d)}</p>
                  </div>
                )}
              </div>
              {editableModal && (
                <button
                  type="button"
                  className="btn btn--primario btn--sm"
                  onClick={() => setSelectorAbierto(true)}
                >
                  Agregar reparaciones
                </button>
              )}
            </div>

            <div className="campo" style={{ marginTop: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
                Productos y componentes ({articulosModal.length})
              </p>
              {articulosModal.length > 0 ? (
                <table className="tabla" style={{ width: '100%', marginTop: '0.5rem' }}>
                  <thead>
                    <tr>
                      <th scope="col">Producto / Componente / Equipo</th>
                      <th scope="col" className="num">Cantidad</th>
                      <th scope="col" className="num">Precio unit.</th>
                      <th scope="col" className="num">Subtotal (C$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articulosModal.map((a, indice) => (
                      <tr key={facturaSeleccionada.det_ventas[indice]?.id_det_ventas ?? indice}>
                        <td data-label="Producto / Componente / Equipo">
                          <div className="celda-articulo">
                            <MiniaturaImagen src={a.imagen} nombre={a.nombre} tamano="sm" />
                            <div className="celda-articulo__info">
                              <strong>{a.nombre}</strong>
                              <small style={{ color: 'var(--gris-500)' }}>
                                {a.tipo}
                                {a.serial ? ` · Serial: ${a.serial}` : ''}
                                {a.detalle ? ` · ${a.detalle}` : ''}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td data-label="Cantidad" className="num">{a.cantidad}</td>
                        <td data-label="Precio unit." className="num">{formatoMoneda(a.precioUnitario)}</td>
                        <td data-label="Subtotal (C$)" className="num">{formatoMoneda(a.totalCs)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'right', fontWeight: '600' }}>
                        Total de la factura
                      </td>
                      <td className="num" style={{ fontWeight: '700', color: 'var(--azul)' }}>
                        {formatoMoneda(facturaSeleccionada.total_cs)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              ) : (
                <p style={{ color: 'var(--gris-500)', fontStyle: 'italic' }}>Sin detalle de productos vendidos.</p>
              )}
            </div>

            <div className="campo" style={{ marginTop: '1rem' }}>
              <DetalleReparacionesFactura factura={facturaSeleccionada} />
            </div>

            <div className="campo" style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--secundario btn--sm"
                onClick={descargarPdf}
                disabled={pdfPendiente}
              >
                {pdfPendiente ? 'Generando PDF…' : 'Descargar PDF'}
              </button>
            </div>

            {!facturaSeleccionada.anulada && !facturaSeleccionada.cancelada && (
              <div className="campo" style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--gris-200)' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>Registrar abono</p>
                {saldoInfo && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Total factura</p>
                      <p style={{ fontWeight: '600' }}>{formatoMoneda(saldoInfo.total)}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Abonado</p>
                      <p style={{ fontWeight: '600', color: 'var(--exito)' }}>{formatoMoneda(saldoInfo.abonados)}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Saldo pendiente</p>
                      <p style={{ fontWeight: '600', color: saldoInfo.saldo > 0 ? 'var(--error)' : 'var(--exito)' }}>
                        {formatoMoneda(saldoInfo.saldo)}
                      </p>
                    </div>
                  </div>
                )}
                {abonoError && (
                  <div className="alerta alerta--error" role="alert" style={{ marginBottom: '0.75rem' }}>
                    <span>{abonoError}</span>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={abonoMonto}
                    onChange={(e) => {
                      setAbonoMonto(e.target.value)
                      setAbonoError('')
                    }}
                    placeholder="0.00"
                    style={{ maxWidth: '200px' }}
                  />
                  <button
                    type="button"
                    className="btn btn--primario"
                    onClick={registrarAbono}
                    disabled={!saldoInfo || !saldoInfo.saldo || saldoInfo.saldo <= 0}
                  >
                    Registrar abono
                  </button>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--gris-500)' }}>
                  Solo puede registrar abonos si la factura tiene saldo pendiente y no está anulada.
                </p>
              </div>
            )}

            {abonos.length > 0 && (
              <div className="campo" style={{ marginTop: '1rem' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Historial de abonos</p>
                <table className="tabla" style={{ width: '100%', marginTop: '0.5rem' }}>
                  <thead>
                    <tr>
                      <th scope="col">Monto</th>
                      <th scope="col">Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {abonos.map((a) => (
                      <tr key={a.id_pago}>
                        <td data-label="Monto" className="num">{formatoMoneda(a.abono_total)}</td>
                        <td data-label="Fecha">{formatoFecha(a.fecha_creacion)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!facturaSeleccionada.anulada && !facturaSeleccionada.cancelada && (
              <div className="campo" style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--gris-200)' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>Anular factura</p>
                <div className="campo">
                  <label className="campo__etiqueta">Motivo de anulación <span className="campo__requerido">*</span></label>
                  <textarea
                    className="input"
                    rows={3}
                    value={motivoAnulacion}
                    onChange={(e) => setMotivoAnulacion(e.target.value)}
                    placeholder="Describa el motivo de la anulación"
                  />
                </div>
                <button
                  type="button"
                  className="btn btn--peligro btn--sm"
                  onClick={() => {
                    setFacturaParaAnular(facturaSeleccionada)
                  }}
                  disabled={anulandoId === facturaSeleccionada.id_factura}
                >
                  {anulandoId === facturaSeleccionada.id_factura ? 'Anulando…' : 'Anular factura'}
                </button>
                <p style={{ fontSize: '0.85rem', color: 'var(--gris-500)', marginTop: '0.5rem' }}>
                  Una vez anulada, la factura no podrá recibir abonos nuevos.
                </p>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* ConfirmModal para anulación */}
      <ConfirmModal
        abierto={Boolean(facturaParaAnular)}
        titulo="Anular factura"
        mensaje={`¿Está seguro de anular la factura “${facturaParaAnular?.num_factura || ''}”? Las reparaciones asociadas quedarán desvinculadas (sin eliminarse) para poder facturarlas en otra factura. Esta acción no se puede deshacer.`}
        textoConfirmar="Anular"
        peligro={true}
        procesando={anulandoId === facturaParaAnular?.id_factura}
        onConfirmar={ejecutarAnulacion}
        onCancelar={() => {
          setFacturaParaAnular(null)
          setMotivoAnulacion('')
        }}
      />

      {selectorAbierto && facturaSeleccionada && (
        <SelectorReparacionesFactura
          abierto
          idFactura={facturaSeleccionada.id_factura}
          numFactura={facturaSeleccionada.num_factura}
          onCerrar={() => setSelectorAbierto(false)}
          onAsignadas={recargarDetalle}
        />
      )}
    </section>
  )
}