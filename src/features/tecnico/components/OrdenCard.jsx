import { ESTADOS, ESTADO_COLOR } from '../services/ordenesReparacionService'
import '../tecnico.css'

export default function OrdenCard({ orden, onClick }) {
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
    <article
      className="orden-card"
      onClick={onClick ? () => onClick(orden) : undefined}
      style={{ cursor: onClick ? 'pointer' : undefined }}
    >
      <div className="orden-card__numero">ORD-{orden.id_reparacion}</div>
      <div className="orden-card__fecha">{fecha}</div>
      <span className={`badge badge--${ESTADO_COLOR[orden.estado] || 'gris-500'}`}>
        {ESTADOS[orden.estado] || orden.estado}
      </span>
      <div className="orden-card__costo">C${costo}</div>
      {orden.cliente && (
        <div className="orden-card__cliente">
          {orden.cliente.nombres} {orden.cliente.apellidos || ''}
        </div>
      )}
    </article>
  )
}



