export default function StatCard({ icono, titulo, valor, detalle }) {
  return (
    <article className="stat">
      <span className="stat__icono" aria-hidden="true">
        {icono}
      </span>
      <div>
        <p className="stat__titulo">{titulo}</p>
        <p className="stat__valor">{valor}</p>
        {detalle && <p className="stat__detalle">{detalle}</p>}
      </div>
    </article>
  )
}