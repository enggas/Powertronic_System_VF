import { supabase } from '../../../config/supabaseClient'

// ======================================================================
// AJUSTA ESTOS NOMBRES SEGÚN EL RESULTADO DEL SQL DEL PASO 1
// ======================================================================
const COLUMNAS = {
  perfilAuth: 'id_auth', // columna en perfiles con el UUID de auth.users
  perfilRol: 'id_rol',   // columna en perfiles que apunta a roles
  rolId: 'id_rol',       // llave primaria de la tabla roles
}

function registrarError(contexto, error) {
  console.error(`[authService] ${contexto}`, {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  })
}

// Devuelve el primer valor definido entre varias posibles claves
function tomar(obj, ...claves) {
  for (const clave of claves) {
    if (obj?.[clave] !== undefined) return obj[clave]
  }
  return null
}

function normalizarPerfil(perfil, nombreRol) {
  const nombre = tomar(perfil, 'nombre', 'nombres') ?? ''
  const apellidos = tomar(perfil, 'apellidos', 'apellido') ?? ''

  return {
    id: tomar(perfil, 'id_perfil', 'idperfiles', 'id'),
    nombre,
    apellidos,
    nombreCompleto: `${nombre} ${apellidos}`.trim(),
    telefono: tomar(perfil, 'telefono'),
    direccion: tomar(perfil, 'direccion'),
    idRol: perfil[COLUMNAS.perfilRol] ?? null,
    rol: nombreRol ?? null,
    activo: tomar(perfil, 'estado', 'activo') ?? true,
  }
}

async function obtenerNombreRol(idRol) {
  if (idRol === null || idRol === undefined) return null

  const { data, error } = await supabase
    .from('roles')
    .select('*')
    .eq(COLUMNAS.rolId, idRol)
    .maybeSingle()

  if (error) {
    registrarError('Error al leer rol', error)
    return null
  }
  return tomar(data, 'nombre', 'nombre_rol')
}

export async function obtenerPerfil(idAuth) {
  const { data: perfil, error } = await supabase
    .from('perfiles')
    .select('*')
    .eq(COLUMNAS.perfilAuth, idAuth)
    .maybeSingle()

  if (error) {
    registrarError('Error al leer perfil', error)
    throw new Error('No se pudo cargar tu perfil. Intenta de nuevo.')
  }
  if (!perfil) return null

  const nombreRol = await obtenerNombreRol(perfil[COLUMNAS.perfilRol])
  return normalizarPerfil(perfil, nombreRol)
}

export async function iniciarSesion(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })

  if (error) {
    registrarError('Error de inicio de sesión', error)
    if (error.message?.includes('Invalid login credentials')) {
      throw new Error('Correo o contraseña incorrectos.')
    }
    if (error.message?.includes('Email not confirmed')) {
      throw new Error('Debes confirmar tu correo antes de ingresar.')
    }
    throw new Error('No se pudo iniciar sesión. Intenta de nuevo.')
  }

  const perfil = await obtenerPerfil(data.user.id)

  if (!perfil) {
    await supabase.auth.signOut()
    throw new Error('Tu cuenta no tiene un perfil asignado. Contacta al administrador.')
  }
  if (!perfil.activo) {
    await supabase.auth.signOut()
    throw new Error('Tu cuenta está desactivada. Contacta al administrador.')
  }
  if (!perfil.rol) {
    await supabase.auth.signOut()
    throw new Error('Tu cuenta aún no tiene un rol asignado. Contacta al administrador.')
  }

  return { usuario: data.user, perfil }
}

export async function obtenerSesionActual() {
  const { data, error } = await supabase.auth.getSession()
  if (error) {
    registrarError('Error al obtener sesión', error)
    return null
  }
  if (!data.session) return null

  const perfil = await obtenerPerfil(data.session.user.id)
  return perfil ? { usuario: data.session.user, perfil } : null
}

export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    registrarError('Error al cerrar sesión', error)
    throw new Error('No se pudo cerrar la sesión.')
  }
}