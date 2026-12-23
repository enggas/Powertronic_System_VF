/**
 * Interpretación única del estado de una factura en el módulo vendedor.
 *
 * Reglas, en orden de prioridad:
 *   anulada = true                      -> ANULADA (la factura fue invalidada)
 *   anulada = false, cancelada = true    -> CANCELADA (pagada por completo)
 *   anulada = false, cancelada = false   -> PENDIENTE (tiene saldo por pagar)
 *
 * Solo lee los campos de la factura: no los modifica ni cambia su significado.
 */
export const ESTADO_FACTURA = {
  ANULADA: 'anulada',
  CANCELADA: 'cancelada',
  PENDIENTE: 'pendiente',
}

const PRESENTACION = {
  [ESTADO_FACTURA.ANULADA]: { texto: 'Anulada', clase: 'estado--anulada' },
  [ESTADO_FACTURA.CANCELADA]: { texto: 'Cancelada', clase: 'estado--cancelada' },
  [ESTADO_FACTURA.PENDIENTE]: { texto: 'Pendiente', clase: 'estado--pendiente' },
}

/**
 * Devuelve { clave, texto, clase } para una factura.
 * La condición de anulada tiene prioridad sobre la de cancelada.
 */
export function obtenerEstadoFactura(factura) {
  const anulada = factura?.anulada === true
  const cancelada = factura?.cancelada === true

  const clave = anulada
    ? ESTADO_FACTURA.ANULADA
    : cancelada
      ? ESTADO_FACTURA.CANCELADA
      : ESTADO_FACTURA.PENDIENTE

  return { clave, ...PRESENTACION[clave] }
}

/**
 * Una factura puede recibir abonos solo si está PENDIENTE y aún tiene saldo.
 * Las facturas anuladas o canceladas nunca reciben abonos.
 */
export function puedeAbonarFactura(factura, saldo) {
  return (
    obtenerEstadoFactura(factura).clave === ESTADO_FACTURA.PENDIENTE &&
    Number(saldo) > 0
  )
}
