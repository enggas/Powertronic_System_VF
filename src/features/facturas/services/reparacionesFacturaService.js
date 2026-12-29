import { supabase } from '../../../config/supabaseClient'
import {
  estadoReparacionPorBooleans,
  montoFacturableReparacion,
  totalRepuestosOrden,
} from '../utils/reparacionesFactura'

/* --------------------------------------------------------------------------
   Servicio compartido de asignación de reparaciones a facturas
   (Administrador y Vendedor).

   Toda escritura pasa por una RPC atómica de PostgreSQL: el frontend no
   modifica reparaciones.id_factura ni los totales de factura directamente.
   -------------------------------------------------------------------------- */

/**
 * Órdenes disponibles para asignar a un factura: sin factura y con mano de
 * obra definida por el técnico (incluye órdenes finalizadas).
 */
export async function listarReparacionesDisponibles() {
  const [resReparaciones, resEstados] = await Promise.all([
    supabase
      .from('reparaciones')
      .select(`
        id_reparacion, id_factura, id_cliente, costo_cs, mano_obra_definida,
        monto_facturable_cs, monto_facturable_congelado,
        fecha_orden, fecha_entrega, datos_equipo, problema_reportado,
        cliente(nombres, apellidos, empresa),
        tecnico:perfiles!reparaciones_id_tecnico_fkey(nombre, apellidos),
        det_reparaciones(id_det_reparacion, cantidad, costo_repuesto_cs)
      `)
      .order('id_reparacion', { ascending: false }),
    supabase
      .from('estado_reparacion')
      .select('id_reparacion, diagnostico, en_proceso, finalizado, entregado'),
  ])

  if (resReparaciones.error) throw resReparaciones.error
  if (resEstados.error) throw resEstados.error

  const mapaEstados = new Map(
    (resEstados.data ?? []).map((e) => [e.id_reparacion, estadoReparacionPorBooleans(e)]),
  )

  return (resReparaciones.data ?? [])
    .filter((r) => r.id_factura == null && r.mano_obra_definida === true)
    .map((r) => ({
      ...r,
      estado: mapaEstados.get(r.id_reparacion) ?? 'pendiente',
      monto: montoFacturableReparacion(r),
      total_repuestos: totalRepuestosOrden(r.det_reparaciones),
    }))
}

/**
 * Facturas que admiten incorporar reparaciones: pendientes, sin anulación,
 * sin cancelación y sin ningún abono registrado.
 * La base de datos vuelve a validar estas condiciones en la RPC.
 */
export async function listarFacturasEditables({ idSucursal } = {}) {
  let consulta = supabase
    .from('factura')
    .select(`
      id_factura, num_factura, total_cs, total_d, subtotal_cs, iva,
      cancelada, anulada, id_sucursal, fecha_creacion, tasa_cambio,
      cliente(nombres, apellidos, empresa),
      pagos_factura(id_pago, abono_total)
    `)
    .order('fecha_creacion', { ascending: false })

  if (idSucursal) consulta = consulta.eq('id_sucursal', idSucursal)

  const { data, error } = await consulta
  if (error) throw error

  return (data ?? []).filter(
    (f) => !f.anulada && !f.cancelada && (f.pagos_factura?.length ?? 0) === 0,
  )
}

/** Asigna una o varias órdenes a una factura existente (Admin / Vendedor). */
export async function asignarReparacionesAFactura(idFactura, idsReparacion) {
  const { data, error } = await supabase.rpc('asignar_reparaciones_a_factura', {
    p_id_factura: Number(idFactura),
    p_ids_reparacion: (idsReparacion ?? []).map(Number),
  })
  if (error) throw error
  return data
}

/** Reasigna una orden a otra factura (exclusivo del Administrador). */
export async function reasignarReparacionAFactura(idReparacion, idFacturaDestino) {
  const { data, error } = await supabase.rpc('reasignar_reparacion_factura', {
    p_id_reparacion: Number(idReparacion),
    p_id_factura_destino: Number(idFacturaDestino),
  })
  if (error) throw error
  return data
}

/** Anula la factura y desvincula sus reparaciones sin eliminarlas (Admin). */
export async function anularFacturaUnificada(idFactura, motivo) {
  const { data, error } = await supabase.rpc('anular_factura_unificada', {
    p_id_factura: Number(idFactura),
    p_motivo: String(motivo ?? '').trim(),
  })
  if (error) throw error
  return data
}
