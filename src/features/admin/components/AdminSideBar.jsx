import { NavLink } from 'react-router-dom'

const IconoPanel = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="9" y1="21" x2="9" y2="9" />
  </svg>
)

const IconoInventario = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="24" cy="4" r="20" stroke="#333" stroke-width="1" />
    <path d="M20 4v16M4 4v16M12 4v16" />
  </svg>
)

const IconoUsuarios = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
)

const IconoSucursales = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <path d="M7 2v10" />
    <path d="M17 2v10" />
    <line x1="12" y1="2" x2="12" y2="12" />
  </svg>
)

const IconoCompras = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="8" cy="5" r="1" />
    <circle cx="8" cy="18" r="1" />
    <path d="M21 15H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2" />
    <path d="M16 14h2" />
    <path d="M8 14h2" />
    <path d="M12 14h2" />
  </svg>
)

const IconoFacturas = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6" />
  </svg>
)

const IconoReparaciones = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M16 4.168a4 4 0 011.416.577m2.583 1.028a4 4 0 01-1.416 1.577m0 0a4 4 0 01-5.583 1.577M8 4l-4 4m0 0l-4 4m4-4m4 4l4 4m4-4m-4 4v3m0 0l4 4m4-4m-4-4V4" />
  </svg>
)

const IconoConfiguracion = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-1A1.65 1.65 0 0 0 9 14.4a1.65 1.65 0 0 0-1.82-.33l-.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h1a1.65 1.65 0 0 0 1-1.51 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v1a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-1a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
)

const ENLACES = [
  { to: '/admin', etiqueta: 'Panel principal', icono: IconoPanel },
  { to: '/productos', etiqueta: 'Productos', icono: IconoInventario },
  { to: '/admin/inventario', etiqueta: 'Inventario', icono: IconoInventario },
  { to: '/admin/componentes', etiqueta: 'Componentes', icono: IconoInventario },
  { to: '/admin/usuarios', etiqueta: 'Usuarios', icono: IconoUsuarios },
  { to: '/admin/sucursales', etiqueta: 'Sucursales', icono: IconoSucursales },
  { to: '/admin/compras', etiqueta: 'Compras', icono: IconoCompras },
  { to: '/admin/facturas', etiqueta: 'Facturas', icono: IconoFacturas },
  { to: '/admin/reparaciones', etiqueta: 'Reparaciones', icono: IconoReparaciones },
  { to: '/admin/configuracion', etiqueta: 'Configuración', icono: IconoConfiguracion },
]

export default function AdminSideBar({ abierto, onCerrar }) {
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
          {ENLACES.map((enlace) => (
            <NavLink
              key={enlace.to}
              to={enlace.to}
              className="sidebar__enlace"
              onClick={onCerrar}
            >
              {enlace.icono}
              <span className="sidebar__etiqueta">{enlace.etiqueta}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}