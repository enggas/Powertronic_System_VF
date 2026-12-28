// Nombres EXACTOS de la tabla public.roles
const PRODUCTOS = { to: '/productos', etiqueta: 'Productos', icono: 'caja' }

const MENU_VENTAS = [
  { to: '/vendedor', etiqueta: 'Inicio', icono: 'inicio', end: true },
  { to: '/vendedor/nueva-venta', etiqueta: 'Nueva venta', icono: 'venta' },
  { to: '/vendedor/reparaciones', etiqueta: 'Reparaciones', icono: 'orden' },
  { to: '/vendedor/productos', etiqueta: 'Productos', icono: 'caja' },
  { to: '/vendedor/componentes', etiqueta: 'Componentes', icono: 'chip' },
  { to: '/vendedor/clientes', etiqueta: 'Clientes', icono: 'clientes' },
  { to: '/vendedor/facturas', etiqueta: 'Facturas', icono: 'factura' },
  { to: '/vendedor/abonos', etiqueta: 'Abonos', icono: 'abono' },
]

export const MENU_TECNICO = [
  { to: '/tecnico', etiqueta: 'Inicio', icono: 'inicio', end: true },
  { to: '/tecnico/ordenes', etiqueta: 'Mis órdenes', icono: 'orden' },
  { to: '/tecnico/ordenes/disponibles', etiqueta: 'Órdenes disponibles', icono: 'orden' },
  { to: '/tecnico/entregadas', etiqueta: 'Órdenes entregadas', icono: 'entrega' },
  { to: '/tecnico/componentes', etiqueta: 'Componentes y repuestos', icono: 'repuesto' },
]

// Menú sin enlaces repetidos, para el rol que combina ventas y taller.
const combinarMenus = (...menus) => {
  const vistos = new Set()
  return menus.flat().filter((enlace) => {
    if (vistos.has(enlace.to)) return false
    vistos.add(enlace.to)
    return true
  })
}

export const ROLES = {
  Administrador: { inicio: '/productos', titulo: 'Panel de administración', menu: [PRODUCTOS] },
  Vendedor: { inicio: '/vendedor', titulo: 'Panel de ventas', menu: MENU_VENTAS },
  Tecnico: { inicio: '/tecnico', titulo: 'Panel técnico', menu: MENU_TECNICO },
  Miscelaneo: {
    inicio: '/vendedor',
    titulo: 'Panel de ventas y taller',
    menu: combinarMenus(MENU_VENTAS, MENU_TECNICO),
  },
}

export const TODOS_LOS_ROLES = Object.keys(ROLES)
export const ROLES_VENTAS = ['Vendedor', 'Miscelaneo']
export const ROLES_TECNICO = ['Tecnico', 'Miscelaneo']

export const rolValido = (rol) => Object.prototype.hasOwnProperty.call(ROLES, rol)
export const rutaPorRol = (rol) => (rolValido(rol) ? ROLES[rol].inicio : '/login')