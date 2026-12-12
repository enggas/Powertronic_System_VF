import { NavLink } from 'react-router-dom'
import { useSesion } from '../../auth/hooks/useSession'
import { ROLES } from '../../auth/utils/rolesConfig'
import Icono from './Icono'

export default function AdminSideBar({ abierto, onCerrar }) {
  const { rol } = useSesion()
  const enlaces = ROLES[rol]?.menu ?? []

  return (
    <>
      {abierto && <div className="sidebar-fondo" onClick={onCerrar} aria-hidden="true" />}
      <aside className={`sidebar ${abierto ? 'sidebar--abierto' : ''}`} aria-label="Menú principal">
        <div className="sidebar__marca">
          <span>Powertronic</span>
          <button type="button" className="btn-icono sidebar__cerrar" onClick={onCerrar} aria-label="Cerrar menú">
            ×
          </button>
        </div>
        <nav className="sidebar__nav">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.to}
              to={enlace.to}
              end={enlace.end}
              className="sidebar__enlace"
              onClick={onCerrar}
            >
              <Icono nombre={enlace.icono} />
              {enlace.etiqueta}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}