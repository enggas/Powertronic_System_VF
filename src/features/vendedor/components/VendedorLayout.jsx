import { Outlet, NavLink } from 'react-router-dom'
import { useSesion } from '../../auth/hooks/useSession'
import { MENU_COTIZACIONES } from '../../auth/utils/rolesConfig'
import Icono from '../../admin/components/Icono'
import '../vendedor.css'

const ENLACES = [
  { to: '/vendedor', etiqueta: 'Inicio', icono: 'inicio', end: true },
  { to: '/vendedor/nueva-venta', etiqueta: 'Nueva venta', icono: 'venta' },
  { to: '/vendedor/reparaciones', etiqueta: 'Reparaciones', icono: 'orden' },
  { to: '/vendedor/productos', etiqueta: 'Productos', icono: 'caja' },
  { to: '/vendedor/componentes', etiqueta: 'Componentes', icono: 'chip' },
  { to: '/vendedor/clientes', etiqueta: 'Clientes', icono: 'clientes' },
  { to: '/vendedor/facturas', etiqueta: 'Facturas', icono: 'factura' },
  { to: '/vendedor/abonos', etiqueta: 'Abonos', icono: 'abono' },
]

export default function VendedorLayout() {
  const { perfil, rol, cerrarSesion } = useSesion()
  const enlaces =
    rol === 'Vendedor'
      ? [...ENLACES, ...MENU_COTIZACIONES]
      : rol === 'Miscelaneo'
        ? [...ENLACES, { to: '/tecnico', etiqueta: 'Panel técnico', icono: 'orden' }]
        : ENLACES

  return (
    <div className="layout-vendedor">
      <aside className="sidebar-vendedor" aria-label="Menú de ventas">
        <div className="sidebar-vendedor__marca">
          <span>Powertronic</span>
        </div>
        <nav className="sidebar-vendedor__nav">
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.to}
              to={enlace.to}
              className="sidebar-vendedor__enlace"
              end={enlace.to === '/vendedor'}
            >
              <Icono nombre={enlace.icono} tamano={20} />
              <span>{enlace.etiqueta}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-vendedor__pie">
          <button type="button" className="btn btn--texto btn--sm" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="layout-vendedor__principal">
        <header className="topbar-vendedor">
          <div className="topbar-vendedor__titulo">Panel de ventas</div>
          <div className="topbar-vendedor__usuario">
            <span className="topbar-vendedor__nombre">{perfil?.nombre ?? 'Usuario'}</span>
            <span className="topbar-vendedor__rol">{perfil?.roles?.nombre ?? ''}</span>
          </div>
        </header>

        <main className="layout-vendedor__contenido">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
