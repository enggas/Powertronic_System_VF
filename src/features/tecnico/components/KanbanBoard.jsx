import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { mensajeError } from '../../productos/utils/errores'
import {
  listarOrdenes,
  ESTADOS,
  ESTADO_COLOR,
} from '../services/ordenesReparacionService'
import '../tecnico.css'

const COLUMNAS = [
  { clave: 'pendiente', etiqueta: 'Pendientes', icono: 'orden', color: 'gris-500' },
  { clave: 'diagnostico', etiqueta: 'En Diagnóstico', icono: 'diagnostico', color: 'azul-700' },
  { clave: 'en_proceso', etiqueta: 'En Proceso', icono: 'repuesto', color: 'azul-900' },
  { clave: 'completado', etiqueta: 'Finalizadas', icono: 'entrega', color: 'verde-600' },
]

export default function KanbanBoard() {
  const { perfil, cargando } = useSesion()
  const [columnas, setColumnas] = useState({})
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!perfil) return
    let activo = true
    const idTecnico = perfil.id_perfil ?? null
    listarOrdenes({ idTecnico })
      .then((lista) => {
        if (activo) {
          const agrupar = {}
          for (const clave of Object.keys(ESTADOS)) {
            agrupar[clave] = []
          }
          for (const o of lista) {
            const st = o.estado || 'pendiente'
            if (agrupar[st]) {
              agrupar[st].push(o)
            } else {
              agrupar[st] = [o]
            }
          }
          setColumnas(agrupar)
          setError('')
        }
      })
      .catch((e) => {
        if (activo) setError(mensajeError(e, 'No se pudieron cargar las órdenes.'))
      })
    return () => {
      activo = false
    }
  }, [perfil, version])

  const recargar = () => setVersion((v) => v + 1)

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando tablero…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Tablero de órdenes</h1>
          <p>Órdenes asignadas a <strong>{perfil.nombre}</strong>. Las entregadas se muestran en su propia vista.</p>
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

      <div className="kanban">
        {COLUMNAS.map((col) => {
          const items = columnas[col.clave] ?? []
          return (
            <div key={col.clave} className="kanban__columna">
              <div className="kanban__cabecera">
                <div className="kanban__titulo">
                  <Icono nombre={col.icono} tamano={16} /> {col.etiqueta}
                </div>
                <span className="kanban__conteo">{items.length}</span>
              </div>
              <div className="kanban__items">
                {items.length === 0 && (
                  <div className="kanban__vacio">Sin órdenes</div>
                )}
                {items.map((o) => (
                  <OrdenCard key={o.id_reparacion} orden={o} />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {Object.values(columnas).every((c) => !c || c.length === 0) && !error && (
        <div className="estado-vacio" style={{ textAlign: 'center', marginTop: '2rem' }}>
          <p>No hay órdenes asignadas a usted todavía.</p>
          <p className="texto-ayuda">
            Las órdenes sin asignar aparecen en la vista "Órdenes disponibles".
          </p>
        </div>
      )}
    </section>
  )
}

function OrdenCard({ orden }) {
  const fecha = orden.fecha_orden
    ? new Date(orden.fecha_orden).toLocaleDateString('es-NI', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  const costo = Number(orden.costo_cs || 0).toLocaleString('es-NI', {
    minimumFractionDigits: 2,
  })

  return (
    <Link
      to={`/tecnico/ordenes/${orden.id_reparacion}`}
      className="kanban__tarjeta"
    >
      <div className="kanban__numero">ORD-{orden.id_reparacion}</div>
      <div className="kanban__fecha">{fecha}</div>
      <span className={`badge badge--${ESTADO_COLOR[orden.estado] || 'gris-500'}`}>
        {ESTADOS[orden.estado] || orden.estado}
      </span>
      <div className="kanban__costo">C${costo}</div>
      <div className="kanban__pie">
        {orden.id_tecnico ? 'Asignada a usted' : 'Sin asignar'}
      </div>
    </Link>
  )
}



