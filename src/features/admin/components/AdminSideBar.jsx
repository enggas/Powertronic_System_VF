import { Fragment } from 'react'
import { NavLink } from 'react-router-dom'
import { useSesion } from '../../auth/hooks/useSession'
import { MENU_VENTAS, MENU_VENTAS_ADMIN, MENU_COTIZACIONES } from '../../auth/utils/rolesConfig'
import { obtenerIniciales } from '../utils/iniciales'
import IconoAdmin, { MarcaPowertronic } from './AdminIconos'

// Menú administrativo exclusivo del rol Administrador.
const ENLACES_ADMIN = [
  { to: '/admin', etiqueta: 'Panel principal', icono: 'panel', end: true },
  { to: '/productos', etiqueta: 'Productos', icono: 'productos' },
  { to: '/admin/inventario', etiqueta: 'Inventario', icono: 'inventario' },
  { to: '/admin/componentes', etiqueta: 'Componentes', icono: 'componentes' },
  { to: '/admin/usuarios', etiqueta: 'Usuarios', icono: 'usuarios' },
  { to: '/admin/sucursales', etiqueta: 'Sucursales', icono: 'sucursales' },
  { to: '/admin/compras', etiqueta: 'Compras', icono: 'compras' },
  { to: '/admin/facturas', etiqueta: 'Facturas', icono: 'facturas' },
  { to: '/admin/reparaciones', etiqueta: 'Reparaciones', icono: 'reparaciones' },
  { to: '/admin/configuracion', etiqueta: 'Configuración', icono: 'configuracion' },
]

// Operaciones del Vendedor que el Administrador también puede ejecutar.
const ENLACES_VENTAS_ADMIN = MENU_VENTAS_ADMIN.map((e) => ({
  to: e.to,
  etiqueta: e.etiqueta,
  icono: e.icono,
}))

// Cuando el Vendedor consulta cotizaciones, conserva únicamente su menú.
const ENLACES_VENDEDOR = [
  ...MENU_COTIZACIONES,
  { to: '/vendedor', etiqueta: 'Inicio ventas', icono: 'inicio', end: true },
  ...MENU_VENTAS.filter((e) => e.to !== '/vendedor').map((e) => ({
    to: e.to,
    etiqueta: e.etiqueta,
    icono: e.icono,
  })),
]

export default function AdminSideBar({
  abierto,
  colapsado = false,
  onCerrar,
  onToggleColapsar,
}) {
  const { perfil, rol, esAdmin } = useSesion()
  const nombre =
    [perfil?.nombre, perfil?.apellidos].filter(Boolean).join(' ').trim() ||
    (esAdmin ? 'Administrador' : 'Usuario')
  const grupos = esAdmin
    ? [ENLACES_ADMIN, ENLACES_VENTAS_ADMIN]
    : [ENLACES_VENDEDOR]

  return (
    <>
      {abierto && (
        <div className="admin-sidebar-fondo" onClick={onCerrar} aria-hidden="true" />
      )}
      <aside
        className={`admin-sidebar ${abierto ? 'admin-sidebar--abierto' : ''} ${
          colapsado ? 'admin-sidebar--colapsado' : ''
        }`}
        aria-label="Menú principal"
      >
        <div className="admin-sidebar__marca">
          <div className="admin-sidebar__logo">
            <MarcaPowertronic tamano={32} />
            <span className="admin-sidebar__marca-texto">Powertronic</span>
          </div>
          <button
            type="button"
            className="admin-sidebar__cerrar"
            onClick={onCerrar}
            aria-label="Cerrar menú"
          >
            <IconoAdmin nombre="cerrar" tamano={20} />
          </button>
        </div>

        <nav className="admin-sidebar__nav">
          {grupos.map((enlaces, indiceGrupo) => (
            <Fragment key={indiceGrupo}>
              {indiceGrupo > 0 && (
                <div className="admin-sidebar__separador" aria-hidden="true" />
              )}
              {enlaces.map((enlace) => (
                <NavLink
                  key={enlace.to}
                  to={enlace.to}
                  end={enlace.end}
                  className={({ isActive }) =>
                    `admin-sidebar__enlace${
                      isActive ? ' admin-sidebar__enlace--activo' : ''
                    }`
                  }
                  onClick={onCerrar}
                  title={colapsado ? enlace.etiqueta : undefined}
                  aria-label={enlace.etiqueta}
                >
                  <IconoAdmin nombre={enlace.icono} tamano={19} />
                  <span className="admin-sidebar__etiqueta">{enlace.etiqueta}</span>
                </NavLink>
              ))}
            </Fragment>
          ))}
        </nav>

        <div className="admin-sidebar__pie">
          <div className="admin-sidebar__usuario">
            <span className="admin-avatar admin-avatar--sidebar">
              {obtenerIniciales(perfil)}
            </span>
            <div className="admin-sidebar__usuario-texto">
              <strong>{nombre}</strong>
              <span>{rol ?? 'Sin rol'}</span>
            </div>
          </div>
          <button
            type="button"
            className="admin-sidebar__toggle"
            onClick={onToggleColapsar}
            aria-label={colapsado ? 'Expandir menú' : 'Contraer menú'}
            title={colapsado ? 'Expandir menú' : 'Contraer menú'}
            aria-expanded={!colapsado}
          >
            <IconoAdmin
              nombre={colapsado ? 'chevron-derecha' : 'chevron-izquierda'}
              tamano={18}
            />
          </button>
        </div>
      </aside>
    </>
  )
}
