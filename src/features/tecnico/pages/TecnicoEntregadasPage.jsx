import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { listarOrdenes } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import '../tecnico.css'

export default function TecnicoEntregadasPage() {
  const { perfil, cargando } = useSesion()
  const [ordenes, setOrdenes] = useState([])
  const [error, setError] = useState('')

  const cargar = useCallback(() => {
    listarOrdenes({ idTecnico: perfil?.id_perfil, estado: 'entregado' })
      .then((lista) => {
        setOrdenes(lista)
        setError('')
      })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar las órdenes entregadas.')))
  }, [perfil?.id_perfil])

  useEffect(() => {
    if (!perfil) return
    cargar()
  }, [perfil, cargar])

  const recargar = cargar

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando órdenes entregadas…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Órdenes entregadas</h1>
          <p>Historial de reparaciones entregadas y cerradas.</p>
        </div>
        <Link to="/tecnico/ordenes" className="btn btn--texto btn--sm">
          <Icono nombre="inicio" tamano={16} /> Volver a mis órdenes
        </Link>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      {!ordenes.length && !error && (
        <div className="estado-vacio">
          <p>No hay órdenes entregadas registradas.</p>
        </div>
      )}

      {ordenes.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Cliente</th>
                <th scope="col" className="num">Fecha orden</th>
                <th scope="col" className="num">Fecha entrega</th>
                <th scope="col" className="num">Costo (C$)</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {ordenes.map((o) => (
                <tr key={o.id_reparacion}>
                  <td data-label="Orden" className="td-principal">
                    <strong>ORD-{o.id_reparacion}</strong>
                  </td>
                  <td data-label="Cliente">
                    {o.cliente
                      ? `${o.cliente.nombres} ${o.cliente.apellidos || ''}`
                      : '—'}
                  </td>
                  <td data-label="Fecha orden" className="num">
                    {o.fecha_orden
                      ? new Date(o.fecha_orden).toLocaleDateString('es-NI', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td data-label="Fecha entrega" className="num">
                    {o.fecha_entrega
                      ? new Date(o.fecha_entrega).toLocaleDateString('es-NI', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td data-label="Costo (C$)" className="num">
                    {Number(o.costo_cs || 0).toLocaleString('es-NI', {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td data-label="Acción">
                    <Link
                      to={`/tecnico/ordenes/${o.id_reparacion}`}
                      className="btn btn-link btn--sm"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}



