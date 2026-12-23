import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TIPOS_COMPONENTE,
  TIPOS_PIEZA,
  embedsTecnicas,
  etiquetaTipoComponente,
  faltaFuentePoder,
  tipoDePieza,
} from './componentes.js'

test('TIPOS_PIEZA y TIPOS_COMPONENTE tienen los mismos tipos', () => {
  assert.deepEqual(
    Object.keys(TIPOS_PIEZA).sort(),
    TIPOS_COMPONENTE.map((t) => t.valor).sort(),
  )
})

test('cada tabla de especificaciones se usa una sola vez', () => {
  const tablas = TIPOS_COMPONENTE.map((t) => t.tabla).filter(Boolean)
  assert.equal(new Set(tablas).size, tablas.length)
})

test('incluye todos los tipos solicitados y fuente de poder', () => {
  const valores = TIPOS_COMPONENTE.map((t) => t.valor)
  for (const tipo of ['cpu', 'ram', 'disco', 'gpu', 'motherboard', 'bateria', 'cargador', 'fuente']) {
    assert.ok(valores.includes(tipo), `falta ${tipo}`)
  }
  assert.equal(TIPOS_COMPONENTE.find((t) => t.valor === 'fuente').tabla, 'fuente_poder')
})

test('el disco expone el conector existente en la BD', () => {
  const disco = TIPOS_COMPONENTE.find((t) => t.valor === 'disco')
  assert.ok(disco.campos.some((c) => c.campo === 'conector'))
})

test('tipoDePieza detecta el tipo por su tabla técnica', () => {
  assert.equal(tipoDePieza({ cpu: [{ id_cpu: 1 }] }), 'cpu')
  assert.equal(tipoDePieza({ memoria_ram: [{ id_ram: 1 }] }), 'ram')
  assert.equal(tipoDePieza({ discos_duros: [{ id_disco_duro: 1 }] }), 'disco')
  assert.equal(tipoDePieza({ gpu: [{ id_gpu: 1 }] }), 'gpu')
  assert.equal(tipoDePieza({ motherboard: [{ id_motherboard: 1 }] }), 'motherboard')
  assert.equal(tipoDePieza({ bateria: [{ id_bateria: 1 }] }), 'bateria')
  assert.equal(tipoDePieza({ cargador: [{ id_cargador: 1 }] }), 'cargador')
})

test('tipoDePieza detecta la fuente por su tabla técnica', () => {
  assert.equal(tipoDePieza({ fuente_poder: [{ id_fuente_poder: 1 }] }), 'fuente')
})

test('tipoDePieza cae en otro si no hay tabla técnica', () => {
  assert.equal(tipoDePieza({}), 'otro')
  assert.equal(tipoDePieza({ cpu: [] }), 'otro')
  assert.equal(tipoDePieza(null), 'otro')
  assert.equal(etiquetaTipoComponente('desconocido'), 'Otro')
})

test('embedsTecnicas arma los embeds y puede omitir fuente_poder', () => {
  const todos = embedsTecnicas()
  assert.ok(todos.includes('fuente_poder(*)'))
  assert.ok(todos.includes('cpu(*)'))
  const sinFuente = embedsTecnicas(false)
  assert.ok(!sinFuente.includes('fuente_poder'))
  assert.ok(sinFuente.includes('cargador(*)'))
})

test('faltaFuentePoder solo reconoce el PGRST205 de fuente_poder', () => {
  assert.equal(
    faltaFuentePoder({ code: 'PGRST205', message: "Could not find the table 'public.fuente_poder' in the schema cache" }),
    true,
  )
  assert.equal(faltaFuentePoder({ code: 'PGRST205', message: 'otra tabla' }), false)
  assert.equal(faltaFuentePoder({ code: 'PGRST202' }), false)
  assert.equal(faltaFuentePoder(null), false)
})
