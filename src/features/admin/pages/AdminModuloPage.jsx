import { Link, useParams } from 'react-router-dom'
import ModuloVista from '../components/ModuloVista'
import { buscarModulo } from '../utils/menuAdmin'

export default function AdminModuloPage() {
  const { modulo } = useParams()
  const datos = buscarModulo(modulo)

  if (!datos) {
    return (
      <section className="modulo">
        <h1 className="modulo__titulo">Módulo no encontrado</h1>
        <p className="modulo__descripcion">Esta sección no existe.</p>
        <Link to="/admin" className="btn btn--primary btn--enlace">
          Volver al inicio
        </Link>
      </section>
    )
  }

  // key: reinicia avisos y estado al cambiar de módulo
  return <ModuloVista key={datos.id} modulo={datos} />
}