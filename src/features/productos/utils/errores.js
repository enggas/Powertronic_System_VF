const GENERICO = 'Ocurrió un error inesperado. Intente de nuevo.'

const esErrorDeSesion = (error, codigo) =>
  error.status === 401 ||
  codigo === 'PGRST301' ||
  /jwt|session|sesión/i.test(error.message ?? '')

const esErrorDePermiso = (error, codigo) =>
  error.status === 403 || codigo === '42501' || codigo === 'PGRST302'

/**
 * Traduce errores de Supabase/PostgreSQL a mensajes para el usuario.
 * El detalle técnico se conserva en la consola para depuración.
 */
export function mensajeError(error, porDefecto = GENERICO) {
  if (!error) return porDefecto

  console.error('[Supabase]', {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
    status: error.status,
  })

  const codigo = error.code === undefined || error.code === null ? '' : String(error.code)

  if (esErrorDeSesion(error, codigo)) {
    return 'Tu sesión ha expirado. Inicia sesión nuevamente.'
  }

  if (error.message?.includes('Failed to fetch')) {
    return 'Sin conexión con el servidor. Revise su internet e intente de nuevo.'
  }

  if (esErrorDePermiso(error, codigo)) {
    return 'No tienes permisos para realizar esta operación.'
  }

  switch (codigo) {
    case '23505':
      return 'Ya existe un registro con esa información.'
    case '23503':
      return 'Este registro está relacionado con otros datos y no puede modificarse o eliminarse.'
    case '23502':
      return 'Completa los campos obligatorios antes de continuar.'
    case '23514':
      return 'Alguno de los valores no cumple las reglas del sistema. Revise los datos.'
    case '22P02':
      return 'Hay un valor con formato no válido. Revise los números ingresados.'
    case 'PGRST202':
      // Función inexistente en la BD: suele significar un script SQL pendiente de ejecutar.
      return 'La operación no está disponible en la base de datos todavía. Avise al administrador: hay un script SQL pendiente de ejecutar.'
    case 'P0001':
      // Mensajes de validación escritos por las funciones SQL del proyecto.
      return error.message || porDefecto
    default:
      break
  }

  // Errores propios del frontend (validaciones): no tienen código de Supabase.
  const esErrorTecnico = codigo !== '' || error.status !== undefined || error.details || error.hint
  if (!esErrorTecnico && error.message) return error.message

  return porDefecto
}
