import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import {
  listarCompras,
  cancelarCompra,
  crearAbonoCompra,
  calcularSaldoCompra,
  listarSucursales,
  listarCatalogo,
} from '../services/adminService'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

export default function AdminComprasPage() {
  const toast = useToast()
  useSesion()
  const [compras, setCompras] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [tiposPago, setTiposPago] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')

  // Detalle de compra
  const [detalleAbierto, setDetalleAbierto] = useState(false)
  const [compraSeleccionada, setCompraSeleccionada] = useState(null)
  const [abonoMonto, setAbonoMonto] = useState('')
  const [abonoError, setAbonoError] = useState('')
  const [saldoInfo, setSaldoInfo] = useState(null)

  // Cancelación
  const [cancelarAbierto, setCancelarAbierto] = useState(false)
  const [compraParaCancelar, setCompraParaCancelar] = useState(null)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [sucursalesData, tiposPagoData] = await Promise.all([
        listarSucursales(),
        listarCatalogo('tiposPago'),
      ])
      setSucursales(sucursalesData)
      setTiposPago(tiposPagoData)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar los datos iniciales.')
      setError(msg)
      toast.error(msg)
    }
    try {
      const data = await listarCompras(
        sucursalSeleccionada ? { idSucursal: sucursalSeleccionada } : undefined
      )
      setCompras(data)
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar las compras.')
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

  const tipoPagoNombre = (idTipoPago) => {
    const tp = tiposPago.find((t) => t.id_tipo_pago === Number(idTipoPago))
    return tp ? tp.nombre : '—'
  }

  const estadoCompra = (c) => {
    if (c.cancelada) return { texto: 'Cancelada', clase: 'estado--cancelada' }
    return { texto: 'Activa', clase: 'estado--activa' }
  }

  const abrirDetalleCompra = async (compra) => {
    setCompraSeleccionada(compra)
    setDetalleAbierto(true)
    setAbonoMonto('')
    setAbonoError('')
    try {
      const saldo = await calcularSaldoCompra(compra.id_compra)
      setSaldoInfo(saldo)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar los detalles de la compra.'))
    }
  }

  const cerrarDetalleCompra = () => {
    setDetalleAbierto(false)
    setCompraSeleccionada(null)
    setSaldoInfo(null)
    setAbonoMonto('')
    setAbonoError('')
  }

  const registrarAbono = async () => {
    if (!compraSeleccionada) return
    const monto = Number(abonoMonto)
    if (!monto || monto <= 0) {
      setAbonoError('Ingrese un monto válido mayor a 0.')
      return
    }
    if (!saldoInfo || monto > saldoInfo.saldo) {
      setAbonoError(
        `El monto excede el saldo pendiente (${formatoMoneda(saldoInfo.saldo)}).`
      )
      return
    }

    try {
      await crearAbonoCompra(compraSeleccionada.id_compra, monto)
      toast.exito('Abono registrado correctamente.')
      setAbonoMonto('')
      setAbonoError('')
      const saldo = await calcularSaldoCompra(compraSeleccionada.id_compra)
      setSaldoInfo(saldo)
      recargar()
    } catch (err) {
      setAbonoError(mensajeError(err, 'No se pudo registrar el abono.'))
      toast.error(mensajeError(err, 'No se pudo registrar el abono.'))
    }
  }

  const ejecutarCancelar = async () => {
    if (!compraParaCancelar) return
    try {
      await cancelarCompra(compraParaCancelar.id_compra, true)
      toast.exito(
        'Compra marcada como cancelada. El stock se actualizará según los procesos del sistema.'
      )
      setCancelarAbierto(false)
      setCompraParaCancelar(null)
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cancelar la compra.'))
    } finally {
      setCompraParaCancelar(null)
    }
  }

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando compras…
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
          <p className="modulo__grupo">Compras</p>
          <h1 className="modulo__titulo">Compras</h1>
          <p className="modulo__descripcion">
            Consulta de adquisiciones, detalle y abonos a compras a crédito.
          </p>
        </div>
      </header>

      <div className="filtros-compras" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <label className="visualmente-oculto" htmlFor="filtro-sucursal-compra">Filtrar por sucursal</label>
        <select
          id="filtro-sucursal-compra"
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

      {!compras.length && !error && !cargando && (
        <div className="tarjeta estado-vacio">
          <h3>No hay compras registradas</h3>
          <p>Las compras aparecerán aquí una vez se registren en el sistema.</p>
        </div>
      )}

      {compras.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">N° Factura</th>
                <th scope="col">Proveedor</th>
                <th scope="col">Tipo de pago</th>
                <th scope="col" className="num">Total</th>
                <th scope="col">Fecha</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {compras.map((c) => {
                const estado = estadoCompra(c)
                return (
                  <tr key={c.id_compra} className={c.cancelada ? 'fila--inactiva' : ''}>
                    <td data-label="N° Factura" className="td-principal">
                      <strong>{c.num_factura || '—'}</strong>
                    </td>
                    <td data-label="Proveedor">{c.proveedor || '—'}</td>
                    <td data-label="Tipo de pago">{tipoPagoNombre(c.id_tipo_pago)}</td>
                    <td data-label="Total" className="num">
                      {formatoMoneda(c.total_cs)}
                    </td>
                    <td data-label="Fecha">
                      {new Date(c.fecha_creacion).toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td data-label="Sucursal">{c.sucursal?.nombre_sucursal || '—'}</td>
                    <td data-label="Estado">
                      <span className={`badge ${estado.clase}`}>{estado.texto}</span>
                    </td>
                    <td data-label="Acciones">
                      <div className="tabla__acciones">
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirDetalleCompra(c)}
                          disabled={detalleAbierto || cancelarAbierto}
                        >
                          Ver detalle
                        </button>
                        {!c.cancelada && (
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => {
                              setCompraParaCancelar(c)
                              setCancelarAbierto(true)
                            }}
                            disabled={detalleAbierto || cancelarAbierto}
                          >
                            Cancelar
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

      {/* Modal: Detalle de compra + Abonos */}
      <Modal
        abierto={detalleAbierto}
        titulo={`Detalle de compra ${compraSeleccionada?.num_factura || ''}`}
        onCerrar={cerrarDetalleCompra}
        ancho="lg"
        cerrarFuera={false}
      >
        {compraSeleccionada && (
          <>
            <div className="campo" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    N° Factura
                  </p>
                  <p>{compraSeleccionada.num_factura || '—'}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    Proveedor
                  </p>
                  <p>{compraSeleccionada.proveedor || '—'}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    Tipo de pago
                  </p>
                  <p>{tipoPagoNombre(compraSeleccionada.id_tipo_pago)}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    Sucursal
                  </p>
                  <p>{compraSeleccionada.sucursal?.nombre_sucursal || '—'}</p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    Fecha
                  </p>
                  <p>
                    {new Date(
                      compraSeleccionada.fecha_creacion
                    ).toLocaleDateString('es-NI', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.25rem' }}>
                    Estado
                  </p>
                  <p>
                    {compraSeleccionada.cancelada ? 'Cancelada' : 'Activa'}
                  </p>
                </div>
              </div>
            </div>

            <div className="campo">
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
                Detalle de productos y componentes
              </p>
              {compraSeleccionada.det_compras &&
              compraSeleccionada.det_compras.length > 0 ? (
                <table
                  className="tabla"
                  style={{ width: '100%', marginTop: '0.5rem' }}
                >
                  <thead>
                    <tr>
                      <th scope="col">Producto / Componente</th>
                      <th scope="col" className="num">
                        Cantidad
                      </th>
                      <th scope="col" className="num">
                        Total (C$)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {compraSeleccionada.det_compras.map((d) => (
                      <tr key={d.id_det_compras}>
                        <td data-label="Producto / Componente">
                          {d.producto?.nombre_prod ||
                          d.componentes?.nombre_componente ||
                          '—'}
                        </td>
                        <td data-label="Cantidad" className="num">
                          {d.cantidad}
                        </td>
                        <td data-label="Total (C$)" className="num">
                          {formatoMoneda(d.total_cs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: 'var(--gris-500)', fontStyle: 'italic' }}>
                  Sin detalle de productos o componentes.
                </p>
              )}
            </div>

            {!compraSeleccionada.cancelada && (
              <div className="campo" style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--gris-200)' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>
                  Registrar abono
                </p>
                {saldoInfo && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>
                        Total de la compra
                      </p>
                      <p style={{ fontWeight: '600' }}>
                        {formatoMoneda(saldoInfo.total)}
                      </p>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>
                        Abonado
                      </p>
                      <p style={{ fontWeight: '600', color: 'var(--exito)' }}>
                        {formatoMoneda(saldoInfo.abonados)}
                      </p>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>
                        Saldo pendiente
                      </p>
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
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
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
                    disabled={!saldoInfo || !saldoInfo.puedeAbonar}
                  >
                    Registrar abono
                  </button>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--gris-500)', marginTop: '0.5rem' }}>
                  Solo puede registrar abonos si la compra tiene saldo pendiente y no está cancelada.
                </p>
              </div>
            )}

            {compraSeleccionada.cancelada && (
              <div className="alerta alerta--aviso" role="alert" style={{ marginTop: '1rem' }}>
                <span>Esta compra está cancelada. No se pueden registrar abonos.</span>
              </div>
            )}
          </>
        )}
      </Modal>

      {/* Modal: Confirmar cancelación de compra */}
      <Modal
        abierto={cancelarAbierto}
        titulo="Cancelar compra"
        onCerrar={() => {
          setCancelarAbierto(false)
          setCompraParaCancelar(null)
        }}
        ancho="sm"
        bloqueado={Boolean(compraParaCancelar)}
      >
        <p>
          ¿Está seguro de cancelar la compra «{compraParaCancelar?.num_factura || ''}»? Al
          marcarla como cancelada, el stock de los productos y componentes se actualizará
          según los procesos del sistema.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
          <button
            type="button"
            className="btn btn--secundario"
            onClick={() => {
              setCancelarAbierto(false)
              setCompraParaCancelar(null)
            }}
            disabled={Boolean(compraParaCancelar)}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn--peligro"
            onClick={ejecutarCancelar}
            disabled={Boolean(compraParaCancelar)}
          >
            Cancelar compra
          </button>
        </div>
      </Modal>
    </section>
  )
}
