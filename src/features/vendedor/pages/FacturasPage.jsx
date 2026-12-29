import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { formatoMoneda, formatoFecha } from '../../productos/utils/formato'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { mensajeError } from '../../productos/utils/errores'
import {
  listarFacturas,
  calcularSaldoFactura,
} from '../services/ventasService'
import { crearAbono } from '../services/abonosService'
import { obtenerEstadoFactura, puedeAbonarFactura } from '../utils/estadoFactura'
import { obtenerDetalleFactura } from '../../facturas/services/facturaService'
import {
  normalizarArticulosFactura,
  calcularSaldoFactura as calcularSaldoDesdeDetalle,
  puedeEditarFactura,
  calcularDesgloseFactura,
} from '../../facturas/utils/articulosFactura'
import DetalleReparacionesFactura from '../../facturas/components/DetalleReparacionesFactura'
import SelectorReparacionesFactura from '../../facturas/components/SelectorReparacionesFactura'
import '../vendedor.css'

const dolares = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatoDolar = (valor) => dolares.format(Number(valor) || 0)

export default function FacturasPage() {
  const toast = useToast()
  const [facturas, setFacturas] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null) // { id, total, saldo }
  const [abonoMonto, setAbonoMonto] = useState('')

  // Detalle de factura + descarga de PDF
  const [detalle, setDetalle] = useState(null)
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [pdfPendienteId, setPdfPendienteId] = useState(null)
  const [selectorAbierto, setSelectorAbierto] = useState(false)

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  useEffect(() => {
    let activo = true
    listarFacturas()
      .then((d) => activo && setFacturas(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar las facturas.')))
    return () => {
      activo = false
    }
  }, [version])

  const abrirAbono = async (idFactura) => {
    setCargando(true)
    try {
      const saldo = await calcularSaldoFactura(idFactura)
      setFacturaSeleccionada({ id: idFactura, ...saldo })
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo obtener el saldo de la factura.'))
    } finally {
      setCargando(false)
    }
  }

  const cerrarAbono = () => {
    setFacturaSeleccionada(null)
    setAbonoMonto('')
  }

  const abrirDetalle = async (idFactura) => {
    setCargandoDetalle(true)
    try {
      const data = await obtenerDetalleFactura(idFactura)
      setDetalle(data)
      setDetalleAbierto(true)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar los detalles de la factura.'))
    } finally {
      setCargandoDetalle(false)
    }
  }

  const cerrarDetalle = () => {
    setDetalleAbierto(false)
    setDetalle(null)
  }

  // Genera el PDF con los datos reales de la factura seleccionada.
  // Reutiliza el detalle ya cargado cuando corresponde; solo lectura.
  // jsPDF se carga bajo demanda para no incluirlo en el bundle principal.
  const descargarPdf = async (idFactura) => {
    setPdfPendienteId(idFactura)
    try {
      const [{ generarPdfFactura }, datos] = await Promise.all([
        import('../../facturas/utils/facturaPdf'),
        detalle && detalle.id_factura === idFactura
          ? Promise.resolve(detalle)
          : obtenerDetalleFactura(idFactura),
      ])
      const archivo = generarPdfFactura(datos)
      toast.exito(`PDF descargado: ${archivo}`)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo generar el PDF de la factura.'))
    } finally {
      setPdfPendienteId(null)
    }
  }

  const registrarAbono = async () => {
    if (!facturaSeleccionada) return
    const monto = Number(abonoMonto)
    if (!monto || monto <= 0) {
      setError('Ingrese un monto válido.')
      return
    }
    if (monto > facturaSeleccionada.saldo) {
      setError('El abono no puede ser mayor al saldo pendiente.')
      return
    }

    setCargando(true)
    try {
      await crearAbono(facturaSeleccionada.id, monto)
      toast.exito('Abono registrado correctamente.')
      recargar()
      cerrarAbono()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar el abono.'))
    } finally {
      setCargando(false)
    }
  }

  if (cargando && facturas.length === 0) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando facturas…
      </div>
    )
  }

  return (
    <section className="facturas-page">
      <div className="pagina-cabecera">
        <div>
          <h1>Facturas</h1>
          <p>Consulta y registra abonos a las facturas emitidas.</p>
        </div>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={() => setError('')}>
            Cerrar
          </button>
        </div>
      )}

      {!facturas.length && !error && (
        <div className="tarjeta estado-vacio">
          <h3>No hay facturas registradas</h3>
          <p>Aún no se han generado facturas en el sistema.</p>
        </div>
      )}

      {facturas.length > 0 && (
        <>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">N° Factura</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" className="num">Total C$</th>
                  <th scope="col" className="num">Saldo C$</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {facturas.map((f) => {
                  const estado = obtenerEstadoFactura(f)
                  const total = Number(f.total_cs) || 0
                  const abonos = f.pagos_factura?.reduce((sum, p) => sum + Number(p.abono_total || 0), 0) ?? 0
                  const saldo = total - abonos
                  return (
                    <tr key={f.id_factura}>
                      <td>
                        <strong>{f.num_factura}</strong>
                      </td>
                      <td>
                        {f.cliente?.nombres} {f.cliente?.apellidos ?? ''}
                        {f.cliente?.empresa && ` - ${f.cliente.empresa}`}
                      </td>
                      <td className="num">{formatoMoneda(total)}</td>
                      <td className="num">{formatoMoneda(saldo)}</td>
                      <td>
                        <span className={`badge ${estado.clase}`}>{estado.texto}</span>
                      </td>
                      <td>{new Date(f.fecha_creacion).toLocaleDateString('es-NI')}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn--secundario btn--sm"
                            onClick={() => abrirDetalle(f.id_factura)}
                            disabled={cargandoDetalle}
                          >
                            Ver detalle
                          </button>
                          <button
                            type="button"
                            className="btn btn--secundario btn--sm"
                            onClick={() => descargarPdf(f.id_factura)}
                            disabled={pdfPendienteId === f.id_factura}
                          >
                            {pdfPendienteId === f.id_factura ? 'Generando…' : 'Descargar PDF'}
                          </button>
                          {puedeAbonarFactura(f, saldo) ? (
                            <button
                              type="button"
                              className="btn btn--primario btn--sm"
                              onClick={() => abrirAbono(f.id_factura)}
                            >
                              Registrar abono
                            </button>
                          ) : (
                            <span className="texto-gris">Sin saldo</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de abono */}
      {facturaSeleccionada && (
        <div className="modal-fondo" onClick={cerrarAbono}>
          <div
            className="modal modal--md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal__cabecera">
              <h2>Registrar Abono</h2>
              <button type="button" className="btn-icono" onClick={cerrarAbono} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <div className="abono-datos">
                <p><strong>Factura:</strong> {facturaSeleccionada.id}</p>
                <p><strong>Total:</strong> {formatoMoneda(facturaSeleccionada.total)}</p>
                <p><strong>Ya abonado:</strong> {formatoMoneda(facturaSeleccionada.total - facturaSeleccionada.saldo)}</p>
                <p><strong>Saldo pendiente:</strong> {formatoMoneda(facturaSeleccionada.saldo)}</p>
              </div>
              <div className="campo">
                <label className="campo__etiqueta">Monto del abono (C$)</label>
                <input
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={abonoMonto}
                  onChange={(e) => {
                    setAbonoMonto(e.target.value)
                    setError('')
                  }}
                  placeholder="0.00"
                />
              </div>
              {error && (
                <div className="alerta alerta--error" role="alert">
                  <span>{error}</span>
                </div>
              )}
            </div>
            <div className="acciones-modal">
              <button type="button" className="btn btn--secundario" onClick={cerrarAbono}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                onClick={registrarAbono}
                disabled={cargando}
              >
                {cargando ? 'Procesando...' : 'Registrar Abono'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalle de la factura */}
      {detalleAbierto && detalle && (
        <DetalleFacturaModal
          detalle={detalle}
          onCerrar={cerrarDetalle}
          onDescargarPdf={() => descargarPdf(detalle.id_factura)}
          generandoPdf={pdfPendienteId === detalle.id_factura}
          onAgregarReparaciones={() => setSelectorAbierto(true)}
        />
      )}

      {selectorAbierto && detalle && (
        <SelectorReparacionesFactura
          abierto
          idFactura={detalle.id_factura}
          numFactura={detalle.num_factura}
          onCerrar={() => setSelectorAbierto(false)}
          onAsignadas={async () => {
            setDetalle(await obtenerDetalleFactura(detalle.id_factura))
            recargar()
          }}
        />
      )}
    </section>
  )
}

function DetalleFacturaModal({ detalle, onCerrar, onDescargarPdf, generandoPdf, onAgregarReparaciones }) {
  const estado = obtenerEstadoFactura(detalle)
  const articulos = normalizarArticulosFactura(detalle)
  const { abonados, saldo } = calcularSaldoDesdeDetalle(detalle)
  const desglose = calcularDesgloseFactura(detalle)
  const editable = puedeEditarFactura(detalle)
  const tasa = Number(detalle.tasa_cambio) || 0
  const cliente = detalle.cliente
  const nombreCliente = [cliente?.nombres, cliente?.apellidos].filter(Boolean).join(' ')

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal modal--lg"
        role="dialog"
        aria-modal="true"
        aria-label={`Detalle de la factura ${detalle.num_factura ?? ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal__cabecera">
          <h2>
            Factura {detalle.num_factura || detalle.id_factura}{' '}
            <span className={`badge ${estado.clase}`}>{estado.texto}</span>
          </h2>
          <button type="button" className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </header>

        <div className="modal__cuerpo">
          {detalle.anulada && detalle.motivo_anulacion && (
            <div className="alerta alerta--error" role="alert" style={{ marginBottom: '1rem' }}>
              <span>Factura anulada: {detalle.motivo_anulacion}</span>
            </div>
          )}

          <dl className="detalle-factura__grid">
            <div className="detalle-factura__campo">
              <dt>Fecha de emisión</dt>
              <dd>{formatoFecha(detalle.fecha_creacion)}</dd>
            </div>
            <div className="detalle-factura__campo">
              <dt>Tipo de pago</dt>
              <dd>{detalle.tipo_pagos?.nombre || '—'}</dd>
            </div>
            <div className="detalle-factura__campo">
              <dt>Cliente</dt>
              <dd>
                {nombreCliente || cliente?.empresa || '—'}
                {cliente?.empresa && nombreCliente ? ` (${cliente.empresa})` : ''}
              </dd>
            </div>
            <div className="detalle-factura__campo">
              <dt>Contacto del cliente</dt>
              <dd>{[cliente?.telefono, cliente?.direccion].filter(Boolean).join(' · ') || '—'}</dd>
            </div>
            <div className="detalle-factura__campo">
              <dt>Vendedor</dt>
              <dd>
                {[detalle.perfiles?.nombre, detalle.perfiles?.apellidos].filter(Boolean).join(' ') || '—'}
              </dd>
            </div>
            <div className="detalle-factura__campo">
              <dt>Sucursal</dt>
              <dd>{detalle.sucursal?.nombre_sucursal || '—'}</dd>
            </div>
            {tasa > 0 && (
              <div className="detalle-factura__campo">
                <dt>Tasa de cambio</dt>
                <dd>C$ {tasa} por US$</dd>
              </div>
            )}
          </dl>

          <div className="detalle-factura__seccion">
            <h3>Productos y componentes ({articulos.length})</h3>
            {articulos.length === 0 ? (
              <p className="detalle-factura__vacio">Esta factura no tiene artículos registrados.</p>
            ) : (
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Imagen</th>
                      <th scope="col">Artículo</th>
                      <th scope="col" className="num">Cant.</th>
                      <th scope="col" className="num">P. unitario</th>
                      <th scope="col" className="num">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articulos.map((a, indice) => (
                      <tr key={detalle.det_ventas[indice]?.id_det_ventas ?? indice}>
                        <td data-label="Imagen">
                          <MiniaturaImagen src={a.imagen} nombre={a.nombre} tamano="sm" />
                        </td>
                        <td data-label="Artículo" className="td-principal">
                          <strong>{a.nombre}</strong>
                          <small className="consulta-detalle">
                            {a.tipo}
                            {a.serial ? ` · Serial: ${a.serial}` : ''}
                            {a.detalle ? ` · ${a.detalle}` : ''}
                          </small>
                        </td>
                        <td data-label="Cant." className="num">{a.cantidad}</td>
                        <td data-label="P. unitario" className="num">{formatoMoneda(a.precioUnitario)}</td>
                        <td data-label="Subtotal" className="num">{formatoMoneda(a.totalCs)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="detalle-factura__seccion">
            <DetalleReparacionesFactura factura={detalle} />
          </div>

          <dl className="detalle-factura__totales">
            <div className="detalle-factura__total">
              <dt>Productos</dt>
              <dd>{formatoMoneda(desglose.productos)}</dd>
            </div>
            <div className="detalle-factura__total">
              <dt>Reparaciones (sin IVA)</dt>
              <dd>{formatoMoneda(desglose.reparaciones)}</dd>
            </div>
            <div className="detalle-factura__total">
              <dt>Subtotal</dt>
              <dd>{formatoMoneda(detalle.subtotal_cs)}</dd>
            </div>
            <div className="detalle-factura__total">
              <dt>IVA (15% solo productos)</dt>
              <dd>{formatoMoneda(detalle.iva)}</dd>
            </div>
            <div className="detalle-factura__total detalle-factura__total--destacado">
              <dt>Total C$</dt>
              <dd>{formatoMoneda(detalle.total_cs)}</dd>
            </div>
            {tasa > 0 && (
              <div className="detalle-factura__total">
                <dt>Total US$</dt>
                <dd>{formatoDolar(detalle.total_d)}</dd>
              </div>
            )}
            <div className="detalle-factura__total">
              <dt>Abonado</dt>
              <dd>{formatoMoneda(abonados)}</dd>
            </div>
            <div className="detalle-factura__total">
              <dt>Saldo pendiente</dt>
              <dd>{formatoMoneda(saldo)}</dd>
            </div>
          </dl>

          {detalle.pagos_factura?.length > 0 && (
            <div className="detalle-factura__seccion">
              <h3>Abonos registrados</h3>
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col" className="num">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detalle.pagos_factura.map((p) => (
                      <tr key={p.id_pago}>
                        <td data-label="Fecha">{formatoFecha(p.fecha_creacion)}</td>
                        <td data-label="Monto" className="num">{formatoMoneda(p.abono_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="acciones-modal">
          <button type="button" className="btn btn--secundario" onClick={onCerrar}>
            Cerrar
          </button>
          {editable && (
            <button
              type="button"
              className="btn btn--secundario"
              onClick={onAgregarReparaciones}
            >
              Agregar reparaciones
            </button>
          )}
          <button
            type="button"
            className="btn btn--primario"
            onClick={onDescargarPdf}
            disabled={generandoPdf}
          >
            {generandoPdf ? 'Generando…' : 'Descargar PDF'}
          </button>
        </div>
      </div>
    </div>
  )
}
