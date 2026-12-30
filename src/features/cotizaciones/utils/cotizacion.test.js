import assert from 'node:assert/strict'
import test from 'node:test'
import { calcularTotales, equivalenteDolar, estaVigente, puedeManipular } from './cotizacion.js'

test('calcularTotales aplica IVA 15% solo al subtotal de artículos', () => {
  const items = [
    { cantidad: 10, precio_unitario_cs: 320 },
    { cantidad: 2, precio_unitario_cs: 50 },
  ]
  const totales = calcularTotales(items, 100, 25)
  assert.equal(totales.subtotal, 3300)
  assert.equal(totales.iva, 495)
  assert.equal(totales.envio, 100)
  assert.equal(totales.descuento, 25)
  assert.equal(totales.total, 3870)
})

test('equivalenteDolar convierte con la tasa indicada y redondea a dos decimales', () => {
  assert.equal(equivalenteDolar(3680, 36.8), 100)
  assert.equal(equivalenteDolar(0, 36.8), 0)
  assert.equal(equivalenteDolar(100, 0), 0)
})

test('estaVigente distingue cotizaciones vigentes y vencidas', () => {
  const futuro = new Date(Date.now() + 86400000).toISOString()
  const pasado = new Date(Date.now() - 86400000).toISOString()
  assert.equal(estaVigente({ fecha_vencimiento: futuro }), true)
  assert.equal(estaVigente({ fecha_vencimiento: pasado }), false)
})

test('puedeManipular solo permite al autor o al Admin mientras esté vigente', () => {
  const vigente = {
    id_vendedor: 7,
    fecha_vencimiento: new Date(Date.now() + 86400000).toISOString(),
  }
  const vencida = {
    id_vendedor: 7,
    fecha_vencimiento: new Date(Date.now() - 86400000).toISOString(),
  }
  const autor = { id_perfil: 7 }
  const otro = { id_perfil: 9 }

  assert.equal(puedeManipular(vigente, autor, false), true)
  assert.equal(puedeManipular(vigente, otro, false), false)
  assert.equal(puedeManipular(vigente, otro, true), true)
  assert.equal(puedeManipular(vencida, autor, true), false)
})
