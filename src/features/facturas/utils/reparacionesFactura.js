/* --------------------------------------------------------------------------
   Reglas puras de reparaciones facturables (sin acceso a Supabase).
   Reutilizadas por servicios, componentes y pruebas unitarias.
   -------------------------------------------------------------------------- */

export const ESTADOS_REPARACION = {
  pendiente: 'Pendiente',
  diagnostico: 'Diagnóstico',
  en_proceso: 'En proceso',
  completado: 'Completado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

const numero = (valor) => Number(valor) || 0

export function estadoReparacionPorBooleans(estado) {
  if (!estado) return 'pendiente'
  if (estado.entregado) return 'entregado'
  if (estado.finalizado) return 'completado'
  if (estado.en_proceso) return 'en_proceso'
  if (estado.diagnostico) return 'diagnostico'
  return 'pendiente'
}

/** Total actual de repuestos de una orden (costo unitario × cantidad). */
export function totalRepuestosOrden(detalles = []) {
  return (detalles ?? []).reduce(
    (suma, d) => suma + numero(d.costo_repuesto_cs) * Math.max(1, numero(d.cantidad) || 1),
    0,
  )
}

/**
 * Importe facturable de una orden:
 *   - Si ya fue facturada (monto_facturable_congelado), conserva ese importe.
 *   - Si no, calcula mano de obra + repuestos registrados por el técnico.
 */
export function montoFacturableReparacion(orden) {
  if (orden?.monto_facturable_congelado === true && orden?.monto_facturable_cs != null) {
    return numero(orden.monto_facturable_cs)
  }
  return Math.round((numero(orden?.costo_cs) + totalRepuestosOrden(orden?.det_reparaciones)) * 100) / 100
}
