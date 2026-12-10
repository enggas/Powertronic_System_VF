import { supabase } from '../../../config/supabaseClient'

const MENSAJES = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Debe confirmar su correo antes de ingresar.',
}

export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(MENSAJES[error.message] ?? 'No se pudo iniciar sesión. Intente de nuevo.')
  return data
}

export async function cerrarSesion() {
  await supabase.auth.signOut()
}

export async function obtenerPerfil(idAuth) {
  const { data, error } = await supabase
    .from('perfiles')
    .select('id_perfil, nombre, apellidos, estado, roles(id_rol, nombre)')
    .eq('id_auth', idAuth)
    .maybeSingle()

  if (error) throw error
  return data
}