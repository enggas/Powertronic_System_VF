import { supabase } from '../../../config/supabaseClient'

/* --------------------------------------------------------------------------
   Servicio de facturación de reparaciones (Módulo Vendedor).

   Solo lectura de lo que registra el Técnico + una llamada RPC para facturar:
     - reparaciones / estado_reparacion / det_reparaciones  -> datos de la orden
     - factura                                              -> factura vinculada
     - facturar_reparacion                                  -> RPC atómica (SQL)

   No se modifican aquí los datos del Módulo Técnico: la definición del costo
   de mano de obra (reparaciones.costo_cs) sigue siendo responsabilidad del
   Técnico. El flag reparaciones.mano_obra_definida lo mantiene la base de
   datos por trigger (ver supabase/facturacion_reparaciones.sql).

   El estado de la orden se deriva de los booleans de estado_reparacion, igual
   que en el módulo Técnico; no hay joins anidados para evitar el error de
   relación en caché del esquema.
   -------------------------------------------------------------------------- */

export const ESTADOS_REPARACION = {
  pendiente: 'Pendiente',
  diagnostico: 'Diagnóstico',
  en_proceso: 'En proceso',
  completado: 'Completado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

function estadoDeBooleans(e) {
  if (!e) return 'pendiente'
  if (e.entregado) return 'entregado'
  if (e.finalizado) return 'completado'
  if (e.en_proceso) return 'en_proceso'
  if (e.diagnostico) return 'diagnostico'
  return 'pendiente'
}

const SELECT_FACTURA =
  'id_factura, num_factura, total_cs, total_d, cancelada, anulada, fecha_creacion'

// ==================== LISTADO PARA FACTURAR ====================

/**
 * Órdenes de reparación con su estado y la factura vinculada (si existe).
 * Devuelve filas: { ...reparacion, estado, factura }.
 */
export async function listarReparacionesFacturacion() {
  const [resReparaciones, resEstados] = await Promise.all([
    supabase
      .from('reparaciones')
      .select('*, cliente(nombres, apellidos, empresa)')
      .order('fecha_orden', { ascending: false }),
    supabase
      .from('estado_reparacion')
      .select('id_reparacion, diagnostico, en_proceso, finalizado, entregado'),
  ])

  if (resReparaciones.error) throw resReparaciones.error
  if (resEstados.error) throw resEstados.error

  const mapaEstado = new Map(
    (resEstados.data ?? []).map((e) => [e.id_reparacion, estadoDeBooleans(e)]),
  )

  const filas = (resReparaciones.data ?? []).map((r) => ({
    ...r,
    estado: mapaEstado.get(r.id_reparacion) ?? 'pendiente',
    factura: null,
  }))

  const idsFactura = filas
    .filter((f) => f.id_factura != null)
    .map((f) => f.id_factura)

  if (idsFactura.length === 0) return filas

  const { data: facturas, error } = await supabase
    .from('factura')
    .select(SELECT_FACTURA)
    .in('id_factura', idsFactura)

  if (error) throw error

  const mapaFacturas = new Map((facturas ?? []).map((f) => [f.id_factura, f]))
  return filas.map((f) =>
    f.id_factura != null ? { ...f, factura: mapaFacturas.get(f.id_factura) ?? null } : f,
  )
}

// ==================== DETALLE DE UNA ORDEN ====================

/**
 * Detalle completo de una orden para revisar costos antes de facturar:
 * mano de obra, repuestos usados, cliente, estado y factura vinculada.
 */
export async function obtenerReparacionFacturacion(idReparacion) {
  const { data: reparacion, error } = await supabase
    .from('reparaciones')
    .select('*, cliente(nombres, apellidos, empresa, telefono)')
    .eq('id_reparacion', idReparacion)
    .single()

  if (error) throw error

  const { data: estados, error: errorEstados } = await supabase
    .from('estado_reparacion')
    .select('*')
    .eq('id_reparacion', idReparacion)

  if (errorEstados) throw errorEstados

  const { data: repuestos, error: errorRepuestos } = await supabase
    .from('det_reparaciones')
    .select(
      'id_det_reparacion, id_repuesto, cantidad, costo_repuesto_cs, componentes(nombre_componente, codigo_serial)',
    )
    .eq('id_reparacion', idReparacion)

  if (errorRepuestos) throw errorRepuestos

  let factura = null
  if (reparacion.id_factura != null) {
    const { data, error: errorFactura } = await supabase
      .from('factura')
      .select(`${SELECT_FACTURA}, tipo_pagos(nombre)`)
      .eq('id_factura', reparacion.id_factura)
      .maybeSingle()

    if (errorFactura) throw errorFactura
    factura = data
  }

  return {
    ...reparacion,
    estado:
      estados && estados.length ? estadoDeBooleans(estados[0]) : 'pendiente',
    repuestos: repuestos ?? [],
    factura,
  }
}

// ==================== FACTURACIÓN (RPC atómica) ====================

/**
 * Genera la factura de la orden y la vincula (reparaciones.id_factura) en una
 * sola transacción en la base de datos (función SQL facturar_reparacion).
 * El servidor recalcula los totales: los valores de la interfaz son solo
 * informativos.
 */
export async function facturarReparacion({
  idReparacion,
  idTipoPago,
  tasaCambio,
  pagoInicial = 0,
}) {
  const { data, error } = await supabase.rpc('facturar_reparacion', {
    p_reparacion: Number(idReparacion),
    p_id_tipo_pago: Number(idTipoPago),
    p_tasa_cambio: Number(tasaCambio),
    p_pago_inicial: Number(pagoInicial) || 0,
  })

  if (error) throw error
  return data
}
