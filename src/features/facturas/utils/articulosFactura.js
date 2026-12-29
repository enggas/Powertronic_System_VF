import { estadoReparacionPorBooleans, ESTADOS_REPARACION, montoFacturableReparacion } from './reparacionesFactura.js'

/* --------------------------------------------------------------------------
   Normalización de los conceptos de una factura:
     - artículos vendidos (det_ventas): productos, componentes y unidades.
     - reparaciones (reparaciones + estado_reparacion + diagnostico_reparacion
       + det_reparaciones): mano de obra, repuestos e información de la orden.

   El precio unitario de los artículos se deriva del total de la línea
   (total_cs / cantidad): det_ventas no almacena un campo de precio unitario
   ni de descuento. El costo de una reparación es el importe congelado al
   facturar (C8), no el costo vigente de la orden.
   -------------------------------------------------------------------------- */

const numero = (valor) => Number(valor) || 0

const nombreProductoPadre = (padre, respaldo) => padre?.nombre_prod || respaldo

export function normalizarArticuloVenta(linea) {
  const cantidad = Math.max(1, numero(linea.cantidad))
  const totalCs = numero(linea.total_cs)

  const base = {
    cantidad,
    precioUnitario: totalCs / cantidad,
    totalCs,
    totalD: numero(linea.total_d),
  }

  if (linea.producto) {
    return {
      ...base,
      tipo: 'Producto',
      nombre: linea.producto.nombre_prod || 'Producto',
      serial: linea.producto.codigo_serial || '',
      detalle: '',
      imagen: linea.producto.imagen || '',
    }
  }

  if (linea.componentes) {
    return {
      ...base,
      tipo: 'Componente',
      nombre: linea.componentes.nombre_componente || 'Componente',
      serial: linea.componentes.codigo_serial || '',
      detalle: '',
      imagen: linea.componentes.imagen || '',
    }
  }

  if (linea.productos_prearmado) {
    const pre = linea.productos_prearmado
    return {
      ...base,
      tipo: 'Equipo',
      nombre: nombreProductoPadre(pre.producto, 'Equipo prearmado'),
      serial: pre.codigo_serial || '',
      detalle: 'Equipo armado con sus componentes',
      imagen: pre.producto?.imagen || '',
    }
  }

  if (linea.monitores) {
    const mon = linea.monitores
    return {
      ...base,
      tipo: 'Monitor',
      nombre: nombreProductoPadre(mon.producto, 'Monitor'),
      serial: mon.codigo_serial || '',
      detalle: mon.pulgadas ? `${mon.pulgadas}"` : '',
      imagen: mon.producto?.imagen || '',
    }
  }

  if (linea.mouse) {
    const m = linea.mouse
    return {
      ...base,
      tipo: 'Mouse',
      nombre: nombreProductoPadre(m.producto, 'Mouse'),
      serial: m.codigounico || '',
      detalle: [m.forma, m.tipo, m.color_info?.nombre].filter(Boolean).join(' · '),
      imagen: m.producto?.imagen || '',
    }
  }

  return {
    ...base,
    tipo: 'Artículo',
    nombre: `Artículo #${linea.id_det_ventas}`,
    serial: '',
    detalle: '',
    imagen: '',
  }
}

/** Convierte det_ventas de una factura en artículos normalizados. */
export function normalizarArticulosFactura(factura) {
  return (factura?.det_ventas ?? []).map(normalizarArticuloVenta)
}

const nombrePersona = (persona) =>
  [persona?.nombre ?? persona?.nombres, persona?.apellidos].filter(Boolean).join(' ')

/** Convierte las reparaciones vinculadas a una factura en conceptos normalizados. */
export function normalizarReparacionesFactura(factura) {
  return (factura?.reparaciones ?? []).map((rep) => {
    const estadoBooleans = Array.isArray(rep.estado_reparacion)
      ? rep.estado_reparacion[0]
      : rep.estado_reparacion
    const claveEstado = estadoReparacionPorBooleans(estadoBooleans)
    const diagnosticos = Array.isArray(rep.diagnostico_reparacion)
      ? rep.diagnostico_reparacion
      : rep.diagnostico_reparacion
        ? [rep.diagnostico_reparacion]
        : []
    const diagnosticoReciente = diagnosticos.slice().sort((a, b) => {
      const fa = a.fecha_diagnostico ? new Date(a.fecha_diagnostico).getTime() : 0
      const fb = b.fecha_diagnostico ? new Date(b.fecha_diagnostico).getTime() : 0
      return fb - fa
    })[0]

    const repuestos = (rep.det_reparaciones ?? []).map((d) => ({
      id_det_reparacion: d.id_det_reparacion,
      nombre: d.repuesto?.nombre_componente || (d.id_repuesto ? `Componente #${d.id_repuesto}` : 'Repuesto'),
      serial: d.repuesto?.codigo_serial || '',
      datosProducto: d.datos_producto || '',
      trabajo: d.det_reparacion || '',
      cantidad: Math.max(1, numero(d.cantidad) || 1),
      costoUnitarioCs: numero(d.costo_repuesto_cs),
      totalCs: numero(d.costo_repuesto_cs) * Math.max(1, numero(d.cantidad) || 1),
    }))

    const trabajos = repuestos
      .map((r) => r.trabajo)
      .filter((texto, indice, arr) => texto && arr.indexOf(texto) === indice)

    return {
      idReparacion: rep.id_reparacion,
      identificador: `ORD-${rep.id_reparacion}`,
      cliente: nombrePersona(rep.cliente) || 'Cliente general',
      equipo: rep.datos_equipo || '',
      problemaReportado: rep.problema_reportado || '',
      accesorios: rep.accesorios || '',
      diagnostico: diagnosticoReciente?.observaciones || '',
      hallazgos: diagnosticoReciente?.hallazgos || '',
      trabajoRealizado: trabajos.join(' · '),
      repuestos,
      tecnico: nombrePersona(rep.tecnico) || 'Sin técnico asignado',
      fechaRecepcion: rep.fecha_orden || '',
      fechaEntrega: rep.fecha_entrega || '',
      costoCs: montoFacturableReparacion(rep),
      importeCongelado: rep.monto_facturable_congelado === true,
      claveEstado,
      estado: ESTADOS_REPARACION[claveEstado] ?? claveEstado,
    }
  })
}

/**
 * Una factura admite incorporar, eliminar o modificar conceptos únicamente si
 * está pendiente, no anulada y no tiene ningún abono registrado (B4 y B5).
 */
export function puedeEditarFactura(factura) {
  if (!factura) return false
  if (factura.anulada === true || factura.cancelada === true) return false
  return (factura.pagos_factura?.length ?? 0) === 0
}

/** Desglose de importes según la regla acordada (IVA solo sobre productos). */
export function calcularDesgloseFactura(factura) {
  const productos = normalizarArticulosFactura(factura).reduce((s, a) => s + a.totalCs, 0)
  const reparaciones = normalizarReparacionesFactura(factura).reduce((s, r) => s + r.costoCs, 0)
  const subtotal = Math.round((productos + reparaciones) * 100) / 100
  const iva = Math.round(productos * 0.15 * 100) / 100
  const total = Math.round((subtotal + iva) * 100) / 100
  return { productos, reparaciones, subtotal, iva, total }
}

/** Saldo pendiente de una factura a partir de sus abonos. */
export function calcularSaldoFactura(factura) {
  const total = numero(factura?.total_cs)
  const abonados = (factura?.pagos_factura ?? []).reduce(
    (suma, pago) => suma + numero(pago.abono_total),
    0,
  )
  return { total, abonados, saldo: total - abonados }
}
