import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizarArticulosFactura,
  normalizarReparacionesFactura,
  puedeEditarFactura,
  calcularDesgloseFactura,
  calcularSaldoFactura,
} from './articulosFactura.js'
import { montoFacturableReparacion } from './reparacionesFactura.js'

test('normaliza productos y componentes de det_ventas', () => {
  const factura = {
    det_ventas: [
      { id_det_ventas: 1, cantidad: 2, total_cs: 300, total_d: 8.15, producto: { nombre_prod: 'Monitor', codigo_serial: 'SN-1' } },
      { id_det_ventas: 2, cantidad: 1, total_cs: 100, total_d: 2.72, componentes: { nombre_componente: 'RAM 8GB', codigo_serial: 'SN-2' } },
    ],
  }
  const articulos = normalizarArticulosFactura(factura)
  assert.equal(articulos.length, 2)
  assert.equal(articulos[0].tipo, 'Producto')
  assert.equal(articulos[0].precioUnitario, 150)
  assert.equal(articulos[0].serial, 'SN-1')
  assert.equal(articulos[1].tipo, 'Componente')
  assert.equal(articulos[1].totalCs, 100)
})

test('normaliza reparaciones con toda la información de la orden e importe congelado', () => {
  const factura = {
    reparaciones: [
      {
        id_reparacion: 17,
        datos_equipo: 'Laptop HP EliteBook',
        problema_reportado: 'No enciende',
        accesorios: 'Cargador',
        costo_cs: 999, // costo actual modificado después de facturar: NO debe afectar
        monto_facturable_cs: 450,
        monto_facturable_congelado: true,
        fecha_orden: '2026-12-01T10:00:00Z',
        fecha_entrega: '2026-12-05T15:00:00Z',
        cliente: { nombres: 'Ana', apellidos: 'Pérez' },
        tecnico: { nombre: 'Juan', apellidos: 'López' },
        estado_reparacion: [{ diagnostico: true, en_proceso: true, finalizado: true, entregado: false }],
        diagnostico_reparacion: [
          { observaciones: 'Fuente dañada', hallazgos: 'Corto en tarjeta', fecha_diagnostico: '2026-12-02T10:00:00Z' },
          { observaciones: 'Revisión inicial', hallazgos: '', fecha_diagnostico: '2026-12-01T10:00:00Z' },
        ],
        det_reparaciones: [
          {
            id_det_reparacion: 3,
            det_reparacion: 'Cambio de fuente',
            cantidad: 2,
            costo_repuesto_cs: 100,
            repuesto: { nombre_componente: 'Fuente 65W', codigo_serial: 'SRC-1' },
          },
        ],
      },
    ],
  }
  const [rep] = normalizarReparacionesFactura(factura)
  assert.equal(rep.identificador, 'ORD-17')
  assert.equal(rep.cliente, 'Ana Pérez')
  assert.equal(rep.equipo, 'Laptop HP EliteBook')
  assert.equal(rep.problemaReportado, 'No enciende')
  assert.equal(rep.diagnostico, 'Fuente dañada')
  assert.equal(rep.hallazgos, 'Corto en tarjeta')
  assert.equal(rep.trabajoRealizado, 'Cambio de fuente')
  assert.equal(rep.tecnico, 'Juan López')
  assert.equal(rep.claveEstado, 'completado')
  assert.equal(rep.estado, 'Completado')
  assert.equal(rep.costoCs, 450)
  assert.equal(rep.importeCongelado, true)
  assert.equal(rep.repuestos.length, 1)
  assert.equal(rep.repuestos[0].nombre, 'Fuente 65W')
  assert.equal(rep.repuestos[0].cantidad, 2)
  assert.equal(rep.repuestos[0].totalCs, 200)
})

test('el importe facturable se conserva cuando está congelado y se calcula cuando no', () => {
  const congelada = {
    costo_cs: 900,
    monto_facturable_cs: 450,
    monto_facturable_congelado: true,
    det_reparaciones: [{ costo_repuesto_cs: 100, cantidad: 2 }],
  }
  assert.equal(montoFacturableReparacion(congelada), 450)

  const sinCongelar = {
    costo_cs: 500,
    monto_facturable_congelado: false,
    det_reparaciones: [{ costo_repuesto_cs: 100, cantidad: 2 }],
  }
  assert.equal(montoFacturableReparacion(sinCongelar), 700)
})

test('una factura solo es editable si está pendiente y sin abonos', () => {
  assert.equal(puedeEditarFactura({ anulada: false, cancelada: false, pagos_factura: [] }), true)
  assert.equal(puedeEditarFactura({ anulada: false, cancelada: false, pagos_factura: [{ id_pago: 1, abono_total: 10 }] }), false)
  assert.equal(puedeEditarFactura({ anulada: false, cancelada: true, pagos_factura: [] }), false)
  assert.equal(puedeEditarFactura({ anulada: true, cancelada: false, pagos_factura: [] }), false)
  assert.equal(puedeEditarFactura(null), false)
})

test('el desglose aplica IVA 15% solo a productos y suma reparaciones sin IVA', () => {
  const factura = {
    subtotal_cs: 700,
    iva: 60,
    total_cs: 760,
    det_ventas: [{ id_det_ventas: 1, cantidad: 1, total_cs: 400, producto: { nombre_prod: 'PC' } }],
    reparaciones: [
      {
        id_reparacion: 5,
        monto_facturable_cs: 300,
        monto_facturable_congelado: true,
        estado_reparacion: [{ finalizado: true }],
        det_reparaciones: [],
      },
    ],
  }
  const d = calcularDesgloseFactura(factura)
  assert.equal(d.productos, 400)
  assert.equal(d.reparaciones, 300)
  assert.equal(d.subtotal, 700)
  assert.equal(d.iva, 60)
  assert.equal(d.total, 760)
})

test('el saldo descuenta todos los abonos registrados', () => {
  const { total, abonados, saldo } = calcularSaldoFactura({
    total_cs: 760,
    pagos_factura: [{ abono_total: 100 }, { abono_total: 60 }],
  })
  assert.equal(total, 760)
  assert.equal(abonados, 160)
  assert.equal(saldo, 600)
})
