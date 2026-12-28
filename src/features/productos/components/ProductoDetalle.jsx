import { TIPOS_PIEZA, tipoDePieza } from '../../unidades/utils/componentes'
import { etiquetaEstadoUnidad } from '../../unidades/utils/estados'
import { PUERTOS_MONITOR } from '../utils/constantes'
import { componentesActivos, detectarTipo } from '../utils/mapeos'
import { formatoFecha, formatoMoneda, formatoDolar, obtenerPrecioEquivalenteDolar } from '../utils/formato'
import { etiquetaTipo } from '../utils/etiquetas'

function Dato({ etiqueta, valor }) {
  return (
    <div>
      <dt>{etiqueta}</dt>
      <dd>{valor === null || valor === undefined || valor === '' ? '—' : valor}</dd>
    </div>
  )
}

function specs(pieza, tipo) {
  const def = TIPOS_PIEZA[tipo]
  const fila = pieza[def.tabla]?.[0]
  if (!fila) return ''
  return def.campos
    .filter(([campo]) => fila[campo] !== null && fila[campo] !== '')
    .map(([campo, etiqueta]) => `${etiqueta}: ${fila[campo]}`)
    .join(' · ')
}

function Monitor({ unidad }) {
  // Puede llegar como objeto o como lista según las restricciones de la tabla
  const puertos = [unidad.Puertos_Monitores].flat()[0]
  const activos = PUERTOS_MONITOR.filter((p) => puertos?.[p.campo]).map((p) => p.etiqueta)

  return (
    <dl className="datos">
      <Dato etiqueta="Pulgadas" valor={unidad.pulgadas} />
      <Dato etiqueta="Consumo" valor={unidad.consumo} />
      <Dato etiqueta="Puertos" valor={activos.join(', ')} />
      <Dato etiqueta="Observaciones" valor={unidad.observaciones} />
    </dl>
  )
}

function Mouse({ unidad }) {
  return (
    <dl className="datos">
      <Dato etiqueta="Código único" valor={unidad.codigounico} />
      <Dato etiqueta="Forma" valor={unidad.forma} />
      <Dato etiqueta="Tipo" valor={unidad.tipo} />
      <Dato etiqueta="Color" valor={unidad.color_info?.nombre} />
      <Dato etiqueta="Sucursal" valor={unidad.sucursal_info?.nombre_sucursal} />
      <Dato etiqueta="Estado" valor={etiquetaEstadoUnidad(unidad.estado)} />
      <Dato etiqueta="Observaciones" valor={unidad.observacion} />
    </dl>
  )
}

function Equipo({ unidad }) {
  const piezas = componentesActivos(unidad)
  if (!piezas.length) return <p className="campo__ayuda">Sin componentes registrados.</p>

  return (
    <ul className="lista-componentes">
      {piezas.map((c) => {
        const tipo = tipoDePieza(c)
        return (
          <li key={c.id_componente}>
            <div>
              <strong>{c.nombre_componente}</strong>
              <small>
                {[TIPOS_PIEZA[tipo].etiqueta, c.marcas?.nombre, specs(c, tipo), c.stock > 1 && `x${c.stock}`]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
            </div>
            <span className="lista-componentes__precio">
              {formatoMoneda(c.precio_venta)} ·
              <span style={{ color: 'var(--gris-600)', fontSize: '0.82rem' }}>
                {formatoDolar(obtenerPrecioEquivalenteDolar(c.precio_venta))}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export default function ProductoDetalle({ producto, esAdmin, onEditar }) {
  const tipo = detectarTipo(producto)
  const esMonitor = tipo === 'monitor'
  const esMouse = tipo === 'mouse'
  const campoId = esMonitor ? 'id_monitor' : esMouse ? 'id' : 'id_prod_pre'
  const lista = esMonitor ? producto.monitores : esMouse ? producto.mouse : producto.productos_prearmado
  const unidades = [...(lista ?? [])].sort((a, b) => a[campoId] - b[campoId])

  const precioUnidad = (u) => {
    if (u.precio_manual != null) return u.precio_manual
    const mejoras = componentesActivos(u)
      .filter((c) => c.es_mejora)
      .reduce((total, c) => total + Number(c.precio_venta) * c.stock, 0)
    return Number(producto.precio_venta) + mejoras
  }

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
        <Dato etiqueta="Código serial" valor={producto.codigo_serial} />
        <Dato etiqueta="Categoría" valor={producto.categoria_producto?.nombre} />
        <Dato etiqueta="Marca" valor={producto.marcas?.nombre} />
        <Dato etiqueta="Color" valor={producto.color?.nombre} />
        <Dato etiqueta="Sucursal" valor={producto.sucursal?.nombre_sucursal} />
        <Dato etiqueta="Factor de forma" valor={producto.factor_forma} />
        {esAdmin && <Dato etiqueta="Precio de compra" valor={formatoMoneda(producto.precio_compra)} />}
        <div>
          <dt>Precio de venta</dt>
          <dd>
            {formatoMoneda(producto.precio_venta)} ·{' '}
            <span style={{ color: 'var(--gris-600)', fontSize: '0.85rem' }}>
              {formatoDolar(obtenerPrecioEquivalenteDolar(producto.precio_venta))}
            </span>
          </dd>
        </div>
        <Dato etiqueta="Stock" valor={producto.stock} />
        <Dato etiqueta="Registrado" valor={formatoFecha(producto.fecha_creacion)} />
      </dl>

      {producto.observaciones && (
        <section className="detalle-seccion">
          <h3>Observaciones</h3>
          <p>{producto.observaciones}</p>
        </section>
      )}

      {tipo !== 'general' && (
        <section className="detalle-seccion">
          <h3>Unidades ({unidades.length})</h3>
          {unidades.map((u, i) => (
            <details key={u[campoId]} className="detalle-seccion">
              <summary>
                <strong>#{i + 1}</strong> · {u.codigo_serial || u.codigounico || 'Sin serial'} ·{' '}
                {etiquetaEstadoUnidad(u.estado)} · {formatoMoneda(precioUnidad(u))}
              </summary>
              {esMonitor ? <Monitor unidad={u} /> : esMouse ? <Mouse unidad={u} /> : <Equipo unidad={u} />}
            </details>
          ))}
        </section>
      )}

      {esAdmin && (
        <div className="acciones-modal">
          <button type="button" className="btn btn--primario" onClick={onEditar}>
            Editar producto
          </button>
        </div>
      )}
    </div>
  )
}