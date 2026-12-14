import { NavLink } from 'react-router-dom'

const IconoCaja = (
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
    <path d="M21 8l-9-5-9 5 9 5 9-5z" />
    <path d="M3 8v8l9 5 9-5V8" />
    <path d="M12 13v8" />
  </svg>
)

const IconoChip = (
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
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
  </svg>
)

const IconoPrecio = (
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
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12" y2="16" />
  </svg>
)

const ENLACES = [
  { to: '/productos', etiqueta: 'Productos', icono: IconoCaja },
  { to: '/componentes', etiqueta: 'Componentes', icono: IconoChip },
  { to: '/componentes/precios', etiqueta: 'Precios de componentes', icono: IconoPrecio },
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
            <NavLink key={enlace.to} to={enlace.to} className="sidebar__enlace" onClick={onCerrar}>
              {enlace.icono}
              {enlace.etiqueta}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}