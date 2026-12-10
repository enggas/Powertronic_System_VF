export function mensajeError(error, porDefecto = 'Ocurrió un error inesperado. Intente de nuevo.') {
  if (!error) return porDefecto
  if (error.message?.includes('Failed to fetch')) {
    return 'Sin conexión con el servidor. Revise su internet e intente de nuevo.'
  }

  switch (error.code) {
    case '42501':
      return 'No tiene permisos para realizar esta acción.'
    case '23505':
      return 'Ya existe un registro con esos datos.'
    case '23503':
      return 'El registro está relacionado con otros datos y no se puede modificar de esa forma.'
    case '22P02':
      return 'Hay un valor con formato no válido. Revise los números ingresados.'
    case 'P0001':
      return error.message // Mensajes de validación de las funciones SQL
    default:
      return error.message || porDefecto
  }
}