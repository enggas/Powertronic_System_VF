import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import {
  listarCompras,
  cancelarCompra,
  crearAbonoCompra,
  calcularSaldoCompra,
  listarSucursales,
  listarCatalogo,
  listarProductosAdmin,
  listarComponentesAdmin,
  crearCompraConDetalle,
  obtenerCompra,
  recibirCompra,
} from '../services/adminService'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

export default function AdminComprasPage() {
  const toast = useToast()
  const { esAdmin } = useSesion()
  const [compras, setCompras] = useState([])
  const [sucursales, setSucursales] = useState([])
  const [tiposPago, setTiposPago] = useState([])
  const [productos, setProductos] = useState([])
  const [componentes, setComponentes] = useState([])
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

  // Nueva compra
  const [nuevaCompraAbierta, setNuevaCompraAbierta] = useState(false)
  const [nuevaCompraForm, setNuevaCompraForm] = useState({
    proveedor: '',
    id_tipo_pago: '',
    id_sucursal: '',
    items: [],
  })
  const [nuevaCompraGuardando, setNuevaCompraGuardando] = useState(false)
  const [nuevaCompraError, setNuevaCompraError] = useState('')

  // Recepción de compra
  const [recibirAbierto, setRecibirAbierto] = useState(false)
  const [compraParaRecibir, setCompraParaRecibir] = useState(null)
  const [recibiendo, setRecibiendo] = useState(false)

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [sucursalesData, tiposPagoData, productosData, componentesData] = await Promise.all([
        listarSucursales(),
        listarCatalogo('tiposPago'),
        listarProductosAdmin({ idSucursal: sucursalSeleccionada || undefined }),
        listarComponentesAdmin({ idSucursal: sucursalSeleccionada || undefined }),
      ])
      setSucursales(sucursalesData)
      setTiposPago(tiposPagoData)
      setProductos(productosData)
      setComponentes(componentesData)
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
    if (c.recibida) return { texto: 'Recibida', clase: 'estado--recibida' }
    return { texto: 'Pendiente', clase: 'estado--pendiente' }
  }

  const abrirDetalleCompra = async (compra) => {
    setCompraSeleccionada(compra)
    setDetalleAbierto(true)
    setAbonoMonto('')
    setAbonoError('')
    try {
      const [saldo, detalle] = await Promise.all([
        calcularSaldoCompra(compra.id_compra),
        obtenerCompra(compra.id_compra),
      ])
      setSaldoInfo(saldo)
      setCompraSeleccionada(detalle)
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

  // ========== NUEVA COMPRA ==========

  const abrirNuevaCompra = useCallback(() => {
    setNuevaCompraForm({
      proveedor: '',
      id_tipo_pago: '',
      id_sucursal: '',
      items: [],
    })
    setNuevaCompraError('')
    setNuevaCompraAbierta(true)
  }, [])

  const cerrarNuevaCompra = useCallback(() => {
    setNuevaCompraAbierta(false)
    setNuevaCompraForm({
      proveedor: '',
      id_tipo_pago: '',
      id_sucursal: '',
      items: [],
    })
    setNuevaCompraError('')
  }, [])

  const agregarItemCompra = useCallback((tipo, id, cantidad, precioUnitario) => {
    const cantidadNum = Number(cantidad) || 1
    const precio = Number(precioUnitario) || 0
    if (cantidadNum < 1 || precio < 0) return

    setNuevaCompraForm(prev => {
      // Verificar si ya existe el item
      const existe = prev.items.find(item => 
        (tipo === 'producto' && item.id_prod === id) ||
        (tipo === 'componente' && item.id_componente === id)
      )
      if (existe) {
        toast.error('Este producto/componente ya está en la lista.')
        return prev
      }
      return {
        ...prev,
        items: [...prev.items, {
          id_prod: tipo === 'producto' ? id : null,
          id_componente: tipo === 'componente' ? id : null,
          cantidad: cantidadNum,
          precio_unitario: precio,
        }]
      }
    })
  }, [toast])

  const quitarItemCompra = useCallback((index) => {
    setNuevaCompraForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }, [])

  const calcularTotalesNuevaCompra = (items) => {
    let subtotal = 0
    items.forEach(item => {
      subtotal += (Number(item.cantidad) || 1) * (Number(item.precio_unitario) || 0)
    })
    const iva = subtotal * 0.15
    return { subtotal, iva, total: subtotal + iva }
  }

  const guardarNuevaCompra = async () => {
    const { proveedor, id_tipo_pago, id_sucursal, items } = nuevaCompraForm

    if (!proveedor.trim()) {
      setNuevaCompraError('El proveedor es obligatorio.')
      return
    }
    if (!id_tipo_pago) {
      setNuevaCompraError('Debe seleccionar un tipo de pago.')
      return
    }
    if (!id_sucursal) {
      setNuevaCompraError('Debe seleccionar una sucursal.')
      return
    }
    if (!items.length) {
      setNuevaCompraError('Debe agregar al menos un producto o componente.')
      return
    }

    setNuevaCompraGuardando(true)
    setNuevaCompraError('')

    try {
      await crearCompraConDetalle(
        { proveedor, id_tipo_pago: Number(id_tipo_pago), id_sucursal: Number(id_sucursal) },
        items
      )
      toast.exito('Compra registrada correctamente.')
      cerrarNuevaCompra()
      recargar()
    } catch (err) {
      setNuevaCompraError(mensajeError(err, 'No se pudo registrar la compra.'))
      toast.error(mensajeError(err, 'No se pudo registrar la compra.'))
    } finally {
      setNuevaCompraGuardando(false)
    }
  }

  // ========== RECEPCIÓN DE COMPRA ==========

  const abrirRecibirCompra = useCallback((compra) => {
    setCompraParaRecibir(compra)
    setRecibirAbierto(true)
  }, [])

  const cerrarRecibirCompra = useCallback(() => {
    setRecibirAbierto(false)
    setCompraParaRecibir(null)
  }, [])

  const ejecutarRecibirCompra = async () => {
    if (!compraParaRecibir) return
    setRecibiendo(true)
    try {
      await recibirCompra(compraParaRecibir.id_compra)
      toast.exito('Compra marcada como recibida. Stock actualizado.')
      cerrarRecibirCompra()
      cerrarDetalleCompra()
      recargar()
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo recibir la compra.'))
    } finally {
      setRecibiendo(false)
    }
  }

  // Helper para obtener nombre de producto/componente en nueva compra
  const getItemNombre = (item) => {
    if (item.id_prod) {
      const p = productos.find(x => x.id_producto === item.id_prod)
      return p ? `${p.nombre_prod} (${p.codigo_serial || 'Sin serial'})` : `Producto #${item.id_prod}`
    }
    if (item.id_componente) {
      const c = componentes.find(x => x.id_componente === item.id_componente)
      return c ? `${c.nombre_componente} (${c.codigo_serial || 'Sin serial'})` : `Componente #${item.id_componente}`
    }
    return '—'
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

  // Calcular totales de la nueva compra para el resumen
  const totalesNuevaCompra = nuevaCompraForm.items.length > 0
    ? calcularTotalesNuevaCompra(nuevaCompraForm.items)
    : { subtotal: 0, iva: 0, total: 0 }

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Compras</p>
          <h1 className="modulo__titulo">Compras</h1>
          <p className="modulo__descripcion">
            Registro de compras a proveedores, recepción de productos y abonos.
          </p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={abrirNuevaCompra}>
            + Nueva compra
          </button>
        )}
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
                const esRecibida = c.recibida === true
                const esCancelada = c.cancelada === true
                return (
                  <tr key={c.id_compra} className={esCancelada ? 'fila--inactiva' : ''}>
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
                          disabled={detalleAbierto || cancelarAbierto || recibirAbierto}
                        >
                          Ver detalle
                        </button>
                        {!esCancelada && !esRecibida && (
                          <button
                            type="button"
                            className="btn btn--texto btn--sm"
                            onClick={() => abrirRecibirCompra(c)}
                            disabled={detalleAbierto || cancelarAbierto || recibirAbierto}
                          >
                            Marcar como recibida
                          </button>
                        )}
                        {!esCancelada && (
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => {
                              setCompraParaCancelar(c)
                              setCancelarAbierto(true)
                            }}
                            disabled={detalleAbierto || cancelarAbierto || recibirAbierto}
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
                    {compraSeleccionada.cancelada ? 'Cancelada' : 
                     compraSeleccionada.recibida ? 'Recibida' : 'Pendiente'}
                  </p>
                  {compraSeleccionada.recibida && compraSeleccionada.fecha_recepcion && (
                    <p style={{ fontSize: '0.85rem', color: 'var(--gris-500)', marginTop: '0.25rem' }}>
                      Recibida: {new Date(compraSeleccionada.fecha_recepcion).toLocaleString('es-NI', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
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

            {/* Botón para marcar como recibida */}
            {!compraSeleccionada.cancelada && !compraSeleccionada.recibida && (
              <div className="campo" style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--gris-200)' }}>
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.75rem' }}>
                  Recepción de productos
                </p>
                <p style={{ color: 'var(--gris-600)', marginBottom: '0.75rem' }}>
                  Al confirmar la recepción, se actualizará el stock de los productos y componentes
                  y la compra se marcará como recibida. Esta acción no se puede deshacer.
                </p>
                <button
                  type="button"
                  className="btn btn--primario"
                  onClick={() => abrirRecibirCompra(compraSeleccionada)}
                  disabled={recibirAbierto}
                >
                  Marcar como recibida
                </button>
              </div>
            )}

            {compraSeleccionada.recibida && (
              <div className="alerta alerta--aviso" role="alert" style={{ marginTop: '1rem' }}>
                <span>✅ Esta compra ya fue recibida. El stock fue actualizado.</span>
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

      {/* Modal: Nueva compra */}
      <Modal
        abierto={nuevaCompraAbierta}
        titulo="Registrar nueva compra"
        onCerrar={cerrarNuevaCompra}
        ancho="xl"
        cerrarFuera={false}
        bloqueado={nuevaCompraGuardando}
      >
        <form onSubmit={(e) => { e.preventDefault(); guardarNuevaCompra() }}>
          <div className="campo" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div className="campo col-completa">
                <label className="campo__etiqueta">
                  Proveedor <span className="campo__requerido">*</span>
                </label>
                <input
                  className="input"
                  type="text"
                  value={nuevaCompraForm.proveedor}
                  onChange={(e) => setNuevaCompraForm({ ...nuevaCompraForm, proveedor: e.target.value })}
                  required
                  placeholder="Nombre del proveedor"
                />
              </div>
              <div className="campo">
                <label className="campo__etiqueta">
                  Tipo de pago <span className="campo__requerido">*</span>
                </label>
                <select
                  className="input"
                  value={nuevaCompraForm.id_tipo_pago}
                  onChange={(e) => setNuevaCompraForm({ ...nuevaCompraForm, id_tipo_pago: e.target.value })}
                  required
                >
                  <option value="">Seleccione</option>
                  {tiposPago.map((t) => (
                    <option key={t.id_tipo_pago} value={t.id_tipo_pago}>{t.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label className="campo__etiqueta">
                  Sucursal <span className="campo__requerido">*</span>
                </label>
                <select
                  className="input"
                  value={nuevaCompraForm.id_sucursal}
                  onChange={(e) => setNuevaCompraForm({ ...nuevaCompraForm, id_sucursal: e.target.value })}
                  required
                >
                  <option value="">Seleccione</option>
                  {sucursales.filter(s => s.estado).map((s) => (
                    <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre_sucursal}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="campo">
            <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
              Productos y componentes
            </p>
            
            {/* Agregar producto */}
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Agregar producto</p>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                <div className="campo">
                  <label className="campo__etiqueta">Producto</label>
                  <select
                    className="input"
                    onChange={(e) => {
                      const id = e.target.value
                      if (id) {
                        const prod = productos.find(p => p.id_producto === Number(id))
                        if (prod) agregarItemCompra('producto', Number(id), 1, prod.precio_compra || prod.precio_venta || 0)
                        e.target.value = ''
                      }
                    }}
                  >
                    <option value="">Seleccione un producto</option>
                    {productos
                      .filter((p) => p.estado && !p.mouse?.length && p.categoria_producto?.tipo_registro !== 'mouse')
                      .map((p) => (
                        <option key={p.id_producto} value={p.id_producto}>
                          {p.nombre_prod} - {formatoMoneda(p.precio_compra || p.precio_venta)} (Stock: {p.stock})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Agregar componente */}
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>Agregar componente</p>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'end' }}>
                <div className="campo">
                  <label className="campo__etiqueta">Componente</label>
                  <select
                    className="input"
                    onChange={(e) => {
                      const id = e.target.value
                      if (id) {
                        const comp = componentes.find(c => c.id_componente === Number(id))
                        if (comp) agregarItemCompra('componente', Number(id), 1, comp.precio_compra || comp.precio_venta || 0)
                        e.target.value = ''
                      }
                    }}
                  >
                    <option value="">Seleccione un componente</option>
                    {componentes.filter(c => c.estado && !c.id_prod_pre).map((c) => (
                      <option key={c.id_componente} value={c.id_componente}>
                        {c.nombre_componente} - {formatoMoneda(c.precio_compra || c.precio_venta)} (Stock: {c.stock})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Items agregados */}
            {nuevaCompraForm.items.length > 0 && (
              <div className="campo">
                <p style={{ fontWeight: '600', color: 'var(--gris-700)', marginBottom: '0.5rem' }}>
                  Items de la compra ({nuevaCompraForm.items.length})
                </p>
                <table className="tabla" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th scope="col">Producto / Componente</th>
                      <th scope="col" className="num">Cantidad</th>
                      <th scope="col" className="num">Precio unit. (C$)</th>
                      <th scope="col" className="num">Subtotal (C$)</th>
                      <th scope="col">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nuevaCompraForm.items.map((item, index) => (
                      <tr key={index}>
                        <td data-label="Producto / Componente">{getItemNombre(item)}</td>
                        <td data-label="Cantidad" className="num">
                          <input
                            type="number"
                            min="1"
                            className="input"
                            style={{ width: '80px' }}
                            value={item.cantidad}
                            onChange={(e) => {
                              const nuevaCantidad = Math.max(1, Number(e.target.value) || 1)
                              setNuevaCompraForm(prev => ({
                                ...prev,
                                items: prev.items.map((it, i) => i === index ? { ...it, cantidad: nuevaCantidad } : it)
                              }))
                            }}
                          />
                        </td>
                        <td data-label="Precio unit." className="num">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="input"
                            style={{ width: '120px' }}
                            value={item.precio_unitario}
                            onChange={(e) => {
                              const nuevoPrecio = Math.max(0, Number(e.target.value) || 0)
                              setNuevaCompraForm(prev => ({
                                ...prev,
                                items: prev.items.map((it, i) => i === index ? { ...it, precio_unitario: nuevoPrecio } : it)
                              }))
                            }}
                          />
                        </td>
                        <td data-label="Subtotal" className="num">
                          {formatoMoneda((Number(item.cantidad) || 1) * (Number(item.precio_unitario) || 0))}
                        </td>
                        <td data-label="Acción">
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => quitarItemCompra(index)}
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {nuevaCompraForm.items.length === 0 && (
              <p style={{ color: 'var(--gris-500)', fontStyle: 'italic', textAlign: 'center', padding: '1rem' }}>
                Agregue productos o componentes usando los selectores de arriba.
              </p>
            )}

            {/* Resumen de totales */}
            {nuevaCompraForm.items.length > 0 && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--gris-100)', borderRadius: 'var(--radio)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Subtotal</p>
                    <p style={{ fontWeight: '600' }}>{formatoMoneda(totalesNuevaCompra.subtotal)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>IVA (15%)</p>
                    <p style={{ fontWeight: '600' }}>{formatoMoneda(totalesNuevaCompra.iva)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Total</p>
                    <p style={{ fontWeight: '700', color: 'var(--azul)', fontSize: '1.1rem' }}>{formatoMoneda(totalesNuevaCompra.total)}</p>
                  </div>
                </div>
              </div>
            )}

          </div>

            {nuevaCompraError && (
              <div className="alerta alerta--error" role="alert" style={{ marginTop: '1rem' }}>
                <span>{nuevaCompraError}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn--secundario" onClick={cerrarNuevaCompra} disabled={nuevaCompraGuardando}>
                Cancelar
              </button>
              <button type="submit" className="btn btn--primario" disabled={nuevaCompraGuardando || nuevaCompraForm.items.length === 0}>
                {nuevaCompraGuardando ? 'Guardando…' : 'Guardar compra'}
              </button>
            </div>
        </form>
      </Modal>

      {/* Modal: Confirmar recepción de compra */}
      <ConfirmModal
        abierto={recibirAbierto}
        titulo="Confirmar recepción de compra"
        mensaje={`¿Confirma la recepción de la compra «${compraParaRecibir?.num_factura || compraParaRecibir?.proveedor || `#${compraParaRecibir?.id_compra ?? ''}`}»? Se actualizará el stock de los productos y componentes de la compra. Esta acción no se puede deshacer.`}
        textoConfirmar="Recibir"
        peligro={false}
        procesando={recibiendo}
        onConfirmar={ejecutarRecibirCompra}
        onCancelar={cerrarRecibirCompra}
      />
    </section>
  )
}
