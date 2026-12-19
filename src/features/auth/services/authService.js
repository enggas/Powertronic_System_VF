import { supabase } from '../../../config/supabaseClient'

const MENSAJES = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Debe confirmar su correo antes de ingresar.',
}

export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.message?.includes('Failed to fetch')) {
      throw new Error('Sin conexión con el servidor. Revise su internet e intente de nuevo.')
    }
    throw new Error(MENSAJES[error.message] ?? 'No se pudo iniciar sesión. Intente de nuevo.')
  }
  return data
}

export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    // No se deja al usuario con una sesión local si el servidor no respondió.
    console.error('No se pudo cerrar la sesión en el servidor:', error)
    await supabase.auth.signOut({ scope: 'local' })
  }
}

/**
 * Perfil del usuario autenticado con su rol y sucursal.
 * La relación con sucursal se desambigua porque perfiles y sucursal tienen
 * dos claves foráneas cruzadas (perfiles.id_sucursal y sucursal.encargado).
 */
export async function obtenerPerfil(idAuth) {
  const { data, error } = await supabase
    .from('perfiles')
    .select(`
      id_perfil, nombre, apellidos, estado, id_sucursal,
      roles(id_rol, nombre, estado),
      sucursal!perfiles_id_sucursal_fkey(nombre_sucursal)
    `)
    .eq('id_auth', idAuth)
    .maybeSingle()

  if (error) throw error
  return data
}
