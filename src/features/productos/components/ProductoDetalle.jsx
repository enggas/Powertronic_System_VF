import { PUERTOS_MONITOR, TIPOS_COMPONENTE, TIPOS_PRODUCTO } from '../utils/constantes'
import { componentesActivos, detectarTipo, primero, specsDeComponente, tipoDeComponente } from '../utils/mapeos'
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

function resumenSpecs(componente, tipo) {
  const def = TIPOS_COMPONENTE.find((t) => t.valor === tipo)
  const specs = specsDeComponente(componente, tipo)
  return (def?.campos ?? [])
    .filter((f) => specs[f.campo] !== '')
    .map((f) => `${specs[f.campo]}${f.sufijo ?? ''}`)
    .join(' · ')
}

export default function ProductoDetalle({ producto, esAdmin, onEditar }) {
  const tipo = detectarTipo(producto)
  const etiquetaTipo = TIPOS_PRODUCTO.find((t) => t.valor === tipo)?.etiqueta
  const monitor = primero(producto.monitores, 'id_monitor')
  const puertos = primero(monitor?.Puertos_Monitores, 'id')
  const pre = primero(producto.productos_prearmado, 'id_prod_pre')
  const componentes = componentesActivos(pre)
  const puertosActivos = PUERTOS_MONITOR.filter((p) => puertos?.[p.campo]).map((p) => p.etiqueta)

  return (
    <div>
      <div className="detalle-cabecera">
        {producto.imagen && <img src={producto.imagen} alt={producto.nombre_prod} className="detalle-imagen" />}
        <div className="detalle-titulo">
          <h3>{producto.nombre_prod}</h3>
          <div className="detalle-badges">
            <span className="badge badge--azul">{etiquetaTipo}</span>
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
        <Dato etiqueta="Precio de venta" valor={formatoMoneda(producto.precio_venta)} />
        <Dato etiqueta="Stock" valor={producto.stock} />
        <Dato etiqueta="Registrado" valor={formatoFecha(producto.fecha_creacion)} />
      </dl>

      {producto.observaciones && (
        <section className="detalle-seccion">
          <h3>Observaciones</h3>
          <p>{producto.observaciones}</p>
        </section>
      )}

      {tipo === 'monitor' && monitor && (
        <section className="detalle-seccion">
          <h3>Datos del monitor</h3>
          <dl className="datos">
            <Dato etiqueta="Pulgadas" valor={monitor.pulgadas ? `${monitor.pulgadas}"` : ''} />
            <Dato etiqueta="Consumo" valor={monitor.consumo} />
            <Dato etiqueta="Puertos y accesorios" valor={puertosActivos.join(', ')} />
            <Dato etiqueta="Observaciones" valor={monitor.observaciones} />
          </dl>
        </section>
      )}

      {tipo === 'prearmado' && (
        <section className="detalle-seccion">
          <h3>Componentes ({componentes.length})</h3>
          {pre?.codigo_serial && <p className="campo__ayuda">Serial del equipo: {pre.codigo_serial}</p>}
          {componentes.length === 0 ? (
            <p className="campo__ayuda">Este equipo no tiene componentes registrados.</p>
          ) : (
            <ul className="lista-componentes">
              {componentes.map((c) => {
                const tipoComp = tipoDeComponente(c)
                const etiquetaComp = TIPOS_COMPONENTE.find((t) => t.valor === tipoComp)?.etiqueta
                const specs = resumenSpecs(c, tipoComp)
                return (
                  <li key={c.id_componente}>
                    <div>
                      <strong>{c.nombre_componente}</strong>
                      <small>
                        {etiquetaComp}
                        {c.marcas?.nombre ? ` · ${c.marcas.nombre}` : ''}
                        {specs ? ` · ${specs}` : ''}
                        {c.stock > 1 ? ` · x${c.stock}` : ''}
                      </small>
                    </div>
                    <span className="lista-componentes__precio">{formatoMoneda(c.precio_venta)}</span>
                  </li>
                )
              })}
            </ul>
          )}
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