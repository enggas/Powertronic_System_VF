import { Link } from 'react-router-dom'

export default function EnConstruccionPage({ titulo, fase }) {
  return (
    <section>
      <div className="pagina-cabecera">
        <h1>{titulo}</h1>
      </div>
      <div className="tarjeta estado-vacio">
        <h3>Disponible en la fase {fase}</h3>
        <p>Esta sección todavía está en construcción.</p>
        <Link to="/vendedor" className="btn btn--primario">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}