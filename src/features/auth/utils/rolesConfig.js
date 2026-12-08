// Nombres EXACTOS de la tabla public.Roles
export const ROLES = {
  Administrador: {
    ruta: '/admin',
    mensaje: 'Inicio de sesión correcto. Esta es la vista del Administrador.',
  },
  Vendedor: {
    ruta: '/vendedor',
    mensaje: 'Inicio de sesión correcto. Esta es la vista del Vendedor.',
  },
  Tecnico: {
    ruta: '/tecnico',
    mensaje: 'Inicio de sesión correcto. Esta es la vista del Técnico.',
  },
  Miscelaneo: {
    ruta: '/miscelaneo',
    mensaje: 'Inicio de sesión correcto. Esta es la vista de Misceláneo.',
  },
}

export function rolValido(rol) {
  return Object.prototype.hasOwnProperty.call(ROLES, rol)
}

export function rutaPorRol(rol) {
  return rolValido(rol) ? ROLES[rol].ruta : '/login'
}