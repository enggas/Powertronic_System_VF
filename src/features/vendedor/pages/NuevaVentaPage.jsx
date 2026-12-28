import { useCallback, useEffect, useMemo, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { formatoMoneda, normalizar, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { mensajeError } from '../../productos/utils/errores'
import {
  crearVenta,
  listarArticulosVenta,
  listarClientes,
  listarTipoPagos,
} from '../services/ventasService'
import '../vendedor.css'
import '../nuevaVenta.css'

const IVA = 0.15
const ETIQUETA_TIPO = {
  producto: 'Producto',
  componente: 'Componente',
  equipo: 'Equipo',
  monitor: 'Monitor',
  mouse: 'Mouse',
}
const POR_UNIDAD = ['equipo', 'monitor', 'mouse']

const dolares = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatoDolar = (v) => dolares.format(Number(v) || 0)

export default function NuevaVentaPage() {
  const toast = useToast()

  const [clientes, setClientes] = useState([])
  const [tipoPagos, setTipoPagos] = useState([])
  const [articulos, setArticulos] = useState([])
  const [cargandoDatos, setCargandoDatos] = useState(true)
  const [version, setVersion] = useState(0)

  const [cliente, setCliente] = useState('')
  const [tipoPago, setTipoPago] = useState('')
  const [tasa, setTasa] = useState('36.80')
  const [pagoInicial, setPagoInicial] = useState('0')
  const [busqueda, setBusqueda] = useState('')
  const [carrito, setCarrito] = useState([])

  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [ultima, setUltima] = useState(null)

  useEffect(() => {
    let activo = true
    Promise.all([listarClientes(), listarTipoPagos(), listarArticulosVenta()])
      .then(([cs, tp, ar]) => {
        if (!activo) return
        setClientes(cs)
        setTipoPagos(tp)
        setArticulos(ar)
      })
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los datos de la venta.')))
      .finally(() => activo && setCargandoDatos(false))
    return () => {
      activo = false
    }
  }, [version])

  const tasaNumero = Number(tasa)
  const tasaValida = Number.isFinite(tasaNumero) && tasaNumero > 0

  const totales = useMemo(() => {
    const subtotal = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0)
    const iva = subtotal * IVA
    const total = subtotal + iva
    return { subtotal, iva, total, totalUsd: tasaValida ? total / tasaNumero : 0 }
  }, [carrito, tasaNumero, tasaValida])

  const resultados = useMemo(() => {
    const texto = normalizar(busqueda)
    if (!texto) return []
    const enCarrito = new Set(carrito.filter((i) => POR_UNIDAD.includes(i.tipo)).map((i) => i.clave))
    return articulos
      .filter((a) => !enCarrito.has(a.clave))
      .filter((a) => normalizar(`${a.nombre} ${a.serial} ${ETIQUETA_TIPO[a.tipo]}`).includes(texto))
      .slice(0, 8)
  }, [busqueda, articulos, carrito])

  const agregar = (articulo) => {
    if (articulo.precio <= 0) {
      toast.error('Este artículo no tiene precio. Pida al administrador que lo defina.')
      return
    }
    setError('')
    setUltima(null)
    setCarrito((actual) => {
      const existente = actual.find((i) => i.clave === articulo.clave)
      if (!existente) return [...actual, { ...articulo, cantidad: 1 }]
      if (existente.cantidad >= articulo.stock) {
        toast.error('No hay más stock disponible de este artículo.')
        return actual
      }
      return actual.map((i) => (i.clave === articulo.clave ? { ...i, cantidad: i.cantidad + 1 } : i))
    })
    setBusqueda('')
  }

  const cambiarCantidad = (clave, delta) => {
    setCarrito((actual) =>
      actual.map((i) => {
        if (i.clave !== clave) return i
        const nueva = i.cantidad + delta
        if (nueva < 1) return i
        if (nueva > i.stock) {
          toast.error('No hay más stock disponible de este artículo.')
          return i
        }
        return { ...i, cantidad: nueva }
      }),
    )
  }

  const quitar = (clave) => setCarrito((actual) => actual.filter((i) => i.clave !== clave))

  const pagoInicialNumero = Number(pagoInicial || 0)
  const pagoInicialValido =
    Number.isFinite(pagoInicialNumero) && pagoInicialNumero >= 0 && pagoInicialNumero <= totales.total

  const motivoBloqueo = !cliente
    ? 'Seleccione un cliente.'
    : !tipoPago
      ? 'Seleccione un tipo de pago.'
      : !tasaValida
        ? 'Ingrese una tasa de cambio mayor a 0.'
        : carrito.length === 0
          ? 'Agregue al menos un artículo.'
          : !pagoInicialValido
            ? 'El pago inicial debe ser mayor o igual a 0 y no exceder el total.'
            : ''

  const generarVenta = async () => {
    if (motivoBloqueo) {
      setError(motivoBloqueo)
      return
    }
    setEnviando(true)
    setError('')
    try {
      const factura = await crearVenta({
        id_cliente: Number(cliente),
        id_tipo_pago: Number(tipoPago),
        tasa_cambio: tasaNumero,
        pago_inicial: pagoInicialNumero,
        items: carrito,
      })

      setUltima(factura)
      toast.exito(`Factura ${factura.num_factura} registrada.`)
      setCarrito([])
      setCliente('')
      setTipoPago('')
      setPagoInicial('0')
      setBusqueda('')
      setVersion((v) => v + 1) // refresca stock y unidades disponibles
    } catch (err) {
      const mensaje = mensajeError(err, 'No se pudo completar la venta.')
      setError(mensaje)
      toast.error(mensaje)
    } finally {
      setEnviando(false)
    }
  }

  const cerrarError = useCallback(() => setError(''), [])

  if (cargandoDatos && articulos.length === 0 && !error) {
    return (
      <div className="cargando">
        <span className="spinner" aria-hidden="true" />
        Cargando datos de la venta…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Nueva venta</h1>
          <p>Elija cliente y pago, agregue artículos y genere la factura.</p>
        </div>
      </div>

      {ultima && (
        <div className="alerta alerta--info" role="status">
          <span>
            Factura <strong>{ultima.num_factura}</strong> registrada por {formatoMoneda(ultima.total_cs)} (
            {formatoDolar(ultima.total_d)}).
          </span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={() => setUltima(null)}>
            Cerrar
          </button>
        </div>
      )}

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={cerrarError}>
            Cerrar
          </button>
        </div>
      )}

      <div className="venta">
        <div className="venta__principal">
          <fieldset className="tarjeta venta__bloque" disabled={enviando}>
            <legend className="venta__titulo">1. Datos de la factura</legend>
            <div className="grid grid--3">
              <div className="campo">
                <label htmlFor="venta-cliente" className="campo__etiqueta">
                  Cliente <span className="campo__requerido">*</span>
                </label>
                <select
                  id="venta-cliente"
                  className="input"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                >
                  <option value="">Seleccionar cliente…</option>
                  {clientes.map((c) => (
                    <option key={c.cliente_id} value={c.cliente_id}>
                      {c.nombres} {c.apellidos ?? ''} {c.empresa ? `(${c.empresa})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="venta-pago" className="campo__etiqueta">
                  Tipo de pago <span className="campo__requerido">*</span>
                </label>
                <select
                  id="venta-pago"
                  className="input"
                  value={tipoPago}
                  onChange={(e) => setTipoPago(e.target.value)}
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
                <label htmlFor="venta-tasa" className="campo__etiqueta">
                  Tasa de cambio (C$ por US$)
                </label>
                <input
                  id="venta-tasa"
                  type="number"
                  inputMode="decimal"
                  className={tasaValida ? 'input' : 'input input--error'}
                  min="0.01"
                  step="0.01"
                  value={tasa}
                  onChange={(e) => setTasa(e.target.value)}
                />
                {!tasaValida && <p className="campo__error">Debe ser mayor a 0.</p>}
              </div>

              <div className="campo">
                <label htmlFor="venta-pago-inicial" className="campo__etiqueta">
                  Pago inicial (C$)
                </label>
                <input
                  id="venta-pago-inicial"
                  type="number"
                  inputMode="decimal"
                  className={
                    pagoInicialValido ? 'input' : 'input input--error'
                  }
                  min="0"
                  step="0.01"
                  value={pagoInicial}
                  onChange={(e) => setPagoInicial(e.target.value)}
                  placeholder="0.00"
                />
                {!pagoInicialValido && pagoInicial.trim() !== '' && (
                  <p className="campo__error">
                    No puede exceder el total ({formatoMoneda(totales.total)}).
                  </p>
                )}
                <small className="campo__ayuda">
                  Saldo pendiente: {formatoMoneda(totales.total - pagoInicialNumero)}
                </small>
              </div>
            </div>
          </fieldset>

          <div className="tarjeta venta__bloque">
            <h2 className="venta__titulo">2. Agregar artículos</h2>
            <div className="campo">
              <label htmlFor="venta-buscar" className="campo__etiqueta">
                Buscar por nombre o serial
              </label>
              <input
                id="venta-buscar"
                type="search"
                className="input"
                placeholder="Ej. Optiplex 7050, cable HDMI, serial…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                autoComplete="off"
              />
            </div>

            {busqueda.trim() && resultados.length === 0 && (
              <p className="campo__ayuda venta__sin-resultados">Ningún artículo disponible coincide.</p>
            )}

            {resultados.length > 0 && (
              <ul className="venta-resultados">
                {resultados.map((a) => (
                  <li key={a.clave}>
                    <button type="button" className="venta-resultado" onClick={() => agregar(a)}>
                      <span className="venta-resultado__imagen">
                        <MiniaturaImagen src={a.imagen} nombre={a.nombre} tamano="sm" />
                        <span className="venta-resultado__info">
                          <strong>{a.nombre}</strong>
                          <small>
                            {[a.serial && `Serial: ${a.serial}`, a.detalle].filter(Boolean).join(' · ') ||
                              'Sin serial'}
                          </small>
                        </span>
                      </span>
                      <span className="venta-resultado__meta">
                        <span className="badge badge--azul">{ETIQUETA_TIPO[a.tipo]}</span>
                        <span className="venta-resultado__precio">
                          {a.precio > 0 ? (
                            <>
                              {formatoMoneda(a.precio)} <br />
                              <span style={{ fontSize: '0.75rem', color: 'var(--gris-600)' }}>
                                {formatoDolar(obtenerPrecioEquivalenteDolar(a.precio))}
                              </span>
                            </>
                          ) : 'Sin precio'}
                        </span>
                        {!POR_UNIDAD.includes(a.tipo) && <small>Stock: {a.stock}</small>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="venta__bloque">
            <h2 className="venta__titulo">3. Carrito ({carrito.length})</h2>
            {carrito.length === 0 ? (
              <div className="tarjeta estado-vacio">
                <p>Aún no hay artículos. Use el buscador para agregarlos.</p>
              </div>
            ) : (
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Artículo</th>
                      <th scope="col" className="num">Cantidad</th>
                      <th scope="col" className="num">Precio unit.</th>
                      <th scope="col" className="num">Total</th>
                      <th scope="col">
                        <span className="sr-only">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {carrito.map((i) => (
                      <tr key={i.clave}>
                        <td className="td-principal" data-label="Artículo">
                          <strong>{i.nombre}</strong>
                          <br />
                          <small className="consulta-detalle">
                            {ETIQUETA_TIPO[i.tipo]}
                            {i.serial ? ` · Serial: ${i.serial}` : ''}
                          </small>
                        </td>
                        <td className="num" data-label="Cantidad">
                          {POR_UNIDAD.includes(i.tipo) ? (
                            '1'
                          ) : (
                            <div className="venta-cantidad">
                              <button
                                type="button"
                                className="btn btn--secundario btn--sm"
                                onClick={() => cambiarCantidad(i.clave, -1)}
                                disabled={i.cantidad <= 1 || enviando}
                                aria-label={`Quitar una unidad de ${i.nombre}`}
                              >
                                −
                              </button>
                              <span aria-live="polite">{i.cantidad}</span>
                              <button
                                type="button"
                                className="btn btn--secundario btn--sm"
                                onClick={() => cambiarCantidad(i.clave, 1)}
                                disabled={i.cantidad >= i.stock || enviando}
                                aria-label={`Agregar una unidad de ${i.nombre}`}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="num" data-label="Precio unit.">
                          <div className="precio-dual">
                            {formatoMoneda(i.precio)} <br />
                            <span className="precio-dolar">{formatoDolar(obtenerPrecioEquivalenteDolar(i.precio))}</span>
                          </div>
                        </td>
                        <td className="num" data-label="Total">{formatoMoneda(i.precio * i.cantidad)}</td>
                        <td className="td-acciones">
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => quitar(i.clave)}
                            disabled={enviando}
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
          </div>
        </div>

        <aside className="tarjeta venta__resumen" aria-label="Resumen de la venta">
          <h2 className="venta__titulo">Resumen</h2>
          <dl className="venta-totales">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatoMoneda(totales.subtotal)}</dd>
            </div>
            <div>
              <dt>IVA (15 %)</dt>
              <dd>{formatoMoneda(totales.iva)}</dd>
            </div>
            <div className="venta-totales__total">
              <dt>Total</dt>
              <dd>{formatoMoneda(totales.total)}</dd>
            </div>
            <div>
              <dt>Pago inicial</dt>
              <dd>{formatoMoneda(pagoInicialNumero)}</dd>
            </div>
            <div>
              <dt>Saldo pendiente</dt>
              <dd>{formatoMoneda(totales.total - pagoInicialNumero)}</dd>
            </div>
            <div>
              <dt>Total en US$</dt>
              <dd>{formatoDolar(totales.totalUsd)}</dd>
            </div>
          </dl>

          {motivoBloqueo && <p className="campo__ayuda">{motivoBloqueo}</p>}

          <button
            type="button"
            className="btn btn--primario btn--bloque"
            onClick={generarVenta}
            disabled={enviando || Boolean(motivoBloqueo)}
          >
            {enviando ? 'Procesando venta…' : 'Generar factura'}
          </button>
        </aside>
      </div>
    </section>
  )
}