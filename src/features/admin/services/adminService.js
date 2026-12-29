import { supabase } from '../../../config/supabaseClient'

// ==================== PRODUCTOS (para dashboard e inventario) ====================

export async function listarProductosAdmin({ idSucursal } = {}) {
  let consulta = supabase
    .from('producto')
    .select(`
      id_producto, codigo_serial, nombre_prod, precio_venta, stock, estado, id_sucursal,
      marcas(nombre),
      sucursal(nombre_sucursal),
      categoria_producto(tipo_registro),
      mouse(id)
    `)
    .order('nombre_prod')

  if (idSucursal) {
    consulta = consulta.eq('id_sucursal', idSucursal)
  }

  const { data, error } = await consulta
  if (error) throw error
  return data ?? []
}

export async function listarComponentesAdmin({ idSucursal } = {}) {
  let consulta = supabase
    .from('componentes')
    .select(`
      id_componente, nombre_componente, precio_venta, stock, estado, id_sucursal,
      marcas(nombre),
      sucursal(nombre_sucursal)
    `)
    .is('id_prod_pre', null)
    .eq('estado', true)
    .order('nombre_componente')

  if (idSucursal) {
    consulta = consulta.eq('id_sucursal', idSucursal)
  }

  const { data, error } = await consulta
  if (error) throw error
  return data ?? []
}

// ==================== USUARIOS (perfiles + roles) ====================

// perfiles y sucursal tienen dos relaciones (perfiles.id_sucursal y sucursal.encargado),
// por eso se indica la clave foránea correcta en el embed.
export async function listarUsuarios() {
  const { data, error } = await supabase
    .from('perfiles')
    .select(`
      id_perfil, nombre, apellidos, telefono, direccion, estado,
      fecha_creacion, id_sucursal,
      roles(id_rol, nombre, estado),
      sucursal!perfiles_id_sucursal_fkey(nombre_sucursal)
    `)
    .order('nombre')

  if (error) throw error
  return data ?? []
}

export async function guardarUsuario(datos, id) {
  const payload = {
    nombre: datos.nombre.trim(),
    apellidos: datos.apellidos.trim(),
    telefono: datos.telefono.trim() || null,
    direccion: datos.direccion.trim() || null,
    id_rol: Number(datos.id_rol),
    id_sucursal: datos.id_sucursal ? Number(datos.id_sucursal) : null,
    estado: datos.estado !== false,
  }

  if (!id) {
    throw new Error('Para crear un usuario use crearUsuarioConAuth()')
  }

  const { data, error } = await supabase
    .from('perfiles')
    .update(payload)
    .eq('id_perfil', id)
    .select()

  if (error) throw error
  return data?.[0] ?? null
}

/**
 * Crea un nuevo usuario invocando la Edge Function 'crear-usuario'.
 * Esta función crea el usuario en Supabase Auth y su perfil en una transacción atómica.
 * Requiere que la Edge Function esté desplegada en Supabase.
 */
