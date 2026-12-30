// Nombres EXACTOS de la tabla public.roles
const PRODUCTOS = { to: '/productos', etiqueta: 'Productos', icono: 'caja' }

export const MENU_VENTAS = [
  { to: '/vendedor', etiqueta: 'Inicio', icono: 'inicio', end: true },
  { to: '/vendedor/nueva-venta', etiqueta: 'Nueva venta', icono: 'venta' },
  { to: '/vendedor/reparaciones', etiqueta: 'Reparaciones', icono: 'orden' },
  { to: '/vendedor/productos', etiqueta: 'Productos', icono: 'caja' },
  { to: '/vendedor/componentes', etiqueta: 'Componentes', icono: 'chip' },
  { to: '/vendedor/clientes', etiqueta: 'Clientes', icono: 'clientes' },
  { to: '/vendedor/facturas', etiqueta: 'Facturas', icono: 'factura' },
  { to: '/vendedor/abonos', etiqueta: 'Abonos', icono: 'abono' },
]

// Cotizaciones: solo Administrador y Vendedor (Tecnico y Miscelaneo no).
export const MENU_COTIZACIONES = [
  { to: '/admin/cotizaciones', etiqueta: 'Cotizaciones', icono: 'factura' },
]

// Operaciones de ventas que el Administrador también puede ejecutar,
// montadas bajo AdminLayout reutilizando las páginas del módulo Vendedor.
export const MENU_VENTAS_ADMIN = [
  ...MENU_COTIZACIONES,
  { to: '/admin/nueva-venta', etiqueta: 'Nueva venta', icono: 'venta' },
  { to: '/admin/reparaciones-venta', etiqueta: 'Facturar reparaciones', icono: 'orden' },
  { to: '/admin/clientes', etiqueta: 'Clientes', icono: 'clientes' },
  { to: '/admin/facturas-ventas', etiqueta: 'Facturas (ventas)', icono: 'factura' },
  { to: '/admin/abonos', etiqueta: 'Abonos', icono: 'abono' },
  { to: '/admin/productos-venta', etiqueta: 'Productos disponibles', icono: 'caja' },
  { to: '/admin/componentes-venta', etiqueta: 'Componentes disponibles', icono: 'chip' },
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
  Administrador: {
    inicio: '/admin',
    titulo: 'Panel de administración',
    menu: [PRODUCTOS, ...MENU_VENTAS_ADMIN],
  },
  Vendedor: {
    inicio: '/vendedor',
    titulo: 'Panel de ventas',
    menu: [...MENU_VENTAS, ...MENU_COTIZACIONES],
  },
  Tecnico: { inicio: '/tecnico', titulo: 'Panel técnico', menu: MENU_TECNICO },
  Miscelaneo: {
    inicio: '/vendedor',
    titulo: 'Panel de ventas y taller',
    menu: combinarMenus(MENU_VENTAS, MENU_TECNICO),
  },
}

export const TODOS_LOS_ROLES = Object.keys(ROLES)
export const ROLES_VENTAS = ['Vendedor', 'Miscelaneo']
export const ROLES_COTIZACIONES = ['Administrador', 'Vendedor']
export const ROLES_TECNICO = ['Tecnico', 'Miscelaneo']

export const rolValido = (rol) => Object.prototype.hasOwnProperty.call(ROLES, rol)
export const rutaPorRol = (rol) => (rolValido(rol) ? ROLES[rol].inicio : '/login')