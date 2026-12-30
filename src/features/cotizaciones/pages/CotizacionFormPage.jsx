import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import {
  formatoDolar,
  formatoMoneda,
  normalizar,
  obtenerTasaCambio,
} from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { listarClientes } from '../../vendedor/services/ventasService'
import {
  guardarCotizacion,
  listarArticulosCotizacion,
  obtenerCotizacion,
} from '../services/cotizacionesService'
import {
  calcularTotales,
  equivalenteDolar,
  puedeManipular,
  TIPOS_ARTICULO,
} from '../utils/cotizacion'
import '../cotizaciones.css'

const POR_UNIDAD = ['equipo', 'monitor', 'mouse']

export default function CotizacionFormPage() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const { perfil, esAdmin, session } = useSesion()

  const [clientes, setClientes] = useState([])
  const [articulos, setArticulos] = useState([])
  const [cotizacion, setCotizacion] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const [cliente, setCliente] = useState('')
  const [clienteEmail, setClienteEmail] = useState('')
  const [envio, setEnvio] = useState('0')
  const [descuento, setDescuento] = useState('0')
  const [tasa, setTasa] = useState(String(obtenerTasaCambio()))
  const [busqueda, setBusqueda] = useState('')
  const [carrito, setCarrito] = useState([])

  useEffect(() => {
    let activo = true

    const cargar = async () => {
      const tareas = [listarClientes(), listarArticulosCotizacion()]
      if (editando) tareas.push(obtenerCotizacion(id))
      const [cs, ar, cot] = await Promise.all(tareas)
      if (!activo) return
      setClientes(cs)
      setArticulos(ar)

      if (cot) {
        if (!puedeManipular(cot, perfil, esAdmin)) {
          throw new Error('Esta cotización ya venció o no tiene permiso para editarla.')
        }
        setCotizacion(cot)
        setCliente(String(cot.id_cliente))
        setClienteEmail(cot.cliente_email ?? '')
        setEnvio(String(cot.envio_cs ?? 0))
        setDescuento(String(cot.descuento_cs ?? 0))
        setTasa(String(cot.tasa_cambio))
        setCarrito(
          (cot.det_cotizacion ?? []).map((d) => ({
            clave: `${d.tipo}-${d.id_origen}`,
            tipo: d.tipo,
            id: d.id_origen,
            nombre: d.descripcion,
            descripcion: d.descripcion,
            serial: d.serial ?? '',
            detalle: '',
            imagen: '',
            stock: null,
            cantidad: d.cantidad,
            precio_unitario_cs: Number(d.precio_unitario_cs),
          })),
        )
      }
    }

    const timer = setTimeout(() => {
      setCargando(true)
      setError('')
      cargar()
        .catch((err) => activo && setError(mensajeError(err, 'No se pudieron cargar los datos de la cotización.')))
        .finally(() => activo && setCargando(false))
    }, 0)

    return () => {
      activo = false
      clearTimeout(timer)
    }
  }, [id, editando, perfil, esAdmin])

  const tasaNumero = Number(tasa) || 0
  const envioNumero = Number(envio || 0)
  const descuentoNumero = Number(descuento || 0)
  const totales = useMemo(
    () => calcularTotales(carrito, envioNumero, descuentoNumero),
    [carrito, envioNumero, descuentoNumero],
  )

  const resultados = useMemo(() => {
    const texto = normalizar(busqueda)
    if (!texto) return []
    const enCarrito = new Set(carrito.map((i) => i.clave))
    return articulos
      .filter((a) => !enCarrito.has(a.clave))
      .filter((a) => normalizar(`${a.nombre} ${a.serial} ${TIPOS_ARTICULO[a.tipo]}`).includes(texto))
      .slice(0, 8)
  }, [busqueda, articulos, carrito])

  const agregar = (articulo) => {
    setError('')
    setCarrito((actual) => {
      const existente = actual.find((i) => i.clave === articulo.clave)
      if (!existente) {
        return [
          ...actual,
          {
            clave: articulo.clave,
            tipo: articulo.tipo,
            id: articulo.id,
            nombre: articulo.nombre,
            descripcion: articulo.nombre,
            serial: articulo.serial ?? '',
            detalle: articulo.detalle ?? '',
            imagen: articulo.imagen ?? '',
            stock: articulo.stock,
            cantidad: 1,
            precio_unitario_cs: Number(articulo.precio) || 0,
          },
        ]
      }
      if (POR_UNIDAD.includes(articulo.tipo)) return actual
      return actual.map((i) =>
        i.clave === articulo.clave ? { ...i, cantidad: i.cantidad + 1 } : i,
      )
    })
    setBusqueda('')
  }

  const cambiarItem = (clave, campo, valor) => {
    setCarrito((actual) =>
      actual.map((i) => {
        if (i.clave !== clave) return i
        if (campo === 'cantidad') {
          const n = Number(valor)
          return { ...i, cantidad: Number.isFinite(n) && n >= 1 ? Math.floor(n) : i.cantidad }
        }
        if (campo === 'precio_unitario_cs') {
          const n = Number(valor)
          return { ...i, precio_unitario_cs: Number.isFinite(n) && n >= 0 ? n : 0 }
        }
        return { ...i, [campo]: valor }
      }),
    )
  }

  const quitar = (clave) => setCarrito((actual) => actual.filter((i) => i.clave !== clave))

  const motivoBloqueo = !cliente
    ? 'Seleccione un cliente.'
    : carrito.length === 0
      ? 'Agregue al menos un artículo.'
      : carrito.some((i) => !i.descripcion.trim() || i.cantidad < 1 || i.precio_unitario_cs < 0)
        ? 'Revise la descripción, cantidad y precio de cada artículo.'
        : !Number.isFinite(envioNumero) || envioNumero < 0
          ? 'El envío debe ser un monto mayor o igual a 0.'
          : !Number.isFinite(descuentoNumero) || descuentoNumero < 0 ||
              descuentoNumero > totales.subtotal + totales.iva + totales.envio
            ? 'El descuento no puede ser negativo ni superar el subtotal más IVA y envío.'
            : tasaNumero <= 0
              ? 'La tasa de cambio debe ser mayor a 0.'
              : ''

  const guardar = async () => {
    if (motivoBloqueo) {
      setError(motivoBloqueo)
      return
    }
    setGuardando(true)
    setError('')
    try {
      await guardarCotizacion({
        ...(editando ? { id_cotizacion: Number(id) } : {}),
        id_cliente: Number(cliente),
        cliente_email: clienteEmail.trim() || null,
        vendedor_correo: session?.user?.email ?? null,
        tasa_cambio: tasaNumero,
        envio_cs: envioNumero,
        descuento_cs: descuentoNumero,
        items: carrito.map((i) => ({
          tipo: i.tipo,
          id_origen: i.id,
          descripcion: i.descripcion.trim(),
          serial: i.serial || null,
          cantidad: i.cantidad,
          precio_unitario_cs: i.precio_unitario_cs,
        })),
      })
      toast.exito(
        editando
          ? `Cotización ${cotizacion?.num_cotizacion ?? ''} actualizada.`
          : 'Cotización registrada.',
      )
      navigate('/admin/cotizaciones')
    } catch (err) {
      const mensaje = mensajeError(err, 'No se pudo guardar la cotización.')
      setError(mensaje)
      toast.error(mensaje)
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return (
      <div className="cargando">
        <span className="spinner" aria-hidden="true" />
        Cargando cotización…
      </div>
    )
  }

  return (
    <section className="modulo cotizaciones">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Ventas</p>
          <h1 className="modulo__titulo">
            {editando ? `Editar ${cotizacion?.num_cotizacion ?? 'cotización'}` : 'Nueva cotización'}
          </h1>
          <p className="modulo__descripcion">
            Los precios y la descripción se congelan al guardar. No se descuenta inventario ni se genera factura.
          </p>
        </div>
        <Link to="/admin/cotizaciones" className="btn btn--secundario">
          Volver al listado
        </Link>
      </header>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={() => setError('')}>
            Cerrar
          </button>
        </div>
      )}

      <div className="cotizacion-form">
        <div className="cotizacion-form__principal">
          <fieldset className="tarjeta cotizacion-form__bloque" disabled={guardando}>
            <legend className="cotizacion-form__titulo">1. Datos de la cotización</legend>
            <div className="grid grid--2">
              <div className="campo">
                <label htmlFor="cot-cliente" className="campo__etiqueta">
                  Cliente <span className="campo__requerido">*</span>
                </label>
                <select
                  id="cot-cliente"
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
                <label htmlFor="cot-email" className="campo__etiqueta">Email del cliente</label>
                <input
                  id="cot-email"
                  type="email"
                  className="input"
                  placeholder="correo@empresa.com"
                  value={clienteEmail}
                  onChange={(e) => setClienteEmail(e.target.value)}
                />
              </div>

              <div className="campo">
                <label htmlFor="cot-envio" className="campo__etiqueta">Envío (C$)</label>
                <input
                  id="cot-envio"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={envio}
                  onChange={(e) => setEnvio(e.target.value)}
                />
                <small className="campo__ayuda">
                  Equivalente: {formatoDolar(equivalenteDolar(envioNumero, tasaNumero))}
                </small>
              </div>

              <div className="campo">
                <label htmlFor="cot-descuento" className="campo__etiqueta">Descuento (C$)</label>
                <input
                  id="cot-descuento"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={descuento}
                  onChange={(e) => setDescuento(e.target.value)}
                />
                <small className="campo__ayuda">
                  Equivalente: {formatoDolar(equivalenteDolar(descuentoNumero, tasaNumero))}
                </small>
              </div>

              <div className="campo">
                <label htmlFor="cot-tasa" className="campo__etiqueta">
                  Tasa de cambio (C$ por US$)
                </label>
                <input
                  id="cot-tasa"
                  type="number"
                  min="0.01"
                  step="0.01"
                  className="input"
                  value={tasa}
                  onChange={(e) => setTasa(e.target.value)}
                  readOnly={editando}
                />
                <small className="campo__ayuda">
                  {editando
                    ? 'Tasa congelada de la cotización original.'
                    : 'Se toma de la configuración vigente y se congela al guardar.'}
                </small>
              </div>
            </div>
          </fieldset>

          <div className="tarjeta cotizacion-form__bloque">
            <h2 className="cotizacion-form__titulo">2. Agregar artículos</h2>
            <div className="campo">
              <label htmlFor="cot-buscar" className="campo__etiqueta">
                Buscar por nombre o serial
              </label>
              <input
                id="cot-buscar"
                type="search"
                className="input"
                placeholder="Ej. Optiplex 9020, monitor, serial…"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                autoComplete="off"
              />
            </div>

            {busqueda.trim() && resultados.length === 0 && (
              <p className="campo__ayuda">Ningún artículo disponible coincide.</p>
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
                            {[a.serial && `Serial: ${a.serial}`, a.detalle].filter(Boolean).join(' · ') || 'Sin serial'}
                          </small>
                        </span>
                      </span>
                      <span className="venta-resultado__meta">
                        <span className="badge badge--azul">{TIPOS_ARTICULO[a.tipo]}</span>
                        <span className="venta-resultado__precio">{formatoMoneda(a.precio)}</span>
                        {!POR_UNIDAD.includes(a.tipo) && <small>Stock: {a.stock}</small>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="cotizacion-form__bloque">
            <h2 className="cotizacion-form__titulo">3. Artículos de la cotización ({carrito.length})</h2>
            {carrito.length === 0 ? (
              <div className="tarjeta estado-vacio">
                <p>Aún no hay artículos. Use el buscador para agregarlos.</p>
              </div>
            ) : (
              <div className="tabla-contenedor">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Descripción</th>
                      <th scope="col" className="num">Cant.</th>
                      <th scope="col" className="num">Precio unit. C$</th>
                      <th scope="col" className="num">Total C$</th>
                      <th scope="col"><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {carrito.map((i) => (
                      <tr key={i.clave}>
                        <td className="td-principal" data-label="Descripción">
                          <textarea
                            className="input cotizacion-form__descripcion"
                            rows="2"
                            aria-label={`Descripción de ${i.nombre}`}
                            value={i.descripcion}
                            onChange={(e) => cambiarItem(i.clave, 'descripcion', e.target.value)}
                            disabled={guardando}
                          />
                          <small className="consulta-detalle">
                            {TIPOS_ARTICULO[i.tipo]}
                            {i.serial ? ` · Serial: ${i.serial}` : ''}
                            {i.stock !== null ? ` · Stock actual: ${i.stock}` : ''}
                          </small>
                        </td>
                        <td data-label="Cant." className="num">
                          {POR_UNIDAD.includes(i.tipo) ? (
                            '1'
                          ) : (
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className="input cotizacion-form__numero"
                              aria-label={`Cantidad de ${i.nombre}`}
                              value={i.cantidad}
                              onChange={(e) => cambiarItem(i.clave, 'cantidad', e.target.value)}
                              disabled={guardando}
                            />
                          )}
                        </td>
                        <td data-label="Precio unit. C$" className="num">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="input cotizacion-form__numero"
                            aria-label={`Precio unitario de ${i.nombre}`}
                            value={i.precio_unitario_cs}
                            onChange={(e) => cambiarItem(i.clave, 'precio_unitario_cs', e.target.value)}
                            disabled={guardando}
                          />
                          <small className="consulta-detalle">
                            {formatoDolar(equivalenteDolar(i.precio_unitario_cs, tasaNumero))}
                          </small>
                        </td>
                        <td data-label="Total C$" className="num">
                          <strong>{formatoMoneda(i.precio_unitario_cs * i.cantidad)}</strong>
                          <br />
                          <small className="consulta-detalle">
                            {formatoDolar(equivalenteDolar(i.precio_unitario_cs * i.cantidad, tasaNumero))}
                          </small>
                        </td>
                        <td className="td-acciones">
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => quitar(i.clave)}
                            disabled={guardando}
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

        <aside className="tarjeta cotizacion-form__resumen" aria-label="Resumen de la cotización">
          <h2 className="cotizacion-form__titulo">Resumen</h2>
          <dl className="cotizacion-detalle__totales">
            <div><dt>Subtotal</dt><dd>{formatoMoneda(totales.subtotal)} <small>({formatoDolar(equivalenteDolar(totales.subtotal, tasaNumero))})</small></dd></div>
            <div><dt>Envío</dt><dd>{formatoMoneda(totales.envio)} <small>({formatoDolar(equivalenteDolar(totales.envio, tasaNumero))})</small></dd></div>
            <div><dt>Descuento</dt><dd>- {formatoMoneda(totales.descuento)} <small>({formatoDolar(equivalenteDolar(totales.descuento, tasaNumero))})</small></dd></div>
            <div><dt>IVA (15 %)</dt><dd>{formatoMoneda(totales.iva)} <small>({formatoDolar(equivalenteDolar(totales.iva, tasaNumero))})</small></dd></div>
            <div className="cotizacion-detalle__total">
              <dt>TOTAL</dt>
              <dd>{formatoMoneda(totales.total)} <small>({formatoDolar(equivalenteDolar(totales.total, tasaNumero))})</small></dd>
            </div>
            <div><dt>T/C</dt><dd>C$ {tasaNumero.toFixed(2)}</dd></div>
          </dl>

          {motivoBloqueo && <p className="campo__ayuda">{motivoBloqueo}</p>}

          <button
            type="button"
            className="btn btn--primario btn--bloque"
            onClick={guardar}
            disabled={guardando || Boolean(motivoBloqueo)}
          >
            {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar cotización'}
          </button>
        </aside>
      </div>
    </section>
  )
}
