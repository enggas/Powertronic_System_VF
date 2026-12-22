import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ESTADO_FACTURA,
  obtenerEstadoFactura,
  puedeAbonarFactura,
} from './estadoFactura.js'

test('factura pagada completamente se muestra CANCELADA', () => {
  const estado = obtenerEstadoFactura({ anulada: false, cancelada: true })
  assert.equal(estado.clave, ESTADO_FACTURA.CANCELADA)
  assert.equal(estado.texto, 'Cancelada')
  assert.equal(estado.clase, 'estado--cancelada')
})

test('factura anulada se muestra ANULADA', () => {
  const estado = obtenerEstadoFactura({ anulada: true, cancelada: false })
  assert.equal(estado.clave, ESTADO_FACTURA.ANULADA)
  assert.equal(estado.texto, 'Anulada')
  assert.equal(estado.clase, 'estado--anulada')
})

test('factura con saldo pendiente se muestra PENDIENTE', () => {
  const estado = obtenerEstadoFactura({ anulada: false, cancelada: false })
  assert.equal(estado.clave, ESTADO_FACTURA.PENDIENTE)
  assert.equal(estado.texto, 'Pendiente')
  assert.equal(estado.clase, 'estado--pendiente')
})

test('ANULADA tiene prioridad si anulada y cancelada son true', () => {
  const estado = obtenerEstadoFactura({ anulada: true, cancelada: true })
  assert.equal(estado.clave, ESTADO_FACTURA.ANULADA)
  assert.equal(estado.texto, 'Anulada')
})

test('valores nulos o ausentes se interpretan como PENDIENTE', () => {
  assert.equal(obtenerEstadoFactura({}).clave, ESTADO_FACTURA.PENDIENTE)
  assert.equal(
    obtenerEstadoFactura({ anulada: null, cancelada: null }).clave,
    ESTADO_FACTURA.PENDIENTE,
  )
  assert.equal(obtenerEstadoFactura(null).clave, ESTADO_FACTURA.PENDIENTE)
})

test('solo las facturas PENDIENTES con saldo pueden recibir abonos', () => {
  assert.equal(puedeAbonarFactura({ anulada: false, cancelada: false }, 100), true)
  assert.equal(puedeAbonarFactura({ anulada: false, cancelada: false }, 0), false)
  assert.equal(puedeAbonarFactura({ anulada: false, cancelada: true }, 100), false)
  assert.equal(puedeAbonarFactura({ anulada: true, cancelada: false }, 100), false)
  assert.equal(puedeAbonarFactura({ anulada: true, cancelada: true }, 100), false)
})

test('interpretar el estado no modifica la factura original', () => {
  const factura = Object.freeze({ anulada: false, cancelada: true, total_cs: 500 })
  obtenerEstadoFactura(factura)
  puedeAbonarFactura(factura, 100)
  assert.deepEqual(factura, { anulada: false, cancelada: true, total_cs: 500 })
})
