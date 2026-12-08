import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { cerrarSesion } from '../../auth/services/authService'

export default function AdminTopBar({ perfil, onAbrirMenu }) {
  const navigate = useNavigate()
  const [saliendo, setSaliendo] = useState(false)

  async function salir() {
    setSaliendo(true)
    await cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar__menu"
        onClick={onAbrirMenu}
        aria-label="Abrir menú"
      >
        ☰
      </button>

      <p className="topbar__titulo">Panel de administración</p>

      <div className="topbar__usuario">
        <span className="topbar__nombre">
          {perfil.nombre} {perfil.apellidos}
        </span>
        <button type="button" className="btn btn--secondary btn--chico" onClick={salir} disabled={saliendo}>
          {saliendo ? 'Saliendo…' : 'Salir'}
        </button>
      </div>
    </header>
  )
}