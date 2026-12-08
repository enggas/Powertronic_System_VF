import { supabase } from '../../../config/supabaseClient'
import { rolValido } from '../utils/rolesConfig'

function traducirError(mensaje = '') {
  const m = mensaje.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (m.includes('email not confirmed')) return 'Debes confirmar tu correo antes de entrar.'
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'No hay conexión con el servidor. Revisa tu internet.'
  return 'No se pudo iniciar sesión. Intenta de nuevo.'
}

// Lee el perfil + nombre del rol del usuario autenticado.
// Devuelve { perfil, error }
export async function cargarPerfil(userId) {
  const { data, error } = await supabase
    .from('perfiles')
    .select('idperfiles, nombre, apellidos, estado, roles ( nombre )')
    .eq('idauth', userId)
    .maybeSingle()

  if (error) return { perfil: null, error: 'No se pudo leer tu perfil. Intenta de nuevo.' }
  if (!data) return { perfil: null, error: 'Tu cuenta no tiene un perfil asociado.' }
  if (!data.estado) return { perfil: null, error: 'Tu cuenta está inactiva. Contacta al administrador.' }

  const rol = data.roles?.nombre
  if (!rol) return { perfil: null, error: 'Tu cuenta aún no tiene un rol asignado.' }
  if (!rolValido(rol)) return { perfil: null, error: 'Tu rol no es reconocido por el sistema.' }

  return {
    perfil: {
      id: data.idperfiles,
      nombre: data.nombre,
      apellidos: data.apellidos,
      rol,
    },
    error: null,
  }
}

export async function iniciarSesion(correo, clave) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: correo,
    password: clave,
  })
  if (error) return { perfil: null, error: traducirError(error.message) }

  const resultado = await cargarPerfil(data.user.id)
  if (resultado.error) {
    await supabase.auth.signOut() // no dejamos sesión abierta si no tiene perfil/rol válido
  }
  return resultado
}

// Para rutas protegidas al recargar la página
// Devuelve { perfil, error, sinSesion }
export async function obtenerSesionActual() {
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) return { perfil: null, error: null, sinSesion: true }

  const resultado = await cargarPerfil(user.id)
  if (resultado.error) await supabase.auth.signOut()
  return { ...resultado, sinSesion: false }
}

export async function cerrarSesion() {
  await supabase.auth.signOut()
}