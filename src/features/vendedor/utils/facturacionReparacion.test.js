import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ESTADO_FACTURACION,
  TASA_IVA,
  estadoFacturacionReparacion,
  puedeFacturarReparacion,
  presentacionFacturacion,
  motivoBloqueoReparacion,
  totalRepuestosReparacion,
  calcularTotalesReparacion,
} from './facturacionReparacion.js'

test('orden sin mano de obra definida no puede facturarse (aunque el costo sea 0)', () => {
  const orden = { id_reparacion: 1, id_factura: null, costo_cs: 0, mano_obra_definida: false }
  assert.equal(estadoFacturacionReparacion(orden), ESTADO_FACTURACION.SIN_MANO_OBRA)
  assert.equal(puedeFacturarReparacion(orden), false)
})

test('un costo de 0 definido explícitamente SÍ permite facturar', () => {
  const orden = { id_reparacion: 2, id_factura: null, costo_cs: 0, mano_obra_definida: true }
  assert.equal(estadoFacturacionReparacion(orden), ESTADO_FACTURACION.PENDIENTE)
  assert.equal(puedeFacturarReparacion(orden), true)
})

test('el flag ausente (datos viejos) se interpreta como sin definir', () => {
  const orden = { id_reparacion: 3, id_factura: null, costo_cs: 250 }
  assert.equal(estadoFacturacionReparacion(orden), ESTADO_FACTURACION.SIN_MANO_OBRA)
  assert.equal(puedeFacturarReparacion(orden), false)
  assert.equal(puedeFacturarReparacion(null), false)
})

test('la orden facturada tiene prioridad y no puede volver a facturarse', () => {
  const orden = { id_reparacion: 4, id_factura: 99, costo_cs: 0, mano_obra_definida: false }
  assert.equal(estadoFacturacionReparacion(orden), ESTADO_FACTURACION.FACTURADA)
  assert.equal(puedeFacturarReparacion(orden), false)
})

test('motivo de bloqueo explica quién falta cuando no hay mano de obra', () => {
  const sinDefinir = motivoBloqueoReparacion({ id_factura: null, mano_obra_definida: false })
  assert.match(sinDefinir, /técnico todavía no ha definido/)
  assert.equal(motivoBloqueoReparacion({ id_factura: 5, mano_obra_definida: true }), 'Esta orden ya tiene una factura asociada.')
  assert.equal(motivoBloqueoReparacion({ id_factura: null, mano_obra_definida: true }), '')
})

test('presentación del badge por estado', () => {
  assert.equal(presentacionFacturacion({ id_factura: 1 }).clase, 'estado--facturada')
  assert.equal(presentacionFacturacion({ id_factura: null, mano_obra_definida: true }).clase, 'estado--pendiente')
  assert.equal(presentacionFacturacion({ id_factura: null, mano_obra_definida: false }).texto, 'Espera al técnico')
})

test('total de repuestos suma costo unitario por cantidad', () => {
  const lineas = [
    { costo_repuesto_cs: 100, cantidad: 2 },
    { costo_repuesto_cs: 50.5, cantidad: 1 },
    { costo_repuesto_cs: 10, cantidad: 0 }, // cantidad inválida se trata como 1
  ]
  assert.equal(totalRepuestosReparacion(lineas), 260.5)
  assert.equal(totalRepuestosReparacion([]), 0)
  assert.equal(totalRepuestosReparacion(), 0)
})

test('totales de reparación no generan IVA (IVA 15% solo para productos)', () => {
  const t = calcularTotalesReparacion({ manoObra: 500, repuestos: 100, tasaCambio: 36.8 })
  assert.equal(t.subtotal, 600)
  assert.equal(t.iva, 0)
  assert.equal(t.total, 600)
  assert.equal(t.subtotalD, 16.3)
  assert.equal(t.totalD, 16.3)
  assert.equal(t.tasaValida, true)
  assert.equal(TASA_IVA, 0.15)
})

test('mano de obra definida en 0 produce factura en 0 sin error', () => {
  const t = calcularTotalesReparacion({ manoObra: 0, repuestos: 0, tasaCambio: 36.8 })
  assert.equal(t.subtotal, 0)
  assert.equal(t.iva, 0)
  assert.equal(t.total, 0)
  assert.equal(t.totalD, 0)
})

test('tasa inválida marca los montos en dólares como no calculables', () => {
  const t = calcularTotalesReparacion({ manoObra: 500, repuestos: 0, tasaCambio: 0 })
  assert.equal(t.tasaValida, false)
  assert.equal(t.totalD, 0)
  assert.equal(t.total, 500)
})

test('calcular totales no muta los datos recibidos', () => {
  const orden = Object.freeze({ manoObra: 100, repuestos: 50, tasaCambio: 36.8 })
  calcularTotalesReparacion(orden)
  assert.deepEqual(orden, { manoObra: 100, repuestos: 50, tasaCambio: 36.8 })
})
