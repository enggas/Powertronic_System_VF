/**
 * Reglas de facturación de órdenes de reparación (Módulo Vendedor).
 *
 * Responsabilidades (una sola fuente de verdad, reutilizada por la página):
 *   - Interpretar el estado de facturación de una orden.
 *   - Decidir si una orden puede facturarse y por qué no.
 *   - Calcular los totales con la regla acordada: las reparaciones no
 *     generan IVA (el IVA 15% se aplica solo a productos y componentes),
 *     y su equivalente en dólares según la tasa de cambio de la factura.
 *
 * Datos que consume (registrados por el Técnico, sin modificar su módulo):
 *   - reparaciones.costo_cs          -> costo de mano de obra en córdobas.
 *   - reparaciones.mano_obra_definida-> flag que mantiene la base de datos:
 *      la columna se pone en true por trigger cada vez que el Técnico escribe
 *      el costo (reparaciones.costo_cs). Distingue un costo de 0 definido
 *      explícitamente de un costo que todavía no se ha definido; por eso NO
 *      se decide con una comparación numérica mayor que cero.
 *   - det_reparaciones[]             -> repuestos usados (costo_repuesto_cs
 *      unitario por cantidad).
 */

/** IVA aplicable a productos y componentes (las reparaciones están exentas). */
export const TASA_IVA = 0.15

export const ESTADO_FACTURACION = {
  FACTURADA: 'facturada',
  PENDIENTE: 'pendiente',
  SIN_MANO_OBRA: 'sin_mano_obra',
}

const PRESENTACION = {
  [ESTADO_FACTURACION.FACTURADA]: {
    texto: 'Facturada',
    clase: 'estado--facturada',
  },
  [ESTADO_FACTURACION.PENDIENTE]: {
    texto: 'Por facturar',
    clase: 'estado--pendiente',
  },
  [ESTADO_FACTURACION.SIN_MANO_OBRA]: {
    texto: 'Espera al técnico',
    clase: 'estado--sin-mano-obra',
  },
}

/**
 * Estado de facturación de una orden.
 * La factura asociada (reparaciones.id_factura) tiene prioridad: una orden
 * facturada ya no se puede volver a facturar.
 */
export function estadoFacturacionReparacion(reparacion) {
  if (reparacion?.id_factura != null) return ESTADO_FACTURACION.FACTURADA
  if (reparacion?.mano_obra_definida !== true) return ESTADO_FACTURACION.SIN_MANO_OBRA
  return ESTADO_FACTURACION.PENDIENTE
}

/** Solo las órdenes con mano de obra definida y sin factura pueden facturarse. */
export function puedeFacturarReparacion(reparacion) {
  return estadoFacturacionReparacion(reparacion) === ESTADO_FACTURACION.PENDIENTE
}

/** { clave, texto, clase } para pintar el badge de facturación. */
export function presentacionFacturacion(reparacion) {
  const clave = estadoFacturacionReparacion(reparacion)
  return { clave, ...PRESENTACION[clave] }
}

/**
 * Motivo por el que una orden no puede facturarse ('' si puede).
 * Lo muestra la interfaz y el backend valida la misma regla.
 */
export function motivoBloqueoReparacion(reparacion) {
  if (reparacion?.id_factura != null) {
    return 'Esta orden ya tiene una factura asociada.'
  }
  if (reparacion?.mano_obra_definida !== true) {
    return 'El técnico todavía no ha definido el costo de mano de obra. La orden podrá facturarse cuando lo registre.'
  }
  return ''
}

/** Total en córdobas de los repuestos usados (costo unitario por cantidad). */
export function totalRepuestosReparacion(lineas = []) {
  return (lineas ?? []).reduce(
    (suma, linea) =>
      suma + Number(linea.costo_repuesto_cs || 0) * Math.max(1, Number(linea.cantidad || 1)),
    0,
  )
}

const redondear = (valor) => Math.round(valor * 100) / 100

/**
 * Totales de la reparación: mano de obra + repuestos sin IVA (las reparaciones
 * no están sujetas al IVA de los productos) y montos en dólares según la tasa.
 */
export function calcularTotalesReparacion({ manoObra = 0, repuestos = 0, tasaCambio = 0 }) {
  const tasa = Number(tasaCambio)
  const tasaValida = Number.isFinite(tasa) && tasa > 0

  const subtotal = redondear(Number(manoObra || 0) + Number(repuestos || 0))
  const iva = 0
  const total = subtotal

  return {
    subtotal,
    iva,
    total,
    subtotalD: tasaValida ? redondear(subtotal / tasa) : 0,
    totalD: tasaValida ? redondear(total / tasa) : 0,
    tasaValida,
  }
}
