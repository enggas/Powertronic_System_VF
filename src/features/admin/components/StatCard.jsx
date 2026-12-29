export default function StatCard({ icono, titulo, valor, detalle, tono = '' }) {
  return (
    <article className={`admin-kpi ${tono ? `admin-kpi--${tono}` : ''}`}>
      <div className="admin-kpi__cabecera">
        <p className="admin-kpi__titulo">{titulo}</p>
        <span className="admin-kpi__icono" aria-hidden="true">
          {icono}
        </span>
      </div>
      <p className="admin-kpi__valor">{valor}</p>
      {detalle && <p className="admin-kpi__detalle">{detalle}</p>}
    </article>
  )
}