export async function crearUsuarioConAuth(datos) {
  const { data, error } = await supabase.functions.invoke('crear-usuario', {
    body: {
      email: datos.email,
      password: datos.password,
      nombre: datos.nombre.trim(),
      apellidos: datos.apellidos.trim(),
      id_rol: Number(datos.id_rol),
      id_sucursal: datos.id_sucursal ? Number(datos.id_sucursal) : null,
      telefono: datos.telefono?.trim() || null,
      direccion: datos.direccion?.trim() || null,
      estado: datos.estado !== false,
    },
  })

  if (error) {
    // El error de la Edge Function viene en error.context?.body?.error o error.message
    const msg = error.context?.body?.error || error.message || 'Error al crear usuario'
    throw new Error(msg)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data?.perfil ?? data?.authUser ?? null
}

export async function cambiarEstadoUsuario(id, estado) {
  const { error } = await supabase
    .from('perfiles')
    .update({ estado })
    .eq('id_perfil', id)
  if (error) throw error
}

export async function listarRoles() {
  const { data, error } = await supabase
    .from('roles')
    .select('id_rol, nombre, estado')
    .eq('estado', true)
    .order('nombre')
  if (error) throw error
  return data ?? []
}

// ==================== SUCURSALES ====================

// Columnas reales de sucursal: id_sucursal, nombre_sucursal, direccion, telefono,
// encargado (id del perfil), fecha_inauguracion, estado.
// "encargado" queda como ID; el nombre del encargado llega en "encargado_perfil".
export async function listarSucursales() {
  const { data, error } = await supabase
    .from('sucursal')
    .select(`
      id_sucursal, nombre_sucursal, direccion, telefono,
      estado, fecha_inauguracion, encargado,
      encargado_perfil:perfiles!fk_sucursal_encargado(nombre, apellidos)
    `)
    .order('nombre_sucursal')

  if (error) throw error
  return data ?? []
}

export async function guardarSucursal(datos, id) {
  const payload = {
    nombre_sucursal: datos.nombre_sucursal.trim(),
    direccion: datos.direccion.trim() || null,
    telefono: datos.telefono.trim() || null,
    encargado: datos.encargado ? Number(datos.encargado) : null,
    estado: datos.estado !== false,
  }

  const consulta = id
    ? supabase.from('sucursal').update(payload).eq('id_sucursal', id).select()
    : supabase.from('sucursal').insert(payload).select()

  const { data, error } = await consulta
  if (error) throw error
  return data?.[0] ?? null
}

export async function cambiarEstadoSucursal(id, estado) {
  const { error } = await supabase
    .from('sucursal')
    .update({ estado })
    .eq('id_sucursal', id)
  if (error) throw error
}

// ==================== CATÁLOGOS ====================

const CATALOGOS = {
  marcas: { tabla: 'marcas', id: 'id_marca', nombre: 'nombre', conEstado: true },
  categorias: { tabla: 'categoria_producto', id: 'id_categoria', nombre: 'nombre', conEstado: true },
  colores: { tabla: 'color', id: 'id_color', nombre: 'nombre', conEstado: false },
  tiposPago: { tabla: 'tipo_pagos', id: 'id_tipo_pago', nombre: 'nombre', conEstado: true },
}

export async function listarCatalogo(clave) {
  const def = CATALOGOS[clave]
  if (!def) throw new Error(`Catálogo no soportado: ${clave}`)

  let consulta = supabase.from(def.tabla).select(`${def.id}, ${def.nombre}${def.conEstado ? ', estado' : ''}`).order(def.nombre)
  if (def.conEstado) consulta = consulta.eq('estado', true)

  const { data, error } = await consulta
  if (error) throw error
  return data ?? []
}

export async function guardarCatalogo(clave, datos, id) {
  const def = CATALOGOS[clave]
  if (!def) throw new Error(`Catálogo no soportado: ${clave}`)

  const payload = { [def.nombre]: datos.nombre.trim() }
  if (def.conEstado) payload.estado = datos.estado !== false
  if (datos.descripcion) payload.descripcion = datos.descripcion.trim() || null

  const consulta = id
    ? supabase.from(def.tabla).update(payload).eq(def.id, id)
    : supabase.from(def.tabla).insert(payload)

  const { data, error } = await consulta.select().single()
  if (error) throw error
  return data
}

export async function cambiarEstadoCatalogo(clave, id, estado) {
  const def = CATALOGOS[clave]
  if (!def || !def.conEstado) throw new Error(`El catálogo ${clave} no soporta estado`)

  const { error } = await supabase
    .from(def.tabla)
    .update({ estado })
    .eq(def.id, id)
  if (error) throw error
}

// ==================== COMPRAS ====================

export async function listarCompras({ idSucursal } = {}) {
  let consulta = supabase
    .from('compras')
    .select(`
      id_compra, num_factura, id_tipo_pago, subtotal_cs, subtotal_d, iva,
      total_cs, total_d, cancelada, recibida, fecha_recepcion, id_sucursal,
      fecha_creacion, proveedor,
      tipo_pagos(nombre),
      sucursal(nombre_sucursal)
    `)
    .order('fecha_creacion', { ascending: false })

  if (idSucursal) {
    consulta = consulta.eq('id_sucursal', idSucursal)
  }

  const { data, error } = await consulta
  if (error) throw error
  return data ?? []
}

export async function obtenerCompra(id) {
  const { data, error } = await supabase
    .from('compras')
    .select(`
      *,
      tipo_pagos(nombre),
      sucursal(nombre_sucursal),
      det_compras(
        id_det_compras, id_prod, id_componente, cantidad, total_cs, total_d,
        producto(nombre_prod, codigo_serial),
        componentes(nombre_componente, codigo_serial)
      )
    `)
    .eq('id_compra', id)
    .single()

  if (error) throw error
  return data
}

export async function guardarCompra(datos, id) {
  const payload = {
    num_factura: datos.num_factura.trim() || null,
    id_tipo_pago: datos.id_tipo_pago ? Number(datos.id_tipo_pago) : null,
    subtotal_cs: Number(datos.subtotal_cs) || 0,
    subtotal_d: Number(datos.subtotal_d) || 0,
    iva: Number(datos.iva) || 0,
    total_cs: Number(datos.total_cs) || 0,
    total_d: Number(datos.total_d) || 0,
    cancelada: datos.cancelada === true,
    id_sucursal: datos.id_sucursal ? Number(datos.id_sucursal) : null,
    proveedor: datos.proveedor ? datos.proveedor.trim() || null : null,
  }

  const consulta = id
    ? supabase.from('compras').update(payload).eq('id_compra', id)
    : supabase.from('compras').insert(payload)

  const { data, error } = await consulta.select().single()
  if (error) throw error
  return data
}

export async function cancelarCompra(id, cancelada = true) {
  const { error } = await supabase
    .from('compras')
    .update({ cancelada })
    .eq('id_compra', id)
  if (error) throw error
}

export async function listarAbonosCompra(idCompra) {
  const { data, error } = await supabase
    .from('pagos_compras')
    .select('id_pago, id_compras, abono_total, fecha_creacion')
    .eq('id_compras', idCompra)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearAbonoCompra(idCompra, monto) {
  const { data, error } = await supabase
    .from('pagos_compras')
    .insert([{ id_compras: idCompra, abono_total: Number(monto), fecha_creacion: new Date().toISOString() }])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function calcularSaldoCompra(idCompra) {
  const [{ data: compra, error }, abonos] = await Promise.all([
    supabase.from('compras').select('total_cs, cancelada').eq('id_compra', idCompra).single(),
    listarAbonosCompra(idCompra),
  ])
  if (error) throw error
  if (!compra) throw new Error('La compra no existe.')

  if (compra.cancelada) {
    return { total: 0, abonados: 0, saldo: 0, cancelada: true, puedeAbonar: false }
  }

  const total = Number(compra.total_cs) || 0
  const abonados = abonos.reduce((sum, a) => sum + (Number(a.abono_total) || 0), 0)
  const saldo = total - abonados

  return { total, abonados, saldo, cancelada: false, puedeAbonar: saldo > 0 }
}

/**
 * Crea una compra con su detalle (productos/componentes) en una transacción.
 * Recibe: { compra: {...}, items: [{ id_prod, id_componente, cantidad, precio_unitario }] }
 * Retorna la compra creada con su id_compra.
 */
export async function crearCompraConDetalle(compra, items) {
  // Validar que hay items
  if (!items || items.length === 0) {
    throw new Error('Debe agregar al menos un producto o componente a la compra.')
  }

  // Calcular totales
  let subtotalCs = 0
  let subtotalD = 0
  
  const itemsConTotales = items.map(item => {
    const cantidad = Number(item.cantidad) || 1
    const precioUnitario = Number(item.precio_unitario) || 0
    const totalItem = cantidad * precioUnitario
    subtotalCs += totalItem
    // Asumimos mismo valor en dólares por simplicidad; ajustar si hay tasa de cambio
    subtotalD += totalItem
    return {
      ...item,
      cantidad,
      total_cs: totalItem,
      total_d: totalItem,
    }
  })

  const iva = subtotalCs * 0.15 // 15% IVA Nicaragua
  const totalCs = subtotalCs + iva
  const totalD = subtotalD + iva

  // 1. Insertar compra
  const payloadCompra = {
    num_factura: compra.num_factura?.trim() || null,
    id_tipo_pago: compra.id_tipo_pago ? Number(compra.id_tipo_pago) : null,
    subtotal_cs: subtotalCs,
    subtotal_d: subtotalD,
    iva,
    total_cs: totalCs,
    total_d: totalD,
    cancelada: false,
    id_sucursal: compra.id_sucursal ? Number(compra.id_sucursal) : null,
    proveedor: compra.proveedor?.trim() || null,
  }

  const { data: compraCreada, error: errorCompra } = await supabase
    .from('compras')
    .insert(payloadCompra)
    .select()
    .single()

  if (errorCompra) throw errorCompra

  const idCompra = compraCreada.id_compra

  // 2. Insertar detalle de compra
  const payloadDetalle = itemsConTotales.map(item => ({
    id_compras: idCompra,
    id_prod: item.id_prod ? Number(item.id_prod) : null,
    id_componente: item.id_componente ? Number(item.id_componente) : null,
    cantidad: item.cantidad,
    total_cs: item.total_cs,
    total_d: item.total_d,
  }))

  const { error: errorDetalle } = await supabase
    .from('det_compras')
    .insert(payloadDetalle)

  if (errorDetalle) {
    // Rollback: eliminar la compra si falla el detalle
    const { error: errorRollback } = await supabase.from('compras').delete().eq('id_compra', idCompra)
    if (errorRollback) console.error('No se pudo revertir la compra incompleta:', errorRollback)
    throw errorDetalle
  }

  return { ...compraCreada, det_compras: itemsConTotales }
}

/**
 * Recibe una compra: llama a la RPC transaccional que actualiza stock y marca como recibida.
 */
export async function recibirCompra(idCompra) {
  const { error } = await supabase.rpc('recibir_compra', { p_id_compra: idCompra })
  if (error) throw error
}

// ==================== FACTURAS ====================

export async function listarFacturasAdmin({ idSucursal } = {}) {
  let consulta = supabase
    .from('factura')
    .select(`
      id_factura, num_factura, id_tipo_pago, subtotal_cs, subtotal_d, iva,
      total_cs, total_d, cancelada, anulada, id_sucursal, fecha_creacion,
      tasa_cambio, motivo_anulacion, fecha_anulacion,
      cliente(nombres, apellidos, empresa),
      perfiles(nombre, apellidos),
      sucursal(nombre_sucursal)
    `)
    .order('fecha_creacion', { ascending: false })

  if (idSucursal) {
    consulta = consulta.eq('id_sucursal', idSucursal)
  }

  const { data, error } = await consulta
  if (error) throw error
  return data ?? []
}

// obtenerDetalleFactura vive en features/facturas/services/facturaService.js
// (compartido entre los módulos de administrador y vendedor).

// La anulación pasa por una RPC atómica que además desvincula las
// reparaciones asociadas (sin eliminarlas) y valida que no haya abonos.
export async function anularFactura(idFactura, motivo) {
  const { data, error } = await supabase.rpc('anular_factura_unificada', {
    p_id_factura: Number(idFactura),
    p_motivo: String(motivo ?? '').trim(),
  })
  if (error) throw error
  return data
}

export async function listarAbonosFactura(idFactura) {
  const { data, error } = await supabase
    .from('pagos_factura')
    .select('id_pago, id_factura, abono_total, fecha_creacion')
    .eq('id_factura', idFactura)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearAbonoFactura(idFactura, monto) {
  const { data, error } = await supabase
    .from('pagos_factura')
    .insert([{ id_factura: idFactura, abono_total: Number(monto), fecha_creacion: new Date().toISOString() }])
    .select()
    .single()

  if (error) throw error
  return data
}

// ==================== REPARACIONES ====================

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

export async function listarReparaciones({ idSucursal, estado } = {}) {
  // El técnico real de la orden es reparaciones.id_tecnico (FK hacia perfiles);
  // antes se tomaba erróneamente el vendedor de la factura vinculada.
  // El cliente también vive en reparaciones.id_cliente: las órdenes del taller
  // pueden no tener factura asociada.
  const { data: reparaciones, error } = await supabase
    .from('reparaciones')
    .select(`
      id_reparacion, id_factura, id_cliente, id_tecnico, costo_cs, costo_d,
      fecha_orden, fecha_entrega, datos_equipo, problema_reportado, accesorios,
      cliente(cliente_id, nombres, apellidos, empresa, telefono),
      tecnico:perfiles!reparaciones_id_tecnico_fkey(nombre, apellidos),
      factura(id_factura, num_factura, id_sucursal, sucursal(nombre_sucursal))
    `)
    .order('fecha_orden', { ascending: false })

  if (error) throw error

  const { data: estados, error: errorEstados } = await supabase.from('estado_reparacion').select('*')
  if (errorEstados) throw errorEstados
  const mapaEstado = {}
  for (const e of estados ?? []) {
    mapaEstado[e.id_reparacion] = estadoDeBooleans(e)
  }

  let resultado = (reparaciones ?? []).map((r) => {
    const fact = r.factura ?? {}
    return {
      ...r,
      estado: mapaEstado[r.id_reparacion] ?? 'pendiente',
      id_sucursal: fact.id_sucursal ?? null,
      sucursal: fact.sucursal ?? null,
      num_factura: fact.num_factura ?? null,
    }
  })

  if (idSucursal) {
    resultado = resultado.filter((r) => String(r.id_sucursal) === String(idSucursal))
  }

  if (estado) {
    resultado = resultado.filter((r) => r.estado === estado)
  }

  return resultado
}

export async function obtenerReparacion(id) {
  // Incluye cliente, técnico asignado y sucursal (vía factura) para que el
  // detalle muestre información real y no solo las columnas de reparaciones.
  const { data: reparacion, error } = await supabase
    .from('reparaciones')
    .select(`
      *,
      cliente(cliente_id, nombres, apellidos, empresa, telefono, direccion),
      tecnico:perfiles!reparaciones_id_tecnico_fkey(nombre, apellidos),
      factura(id_factura, num_factura, id_sucursal, sucursal(nombre_sucursal))
    `)
    .eq('id_reparacion', id)
    .single()

  if (error) throw error

  const { data: estados, error: errorEstados } = await supabase
    .from('estado_reparacion')
    .select('*')
    .eq('id_reparacion', id)
  if (errorEstados) throw errorEstados
  const estado = estados && estados.length ? estadoDeBooleans(estados[0]) : 'pendiente'

  // Repuestos utilizados: el nombre y serial del componente referenciado por
  // det_reparaciones.id_repuesto (FK hacia componentes).
  const { data: detalles, error: errorDetalles } = await supabase
    .from('det_reparaciones')
    .select(`
      *,
      repuesto:componentes(nombre_componente, codigo_serial)
    `)
    .eq('id_reparacion', id)
  if (errorDetalles) throw errorDetalles

  // Obtener diagnóstico (el más reciente)
  const { data: diagnostico, error: errorDiagnostico } = await supabase
    .from('diagnostico_reparacion')
    .select('*')
    .eq('id_reparacion', id)
    .order('fecha_diagnostico', { ascending: false })
    .limit(1)
  if (errorDiagnostico) throw errorDiagnostico

  const fact = reparacion.factura ?? {}

  return {
    ...reparacion,
    estado,
    id_sucursal: fact.id_sucursal ?? null,
    sucursal: fact.sucursal ?? null,
    num_factura: fact.num_factura ?? null,
    detalle_reparacion: detalles ?? [],
    diagnostico: diagnostico && diagnostico.length ? diagnostico[0] : null,
  }
}

// Actualiza la fecha de entrega registrada en la orden (solo lectura de
// estado; no altera el flujo de estados del módulo técnico).
export async function actualizarFechaEntregaReparacion(id, fecha) {
  const { error } = await supabase
    .from('reparaciones')
    .update({ fecha_entrega: fecha ? new Date(fecha).toISOString() : null })
    .eq('id_reparacion', id)
  if (error) throw error
}

export async function cambiarEstadoReparacion(id, nuevoEstado) {
  const valores = {
    diagnostico: nuevoEstado === 'diagnostico',
    en_proceso: nuevoEstado === 'en_proceso',
    finalizado: nuevoEstado === 'completado',
    entregado: nuevoEstado === 'entregado',
  }

  const { data: existente, error: errorConsulta } = await supabase
    .from('estado_reparacion')
    .select('id_estado_reparacion')
    .eq('id_reparacion', id)
    .limit(1)
  if (errorConsulta) throw errorConsulta

  if (existente && existente.length > 0) {
    const { error } = await supabase
      .from('estado_reparacion')
      .update(valores)
      .eq('id_estado_reparacion', existente[0].id_estado_reparacion)
    if (error) throw error
  } else {
    const { error } = await supabase.from('estado_reparacion').insert([{ id_reparacion: id, ...valores }])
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

export async function editarCostosReparacion(id, costoCs, costoD) {
  const { error } = await supabase
    .from('reparaciones')
    .update({ costo_cs: Number(costoCs) || 0, costo_d: Number(costoD) || 0 })
    .eq('id_reparacion', id)
  if (error) throw error
}