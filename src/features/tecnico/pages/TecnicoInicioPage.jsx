import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { ROLES } from '../../auth/utils/rolesConfig'
import { mensajeError } from '../../productos/utils/errores'
import {
  listarOrdenes,
  contarOrdenesPorEstado,
  ESTADOS,
  ESTADO_COLOR,
} from '../services/ordenesReparacionService'
import '../tecnico.css'

export default function TecnicoInicioPage() {
  const { perfil, cargando } = useSesion()
  const [ordenes, setOrdenes] = useState([])
  const [resumen, setResumen] = useState({})
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  const rol = perfil?.roles?.nombre
  const menu = ROLES[rol]?.menu ?? []

  useEffect(() => {
    if (!perfil) return
    let activo = true
    Promise.all([listarOrdenes({ limit: 8 }), contarOrdenesPorEstado()])
      .then(([lista, conteo]) => {
        if (activo) {
          setOrdenes(lista)
          setResumen(conteo)
          setError('')
        }
      })
      .catch((e) => {
        if (activo) setError(mensajeError(e, 'No se pudo cargar el panel técnico.'))
      })
    return () => {
      activo = false
    }
  }, [perfil, version])

  const reintentar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  if (cargando || !perfil || !rol) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando panel técnico…
      </div>
    )
  }

  const total = Object.values(resumen).reduce((a, b) => a + b, 0)
  const pendientes = resumen.pendiente || 0
  const enProceso = resumen.en_proceso || 0
  const entregadas = resumen.entregado || 0

  const tarjetas = [
    { titulo: 'Órdenes totales', valor: total, icono: 'orden', color: 'azul-900' },
    { titulo: 'Pendientes', valor: pendientes, icono: 'diagnostico', color: 'azul-700' },
    { titulo: 'En proceso', valor: enProceso, icono: 'repuesto', color: 'azul-900' },
    { titulo: 'Entregadas', valor: entregadas, icono: 'entrega', color: 'verde-600' },
  ]

  const accesos = menu.filter((m) => m.icono !== 'inicio')

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Hola, {perfil.nombre}</h1>
          <p>Estado del taller y órdenes de reparación.</p>
        </div>
        <Link to="/tecnico/ordenes" className="btn btn--primario">
          <Icono nombre="orden" /> Nueva orden
        </Link>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={reintentar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="tecnico-resumen">
        {tarjetas.map((t) => (
          <article key={t.titulo} className="tarjeta tecnico-dato">
            <div className="tecnico-dato__icono" aria-hidden="true">
              <Icono nombre={t.icono} tamano={24} />
            </div>
            <p>{t.titulo}</p>
            <strong>{t.valor}</strong>
          </article>
        ))}
      </div>

      <h2 className="tecnico-subtitulo">Accesos rápidos</h2>
      <div className="tecnico-accesos">
        {accesos.map((a) => (
          <Link key={a.to} to={a.to} className="tarjeta tecnico-acceso">
            <Icono nombre={a.icono} tamano={24} />
            {a.etiqueta}
          </Link>
        ))}
      </div>

      {ordenes.length > 0 && (
        <>
          <h2 className="tecnico-subtitulo">Últimas órdenes</h2>
          <div className="tabla__contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Orden</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="num">Fecha orden</th>
                  <th scope="col" className="num">Costo (C$)</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {ordenes.slice(0, 6).map((o) => (
                  <tr key={o.id_reparacion}>
                    <td data-label="Orden" className="td-principal">
                      <strong>ORD-{o.id_reparacion}</strong>
                    </td>
                    <td data-label="Estado">
                      <span className={'badge badge--' + (ESTADO_COLOR[o.estado] || 'gris-500')}>
                        {ESTADOS[o.estado] || o.estado}
                      </span>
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
                    <td data-label="Costo" className="num">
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
        </>
      )}
      {ordenes.length === 0 && !error && (
        <div className="estado-vacio" style={{ textAlign: 'center' }}>
          <p>No hay órdenes de reparación registradas todavía.</p>
        </div>
      )}
    </section>
  )
}
