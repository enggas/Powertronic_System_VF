import { useState } from 'react'
import { useSesion } from '../../auth/hooks/useSession'
import { ROLES } from '../../auth/utils/rolesConfig'

export default function AdminTopBar({ onAbrirMenu }) {
  const { perfil, rol, cerrarSesion } = useSesion()
  const [saliendo, setSaliendo] = useState(false)

  const salir = async () => {
    setSaliendo(true)
    await cerrarSesion()
  }

  return (
    <header className="topbar">
      <button type="button" className="btn-icono topbar__menu" onClick={onAbrirMenu} aria-label="Abrir menú">
        ☰
      </button>
      <span className="topbar__titulo">{ROLES[rol]?.titulo}</span>
      <div className="topbar__usuario">
        <div className="topbar__nombre">
          <strong>
            {perfil?.nombre} {perfil?.apellidos}
          </strong>
          <small>{rol ?? 'Sin rol'}</small>
        </div>
        <button type="button" className="btn btn--secundario btn--sm" onClick={salir} disabled={saliendo}>
          {saliendo ? 'Saliendo…' : 'Cerrar sesión'}
        </button>
      </div>
    </header>
  )
}