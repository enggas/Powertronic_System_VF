import { useEffect, useState } from 'react'
import { supabase } from '../../../config/supabaseClient'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda, normalizar } from '../../productos/utils/formato'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { useSesion } from '../../auth/hooks/useSession'
import BuscadorSerie from '../../busqueda/components/BuscadorSerie'
import '../consultas.css'

export default function ProductosVendedorPage() {
  const { perfil } = useSesion()
  const [productos, setProductos] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [texto, setTexto] = useState('')

  useEffect(() => {
    let activo = true
    listarProductosActivos()
      .then((d) => activo && setProductos(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los productos.')))
    return () => {
      activo = false
    }
  }, [version])

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  const busqueda = normalizar(texto)
  const lista = productos ?? []
  const visibles = lista.filter((p) =>
    normalizar([p.nombre_prod, p.codigo_serial, p.marcas?.nombre].join(' ')).includes(busqueda)
  )

  const tipoProducto = (p) => {
    if (p.prearmado) return 'Equipo prearmado'
    if (p.monitores?.length) return 'Monitor'
    if (p.mouse?.length) return 'Mouse'
    return 'Producto general'
  }

  if (!perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando sesión…
      </div>
    )
  }

  if (!productos && !error) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando productos…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Productos disponibles</h1>
          <p>Consulta de inventario de productos activos.</p>
        </div>
        <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
          Actualizar
        </button>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="consulta-filtros">
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre, serial o marca…"
          aria-label="Buscar productos"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </div>

      <BuscadorSerie etiqueta="Buscar equipo por número de serie" />

      {productos && visibles.length === 0 && (
        <div className="tarjeta estado-vacio">
          <p>
            {productos.length === 0
              ? 'No hay productos registrados en el sistema.'
              : 'Ningún producto coincide con la búsqueda.'}
          </p>
        </div>
      )}

      {visibles.length > 0 && (
        <>
          <p className="consulta-conteo">
            Mostrando {visibles.length} de {lista.length}
          </p>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Imagen</th>
                  <th scope="col">Producto</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Categoría</th>
                  <th scope="col" className="num">Precio venta</th>
                  <th scope="col" className="num">Stock</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.id_producto}>
                    <td data-label="Imagen">
                      <MiniaturaImagen src={p.imagen} nombre={p.nombre_prod} tamano="md" />
                    </td>
                    <td className="td-principal" data-label="Producto">
                      <strong>{p.nombre_prod}</strong>
                      <br />
                      <small className="consulta-detalle">
                        {p.codigo_serial ? `Serial: ${p.codigo_serial}` : 'Sin serial'}
                        {p.marcas?.nombre ? ` · ${p.marcas.nombre}` : ''}
                      </small>
                    </td>
                    <td data-label="Tipo">{tipoProducto(p)}</td>
                    <td data-label="Categoría">{p.categoria_producto?.nombre ?? '—'}</td>
                    <td data-label="Precio venta" className="num">
                      {formatoMoneda(p.precio_venta)}
                    </td>
                    <td data-label="Stock" className="num">{p.stock}</td>
                    <td data-label="Estado">
                      <span
                        className={`badge ${p.estado ? 'badge--exito' : 'badge--error'}`}
                      >
                        {p.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

async function listarProductosActivos() {
  const { data, error } = await supabase
    .from('producto')
    .select(`
      id_producto,
      nombre_prod,
      codigo_serial,
      precio_venta,
      stock,
      estado,
      prearmado,
      imagen,
      categoria_producto(nombre),
      marcas(nombre),
      monitores(id_monitor),
      mouse(id)
    `)
    .eq('estado', true)
    .order('nombre_prod')

  if (error) throw error
  return data ?? []
}
