import { useState } from 'react'
import { useSesion } from '../../auth/hooks/useSession'
import { ROLES } from '../../auth/utils/rolesConfig'
import { obtenerIniciales } from '../utils/iniciales'
import IconoAdmin from './AdminIconos'

export default function AdminTopBar({ onAbrirMenu }) {
  const { perfil, rol, cerrarSesion } = useSesion()
  const [saliendo, setSaliendo] = useState(false)

  const salir = async () => {
    setSaliendo(true)
    await cerrarSesion()
  }

  const nombre =
    [perfil?.nombre, perfil?.apellidos].filter(Boolean).join(' ').trim() ||
    'Administrador'
  const titulo = ROLES[rol]?.titulo ?? 'Panel de administración'

  return (
    <header className="admin-topbar">
      <button
        type="button"
        className="admin-topbar__menu"
        onClick={onAbrirMenu}
        aria-label="Abrir menú"
      >
        <IconoAdmin nombre="menu" tamano={22} />
      </button>

      <span className="admin-topbar__titulo">{titulo}</span>

      <div className="admin-topbar__derecha">
        <div className="admin-topbar__buscador">
          <IconoAdmin
            nombre="buscar"
            tamano={17}
            className="admin-topbar__buscador-icono"
          />
          <input
            type="search"
            placeholder="Buscar"
            aria-label="Buscar"
            autoComplete="off"
          />
        </div>

        <span className="admin-topbar__campana" aria-hidden="true">
          <IconoAdmin nombre="campana" tamano={20} />
        </span>

        <div className="admin-topbar__usuario">
          <span className="admin-avatar">{obtenerIniciales(perfil)}</span>
          <div className="admin-topbar__usuario-texto">
            <strong>{nombre}</strong>
            <span>{rol ?? 'Sin rol'}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--secundario btn--sm admin-topbar__salir"
          onClick={salir}
          disabled={saliendo}
          aria-label={saliendo ? 'Saliendo…' : 'Cerrar sesión'}
        >
          <IconoAdmin nombre="salir" tamano={16} />
          <span className="admin-topbar__salir-texto">
            {saliendo ? 'Saliendo…' : 'Cerrar sesión'}
          </span>
        </button>
      </div>
    </header>
  )
}
