import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { supabase } from '../../../config/supabaseClient'
import { formatoMoneda, formatoDolar, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import BuscadorSerie from '../../busqueda/components/BuscadorSerie'
import '../admin.css'

export default function AdminInventarioPage() {
  const toast = useToast()
  useSesion()
  const [sucursales, setSucursales] = useState([])
  const [productos, setProductos] = useState([])
  const [componentes, setComponentes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')
  const [vista, setVista] = useState('todos')

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const { data: sucursalesData, error: errorSucursales } = await supabase
        .from('sucursal')
        .select('id_sucursal, nombre_sucursal')
        .eq('estado', true)
        .order('nombre_sucursal')

      if (errorSucursales) throw errorSucursales
      setSucursales(sucursalesData ?? [])
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar las sucursales.'))
    }

    try {
      let consultaProductos = supabase
        .from('producto')
        .select(`
          id_producto, codigo_serial, nombre_prod, precio_venta, stock, estado, id_sucursal,
          marcas(nombre),
          sucursal(nombre_sucursal)
        `)
        .order('nombre_prod')

      if (sucursalSeleccionada) {
        consultaProductos = consultaProductos.eq('id_sucursal', sucursalSeleccionada)
      }

      const { data: productosData, error: errorProductos } = await consultaProductos
      if (errorProductos) throw errorProductos
      setProductos(productosData ?? [])

      let consultaComponentes = supabase
        .from('componentes')
        .select(`
          id_componente, nombre_componente, precio_venta, stock, estado, id_sucursal,
          marcas(nombre),
          sucursal(nombre_sucursal)
        `)
        .is('id_prod_pre', null)
        .eq('estado', true)
        .order('nombre_componente')

      if (sucursalSeleccionada) {
        consultaComponentes = consultaComponentes.eq('id_sucursal', sucursalSeleccionada)
      }

      const { data: componentesData, error: errorComponentes } = await consultaComponentes
      if (errorComponentes) throw errorComponentes
      setComponentes(componentesData ?? [])
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron cargar los datos de inventario.')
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

  const stockBajoProductos = productos.filter((p) => p.estado && p.stock <= 3)
  const stockBajoComponentes = componentes.filter((c) => c.estado && c.stock <= 3)

  if (cargando) {
    return (
      <section className="modulo">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando inventario…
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
          <p className="modulo__grupo">Inventario</p>
          <h1 className="modulo__titulo">Inventario por sucursal</h1>
          <p className="modulo__descripcion">
            Existencias de productos y componentes, con filtro por sucursal.
          </p>
        </div>
      </header>

      <BuscadorSerie etiqueta="Buscar equipo por número de serie en el inventario" />

      <div className="filtros-inventario" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1rem' }}>
        <label className="visualmente-oculto" htmlFor="filtro-sucursal-inv">Filtrar por sucursal</label>
        <select
          id="filtro-sucursal-inv"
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

        <div className="vista-inventario" role="group" aria-label="Vista del inventario">
          <button
            type="button"
            className={`btn btn--sm vista__btn ${vista === 'todos' ? 'vista__btn--seleccionado' : ''}`}
            onClick={() => setVista('todos')}
          >
            Todos
          </button>
          <button
            type="button"
            className={`btn btn--sm vista__btn ${vista === 'productos' ? 'vista__btn--seleccionado' : ''}`}
            onClick={() => setVista('productos')}
          >
            Productos
          </button>
          <button
            type="button"
            className={`btn btn--sm vista__btn ${vista === 'componentes' ? 'vista__btn--seleccionado' : ''}`}
            onClick={() => setVista('componentes')}
          >
            Componentes
          </button>
        </div>

        <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
          Actualizar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="stat">
          <span className="stat__icono" aria-hidden="true">📦</span>
          <div>
            <p className="stat__titulo">Productos</p>
            <p className="stat__valor">{productos.length}</p>
          </div>
        </div>
        <div className="stat">
          <span className="stat__icono" aria-hidden="true">🔧</span>
          <div>
            <p className="stat__titulo">Componentes</p>
            <p className="stat__valor">{componentes.length}</p>
          </div>
        </div>
        <div className="stat">
          <span className="stat__icono" aria-hidden="true">⚠️</span>
          <div>
            <p className="stat__titulo">Stock bajo</p>
            <p className="stat__valor" style={{ color: 'var(--error)' }}>
              {stockBajoProductos.length + stockBajoComponentes.length}
            </p>
          </div>
        </div>
      </div>

      {(
        (vista !== 'componentes' && stockBajoProductos.length > 0) ||
        (vista !== 'productos' && stockBajoComponentes.length > 0)
      ) && (
        <div className="alerta alerta--aviso" role="alert" style={{ marginBottom: '1.5rem' }}>
          <span>
            ⚠️ Hay <strong>{stockBajoProductos.length + stockBajoComponentes.length}</strong>
            registro(s) con stock bajo (3 o menos unidades).
          </span>
        </div>
      )}

      {vista !== 'componentes' && (
        <div className="tabla__contenedor" style={{ marginBottom: '1.5rem' }}>
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Marca</th>
                <th scope="col" className="num">Precio venta</th>
                <th scope="col" className="num">Stock</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {productos.length > 0 ? (
                productos.map((p) => (
                  <tr
                    key={p.id_producto}
                    style={{
                      borderLeft: p.stock <= 3 ? '4px solid var(--error)' : 'none',
                    }}
                  >
                    <td data-label="Producto" className="td-principal">
                      <strong>{p.nombre_prod}</strong>
                      <br />
                      <small>{p.codigo_serial || 'Sin serial'}</small>
                    </td>
                    <td data-label="Marca">{p.marcas?.nombre || '—'}</td>
                    <td data-label="Precio venta" className="num">
                      <div className="precio-dual">
                        {formatoMoneda(p.precio_venta)} <br />
                        <span className="precio-dolar">{formatoDolar(obtenerPrecioEquivalenteDolar(p.precio_venta))}</span>
                      </div>
                    </td>
                    <td data-label="Stock" className="num">
                      <span
                        style={{
                          fontWeight: '600',
                          color: p.stock <= 3 ? 'var(--error)' : 'var(--gris-900)',
                        }}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td data-label="Sucursal">{p.sucursal?.nombre_sucursal || '—'}</td>
                    <td data-label="Estado">
                      <span
                        className={`badge ${p.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {p.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--gris-500)' }}>
                    No hay productos registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {vista !== 'productos' && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Componente</th>
                <th scope="col">Marca</th>
                <th scope="col" className="num">Precio venta</th>
                <th scope="col" className="num">Stock</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {componentes.length > 0 ? (
                componentes.map((c) => (
                  <tr
                    key={c.id_componente}
                    style={{
                      borderLeft: c.stock <= 3 ? '4px solid var(--error)' : 'none',
                    }}
                  >
                    <td data-label="Componente" className="td-principal">
                      <strong>{c.nombre_componente}</strong>
                      <br />
                      <small>{c.codigo_serial || 'Sin serial'}</small>
                    </td>
                    <td data-label="Marca">{c.marcas?.nombre || '—'}</td>
                    <td data-label="Precio venta" className="num">
                      <div className="precio-dual">
                        {formatoMoneda(c.precio_venta)} <br />
                        <span className="precio-dolar">{formatoDolar(obtenerPrecioEquivalenteDolar(c.precio_venta))}</span>
                      </div>
                    </td>
                    <td data-label="Stock" className="num">
                      <span
                        style={{
                          fontWeight: '600',
                          color: c.stock <= 3 ? 'var(--error)' : 'var(--gris-900)',
                        }}
                      >
                        {c.stock}
                      </span>
                    </td>
                    <td data-label="Sucursal">{c.sucursal?.nombre_sucursal || '—'}</td>
                    <td data-label="Estado">
                      <span
                        className={`badge ${c.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {c.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--gris-500)' }}>
                    No hay componentes registrados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}