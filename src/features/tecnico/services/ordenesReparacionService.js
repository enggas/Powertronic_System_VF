import { supabase } from '../../../config/supabaseClient'

/* --------------------------------------------------------------------------
   Esquema real (ver Bd.md):
     reparaciones        : id_reparacion (int4 PK), id_factura, costo_cs, costo_d,
                           fecha_orden, fecha_entrega
     estado_reparacion   : id_estado_reparacion (int4 PK), id_reparacion,
                           diagnostico (bool), en_proceso (bool),
                           finalizado (bool), entregado (bool)
     det_reparaciones    : id_det_reparacion (int4 PK), id_reparacion,
                           datos_producto, det_reparacion, id_repuesto,
                           costo_repuesto_cs, costo_repuesto_d
     componentes         : id_componente (int4 PK), nombre_componente,
                           codigo_serial, precio_venta, stock

   No hay columna estado (texto), equipo, problema_reportado, diagnostico,
   id_cliente, id_tecnico ni numero_orden en reparaciones.
   El estado se deriva de estado_reparacion (booleans).
   No se usan joins anidados de Supabase para evitar el error:
   "Could not find a relationship between ... in the schema cache".
-------------------------------------------------------------------------- */

export const ESTADOS = {
  pendiente: 'Pendiente',
  diagnostico: 'Diagnóstico',
  en_proceso: 'En proceso',
  completado: 'Completado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

export const ESTADO_COLOR = {
  pendiente: 'gris-500',
  diagnostico: 'azul-700',
  en_proceso: 'azul-900',
  completado: 'verde-600',
  entregado: 'indigo-600',
  cancelado: 'rojo-600',
}

function estadoDeBooleans(e) {
  if (!e) return 'pendiente'
  if (e.entregado) return 'entregado'
  if (e.finalizado) return 'completado'
  if (e.en_proceso) return 'en_proceso'
  if (e.diagnostico) return 'diagnostico'
  return 'pendiente'
}

// ==================== ORDENES DE REPARACION ====================

export async function listarOrdenes({ estado, busqueda } = {}) {
  const { data: reparaciones, error } = await supabase
    .from('reparaciones')
    .select('*')
    .order('fecha_orden', { ascending: false })

  if (error) throw error

  const { data: estados } = await supabase.from('estado_reparacion').select('*')

  // Combinar reparacion + su estado
  const mapaEstado = {}
  for (const e of estados ?? []) {
    mapaEstado[e.id_reparacion] = estadoDeBooleans(e)
  }

  let resultado = (reparaciones ?? []).map((r) => ({
    ...r,
    estado: mapaEstado[r.id_reparacion] ?? 'pendiente',
  }))

  if (estado) {
    resultado = resultado.filter((r) => r.estado === estado)
  }

  if (busqueda) {
    const termino = String(busqueda).toLowerCase()
    resultado = resultado.filter(
      (r) =>
        String(r.id_reparacion || '').toLowerCase().includes(termino) ||
        (r.detalle ? String(r.detalle).toLowerCase().includes(termino) : false)
    )
  }

  return resultado
}

export async function obtenerOrden(id) {
  const { data: reparacion, error } = await supabase
    .from('reparaciones')
    .select('*')
    .eq('id_reparacion', id)
    .single()

  if (error) throw error

  const { data: estados } = await supabase
    .from('estado_reparacion')
    .select('*')
    .eq('id_reparacion', id)

  const estado = estados && estados.length
    ? estadoDeBooleans(estados[0])
    : 'pendiente'

  const { data: detalles } = await supabase
    .from('det_reparaciones')
    .select('*')
    .eq('id_reparacion', id)

  return {
    ...reparacion,
    estado,
    detalle_reparacion: detalles ?? [],
  }
}

export async function crearOrden() {
  const { data, error } = await supabase
    .from('reparaciones')
    .insert([
      {
        id_factura: null,
        costo_cs: 0,
        costo_d: 0,
        fecha_orden: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error

  // Crear registro inicial de estado (pendiente = todos false)
  await supabase.from('estado_reparacion').insert([
    {
      id_reparacion: data.id_reparacion,
      diagnostico: false,
      en_proceso: false,
      finalizado: false,
      entregado: false,
    },
  ])

  return data
}

export async function actualizarEstado(id, nuevoEstado) {
  // Resetear todos los booleans y poner el nuevo en true
  const valores = {
    diagnostico: nuevoEstado === 'diagnostico',
    en_proceso: nuevoEstado === 'en_proceso',
    finalizado: nuevoEstado === 'completado',
    entregado: nuevoEstado === 'entregado',
  }

  const { data: existente } = await supabase
    .from('estado_reparacion')
    .select('id_estado_reparacion')
    .eq('id_reparacion', id)
    .limit(1)

  if (existente && existente.length > 0) {
    await supabase
      .from('estado_reparacion')
      .update(valores)
      .eq('id_estado_reparacion', existente[0].id_estado_reparacion)
  } else {
    await supabase.from('estado_reparacion').insert([
      { id_reparacion: id, ...valores },
    ])
  }

  if (nuevoEstado === 'entregado') {
    await supabase
      .from('reparaciones')
      .update({ fecha_entrega: new Date().toISOString() })
      .eq('id_reparacion', id)
  }

  return { id, estado: nuevoEstado }
}

export async function cancelarOrden(id) {
  return actualizarEstado(id, 'cancelado')
}

// ==================== DETALLE / REPUESTOS USADOS ====================

export async function listarRepuestosOrden(idReparacion) {
  const { data, error } = await supabase
    .from('det_reparaciones')
    .select('*')
    .eq('id_reparacion', idReparacion)

  if (error) throw error
  return data ?? []
}

export async function agregarRepuestoOrden(idReparacion, idComponente, cantidad, precioUnitario) {
  const cantidadNum = Number(cantidad) || 1
  const precio = Number(precioUnitario) || 0

  // Insertar una fila por cada unidad de repuesto (det_reparaciones no tiene columna cantidad)
  const filas = Array.from({ length: cantidadNum }, () => ({
    id_reparacion: idReparacion,
    id_repuesto: idComponente,
    datos_producto: null,
    det_reparacion: null,
    costo_repuesto_cs: precio,
    costo_repuesto_d: 0,
  }))

  const { data, error } = await supabase
    .from('det_reparaciones')
    .insert(filas)
    .select()

  if (error) throw error

  // Descontar stock del componente
  await descontarStockComponente(idComponente, cantidadNum)
  return data
}

export async function quitarRepuestoOrden(idDetalle, idComponente, cantidad) {
  const { error } = await supabase
    .from('det_reparaciones')
    .delete()
    .eq('id_det_reparacion', idDetalle)

  if (error) throw error

  await devolverStockComponente(idComponente, Number(cantidad))
}

async function descontarStockComponente(idComponente, cantidad) {
  const { data: comp } = await supabase
    .from('componentes')
    .select('stock')
    .eq('id_componente', idComponente)
    .single()

  if (comp != null) {
    await supabase
      .from('componentes')
      .update({ stock: comp.stock - cantidad })
      .eq('id_componente', idComponente)
  }
}

async function devolverStockComponente(idComponente, cantidad) {
  const { data: comp } = await supabase
    .from('componentes')
    .select('stock')
    .eq('id_componente', idComponente)
    .single()

  if (comp != null) {
    await supabase
      .from('componentes')
      .update({ stock: comp.stock + cantidad })
      .eq('id_componente', idComponente)
  }
}

// ==================== RESUMEN / ESTADISTICAS ====================

export async function contarOrdenesPorEstado() {
  const { data: estados } = await supabase.from('estado_reparacion').select('id_reparacion, diagnostico, en_proceso, finalizado, entregado')

  const conteo = {}
  for (const estado of Object.keys(ESTADOS)) {
    conteo[estado] = 0
  }

  for (const e of estados ?? []) {
    const st = estadoDeBooleans(e)
    if (conteo[st] !== undefined) conteo[st] += 1
  }

  return conteo
}
