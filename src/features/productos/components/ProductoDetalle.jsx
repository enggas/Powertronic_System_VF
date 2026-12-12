import { Link } from 'react-router-dom'
import { detectarTipo, etiquetaTipo } from '../utils/etiquetas'
import { formatoFecha, formatoMoneda } from '../utils/formato'

function Dato({ etiqueta, valor }) {
  const vacio = valor === null || valor === undefined || valor === ''
  return (
    <div>
      <dt>{etiqueta}</dt>
      <dd>{vacio ? '—' : valor}</dd>
    </div>
  )
}

export default function ProductoDetalle({ producto, esAdmin, onEditar }) {
  const tipo = detectarTipo(producto)

  return (
    <div>
      <div className="detalle-cabecera">
        {producto.imagen && <img src={producto.imagen} alt={producto.nombre_prod} className="detalle-imagen" />}
        <div className="detalle-titulo">
          <h3>{producto.nombre_prod}</h3>
          <div className="detalle-badges">
            <span className="badge badge--azul">{etiquetaTipo(producto)}</span>
            <span className={`badge ${producto.estado ? 'badge--exito' : 'badge--error'}`}>
              {producto.estado ? 'Activo' : 'Inactivo'}
            </span>
          </div>
        </div>
      </div>

      <dl className="datos">
        {tipo === 'general' && <Dato etiqueta="Código serial" valor={producto.codigo_serial} />}
        <Dato etiqueta="Categoría" valor={producto.categoria_producto?.nombre} />
        <Dato etiqueta="Marca" valor={producto.marcas?.nombre} />
        <Dato etiqueta="Color" valor={producto.color?.nombre} />
        <Dato etiqueta="Sucursal" valor={producto.sucursal?.nombre_sucursal} />
        <Dato etiqueta="Factor de forma" valor={producto.factor_forma} />
        <Dato etiqueta="Precio de compra" valor={formatoMoneda(producto.precio_compra)} />
        <Dato etiqueta="Precio del modelo" valor={formatoMoneda(producto.precio_venta)} />
        <Dato etiqueta="Stock disponible" valor={producto.stock} />
        <Dato etiqueta="Registrado" valor={formatoFecha(producto.fecha_creacion)} />
      </dl>

      {producto.observaciones && (
        <section className="detalle-seccion">
          <h3>Observaciones</h3>
          <p>{producto.observaciones}</p>
        </section>
      )}

      <div className="acciones-modal">
        {tipo !== 'general' && (
          <Link className="btn btn--secundario" to={`/productos/${producto.id_producto}/unidades`}>
            Ver unidades
          </Link>
        )}
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={onEditar}>
            Editar producto
          </button>
        )}
      </div>
    </div>
  )
}