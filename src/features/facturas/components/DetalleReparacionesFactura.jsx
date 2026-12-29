import { formatoMoneda, formatoFecha } from '../../productos/utils/formato'
import { normalizarReparacionesFactura } from '../utils/articulosFactura'
import '../facturaReparaciones.css'

/* --------------------------------------------------------------------------
   Sección de reparaciones en el detalle de una factura (Admin y Vendedor).
   Muestra exclusivamente datos reales de reparaciones, estado_reparacion,
   diagnostico_reparacion y det_reparaciones, con el importe facturado
   congelado en el momento de la asignación.
   -------------------------------------------------------------------------- */

function Campo({ etiqueta, valor }) {
  if (!valor) return null
  return (
    <div className="rep-detalle__campo">
      <dt>{etiqueta}</dt>
      <dd>{valor}</dd>
    </div>
  )
}

export default function DetalleReparacionesFactura({ factura }) {
  const reparaciones = normalizarReparacionesFactura(factura)

  return (
    <div className="rep-detalle">
      <div className="rep-detalle__encabezado">
        <h3>Reparaciones ({reparaciones.length})</h3>
        {reparaciones.length > 0 && (
          <span className="rep-detalle__total">
            Total servicios: {formatoMoneda(reparaciones.reduce((s, r) => s + r.costoCs, 0))}
          </span>
        )}
      </div>

      {reparaciones.length === 0 ? (
        <p className="rep-detalle__vacio">Esta factura no tiene servicios de reparación registrados.</p>
      ) : (
        <div className="rep-detalle__lista">
          {reparaciones.map((rep) => (
            <article className="rep-detalle__tarjeta" key={rep.idReparacion}>
              <header className="rep-detalle__tarjeta-cabecera">
                <div>
                  <strong>{rep.identificador}</strong>
                  <span className="rep-detalle__cliente">{rep.cliente}</span>
                </div>
                <div className="rep-detalle__cabecera-derecha">
                  <span className="badge badge--azul">{rep.estado}</span>
                  <strong className="rep-detalle__costo">{formatoMoneda(rep.costoCs)}</strong>
                </div>
              </header>

              <dl className="rep-detalle__grid">
                <Campo etiqueta="Equipo recibido" valor={rep.equipo} />
                <Campo etiqueta="Problema reportado" valor={rep.problemaReportado} />
                <Campo
                  etiqueta="Diagnóstico y observaciones"
                  valor={[rep.diagnostico, rep.hallazgos].filter(Boolean).join(' · ')}
                />
                <Campo etiqueta="Trabajo realizado" valor={rep.trabajoRealizado} />
                <Campo etiqueta="Técnico responsable" valor={rep.tecnico} />
                <Campo
                  etiqueta="Fecha de recepción"
                  valor={rep.fechaRecepcion ? formatoFecha(rep.fechaRecepcion) : ''}
                />
                <Campo
                  etiqueta="Fecha de entrega"
                  valor={rep.fechaEntrega ? formatoFecha(rep.fechaEntrega) : ''}
                />
                <Campo etiqueta="Accesorios recibidos" valor={rep.accesorios} />
              </dl>

              {rep.repuestos.length > 0 && (
                <div className="rep-detalle__repuestos">
                  <p className="rep-detalle__subtitulo">Repuestos utilizados</p>
                  <div className="tabla-contenedor">
                    <table className="tabla">
                      <thead>
                        <tr>
                          <th scope="col">Repuesto</th>
                          <th scope="col">Trabajo / observación</th>
                          <th scope="col" className="num">Cant.</th>
                          <th scope="col" className="num">Costo unit. (C$)</th>
                          <th scope="col" className="num">Subtotal (C$)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rep.repuestos.map((r) => (
                          <tr key={r.id_det_reparacion ?? `${rep.idReparacion}-${r.nombre}`}>
                            <td data-label="Repuesto" className="td-principal">
                              {r.nombre}
                              {r.serial ? <small className="consulta-detalle"> · Serial: {r.serial}</small> : null}
                            </td>
                            <td data-label="Trabajo / observación">
                              {[r.trabajo, r.datosProducto].filter(Boolean).join(' · ') || '—'}
                            </td>
                            <td data-label="Cant." className="num">{r.cantidad}</td>
                            <td data-label="Costo unit. (C$)" className="num">{formatoMoneda(r.costoUnitarioCs)}</td>
                            <td data-label="Subtotal (C$)" className="num">{formatoMoneda(r.totalCs)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
