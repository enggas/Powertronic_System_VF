import { useState } from 'react'
import { Link } from 'react-router-dom'
import { STOCK_BAJO } from '../utils/constantes'
import { detectarTipo, etiquetaTipo } from '../utils/etiquetas'
import { formatoMoneda, formatoDolar, obtenerPrecioEquivalenteDolar } from '../utils/formato'

const CLASE_TIPO = {
  general: 'badge',
  monitor: 'badge badge--azul',
  prearmado: 'badge badge--oscuro',
  mouse: 'badge badge--azul',
}

function Imagen({ src, nombre }) {
  const [fallo, setFallo] = useState(false)
  const inicial = nombre?.trim()?.charAt(0)?.toUpperCase() || '?'

  if (!src || fallo) {
    return (
      <div className="producto-card__imagen producto-card__imagen--vacia" aria-hidden="true">
        <span>{inicial}</span>
        <small>Sin imagen</small>
      </div>
    )
  }

  return <img src={src} alt="" className="producto-card__imagen" loading="lazy" onError={() => setFallo(true)} />
}

function nivelStock(stock) {
  if (stock <= 0) return 'agotado'
  if (stock <= STOCK_BAJO) return 'bajo'
  return 'ok'
}

export default function ProductoCard({
  producto,
  esAdmin,
  cargando,
  onVer,
  onEditar,
  onCambiarEstado,
  onEliminar,
}) {
  const tipo = detectarTipo(producto)
  const stock = Number(producto.stock) || 0
  const nivel = nivelStock(stock)
  const textoStock = nivel === 'agotado' ? 'Agotado' : `${stock} en stock`
  const precioDolar = obtenerPrecioEquivalenteDolar(producto.precio_venta)

  return (
    <article className={`producto-card ${producto.estado ? '' : 'producto-card--inactivo'}`}>
      <div className="producto-card__media">
        <Imagen src={producto.imagen} nombre={producto.nombre_prod} />
        <span className={CLASE_TIPO[tipo]}>{etiquetaTipo(producto)}</span>
      </div>

      <div className="producto-card__cuerpo">
        <div className="producto-card__cabecera">
          <div>
            <h3 className="producto-card__titulo">{producto.nombre_prod}</h3>
            <p className="producto-card__serial">{producto.codigo_serial || `#${producto.id_producto}`}</p>
          </div>
          <span className={`badge ${producto.estado ? 'badge--exito' : 'badge--error'}`}>
            {producto.estado ? 'Activo' : 'Inactivo'}
          </span>
        </div>

        <dl className="producto-card__datos">
          <div>
            <dt>Marca</dt>
            <dd>{producto.marcas?.nombre ?? 'Sin marca'}</dd>
          </div>
          <div>
            <dt>Categoría</dt>
            <dd>{producto.categoria_producto?.nombre ?? 'Sin categoría'}</dd>
          </div>
          <div className="col-completa">
            <dt>Sucursal</dt>
            <dd>{producto.sucursal?.nombre_sucursal ?? 'Sin sucursal'}</dd>
          </div>
        </dl>

        <div className="producto-card__pie">
          <div className="producto-card__precios">
            <strong className="producto-card__precio">{formatoMoneda(producto.precio_venta)}</strong>
            <span className="producto-card__precio-dolar">{formatoDolar(precioDolar)}</span>
          </div>
          <span className={`producto-card__stock producto-card__stock--${nivel}`}>
            <span className="producto-card__punto" aria-hidden="true" />
            {textoStock}
          </span>
        </div>
      </div>

      <div className="producto-card__acciones">
        {tipo !== 'general' && (
          <Link className="btn btn--primario btn--sm" to={`/productos/${producto.id_producto}/unidades`}>
            Unidades
          </Link>
        )}
        <button
          type="button"
          className="btn btn--texto btn--sm"
          onClick={() => onVer(producto)}
          disabled={cargando}
          aria-label={`Ver ${producto.nombre_prod}`}
        >
          {cargando ? 'Cargando…' : 'Ver'}
        </button>
        {esAdmin && (
          <>
            <button
              type="button"
              className="btn btn--texto btn--sm"
              onClick={() => onEditar(producto)}
              disabled={cargando}
              aria-label={`Editar ${producto.nombre_prod}`}
            >
              Editar
            </button>
            <button
              type="button"
              className="btn btn--texto btn--sm"
              onClick={() => onCambiarEstado(producto)}
              disabled={cargando}
            >
              {producto.estado ? 'Desactivar' : 'Activar'}
            </button>
            <button
              type="button"
              className="btn btn--texto btn--texto-peligro btn--sm"
              onClick={() => onEliminar(producto)}
              disabled={cargando}
              aria-label={`Eliminar ${producto.nombre_prod}`}
            >
              Eliminar
            </button>
          </>
        )}
      </div>
    </article>
  )
}
