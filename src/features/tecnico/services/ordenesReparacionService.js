import { supabase } from '../../../config/supabaseClient'

/* --------------------------------------------------------------------------
   Esquema real (ver Powertronic-Contexto-BD.md y script SQL adjunto):
     reparaciones        : id_reparacion (int4 PK), id_factura, id_cliente,
                           id_tecnico, costo_cs, costo_d, fecha_orden,
                           fecha_entrega, datos_equipo, problema_reportado,
                           accesorios, foto_equipo_url
     estado_reparacion   : id_estado_reparacion (int4 PK), id_reparacion,
                           diagnostico (bool), en_proceso (bool),
                           finalizado (bool), entregado (bool)
     det_reparaciones    : id_det_reparacion (int4 PK), id_reparacion,
                           datos_producto, det_reparacion, id_repuesto,
                           cantidad (int, default 1),
                           costo_repuesto_cs, costo_repuesto_d
     componentes         : id_componente (int4 PK), nombre_componente,
                           codigo_serial, precio_venta, stock
     diagnostico_reparacion: id_diagnostico (int4 PK), id_reparacion,
                           observaciones, hallazgos, tiempo_estimado,
                           fecha_diagnostico
     cliente             : cliente_id (int4 PK), nombres, apellidos, empresa

   No hay columna estado (texto) en reparaciones.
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

export async function listarOrdenes({ estado, busqueda, idTecnico, soloDisponibles } = {}) {
  const { data: reparaciones, error } = await supabase
    .from('reparaciones')
    .select('*, cliente(nombres, apellidos, empresa)')
    .order('fecha_orden', { ascending: false })

  if (error) throw error

  const { data: estados, error: errorEstados } = await supabase.from('estado_reparacion').select('*')
  if (errorEstados) throw errorEstados

  const mapaEstado = {}
  for (const e of estados ?? []) {
    mapaEstado[e.id_reparacion] = estadoDeBooleans(e)
  }

  let resultado = (reparaciones ?? []).map((r) => ({
    ...r,
    cliente: r.cliente ?? null,
    estado: mapaEstado[r.id_reparacion] ?? 'pendiente',
  }))

  // Filtro: solo ordenes sin tecnico asignado (disponibles)
  if (soloDisponibles) {
    resultado = resultado.filter((r) => !r.id_tecnico)
  }

  // Filtro: ordenes de un tecnico especifico (incluye sin asignar si no se especifica)
  if (idTecnico) {
    resultado = resultado.filter(
      (r) => !r.id_tecnico || Number(r.id_tecnico) === Number(idTecnico)
    )
  }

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
    .select('*, cliente(nombres, apellidos, empresa)')
    .eq('id_reparacion', id)
    .single()

  if (error) throw error

  const { data: estados, error: errorEstados } = await supabase
    .from('estado_reparacion')
    .select('*')
    .eq('id_reparacion', id)
  if (errorEstados) throw errorEstados

  const estado = estados && estados.length
    ? estadoDeBooleans(estados[0])
    : 'pendiente'

  const { data: detalles, error: errorDetalles } = await supabase
    .from('det_reparaciones')
    .select('*')
    .eq('id_reparacion', id)
  if (errorDetalles) throw errorDetalles

  const { data: diagnostico, error: errorDiagnostico } = await supabase
    .from('diagnostico_reparacion')
    .select('*')
    .eq('id_reparacion', id)
    .order('fecha_diagnostico', { ascending: false })
    .limit(1)
  if (errorDiagnostico) throw errorDiagnostico

  return {
    ...reparacion,
    estado,
    detalle_reparacion: detalles ?? [],
    diagnostico: diagnostico && diagnostico.length ? diagnostico[0] : null,
  }
}

export async function crearOrden(idCliente = null) {
  const { data, error } = await supabase
    .from('reparaciones')
    .insert([
      {
        id_factura: null,
        id_tecnico: null,
        id_cliente: idCliente,
        costo_cs: 0,
        costo_d: 0,
        fecha_orden: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error

  // Crear registro inicial de estado (pendiente = todos false)
  const { error: errorEstado } = await supabase.from('estado_reparacion').insert([
    {
      id_reparacion: data.id_reparacion,
      diagnostico: false,
      en_proceso: false,
      finalizado: false,
      entregado: false,
    },
  ])

  if (errorEstado) {
    // Compensa la creación parcial para no dejar una orden sin estado.
    const { error: errorReversion } = await supabase
      .from('reparaciones')
      .delete()
      .eq('id_reparacion', data.id_reparacion)
    if (errorReversion) console.error('No se pudo revertir la orden creada:', errorReversion)
    throw errorEstado
  }

  return data
}

export async function asignarTecnico(idReparacion, idTecnico) {
  const { data, error } = await supabase
    .from('reparaciones')
    .update({ id_tecnico: idTecnico })
    .eq('id_reparacion', idReparacion)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function actualizarEstado(id, nuevoEstado) {
  const valores = {
    diagnostico: nuevoEstado === 'diagnostico',
    en_proceso: nuevoEstado === 'en_proceso',
    finalizado: nuevoEstado === 'completado',
    entregado: nuevoEstado === 'entregado',
  }

  const { data: existente, error: errorConsulta } = await supabase
    .from('estado_reparacion')
    .select('id_estado_reparacion, entregado')
    .eq('id_reparacion', id)
    .limit(1)
  if (errorConsulta) throw errorConsulta

  // Impedir volver a marcar como entregada una orden que ya fue entregada
  if (nuevoEstado === 'entregado' && existente && existente.length > 0 && existente[0].entregado === true) {
    throw new Error('Esta orden ya fue entregada previamente.')
  }

  // Regla de negocio: una reparación solo puede entregarse si tiene una
  // factura asociada (reparaciones.id_factura). Esta validación se refuerza
  // en la base de datos con el trigger trg_estado_reparacion_requiere_factura.
  if (nuevoEstado === 'entregado') {
    const { data: reparacion, error: errorReparacion } = await supabase
      .from('reparaciones')
      .select('id_factura')
      .eq('id_reparacion', id)
      .single()
    if (errorReparacion) throw errorReparacion
    if (!reparacion || reparacion.id_factura == null) {
      throw new Error(
        'No se puede entregar el equipo: la orden no tiene una factura asociada. ' +
        'El vendedor debe generar la factura antes de la entrega.'
      )
    }
  }

  if (existente && existente.length > 0) {
    const { error } = await supabase
      .from('estado_reparacion')
      .update(valores)
      .eq('id_estado_reparacion', existente[0].id_estado_reparacion)
    if (error) throw error
  } else {
    const { error } = await supabase.from('estado_reparacion').insert([
      { id_reparacion: id, ...valores },
    ])
    if (error) throw error
  }

  if (nuevoEstado === 'entregado') {
    const { error } = await supabase
      .from('reparaciones')
      .update({ fecha_entrega: new Date().toISOString() })
      .eq('id_reparacion', id)
    if (error) throw error
  }

  return { id, estado: nuevoEstado }
}

export async function cancelarOrden(id) {
  return actualizarEstado(id, 'cancelado')
}

export async function reactivarOrden(id) {
  return actualizarEstado(id, 'pendiente')
}

// ==================== DATOS DEL EQUIPO / RECEPCION ====================

export async function guardarDatosEquipo(idReparacion, datos) {
  const { data, error } = await supabase
    .from('reparaciones')
    .update({
      id_cliente: datos.idCliente || null,
      datos_equipo: datos.datosEquipo || null,
      problema_reportado: datos.problemaReportado || null,
      accesorios: datos.accesorios || null,
    })
    .eq('id_reparacion', idReparacion)
    .select()
    .single()

  if (error) throw error
  return data
}

// ==================== DIAGNOSTICO ====================

export async function guardarDiagnostico(idReparacion, diagnostico) {
  const payload = {
    observaciones: diagnostico.observaciones,
    hallazgos: diagnostico.hallazgos,
    tiempo_estimado: diagnostico.tiempoEstimado || null,
  }

  // Uno por reparación: se actualiza el existente en vez de borrar e insertar
  // (un fallo del insert dejaba la orden sin diagnóstico).
  const { data: existente, error: errorConsulta } = await supabase
    .from('diagnostico_reparacion')
    .select('id_diagnostico')
    .eq('id_reparacion', idReparacion)
    .order('fecha_diagnostico', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (errorConsulta) throw errorConsulta

  const consulta = existente
    ? supabase.from('diagnostico_reparacion').update(payload).eq('id_diagnostico', existente.id_diagnostico)
    : supabase.from('diagnostico_reparacion').insert([{ id_reparacion: idReparacion, ...payload }])

  const { data, error } = await consulta.select().single()
  if (error) throw error
  return data
}

export async function obtenerDiagnostico(idReparacion) {
  const { data, error } = await supabase
    .from('diagnostico_reparacion')
    .select('*')
    .eq('id_reparacion', idReparacion)
    .order('fecha_diagnostico', { ascending: false })
    .limit(1)

  if (error) throw error
  return data && data.length ? data[0] : null
}

// ==================== COSTOS ====================

export async function actualizarCostoManoObra(idReparacion, costoCs) {
  const { data, error } = await supabase
    .from('reparaciones')
    .update({ costo_cs: Number(costoCs) || 0 })
    .eq('id_reparacion', idReparacion)
    .select()
    .single()

  if (error) throw error
  return data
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

  // Primero el stock: si la política RLS lo impide, no queda un repuesto
  // registrado sin descontar existencias.
  await descontarStockComponente(idComponente, cantidadNum)

  const { data, error } = await supabase
    .from('det_reparaciones')
    .insert([
      {
        id_reparacion: idReparacion,
        id_repuesto: idComponente,
        datos_producto: null,
        det_reparacion: null,
        cantidad: cantidadNum,
        costo_repuesto_cs: precio,
        costo_repuesto_d: 0,
      },
    ])
    .select()

  if (error) {
    try {
      await devolverStockComponente(idComponente, cantidadNum)
    } catch (errorReversion) {
      console.error('No se pudo restaurar el stock tras fallar el repuesto:', errorReversion)
    }
    throw error
  }

  return data
}

export async function quitarRepuestoOrden(idDetalle, idComponente, cantidad) {
  const cantidadNum = Math.max(1, Number(cantidad) || 1)

  // Se devuelve el stock antes de borrar; si el borrado falla se vuelve a descontar.
  await devolverStockComponente(idComponente, cantidadNum)

  const { error } = await supabase
    .from('det_reparaciones')
    .delete()
    .eq('id_det_reparacion', idDetalle)

  if (error) {
    try {
      await descontarStockComponente(idComponente, cantidadNum)
    } catch (errorReversion) {
      console.error('No se pudo volver a descontar el stock tras fallar el borrado:', errorReversion)
    }
    throw error
  }
}

// ==================== FACTURA (generacion automatica al completar) ====================

export async function generarFacturaParaReparacion(idReparacion, datosFactura) {
  const { data, error } = await supabase
    .from('factura')
    .insert([
      {
        num_factura: datosFactura.numFactura || `REP-${idReparacion}`,
        id_cliente: datosFactura.idCliente || null,
        id_vendedor: datosFactura.idVendedor || null,
        id_tipo_pago: datosFactura.idTipoPago || null,
        id_sucursal: datosFactura.idSucursal || null,
        subtotal_cs: Number(datosFactura.subtotalCs) || 0,
        subtotal_d: Number(datosFactura.subtotalD) || 0,
        iva: Number(datosFactura.iva) || 0,
        total_cs: Number(datosFactura.totalCs) || 0,
        total_d: Number(datosFactura.totalD) || 0,
        cancelada: false,
        anulada: false,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error

  // Vincular la factura a la reparacion
  const { error: errorVinculo } = await supabase
    .from('reparaciones')
    .update({ id_factura: data.id_factura })
    .eq('id_reparacion', idReparacion)

  if (errorVinculo) throw errorVinculo

  return data
}

// ==================== STOCK ====================

const stockValido = (cantidad) => {
  if (!Number.isFinite(cantidad) || cantidad < 1) throw new Error('Cantidad no válida.')
}

async function descontarStockComponente(idComponente, cantidad) {
  stockValido(cantidad)
  const { data: comp, error } = await supabase
    .from('componentes')
    .select('stock')
    .eq('id_componente', idComponente)
    .single()
  if (error) throw error
  if (Number(comp.stock) < cantidad) throw new Error('No hay suficiente stock disponible.')

  // Actualización optimista: evita sobrescribir el stock si otro proceso lo cambió.
  const { data, error: errorUpdate } = await supabase
    .from('componentes')
    .update({ stock: Number(comp.stock) - cantidad })
    .eq('id_componente', idComponente)
    .eq('stock', comp.stock)
    .select('id_componente')

  if (errorUpdate) throw errorUpdate
  if (!data?.length) throw new Error('El stock del componente cambió. Intente de nuevo.')
}

async function devolverStockComponente(idComponente, cantidad) {
  stockValido(cantidad)
  const { data: comp, error } = await supabase
    .from('componentes')
    .select('stock')
    .eq('id_componente', idComponente)
    .single()
  if (error) throw error

  const { data, error: errorUpdate } = await supabase
    .from('componentes')
    .update({ stock: Number(comp.stock) + cantidad })
    .eq('id_componente', idComponente)
    .eq('stock', comp.stock)
    .select('id_componente')

  if (errorUpdate) throw errorUpdate
  if (!data?.length) throw new Error('El stock del componente cambió. Intente de nuevo.')
}

// ==================== RESUMEN / ESTADISTICAS ====================

export async function contarOrdenesPorEstado() {
  const { data: estados, error } = await supabase.from('estado_reparacion').select('id_reparacion, diagnostico, en_proceso, finalizado, entregado')
  if (error) throw error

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
