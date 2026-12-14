import { useState, useEffect, useRef } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import {
  listarClientes,
  listarTipoPagos,
  listarProductosVenta,
  listarComponentesVenta,
  crearVenta,
} from '../services/ventasService'
import '../vendedor.css'

export default function NuevaVentaPage() {
  const toast = useToast()
  const { perfil } = useSesion()

  const [clientes, setClientes] = useState([])
  const [tipoPagos, setTipoPagos] = useState([])
  const [productos, setProductos] = useState([])
  const [componentes, setComponentes] = useState([])

  const [clienteSeleccionado, setClienteSeleccionado] = useState('')
  const [tipoPagoSeleccionado, setTipoPagoSeleccionado] = useState('')
  const [tasaCambio, setTasaCambio] = useState('36.80')

  const [carrito, setCarrito] = useState([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const contadorFactura = useRef(0)

  // Buscar producto o componente por nombre/serial para agregar al carrito
  const [busqueda, setBusqueda] = useState('')
  const [resultadoBusqueda, setResultadoBusqueda] = useState([])

  useEffect(() => {
    let activo = true
    Promise.all([listarClientes(), listarTipoPagos(), listarProductosVenta(), listarComponentesVenta()])
      .then(([cs, tp, ps, cmps]) => {
        if (activo) {
          setClientes(cs)
          setTipoPagos(tp)
          setProductos(ps)
          setComponentes(cmps)
        }
      })
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los datos iniciales.')))
    return () => {
      activo = false
    }
  }, [])

  const calcularTotales = () => {
    const subtotalCs = carrito.reduce((sum, item) => sum + item.total_cs, 0)
    const subtotalD = carrito.reduce((sum, item) => sum + item.total_d, 0)
    const tasa = Number(tasaCambio) || 0
    const iva = subtotalCs * 0.15 // 15% IVA
    const totalCs = subtotalCs + iva
    const totalD = subtotalD + subtotalD * 0.15
    return { subtotalCs, subtotalD, iva, totalCs, totalD, tasa }
  }

  const { subtotalCs, subtotalD, iva, totalCs, totalD } = calcularTotales()

  const buscarItem = (e) => {
    const texto = e.target.value.toLowerCase()
    setBusqueda(texto)
    if (!texto) {
      setResultadoBusqueda([])
      return
    }
    const todos = [
      ...productos.map((p) => ({ ...p, tipo: 'Producto' })),
      ...componentes.map((c) => ({ ...c, tipo: 'Componente' })),
    ]
    const filtrados = todos.filter(
      (item) =>
        item.nombre_prod?.toLowerCase().includes(texto) ||
        item.nombre_componente?.toLowerCase().includes(texto) ||
        item.codigo_serial?.toLowerCase().includes(texto)
    )
    setResultadoBusqueda(filtrados.slice(0, 10))
  }

  const agregarAlCarrito = (item) => {
    const precioCs = Number(item.precio_venta) || 0
    const tasa = Number(tasaCambio) || 36.80
    const precioD = tasa > 0 ? precioCs / tasa : 0

    const existente = carrito.find(
      (c) =>
        (item.id_producto && c.id_prod === item.id_producto) ||
        (item.id_componente && c.id_componente === item.id_componente)
    )

    if (existente) {
      if (existente.cantidad + 1 > (item.stock ?? 0)) {
        toast.error('No hay suficiente stock disponible.')
        return
      }
      setCarrito(
        carrito.map((c) =>
          (c.id_prod === item.id_producto || c.id_componente === item.id_componente
            ? { ...c, cantidad: c.cantidad + 1, total_cs: (c.cantidad + 1) * precioCs, total_d: (c.cantidad + 1) * precioD }
            : c)
        )
      )
    } else {
      setCarrito([
        ...carrito,
        {
          id_prod: item.id_producto ?? null,
          id_componente: item.id_componente ?? null,
          nombre: item.nombre_prod || item.nombre_componente || 'Sin nombre',
          tipo: item.tipo,
          codigo_serial: item.codigo_serial || '',
          cantidad: 1,
          precio_unitario_cs: precioCs,
          precio_unitario_d: precioD,
          total_cs: precioCs,
          total_d: precioD,
          stock: item.stock ?? 0,
        },
      ])
    }
    setBusqueda('')
    setResultadoBusqueda([])
    setError('')
  }

  const cambiarCantidad = (index, delta) => {
    const item = carrito[index]
    const nuevaCantidad = item.cantidad + delta
    if (nuevaCantidad < 1) return
    if (nuevaCantidad > item.stock) {
      toast.error('No hay suficiente stock disponible.')
      return
    }
    const precioCs = item.precio_unitario_cs
    const precioD = item.precio_unitario_d
    setCarrito(
      carrito.map((c, i) =>
        i === index
          ? { ...c, cantidad: nuevaCantidad, total_cs: nuevaCantidad * precioCs, total_d: nuevaCantidad * precioD }
          : c
      )
    )
  }

  const removerItem = (index) => {
    setCarrito(carrito.filter((_, i) => i !== index))
  }

  const generarVenta = async () => {
    if (!clienteSeleccionado) {
      setError('Seleccione un cliente.')
      return
    }
    if (!tipoPagoSeleccionado) {
      setError('Seleccione un tipo de pago.')
      return
    }
    if (carrito.length === 0) {
      setError('Agregue al menos un producto o componente al carrito.')
      return
    }

    setCargando(true)
    setError('')

    try {
      const numFactura = `F-${perfil.id_perfil}-${contadorFactura.current++}`
      const datosFactura = {
        num_factura: numFactura,
        id_tipo_pago: Number(tipoPagoSeleccionado),
        subtotal_cs: subtotalCs,
        subtotal_d: subtotalD,
        iva,
        total_cs: totalCs,
        total_d: totalD,
        id_cliente: Number(clienteSeleccionado),
        id_vendedor: perfil.id_perfil,
        id_sucursal: perfil.id_sucursal ?? null,
        tasa_cambio: Number(tasaCambio),
      }

      const resultado = await crearVenta(datosFactura, carrito)
      toast.exito(`Factura ${resultado.factura.num_factura} creada correctamente.`)
      setCarrito([])
      setClienteSeleccionado('')
      setTipoPagoSeleccionado('')
    } catch (err) {
      setError(mensajeError(err, 'No se pudo completar la venta.'))
      toast.error(mensajeError(err, 'Error al crear la venta.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <section className="nueva-venta">
      <div className="pagina-cabecera">
        <div>
          <h1>Nueva Venta</h1>
          <p>Registre productos o componentes y genere la factura.</p>
        </div>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="venta-formulario">
        {/* Datos de la factura */}
        <div className="venta-seccion">
          <h3>Datos de la factura</h3>
          <div className="venta-fila">
            <div className="campo">
              <label className="campo__etiqueta">Cliente</label>
              <select
                className="input"
                value={clienteSeleccionado}
                onChange={(e) => setClienteSeleccionado(e.target.value)}
              >
                <option value="">Seleccionar cliente...</option>
                {clientes.map((c) => (
                  <option key={c.cliente_id} value={c.cliente_id}>
                    {c.nombres} {c.apellidos ?? ''} {c.empresa ? `(${c.empresa})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label className="campo__etiqueta">Tipo de pago</label>
              <select
                className="input"
                value={tipoPagoSeleccionado}
                onChange={(e) => setTipoPagoSeleccionado(e.target.value)}
              >
                <option value="">Seleccionar...</option>
                {tipoPagos.map((t) => (
                  <option key={t.id_tipo_pago} value={t.id_tipo_pago}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label className="campo__etiqueta">Tasa de cambio (C$ / US$)</label>
              <input
                type="number"
                className="input"
                value={tasaCambio}
                onChange={(e) => setTasaCambio(e.target.value)}
                step="0.01"
              />
            </div>
          </div>
        </div>

        {/* Agregar items */}
        <div className="venta-seccion">
          <h3>Agregar producto o componente</h3>
          <div className="venta-fila">
            <div className="campo campo--flex">
              <input
                type="text"
                className="input"
                placeholder="Buscar por nombre, código o serial..."
                value={busqueda}
                onChange={buscarItem}
              />
            </div>
          </div>

          {resultadoBusqueda.length > 0 && (
            <div className="lista-busqueda">
              {resultadoBusqueda.map((item) => (
                <div
                  key={
                    item.id_producto ?? item.id_componente ?? item.nombre
                  }
                  className="item-busqueda"
                  onClick={() => agregarAlCarrito(item)}
                >
                  <div>
                    <strong>{item.nombre_prod || item.nombre_componente}</strong>
                    <span className="item-tipo">{item.tipo}</span>
                  </div>
                  <div className="item-detalle">
                    {item.codigo_serial && <span>Serial: {item.codigo_serial}</span>}
                    <span className="item-precio">{formatoMoneda(item.precio_venta)}</span>
                    <span>Stock: {item.stock}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Carrito */}
        <div className="venta-seccion">
          <h3>Carrito ({carrito.length})</h3>
          {carrito.length === 0 ? (
            <div className="estado-vacio">No hay productos en el carrito.</div>
          ) : (
            <div className="tabla-carrito">
              <table>
                <thead>
                  <tr>
                    <th>Producto / Componente</th>
                    <th className="num">Serial</th>
                    <th className="num">Cant.</th>
                    <th className="num">Precio U. C$</th>
                    <th className="num">Precio U. US$</th>
                    <th className="num">Total C$</th>
                    <th className="num">Total US$</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {carrito.map((item, i) => (
                    <tr key={i}>
                      <td>
                        <strong>{item.nombre}</strong>
                        <br />
                        <small className="texto-gris">{item.tipo}</small>
                      </td>
                      <td className="num">{item.codigo_serial}</td>
                      <td className="num">
                        <div className="controles-cantidad">
                          <button
                            type="button"
                            className="btn btn--texto btn--sm"
                            onClick={() => cambiarCantidad(i, -1)}
                            disabled={item.cantidad <= 1}
                          >
                            −
                          </button>
                          {item.cantidad}
                          <button
                            type="button"
                            className="btn btn--texto btn--sm"
                            onClick={() => cambiarCantidad(i, 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="num">{formatoMoneda(item.precio_unitario_cs)}</td>
                      <td className="num">{formatoMoneda(item.precio_unitario_d)}</td>
                      <td className="num">{formatoMoneda(item.total_cs)}</td>
                      <td className="num">{formatoMoneda(item.total_d)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm btn--peligro"
                          onClick={() => removerItem(i)}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Totales */}
        <div className="venta-totales">
          <div className="total-fila">
            <span>Subtotal:</span>
            <span className="num">{formatoMoneda(subtotalCs)}</span>
          </div>
          <div className="total-fila">
            <span>IVA (15%):</span>
            <span className="num">{formatoMoneda(iva)}</span>
          </div>
          <div className="total-fila total--principal">
            <span>Total:</span>
            <span className="num total--principal">{formatoMoneda(totalCs)}</span>
          </div>
          <div className="total-fila">
            <span>Total (US$):</span>
            <span className="num">{formatoMoneda(totalD)}</span>
          </div>
        </div>

        <div className="venta-acciones">
          <button
            type="button"
            className="btn btn--primario btn--bloque"
            onClick={generarVenta}
            disabled={cargando || carrito.length === 0 || !clienteSeleccionado || !tipoPagoSeleccionado}
          >
            {cargando ? 'Procesando venta...' : 'Generar Factura'}
          </button>
        </div>
      </div>
    </section>
  )
}
