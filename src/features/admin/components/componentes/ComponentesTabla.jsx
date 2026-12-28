import { etiquetaTipoComponente, TIPOS_PIEZA, tipoDePieza } from '../../../unidades/utils/componentes'
import { formatoMoneda, formatoDolar, obtenerPrecioEquivalenteDolar } from '../../../productos/utils/formato'
import { MENSAJE_UNIDAD_BLOQUEADA } from '../../../unidades/services/bloqueoService'
import MiniaturaImagen from '../../../productos/components/MiniaturaImagen'

function resumenSpecs(componente) {
  const def = TIPOS_PIEZA[tipoDePieza(componente)]
  if (!def?.tabla) return ''
  const fila = componente[def.tabla]?.[0]
  if (!fila) return ''
  return def.campos
    .filter(([campo]) => fila[campo] !== null && fila[campo] !== undefined && fila[campo] !== '')
    .map(([campo, etiqueta]) => `${etiqueta}: ${fila[campo]}`)
    .join(' · ')
}

export default function ComponentesTabla({
  piezas,
  ocupado,
  onVer,
  onEditar,
  onAsignar,
  onDesactivar,
  onReactivar,
}) {
  if (!piezas.length) {
    return (
      <div className="tarjeta estado-vacio">
        <p>No hay componentes que coincidan con los filtros.</p>
      </div>
    )
  }

  return (
    <div className="tabla__contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th scope="col">Imagen</th>
            <th scope="col">Componente</th>
            <th scope="col">Tipo</th>
            <th scope="col">Sucursal</th>
            <th scope="col" className="num">Stock</th>
            <th scope="col" className="num">Precio venta</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {piezas.map((c) => {
            const tipo = tipoDePieza(c)
            const specs = resumenSpecs(c)
            return (
              <tr key={c.id_componente}>
                <td data-label="Imagen">
                  <MiniaturaImagen src={c.imagen} nombre={c.nombre_componente} tamano="md" />
                </td>
                <td className="td-principal" data-label="Componente">
                  <strong>{c.nombre_componente}</strong>
                  <br />
                  <small>
                    {c.codigo_serial || 'Sin serial'}
                    {c.marcas?.nombre ? ` · ${c.marcas.nombre}` : ''}
                    {specs ? ` · ${specs}` : ''}
                  </small>
                </td>
                <td data-label="Tipo">{etiquetaTipoComponente(tipo)}</td>
                <td data-label="Sucursal">{c.sucursal?.nombre_sucursal || '—'}</td>
                <td data-label="Stock" className="num">
                  {c.bloqueada ? (
                    <span className="badge badge--vendido" title="Vendido">Vendido</span>
                  ) : c.stock > 0 ? (
                    c.stock
                  ) : (
                    <span className="badge badge--error">Agotado</span>
                  )}
                </td>
                <td data-label="Precio venta" className="num">
                  <div className="precio-dual">
                    {formatoMoneda(c.precio_venta)} <br />
                    <span className="precio-dolar">{formatoDolar(obtenerPrecioEquivalenteDolar(c.precio_venta))}</span>
                  </div>
                </td>
                <td data-label="Estado">
                  <span className={`badge ${c.estado ? 'badge--exito' : 'badge--error'}`}>
                    {c.estado ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="td-acciones">
                  <div className="acciones-fila">
                    {c.bloqueada && (
                      <>
                        <button type="button" className="btn btn--texto btn--sm" onClick={() => onVer(c)}>
                          Ver
                        </button>
                        {c.estado ? (
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            title={MENSAJE_UNIDAD_BLOQUEADA}
                            disabled
                          >
                            🔒 Bloqueada
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--secundario btn--sm"
                            onClick={() => onReactivar(c)}
                            disabled={ocupado}
                          >
                            Reactivar
                          </button>
                        )}
                      </>
                    )}

                    {!c.bloqueada && (
                      <>
                        <button
                          type="button"
                          className="btn btn--primario btn--sm"
                          onClick={() => onEditar(c)}
                          disabled={ocupado}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => onAsignar(c)}
                          disabled={ocupado || !c.estado || c.stock <= 0}
                          title={!c.estado || c.stock <= 0 ? 'Solo piezas activas con existencia' : undefined}
                        >
                          Asignar
                        </button>
                        {c.estado ? (
                          <button
                            type="button"
                            className="btn btn--texto btn--texto-peligro btn--sm"
                            onClick={() => onDesactivar(c)}
                            disabled={ocupado}
                          >
                            Desactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--secundario btn--sm"
                            onClick={() => onReactivar(c)}
                            disabled={ocupado}
                          >
                            Reactivar
                          </button>
                        )}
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
