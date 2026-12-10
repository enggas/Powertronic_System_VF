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

const ENLACES = [{ to: '/productos', etiqueta: 'Productos', icono: IconoCaja }]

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