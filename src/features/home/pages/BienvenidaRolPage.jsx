import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cerrarSesion } from '../../auth/services/authService'
import { ROLES } from '../../auth/utils/rolesConfig'

export default function BienvenidaRolPage({ perfil }) {
  const navigate = useNavigate()
  const [saliendo, setSaliendo] = useState(false)

  async function salir() {
    setSaliendo(true)
    await cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <main className="bienvenida">
      <section className="bienvenida__card">
        <span className="badge">{perfil.rol}</span>
        <h1 className="bienvenida__titulo">
          Hola, {perfil.nombre} {perfil.apellidos}
        </h1>
        <p className="bienvenida__texto">{ROLES[perfil.rol].mensaje}</p>

        <button type="button" className="btn btn--secondary" onClick={salir} disabled={saliendo}>
          {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </section>
    </main>
  )
}