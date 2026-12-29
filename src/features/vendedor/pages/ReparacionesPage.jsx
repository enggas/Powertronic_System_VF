import { useCallback, useEffect, useMemo, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import Modal from '../../admin/components/Modal'
import ConfirmModal from '../../admin/components/ConfirmModal'
import { formatoMoneda, formatoFecha, normalizar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { listarTipoPagos } from '../services/ventasService'
import {
  listarReparacionesFacturacion,
  obtenerReparacionFacturacion,
  facturarReparacion,
  ESTADOS_REPARACION,
} from '../services/reparacionesService'
import {
  presentacionFacturacion,
  motivoBloqueoReparacion,
  totalRepuestosReparacion,
  calcularTotalesReparacion,
} from '../utils/facturacionReparacion'
import { obtenerEstadoFactura } from '../utils/estadoFactura'
import { calcularSaldoFactura } from '../../facturas/utils/articulosFactura'
import { obtenerDetalleFactura } from '../../facturas/services/facturaService'
import AsignarFacturaReparacionModal from '../../facturas/components/AsignarFacturaReparacionModal'
import '../vendedor.css'
import '../reparaciones.css'

const dolares = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatoDolar = (valor) => dolares.format(Number(valor) || 0)

const TASA_POR_DEFECTO = '36.80'

// Filtros de facturación: sin factura (por facturar), con factura o todas.
const FILTROS = [
  { clave: 'pendientes', etiqueta: 'Por facturar' },
  { clave: 'facturadas', etiqueta: 'Facturadas' },
  { clave: 'todas', etiqueta: 'Todas' },
]

const coincideFiltro = (orden, filtro) => {
  const facturada = presentacionFacturacion(orden).clave === 'facturada'
  if (filtro === 'facturadas') return facturada
  if (filtro === 'pendientes') return !facturada
  return true
}

export default function ReparacionesPage() {
  const toast = useToast()

  const [ordenes, setOrdenes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  const [filtro, setFiltro] = useState('pendientes')
  const [busqueda, setBusqueda] = useState('')

  // Datos para el modal de facturación
  const [ordenDetalle, setOrdenDetalle] = useState(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [tipoPagos, setTipoPagos] = useState([])
  const [tipoPago, setTipoPago] = useState('')
  const [tasa, setTasa] = useState(TASA_POR_DEFECTO)
  const [pagoInicial, setPagoInicial] = useState('0')
  const [enviando, setEnviando] = useState(false)
  const [confirmarAbierto, setConfirmarAbierto] = useState(false)

  // Datos para el modal "ver factura" de una orden ya facturada
  const [consulta, setConsulta] = useState(null)
  const [cargandoConsulta, setCargandoConsulta] = useState(false)
  const [pdfPendiente, setPdfPendiente] = useState(false)

  // Mensaje de éxito persistente tras facturar
  const [exito, setExito] = useState(null)

  // Asignación de una orden a una factura existente (A1)
  const [ordenParaAsignar, setOrdenParaAsignar] = useState(null)

  const recargar = useCallback(() => {
    setError('')
    setVersion((v) => v + 1)
  }, [])

  useEffect(() => {
    let activo = true
    listarReparacionesFacturacion()
      .then((datos) => {
        if (activo) setOrdenes(datos)
      })
      .catch((e) => {
        if (activo) setError(mensajeError(e, 'No se pudieron cargar las órdenes de reparación.'))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [version])

  useEffect(() => {
    let activo = true
    listarTipoPagos()
      .then((datos) => activo && setTipoPagos(datos))
      .catch(() => {}) // el error se muestra al intentar facturar
    return () => {
      activo = false
    }
  }, [])

  const contadores = useMemo(() => {
    const facturadas = ordenes.filter(
      (o) => presentacionFacturacion(o).clave === 'facturada',
    ).length
    return {
      todas: ordenes.length,
      facturadas,
      pendientes: ordenes.length - facturadas,
    }
  }, [ordenes])

  const ordenesFiltradas = useMemo(() => {
    const texto = normalizar(busqueda)
    return ordenes
      .filter((o) => coincideFiltro(o, filtro))
      .filter((o) => {
        if (!texto) return true
        const cliente = [
          o.cliente?.nombres,
          o.cliente?.apellidos,
          o.cliente?.empresa,
          o.factura?.num_factura,
        ]
          .filter(Boolean)
          .join(' ')
        return normalizar(`ord-${o.id_reparacion} ${cliente}`).includes(texto)
      })
  }, [ordenes, filtro, busqueda])

  // ==================== Facturación ====================

  const cerrarFacturacion = () => {
    if (enviando) return
    setOrdenDetalle(null)
    setConfirmarAbierto(false)
    setTipoPago('')
    setPagoInicial('0')
    setTasa(TASA_POR_DEFECTO)
  }

  const abrirFacturacion = (orden) => {
    // Los datos de la lista ya indican si la orden puede facturarse.
    const motivo = motivoBloqueoReparacion(orden)
    if (motivo) {
      toast.error(motivo)
      return
    }
    setError('')
    setExito(null)
    setCargandoDetalle(true)
    setOrdenDetalle(null)
    obtenerReparacionFacturacion(orden.id_reparacion)
      .then((detalle) => setOrdenDetalle(detalle))
      .catch((e) => {
        setError(mensajeError(e, 'No se pudo cargar la orden de reparación.'))
        toast.error('No se pudo cargar la orden de reparación.')
      })
      .finally(() => setCargandoDetalle(false))
  }

  const totales = useMemo(() => {
    if (!ordenDetalle) return null
    return calcularTotalesReparacion({
      manoObra: ordenDetalle.costo_cs,
      repuestos: totalRepuestosReparacion(ordenDetalle.repuestos),
      tasaCambio: Number(tasa),
    })
  }, [ordenDetalle, tasa])

  const pagoInicialNumero = Number(pagoInicial)

  const motivoBloqueoForm = useMemo(() => {
    if (!ordenDetalle) return ''
    const base = motivoBloqueoReparacion(ordenDetalle)
    if (base) return base
    if (tipoPagos.length === 0)
      return 'No hay tipos de pago disponibles. Actualice la página e intente de nuevo.'
    if (!tipoPago) return 'Seleccione un tipo de pago.'
    if (totales && !totales.tasaValida) return 'Ingrese una tasa de cambio mayor a 0.'
    if (!Number.isFinite(pagoInicialNumero) || pagoInicialNumero < 0)
      return 'Ingrese un pago inicial válido (0 o más).'
    if (totales && pagoInicialNumero > totales.total)
      return `El pago inicial no puede exceder el total (${formatoMoneda(totales.total)}).`
    return ''
  }, [ordenDetalle, tipoPagos, tipoPago, totales, pagoInicialNumero])

  const confirmarFacturacion = async () => {
    if (!ordenDetalle || motivoBloqueoForm) return
    setEnviando(true)
    setError('')
    try {
      const factura = await facturarReparacion({
        idReparacion: ordenDetalle.id_reparacion,
        idTipoPago: Number(tipoPago),
        tasaCambio: Number(tasa),
        pagoInicial: pagoInicialNumero,
      })
      toast.exito(`Factura ${factura.num_factura} registrada y asociada a la orden.`)
      setExito({
        factura,
        orden: ordenDetalle,
      })
      setOrdenDetalle(null)
      setConfirmarAbierto(false)
      setTipoPago('')
      setPagoInicial('0')
      setTasa(TASA_POR_DEFECTO)
      recargar()
    } catch (err) {
      const mensaje = mensajeError(err, 'No se pudo generar la factura.')
      setError(mensaje)
      toast.error(mensaje)
    } finally {
      setEnviando(false)
    }
  }

  // ==================== Consulta de factura vinculada ====================

  const cerrarConsulta = () => {
    if (pdfPendiente) return
    setConsulta(null)
  }

  const verFactura = (orden) => {
    setError('')
    setCargandoConsulta(true)
    Promise.all([
      obtenerReparacionFacturacion(orden.id_reparacion),
      orden.id_factura != null
        ? obtenerDetalleFactura(orden.id_factura)
        : Promise.resolve(null),
    ])
      .then(([detalleOrden, detalleFactura]) => {
        setConsulta({ orden: detalleOrden, factura: detalleFactura })
      })
      .catch((e) => {
        const mensaje = mensajeError(e, 'No se pudo cargar la factura de la orden.')
        setError(mensaje)
        toast.error(mensaje)
      })
      .finally(() => setCargandoConsulta(false))
  }

  // ==================== PDF ====================
  // obtenerDetalleFactura ya incluye reparaciones, diagnóstico y repuestos:
  // el generador compartido muestra todos los conceptos sin adaptaciones.

  const descargarPdfConsulta = async () => {
    if (!consulta?.factura) return
    setPdfPendiente(true)
    try {
      const { generarPdfFactura } = await import('../../facturas/utils/facturaPdf')
      const archivo = generarPdfFactura(consulta.factura)
      toast.exito(`PDF descargado: ${archivo}`)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo generar el PDF de la factura.'))
    } finally {
      setPdfPendiente(false)
    }
  }

  const descargarPdfExito = async () => {
    if (!exito?.factura?.id_factura) return
    setPdfPendiente(true)
    try {
      const [{ generarPdfFactura }, detalleFactura] = await Promise.all([
        import('../../facturas/utils/facturaPdf'),
        obtenerDetalleFactura(exito.factura.id_factura),
      ])
      const archivo = generarPdfFactura(detalleFactura)
      toast.exito(`PDF descargado: ${archivo}`)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo generar el PDF de la factura.'))
    } finally {
      setPdfPendiente(false)
    }
  }

  // ==================== Render ====================

  if (cargando && ordenes.length === 0 && !error) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando órdenes de reparación…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Reparaciones</h1>
          <p>Revise los costos registrados por el técnico y genere la factura de cada orden.</p>
        </div>
        <button
          type="button"
          className="btn btn--secundario btn--sm"
          onClick={recargar}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {exito && (
        <div className="alerta alerta--info" role="status">
          <span>
            Factura <strong>{exito.factura.num_factura}</strong> registrada por{' '}
            {formatoMoneda(exito.factura.total_cs)} ({formatoDolar(exito.factura.total_d)}) y
            asociada a la orden ORD-{exito.factura.id_reparacion}.
          </span>
          <span className="rep-alerta-acciones">
            <button
              type="button"
              className="btn btn--secundario btn--sm"
              onClick={descargarPdfExito}
              disabled={pdfPendiente}
            >
              {pdfPendiente ? 'Generando…' : 'Descargar PDF'}
            </button>
            <button
              type="button"
              className="btn btn--texto btn--sm"
              onClick={() => setExito(null)}
            >
              Cerrar
            </button>
          </span>
        </div>
      )}

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={() => setError('')}>
            Cerrar
          </button>
        </div>
      )}

      <div className="rep-filtros">
        <div className="rep-tabs" role="tablist" aria-label="Filtrar por facturación">
          {FILTROS.map((f) => (
            <button
              key={f.clave}
              type="button"
              className={'rep-tab' + (filtro === f.clave ? ' rep-tab--activo' : '')}
              onClick={() => setFiltro(f.clave)}
              aria-pressed={filtro === f.clave}
            >
              {f.etiqueta} <span className="rep-tab__contador">{contadores[f.clave]}</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          className="input rep-busqueda"
          placeholder="Buscar por orden, cliente o número de factura…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar órdenes de reparación"
        />
      </div>

      {ordenesFiltradas.length === 0 ? (
        <div className="tarjeta estado-vacio">
          <p>
            {ordenes.length === 0
              ? 'Todavía no hay órdenes de reparación registradas.'
              : 'Ninguna orden coincide con el filtro o la búsqueda.'}
          </p>
        </div>
      ) : (
        <div className="tabla-contenedor tarjeta">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Fecha</th>
                <th scope="col">Cliente</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">
                  Mano de obra
                </th>
                <th scope="col">Facturación</th>
                <th scope="col">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ordenesFiltradas.map((orden) => {
                const presentacion = presentacionFacturacion(orden)
                const motivo = motivoBloqueoReparacion(orden)
                const estadoFactura = orden.factura
                  ? obtenerEstadoFactura(orden.factura)
                  : null
                return (
                  <tr key={orden.id_reparacion}>
                    <td data-label="Orden" className="td-principal">
                      <strong>ORD-{orden.id_reparacion}</strong>
                    </td>
                    <td data-label="Fecha">{formatoFecha(orden.fecha_orden)}</td>
                    <td data-label="Cliente">
                      {orden.cliente
                        ? [orden.cliente.nombres, orden.cliente.apellidos].filter(Boolean).join(' ')
                        : '—'}
                    </td>
                    <td data-label="Estado">
                      {ESTADOS_REPARACION[orden.estado] ?? orden.estado}
                    </td>
                    <td data-label="Mano de obra" className="num">
                      {orden.mano_obra_definida ? (
                        formatoMoneda(orden.costo_cs)
                      ) : (
                        <span className="texto-gris">Sin definir</span>
                      )}
                    </td>
                    <td data-label="Facturación">
                      <span className={`badge ${presentacion.clase}`}>{presentacion.texto}</span>
                      {orden.factura && (
                        <small className="rep-dato-factura">
                          N° {orden.factura.num_factura || orden.factura.id_factura}
                          {estadoFactura ? ` · ${estadoFactura.texto}` : ''}
                        </small>
                      )}
                      {!orden.factura && presentacion.clave === 'sin_mano_obra' && (
                        <small className="rep-dato-factura">{motivo}</small>
                      )}
                    </td>
                    <td data-label="Acciones" className="td-acciones">
                      <div className="acciones-fila">
                        {presentacion.clave === 'facturada' ? (
                          <button
                            type="button"
                            className="btn btn--secundario btn--sm"
                            onClick={() => verFactura(orden)}
                            disabled={cargandoConsulta}
                          >
                            Ver factura
                          </button>
                        ) : (
                          <div className="acciones-fila">
                            <button
                              type="button"
                              className="btn btn--primario btn--sm"
                              onClick={() => abrirFacturacion(orden)}
                              disabled={presentacion.clave === 'sin_mano_obra'}
                              title={motivo || 'Generar factura de la orden'}
                            >
                              Facturar
                            </button>
                            <button
                              type="button"
                              className="btn btn--secundario btn--sm"
                              onClick={() => setOrdenParaAsignar(orden)}
                              disabled={presentacion.clave === 'sin_mano_obra'}
                              title="Asignar esta orden a una factura existente sin abonos"
                            >
                              Asignar a factura
                            </button>
                          </div>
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

      {/* ==================== Modal: facturar orden ==================== */}
      <Modal
        abierto={Boolean(ordenDetalle) || cargandoDetalle}
        titulo={ordenDetalle ? `Facturar orden ORD-${ordenDetalle.id_reparacion}` : 'Cargando orden…'}
        onCerrar={cerrarFacturacion}
        ancho="lg"
        bloqueado={enviando}
      >
        {!ordenDetalle ? (
          <div className="cargando">
            <span className="spinner" aria-hidden="true" />
            Cargando datos de la orden…
          </div>
        ) : (
          <div className="rep-facturar">
            <div className="rep-datos">
              <div className="detalle-factura__grid">
                <div className="detalle-factura__campo">
                  <dt>Cliente</dt>
                  <dd>
                    {ordenDetalle.cliente
                      ? [ordenDetalle.cliente.nombres, ordenDetalle.cliente.apellidos]
                          .filter(Boolean)
                          .join(' ')
                      : 'Cliente general'}
                  </dd>
                </div>
                <div className="detalle-factura__campo">
                  <dt>Estado de la orden</dt>
                  <dd>{ESTADOS_REPARACION[ordenDetalle.estado] ?? ordenDetalle.estado}</dd>
                </div>
                {ordenDetalle.datos_equipo && (
                  <div className="detalle-factura__campo">
                    <dt>Equipo</dt>
                    <dd>{ordenDetalle.datos_equipo}</dd>
                  </div>
                )}
                {ordenDetalle.problema_reportado && (
                  <div className="detalle-factura__campo">
                    <dt>Problema reportado</dt>
                    <dd>{ordenDetalle.problema_reportado}</dd>
                  </div>
                )}
              </div>
            </div>

            <h3 className="rep-subtitulo">Costos registrados por el técnico</h3>
            <div className="rep-costos">
              <article className="tarjeta rep-costo">
                <p>Mano de obra (C$)</p>
                <strong>{formatoMoneda(ordenDetalle.costo_cs)}</strong>
              </article>
              <article className="tarjeta rep-costo">
                <p>Repuestos (C$)</p>
                <strong>{formatoMoneda(totalRepuestosReparacion(ordenDetalle.repuestos))}</strong>
              </article>
            </div>

            {ordenDetalle.repuestos.length > 0 ? (
              <div className="tabla-contenedor rep-tabla-repuestos">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Repuesto</th>
                      <th scope="col" className="num">Cant.</th>
                      <th scope="col" className="num">Costo unit. (C$)</th>
                      <th scope="col" className="num">Subtotal (C$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenDetalle.repuestos.map((r) => {
                      const cantidad = Math.max(1, Number(r.cantidad || 1))
                      return (
                        <tr key={r.id_det_reparacion}>
                          <td data-label="Repuesto" className="td-principal">
                            {r.componentes?.nombre_componente || `Repuesto #${r.id_repuesto}`}
                          </td>
                          <td data-label="Cant." className="num">{cantidad}</td>
                          <td data-label="Costo unit." className="num">
                            {formatoMoneda(r.costo_repuesto_cs)}
                          </td>
                          <td data-label="Subtotal" className="num">
                            {formatoMoneda(Number(r.costo_repuesto_cs || 0) * cantidad)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="texto-gris">Sin repuestos registrados en la orden.</p>
            )}

            <h3 className="rep-subtitulo">Datos de la factura</h3>
            <div className="grid grid--3">
              <div className="campo">
                <label htmlFor="rep-tipo-pago" className="campo__etiqueta">
                  Tipo de pago <span className="campo__requerido">*</span>
                </label>
                <select
                  id="rep-tipo-pago"
                  className="input"
                  value={tipoPago}
                  onChange={(e) => setTipoPago(e.target.value)}
                  disabled={enviando}
                >
                  <option value="">Seleccionar…</option>
                  {tipoPagos.map((t) => (
                    <option key={t.id_tipo_pago} value={t.id_tipo_pago}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="rep-tasa" className="campo__etiqueta">
                  Tasa de cambio (C$ por US$)
                </label>
                <input
                  id="rep-tasa"
                  type="number"
                  inputMode="decimal"
                  className={totales?.tasaValida ? 'input' : 'input input--error'}
                  min="0.01"
                  step="0.01"
                  value={tasa}
                  onChange={(e) => setTasa(e.target.value)}
                  disabled={enviando}
                />
                {!totales?.tasaValida && <p className="campo__error">Debe ser mayor a 0.</p>}
              </div>
              <div className="campo">
                <label htmlFor="rep-pago-inicial" className="campo__etiqueta">
                  Pago inicial (C$)
                </label>
                <input
                  id="rep-pago-inicial"
                  type="number"
                  inputMode="decimal"
                  className="input"
                  min="0"
                  step="0.01"
                  value={pagoInicial}
                  onChange={(e) => setPagoInicial(e.target.value)}
                  disabled={enviando}
                />
                <small className="campo__ayuda">
                  Saldo pendiente:{' '}
                  {formatoMoneda(Math.max(0, (totales?.total ?? 0) - pagoInicialNumero))}
                </small>
              </div>
            </div>

            <dl className="rep-totales">
              <div className="detalle-factura__total">
                <dt>Subtotal</dt>
                <dd>{formatoMoneda(totales?.subtotal ?? 0)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>IVA (reparaciones exentas)</dt>
                <dd>{formatoMoneda(totales?.iva ?? 0)}</dd>
              </div>
              <div className="detalle-factura__total detalle-factura__total--destacado">
                <dt>Total</dt>
                <dd>{formatoMoneda(totales?.total ?? 0)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>Total en US$ (tasa {tasa || '—'})</dt>
                <dd>{formatoDolar(totales?.totalD ?? 0)}</dd>
              </div>
            </dl>

            {motivoBloqueoForm && <p className="campo__error">{motivoBloqueoForm}</p>}

            <div className="rep-acciones-modal">
              <button
                type="button"
                className="btn btn--secundario"
                onClick={cerrarFacturacion}
                disabled={enviando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                onClick={() => setConfirmarAbierto(true)}
                disabled={enviando || Boolean(motivoBloqueoForm)}
              >
                Generar factura
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        abierto={confirmarAbierto}
        titulo="Confirmar factura"
        mensaje={
          ordenDetalle
            ? `Se generará la factura de la orden ORD-${ordenDetalle.id_reparacion} por ${formatoMoneda(
                totales?.total ?? 0,
              )} (sin IVA sobre reparaciones) y quedará asociada a la orden. ¿Desea continuar?`
            : ''
        }
        textoConfirmar="Generar factura"
        procesando={enviando}
        onConfirmar={confirmarFacturacion}
        onCancelar={() => setConfirmarAbierto(false)}
      />

      {/* ==================== Modal: factura vinculada ==================== */}
      <Modal
        abierto={Boolean(consulta) || cargandoConsulta}
        titulo={
          consulta?.factura
            ? `Factura ${consulta.factura.num_factura || consulta.factura.id_factura}`
            : 'Factura de la orden'
        }
        onCerrar={cerrarConsulta}
        ancho="md"
        bloqueado={pdfPendiente}
      >
        {!consulta ? (
          <div className="cargando">
            <span className="spinner" aria-hidden="true" />
            Cargando factura…
          </div>
        ) : (
          <div>
            <dl className="detalle-factura__grid">
              <div className="detalle-factura__campo">
                <dt>Orden</dt>
                <dd>ORD-{consulta.orden?.id_reparacion ?? '—'}</dd>
              </div>
              <div className="detalle-factura__campo">
                <dt>Fecha</dt>
                <dd>{formatoFecha(consulta.factura?.fecha_creacion)}</dd>
              </div>
              <div className="detalle-factura__campo">
                <dt>Cliente</dt>
                <dd>
                  {consulta.factura?.cliente
                    ? [
                        consulta.factura.cliente.nombres,
                        consulta.factura.cliente.apellidos,
                      ]
                          .filter(Boolean)
                          .join(' ')
                    : 'Cliente general'}
                </dd>
              </div>
              <div className="detalle-factura__campo">
                <dt>Tipo de pago</dt>
                <dd>{consulta.factura?.tipo_pagos?.nombre ?? '—'}</dd>
              </div>
            </dl>

            <dl className="detalle-factura__totales">
              <div className="detalle-factura__total">
                <dt>Subtotal</dt>
                <dd>{formatoMoneda(consulta.factura?.subtotal_cs)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>IVA (solo productos)</dt>
                <dd>{formatoMoneda(consulta.factura?.iva)}</dd>
              </div>
              <div className="detalle-factura__total detalle-factura__total--destacado">
                <dt>Total</dt>
                <dd>{formatoMoneda(consulta.factura?.total_cs)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>Total en US$</dt>
                <dd>{formatoDolar(consulta.factura?.total_d)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>Abonado</dt>
                <dd>{formatoMoneda(calcularSaldoFactura(consulta.factura).abonados)}</dd>
              </div>
              <div className="detalle-factura__total">
                <dt>Saldo</dt>
                <dd>{formatoMoneda(calcularSaldoFactura(consulta.factura).saldo)}</dd>
              </div>
            </dl>

            <div className="rep-acciones-modal">
              <button type="button" className="btn btn--secundario" onClick={cerrarConsulta} disabled={pdfPendiente}>
                Cerrar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                onClick={descargarPdfConsulta}
                disabled={pdfPendiente}
              >
                {pdfPendiente ? 'Generando…' : 'Descargar PDF'}
              </button>
            </div>
          </div>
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
