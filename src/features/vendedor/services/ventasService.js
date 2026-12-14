import { supabase } from '../../../config/supabaseClient'

const formatoMoneda = (valor) => Number(valor || 0)

// ==================== CLIENTES ====================

export async function listarClientes() {
  const { data, error } = await supabase
    .from('cliente')
    .select('cliente_id, nombres, apellidos, empresa, telefono, direccion')
    .order('nombres')

  if (error) throw error
  return data ?? []
}

// ==================== TIPOS DE PAGO ====================

export async function listarTipoPagos() {
  const { data, error } = await supabase
    .from('tipo_pagos')
    .select('id_tipo_pago, nombre, descripcion')
    .eq('estado', true)
    .order('nombre')

  if (error) throw error
  return data ?? []
}

// ==================== PRODUCTOS PARA VENTA ====================

export async function listarProductosVenta() {
  const { data, error } = await supabase
    .from('producto')
    .select('id_producto, codigo_serial, nombre_prod, precio_venta, stock, estado')
    .eq('estado', true)
    .order('nombre_prod')

  if (error) throw error
  return data ?? []
}

export async function listarComponentesVenta() {
  const { data, error } = await supabase
    .from('componentes')
    .select('id_componente, codigo_serial, nombre_componente, precio_venta, stock, estado')
    .eq('estado', true)
    .gt('stock', 0)
    .order('nombre_componente')

  if (error) throw error
  return data ?? []
}

// ==================== FACTURAS ====================

export async function listarFacturas() {
  const { data, error } = await supabase
    .from('factura')
    .select(`
      id_factura,
      num_factura,
      subtotal_cs,
      subtotal_d,
      iva,
      total_cs,
      total_d,
      cancelada,
      anulada,
      fecha_creacion,
      tasa_cambio,
      cliente(nombres, apellidos, empresa),
      perfiles(nombre),
      pagos_factura(abono_total)
    `)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function obtenerFactura(id) {
  const { data, error } = await supabase
    .from('factura')
    .select(`
      *,
      cliente(nombres, apellidos, empresa, telefono, direccion),
      perfiles(nombre),
      pagos_factura(abono_total, fecha_creacion)
    `)
    .eq('id_factura', id)
    .single()

  if (error) throw error
  return data
}

// ==================== VENTAS ====================

export async function crearVenta(datosFactura, items) {
  // 1. Crear la factura
  const { data: factura, error: errorFactura } = await supabase
    .from('factura')
    .insert([
      {
        num_factura: datosFactura.num_factura,
        id_tipo_pago: datosFactura.id_tipo_pago,
        subtotal_cs: datosFactura.subtotal_cs,
        subtotal_d: datosFactura.subtotal_d,
        iva: datosFactura.iva,
        total_cs: datosFactura.total_cs,
        total_d: datosFactura.total_d,
        id_cliente: datosFactura.id_cliente,
        id_vendedor: datosFactura.id_vendedor,
        id_sucursal: datosFactura.id_sucursal,
        tasa_cambio: datosFactura.tasa_cambio,
        cancelada: false,
        anulada: false,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (errorFactura) throw errorFactura

  // 2. Crear la venta vinculada a la factura
  const { data: venta, error: errorVenta } = await supabase
    .from('ventas')
    .insert([
      {
        id_factura: factura.id_factura,
        total_cs: factura.total_cs,
        total_d: factura.total_d,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (errorVenta) throw errorVenta

  // 3. Crear los detalles de venta
  const detalles = items.map((item) => ({
    id_venta: venta.id_venta,
    id_prod: item.id_prod ?? null,
    id_componente: item.id_componente ?? null,
    id_prod_pre: item.id_prod_pre ?? null,
    id_monitor: item.id_monitor ?? null,
    cantidad: item.cantidad,
    total_cs: item.total_cs,
    total_d: item.total_d,
  }))

  const { error: errorDetalle } = await supabase.from('det_ventas').insert(detalles)
  if (errorDetalle) throw errorDetalle

  // 4. Descontar stock de productos y componentes
  for (const item of items) {
    if (item.id_prod && item.cantidad > 0) {
      const { data: prod } = await supabase
        .from('producto')
        .select('stock')
        .eq('id_producto', item.id_prod)
        .single()
      if (prod) {
        await supabase
          .from('producto')
          .update({ stock: prod.stock - item.cantidad })
          .eq('id_producto', item.id_prod)
      }
    }
    if (item.id_componente && item.cantidad > 0) {
      const { data: comp } = await supabase
        .from('componentes')
        .select('stock')
        .eq('id_componente', item.id_componente)
        .single()
      if (comp) {
        await supabase
          .from('componentes')
          .update({ stock: comp.stock - item.cantidad })
          .eq('id_componente', item.id_componente)
      }
    }
  }

  return { factura, venta }
}

// ==================== ABONOS A FACTURAS ====================

export async function crearAbonoFactura(idFactura, monto) {
  const { data, error } = await supabase
    .from('pagos_factura')
    .insert([
      {
        id_factura: idFactura,
        abono_total: monto,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function calcularSaldoFactura(idFactura) {
  const { data: factura, error } = await supabase
    .from('factura')
    .select('total_cs, pagos_factura(abono_total)')
    .eq('id_factura', idFactura)
    .single()

  if (error) throw error

  const totalAbonos = factura.pagos_factura?.reduce(
    (sum, p) => sum + formatoMoneda(p.abono_total),
    0
  ) ?? 0

  return {
    total: formatoMoneda(factura.total_cs),
    abonados: totalAbonos,
    saldo: formatoMoneda(factura.total_cs) - totalAbonos,
  }
}
