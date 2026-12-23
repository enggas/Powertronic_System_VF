/* --------------------------------------------------------------------------
   Normalización de los artículos vendidos de una factura (det_ventas).

   Cada fila de det_ventas referencia a lo sumo un tipo de artículo. Aquí se
   resuelve un único formato { tipo, nombre, serial, detalle, imagen,
   cantidad, precioUnitario, totalCs, totalD } para reutilizar en el detalle
   (admin y vendedor) y en el PDF.

   El precio unitario se deriva del total de la línea (total_cs / cantidad):
   det_ventas no almacena un campo de precio unitario ni de descuento.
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

/** Saldo pendiente de una factura a partir de sus abonos. */
export function calcularSaldoFactura(factura) {
  const total = numero(factura?.total_cs)
  const abonados = (factura?.pagos_factura ?? []).reduce(
    (suma, pago) => suma + numero(pago.abono_total),
    0,
  )
  return { total, abonados, saldo: total - abonados }
}
