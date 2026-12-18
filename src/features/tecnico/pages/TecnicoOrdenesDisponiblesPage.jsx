import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { listarOrdenes, asignarTecnico } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function TecnicoOrdenesDisponiblesPage() {
  const { perfil, cargando } = useSesion()
  const toast = useToast()
  const [ordenes, setOrdenes] = useState([])
  const [error, setError] = useState('')
  const [asignando, setAsignando] = useState(null)

  const cargar = useCallback(() => {
    listarOrdenes({ soloDisponibles: true })
      .then((lista) => {
        setOrdenes(lista)
        setError('')
      })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar las órdenes disponibles.')))
  }, [])

  useEffect(() => {
    if (!perfil) return
    cargar()
  }, [perfil, cargar])

  const recargar = cargar

  const asignarse = (idReparacion) => {
    if (!perfil?.id_perfil) return
    setAsignando(idReparacion)
    asignarTecnico(idReparacion, perfil.id_perfil)
      .then(() => {
        toast.exito('Orden asignada a usted correctamente.')
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo asignar la orden.')))
      .finally(() => setAsignando(null))
  }

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando órdenes disponibles…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Órdenes disponibles</h1>
          <p>Órdenes de reparación sin técnico asignado. Puede asignarse cualquiera.</p>
        </div>
        <Link to="/tecnico/ordenes/nueva" className="btn btn--primario">
          <Icono nombre="orden" /> Nueva orden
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
          <p>No hay órdenes de reparación disponibles para asignar.</p>
        </div>
      )}

      {ordenes.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col" className="num">Fecha orden</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {ordenes.map((o) => (
                <tr key={o.id_reparacion}>
                  <td data-label="Orden" className="td-principal">
                    <strong>ORD-{o.id_reparacion}</strong>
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
                  <td data-label="Acción">
                    <button
                      type="button"
                      className="btn btn--primario btn--sm"
                      onClick={() => asignarse(o.id_reparacion)}
                      disabled={asignando === o.id_reparacion}
                    >
                      {asignando === o.id_reparacion ? 'Asignando…' : 'Asignarse'}
                    </button>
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



