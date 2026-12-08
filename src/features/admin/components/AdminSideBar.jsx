import { NavLink } from 'react-router-dom'
import { MENU_ADMIN } from '../utils/menuAdmin'

const claseLink = ({ isActive }) => `menu__link${isActive ? ' menu__link--activo' : ''}`

export default function AdminSideBar({ abierto, onNavegar }) {
  return (
    <aside className={`sidebar${abierto ? ' sidebar--abierto' : ''}`} aria-label="Menú principal">
      <div className="sidebar__marca">
        <span aria-hidden="true">⚡</span>
        <strong>Powertronic</strong>
      </div>

      <nav className="menu">
        <NavLink to="/admin" end className={claseLink} onClick={onNavegar}>
          <span aria-hidden="true">🏠</span> Inicio
        </NavLink>

        {MENU_ADMIN.map((grupo) => (
          <div key={grupo.grupo} className="menu__grupo">
            <p className="menu__titulo">{grupo.grupo}</p>
            {grupo.items.map((item) => (
              <NavLink
                key={item.id}
                to={`/admin/${item.id}`}
                className={claseLink}
                onClick={onNavegar}
              >
                <span aria-hidden="true">{item.icono}</span> {item.nombre}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  )
}