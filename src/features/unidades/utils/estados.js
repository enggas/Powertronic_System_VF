// Estados reales de las unidades individuales.
// productos_prearmado, monitores y mouse guardan el estado como text.
export const ESTADOS_UNIDAD = {
  disponible: 'Disponible',
  vendida: 'Vendida',
  reparacion: 'En reparación',
  baja: 'Baja',
}

export const etiquetaEstadoUnidad = (estado) => ESTADOS_UNIDAD[estado] ?? estado ?? '—'

// componentes.estado es boolean, por eso se maneja aparte.
export const ESTADOS_COMPONENTE = {
  activo: 'Activo',
  inactivo: 'Inactivo',
}
