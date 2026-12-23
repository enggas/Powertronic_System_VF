import { supabase } from '../../../config/supabaseClient'

/* --------------------------------------------------------------------------
   Servicio compartido de facturas (admin + vendedor).

   Obtiene el detalle completo de una factura: datos generales, cliente,
   vendedor, sucursal, tipo de pago, abonos y los artículos vendidos a
   través de ventas -> det_ventas.

   det_ventas puede referenciar cinco tipos de artículo (ver esquema):
     id_prod       -> producto
     id_componente -> componentes
     id_prod_pre   -> productos_prearmado
     id_monitor    -> monitores
     id_mouse      -> mouse
   Cada embed trae la información mínima para mostrar nombre, serial e
   imagen del artículo. Las unidades (prearmado, monitor, mouse) resuelven
   el nombre del producto padre mediante su propia relación id_prod /
   id_producto.
   -------------------------------------------------------------------------- */

const DETALLE_ARTICULOS = `
  producto(nombre_prod, codigo_serial, imagen),
  componentes(nombre_componente, codigo_serial, imagen),
  productos_prearmado(codigo_serial, precio_manual, producto(nombre_prod, codigo_serial, imagen)),
  monitores(codigo_serial, pulgadas, precio_manual, producto(nombre_prod, codigo_serial, imagen)),
  mouse(codigounico, forma, tipo, observacion, color_info:color(nombre), producto(nombre_prod, codigo_serial, imagen))
`

/**
 * Devuelve la factura con sus relaciones y el arreglo `det_ventas` completo.
 * No modifica ningún registro: es solo lectura.
 */
export async function obtenerDetalleFactura(idFactura) {
  // 1. Factura con relaciones directas
  const { data: factura, error } = await supabase
    .from('factura')
    .select(`
      *,
      cliente(cliente_id, nombres, apellidos, empresa, telefono, direccion),
      perfiles(nombre, apellidos),
      sucursal(nombre_sucursal),
      tipo_pagos(nombre)
    `)
    .eq('id_factura', idFactura)
    .single()

  if (error) throw error

  // 2. Ventas asociadas a la factura
  const { data: ventas, error: errorVentas } = await supabase
    .from('ventas')
    .select('id_venta')
    .eq('id_factura', idFactura)
  if (errorVentas) throw errorVentas

  const ventaIds = (ventas ?? []).map((v) => v.id_venta)

  // 3. Detalle de ventas de esa(s) venta(s)
  let detVentas = []
  if (ventaIds.length > 0) {
    const { data, error: errorDetalle } = await supabase
      .from('det_ventas')
      .select(`id_det_ventas, id_venta, cantidad, total_cs, total_d, ${DETALLE_ARTICULOS}`)
      .in('id_venta', ventaIds)
    if (errorDetalle) throw errorDetalle
    detVentas = data ?? []
  }

  // 4. Abonos registrados (para saldo y estado real de pago)
  const { data: abonos, error: errorAbonos } = await supabase
    .from('pagos_factura')
    .select('id_pago, abono_total, fecha_creacion')
    .eq('id_factura', idFactura)
    .order('fecha_creacion', { ascending: false })
  if (errorAbonos) throw errorAbonos

  return { ...factura, det_ventas: detVentas, pagos_factura: abonos ?? [] }
}
