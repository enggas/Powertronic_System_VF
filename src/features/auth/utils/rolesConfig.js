// Nombres EXACTOS de la tabla public.roles
const PRODUCTOS = { to: '/productos', etiqueta: 'Productos', icono: 'caja' }

const MENU_VENTAS = [
  { to: '/vendedor', etiqueta: 'Inicio', icono: 'inicio', end: true },
  { to: '/vendedor/nueva-venta', etiqueta: 'Nueva venta', icono: 'venta' },
  { to: '/vendedor/productos', etiqueta: 'Productos', icono: 'caja' },
  { to: '/vendedor/componentes', etiqueta: 'Componentes', icono: 'chip' },
  { to: '/vendedor/clientes', etiqueta: 'Clientes', icono: 'clientes' },
  { to: '/vendedor/facturas', etiqueta: 'Facturas', icono: 'factura' },
  { to: '/vendedor/abonos', etiqueta: 'Abonos', icono: 'abono' },
]

export const ROLES = {
  Administrador: { inicio: '/productos', titulo: 'Panel de administración', menu: [PRODUCTOS] },
  Vendedor: { inicio: '/vendedor', titulo: 'Panel de ventas', menu: MENU_VENTAS },
  Tecnico: { inicio: '/productos', titulo: 'Panel técnico', menu: [PRODUCTOS] },
  Miscelaneo: { inicio: '/vendedor', titulo: 'Panel de ventas y taller', menu: MENU_VENTAS },
}

export const TODOS_LOS_ROLES = Object.keys(ROLES)
export const ROLES_VENTAS = ['Vendedor', 'Miscelaneo']

export const rolValido = (rol) => Object.prototype.hasOwnProperty.call(ROLES, rol)
export const rutaPorRol = (rol) => (rolValido(rol) ? ROLES[rol].inicio : '/login')