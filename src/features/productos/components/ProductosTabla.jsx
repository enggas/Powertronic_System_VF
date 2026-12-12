import { useState } from 'react'
import { Link } from 'react-router-dom'
import { STOCK_BAJO, TIPOS_PRODUCTO } from '../utils/constantes'
import { detectarTipo } from '../utils/mapeos'
import { formatoMoneda } from '../utils/formato'

const CLASE_TIPO = {
  general: 'badge',
  monitor: 'badge badge--azul',
  prearmado: 'badge badge--oscuro',
}

function Miniatura({ src, nombre }) {
  const [fallo, setFallo] = useState(false)
  if (!src || fallo) {
    return (
      <span className="miniatura" aria-hidden="true">
        {nombre?.charAt(0)?.toUpperCase() ?? '?'}
      </span>
    )
  }
  return <img src={src} alt="" className="miniatura" loading="lazy" onError={() => setFallo(true)} />
}

function claseStock(stock) {
  if (stock <= 0) return 'stock stock--agotado'
  if (stock <= STOCK_BAJO) return 'stock stock--bajo'
  return 'stock'
}

export default function ProductosTabla({
  productos,
  esAdmin,
  cargandoId,
  onVer,
  onEditar,
  onCambiarEstado,
  onEliminar,
}) {
  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Tipo</th>
            <th>Categoría</th>
            <th>Sucursal</th>
            <th className="num">Precio venta</th>
            <th className="num">Stock</th>
            <th>Estado</th>
            <th>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {productos.map((p) => {
            const tipo = detectarTipo(p)
            const ocupado = cargandoId === p.id_producto
            return (
              <tr key={p.id_producto} className={p.estado ? '' : 'fila--inactiva'}>
                <td className="td-principal" data-label="Producto">
                  <div className="celda-producto">
                    <Miniatura src={p.imagen} nombre={p.nombre_prod} />
                    <div>
                      <strong>{p.nombre_prod}</strong>
                      <small>
                        {p.marcas?.nombre ?? 'Sin marca'} · {p.codigo_serial || 'Sin serial'}
                      </small>
                    </div>
                  </div>
                </td>
                <td data-label="Tipo">
                  <span className={CLASE_TIPO[tipo]}>{TIPOS_PRODUCTO.find((t) => t.valor === tipo)?.etiqueta}</span>
                </td>
                <td data-label="Categoría">{p.categoria_producto?.nombre ?? '—'}</td>
                <td data-label="Sucursal">{p.sucursal?.nombre_sucursal ?? '—'}</td>
                <td data-label="Precio venta" className="num">
                  {formatoMoneda(p.precio_venta)}
                </td>
                <td data-label="Stock" className="num">
                  <span className={claseStock(p.stock)} title={p.stock <= 0 ? 'Agotado' : undefined}>
                    {p.stock}
                  </span>
                </td>
                <td data-label="Estado">
                  <span className={`badge ${p.estado ? 'badge--exito' : 'badge--error'}`}>
                    {p.estado ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="td-acciones">
                  <div className="acciones-fila">
                    {tipo !== 'general' && (
                      <Link className="btn btn--primario btn--sm" to={`/productos/${p.id_producto}/unidades`}>
                        Unidades
                      </Link>
                    )}
                    <button
                      type="button"
                      className="btn btn--texto btn--sm"
                      onClick={() => onVer(p)}
                      disabled={ocupado}
                      aria-label={`Ver ${p.nombre_prod}`}
                    >
                      {ocupado ? 'Cargando…' : 'Ver'}
                    </button>
                    {esAdmin && (
                      <>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => onEditar(p)}
                          disabled={ocupado}
                          aria-label={`Editar ${p.nombre_prod}`}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => onCambiarEstado(p)}
                          disabled={ocupado}
                        >
                          {p.estado ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--texto-peligro btn--sm"
                          onClick={() => onEliminar(p)}
                          disabled={ocupado}
                          aria-label={`Eliminar ${p.nombre_prod}`}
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
  )
}