import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Modal from '../../admin/components/Modal'
import ConfirmModal from '../../admin/components/ConfirmModal'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { formatoDolar, formatoFecha, formatoMoneda, normalizar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import {
  eliminarCotizacion,
  listarCotizaciones,
  obtenerCotizacion,
} from '../services/cotizacionesService'
import {
  estaVigente,
  nombreCliente,
  nombreVendedor,
  puedeManipular,
  TIPOS_ARTICULO,
} from '../utils/cotizacion'
import '../cotizaciones.css'

export default function CotizacionesPage() {
  const { perfil, esAdmin } = useSesion()
  const toast = useToast()
  const navigate = useNavigate()

  const [cotizaciones, setCotizaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [texto, setTexto] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('todas')

  const [detalle, setDetalle] = useState(null)
  const [cargandoDetalle, setCargandoDetalle] = useState(false)
  const [pdfPendiente, setPdfPendiente] = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [procesando, setProcesando] = useState(false)

  const recargar = useCallback(() => {
    setError('')
    setVersion((v) => v + 1)
  }, [])

  useEffect(() => {
    let activo = true
    const timer = setTimeout(() => {
      setCargando(true)
      listarCotizaciones()
        .then((datos) => activo && setCotizaciones(datos))
        .catch((err) => activo && setError(mensajeError(err, 'No se pudieron cargar las cotizaciones.')))
        .finally(() => activo && setCargando(false))
    }, 0)
    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [version])

  const visibles = useMemo(() => {
    const busqueda = normalizar(texto)
    return cotizaciones.filter((c) => {
      const vigente = estaVigente(c)
      if (estadoFiltro === 'vigente' && !vigente) return false
      if (estadoFiltro === 'vencida' && vigente) return false
      if (!busqueda) return true
      return normalizar(
        [c.num_cotizacion, nombreCliente(c.cliente), c.cliente?.empresa, nombreVendedor(c.perfiles)].join(' '),
      ).includes(busqueda)
    })
  }, [cotizaciones, texto, estadoFiltro])

  const abrirDetalle = async (cotizacion) => {
    setCargandoDetalle(true)
    try {
      const completa = await obtenerCotizacion(cotizacion.id_cotizacion)
      setDetalle(completa)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cargar el detalle de la cotización.'))
    } finally {
      setCargandoDetalle(false)
    }
  }

  const imprimir = async (cotizacion) => {
    setPdfPendiente(cotizacion.id_cotizacion)
    try {
      const completa =
        detalle?.id_cotizacion === cotizacion.id_cotizacion
          ? detalle
          : await obtenerCotizacion(cotizacion.id_cotizacion)
      const { generarPdfCotizacion } = await import('../utils/cotizacionPdf')
      const archivo = generarPdfCotizacion(completa)
      toast.exito(`PDF descargado: ${archivo}`)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo generar el PDF de la cotización.'))
    } finally {
      setPdfPendiente(null)
    }
  }

  const confirmarEliminacion = async () => {
    if (!eliminando) return
    setProcesando(true)
    try {
      await eliminarCotizacion(eliminando.id_cotizacion)
      toast.exito(`Cotización ${eliminando.num_cotizacion} eliminada.`)
      if (detalle?.id_cotizacion === eliminando.id_cotizacion) setDetalle(null)
      setEliminando(null)
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo eliminar la cotización.'))
    } finally {
      setProcesando(false)
    }
  }

  return (
    <section className="modulo cotizaciones">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Ventas</p>
          <h1 className="modulo__titulo">Cotizaciones</h1>
          <p className="modulo__descripcion">
            Elabore, consulte e imprima cotizaciones sin afectar el inventario ni generar facturas.
          </p>
        </div>
        <Link to="/admin/cotizaciones/nueva" className="btn btn--primario">
          + Nueva cotización
        </Link>
      </header>

      <div className="cotizaciones__filtros">
        <input
          type="search"
          className="input"
          placeholder="Buscar por N°, cliente, empresa o vendedor…"
          aria-label="Buscar cotizaciones"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <select
          className="input"
          aria-label="Filtrar por vigencia"
          value={estadoFiltro}
          onChange={(e) => setEstadoFiltro(e.target.value)}
        >
          <option value="todas">Todas</option>
          <option value="vigente">Vigentes</option>
          <option value="vencida">Vencidas</option>
        </select>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      {cargando && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando cotizaciones…
        </div>
      )}

      {!cargando && !error && visibles.length === 0 && (
        <div className="tarjeta estado-vacio">
          <p>
            {cotizaciones.length === 0
              ? 'Aún no hay cotizaciones registradas.'
              : 'Ninguna cotización coincide con los filtros.'}
          </p>
          <Link to="/admin/cotizaciones/nueva" className="btn btn--primario">
            + Nueva cotización
          </Link>
        </div>
      )}

      {!cargando && visibles.length > 0 && (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">N°</th>
                <th scope="col">Cliente</th>
                <th scope="col">Vendedor / Plaza</th>
                <th scope="col">Fecha</th>
                <th scope="col">Vencimiento</th>
                <th scope="col">Artículos</th>
                <th scope="col" className="num">Total C$</th>
                <th scope="col">Estado</th>
                <th scope="col"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => {
                const vigente = estaVigente(c)
                const editable = puedeManipular(c, perfil, esAdmin)
                return (
                  <tr key={c.id_cotizacion}>
                    <td className="td-principal" data-label="N°">
                      <strong>{c.num_cotizacion}</strong>
                    </td>
                    <td data-label="Cliente">
                      <strong>{nombreCliente(c.cliente)}</strong>
                      {c.cliente?.empresa && <br />}
                      {c.cliente?.empresa && <small className="consulta-detalle">{c.cliente.empresa}</small>}
                    </td>
                    <td data-label="Vendedor / Plaza">
                      {nombreVendedor(c.perfiles)}
                      {c.sucursal?.nombre_sucursal && <br />}
                      {c.sucursal?.nombre_sucursal && (
                        <small className="consulta-detalle">{c.sucursal.nombre_sucursal}</small>
                      )}
                    </td>
                    <td data-label="Fecha">{formatoFecha(c.fecha_creacion)}</td>
                    <td data-label="Vencimiento">{formatoFecha(c.fecha_vencimiento)}</td>
                    <td data-label="Artículos">{c.det_cotizacion?.length ?? 0}</td>
                    <td data-label="Total C$" className="num">
                      <strong>{formatoMoneda(c.total_cs)}</strong>
                      <br />
                      <small className="consulta-detalle">{formatoDolar(c.total_d)}</small>
                    </td>
                    <td data-label="Estado">
                      <span className={`badge ${vigente ? 'badge--exito' : 'badge--gris'}`}>
                        {vigente ? 'Vigente' : 'Vencida'}
                      </span>
                    </td>
                    <td className="td-acciones">
                      <div className="cotizaciones__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirDetalle(c)}
                          disabled={cargandoDetalle}
                        >
                          Ver
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => imprimir(c)}
                          disabled={pdfPendiente === c.id_cotizacion}
                        >
                          {pdfPendiente === c.id_cotizacion ? 'Generando…' : 'PDF'}
                        </button>
                        {editable && (
                          <>
                            <button
                              type="button"
                              className="btn btn--texto btn--sm"
                              onClick={() => navigate(`/admin/cotizaciones/${c.id_cotizacion}/editar`)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn--texto btn--texto-peligro btn--sm"
                              onClick={() => setEliminando(c)}
                            >
                              Eliminar
                            </button>
                          </>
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
        abierto={Boolean(detalle)}
        titulo={`Cotización ${detalle?.num_cotizacion ?? ''}`}
        onCerrar={() => setDetalle(null)}
        ancho="lg"
      >
        {detalle && (
          <div className="cotizacion-detalle">
            {cargandoDetalle && (
              <div className="cargando">
                <span className="spinner" aria-hidden="true" />
                Cargando detalle…
              </div>
            )}
            <div className="cotizacion-detalle__bloques">
              <div>
                <h3>Cliente</h3>
                <p><strong>{nombreCliente(detalle.cliente)}</strong></p>
                {detalle.cliente?.empresa && <p>{detalle.cliente.empresa}</p>}
                {detalle.cliente?.direccion && <p>{detalle.cliente.direccion}</p>}
                {detalle.cliente?.telefono && <p>Tel: {detalle.cliente.telefono}</p>}
                {detalle.cliente_email && <p>Email: {detalle.cliente_email}</p>}
              </div>
              <div>
                <h3>Datos del vendedor</h3>
                <p><strong>{nombreVendedor(detalle.perfiles)}</strong></p>
                <p>Plaza: {detalle.sucursal?.nombre_sucursal ?? '—'}</p>
                <p>Celular: {detalle.vendedor_celular || detalle.perfiles?.telefono || '—'}</p>
                <p>CE: {detalle.vendedor_correo || '—'}</p>
                <p>Fecha: {formatoFecha(detalle.fecha_creacion)}</p>
                <p>Vence: {formatoFecha(detalle.fecha_vencimiento)}</p>
              </div>
            </div>

            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th scope="col">Cant.</th>
                    <th scope="col">Descripción</th>
                    <th scope="col" className="num">P. unit. C$</th>
                    <th scope="col" className="num">Total C$</th>
                  </tr>
                </thead>
                <tbody>
                  {(detalle.det_cotizacion ?? []).map((item) => (
                    <tr key={item.id_det_cotizacion}>
                      <td data-label="Cant.">{item.cantidad}</td>
                      <td className="td-principal" data-label="Descripción">
                        <strong>{item.descripcion}</strong>
                        <br />
                        <small className="consulta-detalle">
                          {TIPOS_ARTICULO[item.tipo] ?? item.tipo}
                          {item.serial ? ` · Serial: ${item.serial}` : ''}
                        </small>
                      </td>
                      <td data-label="P. unit. C$" className="num">
                        {formatoMoneda(item.precio_unitario_cs)}
                        <br />
                        <small className="consulta-detalle">
                          {formatoDolar(item.precio_unitario_d)}
                        </small>
                      </td>
                      <td data-label="Total C$" className="num">
                        {formatoMoneda(item.total_cs)}
                        <br />
                        <small className="consulta-detalle">{formatoDolar(item.total_d)}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="cotizacion-detalle__totales">
              <div><dt>Subtotal</dt><dd>{formatoMoneda(detalle.subtotal_cs)} <small>({formatoDolar(detalle.subtotal_d)})</small></dd></div>
              <div><dt>Envío</dt><dd>{formatoMoneda(detalle.envio_cs)} <small>({formatoDolar(detalle.envio_d)})</small></dd></div>
              <div><dt>Descuento</dt><dd>- {formatoMoneda(detalle.descuento_cs)} <small>({formatoDolar(detalle.descuento_d)})</small></dd></div>
              <div><dt>IVA (15 %)</dt><dd>{formatoMoneda(detalle.iva)} <small>({formatoDolar(detalle.iva_d)})</small></dd></div>
              <div className="cotizacion-detalle__total">
                <dt>TOTAL</dt>
                <dd>{formatoMoneda(detalle.total_cs)} <small>({formatoDolar(detalle.total_d)})</small></dd>
              </div>
              <div><dt>Tasa de cambio</dt><dd>C$ {Number(detalle.tasa_cambio).toFixed(2)}</dd></div>
            </dl>

            <div className="cotizacion-detalle__acciones">
              <button
                type="button"
                className="btn btn--primario"
                onClick={() => imprimir(detalle)}
                disabled={pdfPendiente === detalle.id_cotizacion}
              >
                {pdfPendiente === detalle.id_cotizacion ? 'Generando PDF…' : 'Imprimir / Descargar PDF'}
              </button>
              {puedeManipular(detalle, perfil, esAdmin) && (
                <>
                  <button
                    type="button"
                    className="btn btn--secundario"
                    onClick={() => navigate(`/admin/cotizaciones/${detalle.id_cotizacion}/editar`)}
                  >
                    Editar cotización
                  </button>
                  <button
                    type="button"
                    className="btn btn--peligro"
                    onClick={() => setEliminando(detalle)}
                  >
                    Eliminar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        abierto={Boolean(eliminando)}
        titulo="Eliminar cotización"
        mensaje={`¿Eliminar la cotización ${eliminando?.num_cotizacion ?? ''}? Esta acción no se puede deshacer.`}
        textoConfirmar="Eliminar"
        peligro
        procesando={procesando}
        onConfirmar={confirmarEliminacion}
        onCancelar={() => setEliminando(null)}
      />
    </section>
  )
}
