import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { useSesion } from '../../auth/hooks/useSession'
import Icono from '../../admin/components/Icono'
import { ROLES_TECNICO, MENU_TECNICO } from '../../auth/utils/rolesConfig'
import '../tecnico.css'

// Incluye la entrada "Inicio" (/tecnico, TecnicoInicioPage) del menú lateral.
const ENLACES = MENU_TECNICO

export default function TecnicoLayout() {
  const { perfil, rol, cerrarSesion } = useSesion()
  const esTecnico = ROLES_TECNICO.includes(rol ?? '')
  const [menuAbierto, setMenuAbierto] = useState(false)

  const enlaces =
    rol === 'Miscelaneo'
      ? [...ENLACES, { to: '/vendedor', etiqueta: 'Panel de ventas', icono: 'venta' }]
      : ENLACES

  if (!esTecnico) {
    return null
  }

  const alternarMenu = () => setMenuAbierto((abierto) => !abierto)
  const cerrarMenu = () => setMenuAbierto(false)

  return (
    <div className="layout-tecnico">
      {menuAbierto && (
        <div className="sidebar-tecnico-fondo" onClick={cerrarMenu} aria-hidden="true" />
      )}
      <aside
        className={`sidebar-tecnico ${menuAbierto ? 'sidebar-tecnico--abierto' : ''}`}
        aria-label="Menú técnico"
      >
        <div className="sidebar-tecnico__marca">
          <span>Powertronic</span>
          <button
            type="button"
            className="sidebar-tecnico__cerrar"
            onClick={cerrarMenu}
            aria-label="Cerrar menú"
          >
            ×
          </button>
        </div>
        <nav className="sidebar-tecnico__nav">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.to}
              to={enlace.to}
              className="sidebar-tecnico__enlace"
              end={enlace.end}
            >
              <Icono nombre={enlace.icono} tamano={20} />
              <span>{enlace.etiqueta}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-tecnico__pie">
          <button type="button" className="btn btn--texto btn--sm" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="layout-tecnico__principal">
        <header className="topbar-tecnico">
          <button
            type="button"
            className="btn-menu-tecnico"
            onClick={alternarMenu}
            aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuAbierto}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="topbar-tecnico__titulo">Panel técnico</div>
          <div className="topbar-tecnico__usuario">
            <span className="topbar-tecnico__nombre">{perfil?.nombre ?? 'Usuario'}</span>
            <span className="topbar-tecnico__rol">{perfil?.roles?.nombre ?? ''}</span>
          </div>
        </header>

        <main className="layout-tecnico__contenido">
          <Outlet />
        </main>
      </div>
    </div>
  )
}



