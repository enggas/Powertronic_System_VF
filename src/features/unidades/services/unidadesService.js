import { supabase } from '../../../config/supabaseClient'
import { asegurarUnidadEditable, idsConFactura } from './bloqueoService'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

// Un producto con unidades se clasifica por su relación real. Para mouses se
// admite además la categoría, porque un producto recién creado puede no tener
// unidades todavía. El resto conserva el comportamiento anterior.
function tipoDeProducto(producto) {
  if (producto.prearmado) return 'equipo'
  if (producto.monitores?.length) return 'monitor'
  if (producto.mouse?.length || producto.categoria_producto?.tipo_registro === 'mouse') return 'mouse'
  return 'monitor'
}

async function listarMouses(idProducto, producto) {
  const [unidades, colores, sucursales] = await Promise.all([
    supabase
      .from('mouse')
      .select('*, producto(id_sucursal, precio_venta), color_info:color(nombre), sucursal_info:sucursal(nombre_sucursal)')
      .eq('id_prod', idProducto)
      .order('id'),
    supabase.from('color').select('id_color, nombre').order('nombre'),
    supabase.from('sucursal').select('id_sucursal, nombre_sucursal').eq('estado', true).order('nombre_sucursal'),
  ])

  const filas = resultado(unidades)
  const enFactura = await idsConFactura('mouse', filas.map((u) => u.id))

  return {
    tipo: 'mouse',
    unidades: filas.map((u) => ({
      ...u,
      codigo_serial: u.codigounico,
      precio_venta: u.producto?.precio_venta ?? 0,
      bloqueada: enFactura.has(Number(u.id)),
    })),
    colores: resultado(colores).map((c) => ({ id: c.id_color, nombre: c.nombre })),
    sucursales: resultado(sucursales).map((s) => ({ id: s.id_sucursal, nombre: s.nombre_sucursal })),
    sucursalDefecto: producto.id_sucursal,
    colorDefecto: producto.id_color,
  }
}

export async function listarUnidades(idProducto) {
  const producto = resultado(
    await supabase
      .from('producto')
      .select(
        'nombre_prod, prearmado, id_sucursal, id_color, monitores(id_monitor), mouse(id), categoria_producto(tipo_registro)',
      )
      .eq('id_producto', idProducto)
      .single(),
  )

  const tipo = tipoDeProducto(producto)
  const base = { nombre: producto.nombre_prod }
  if (tipo === 'mouse') return { ...base, ...(await listarMouses(idProducto, producto)) }

  const unidades = resultado(
    await supabase
      .from(tipo === 'equipo' ? 'v_equipos' : 'v_monitores')
      .select('*')
      .eq('id_producto', idProducto)
      .order(tipo === 'equipo' ? 'id_prod_pre' : 'id_monitor'),
  )

  const conId = unidades.map((u) => ({ ...u, id: u.id_prod_pre ?? u.id_monitor }))
  const enFactura = await idsConFactura(tipo, conId.map((u) => u.id))

  return {
    ...base,
    tipo,
    unidades: conId.map((u) => ({ ...u, bloqueada: enFactura.has(Number(u.id)) })),
  }
}

export const cambiarEstado = async (tipo, id, estado) => {
  await asegurarUnidadEditable(tipo, id)
  if (tipo === 'mouse') {
    return resultado(await supabase.rpc('cambiar_estado_mouse', { p_id: id, p_estado: estado }))
  }
  return resultado(await supabase.rpc('cambiar_estado_unidad', { p_tipo: tipo, p_id: id, p_estado: estado }))
}

export const agregarUnidades = async (tipo, idProducto, cantidad) => {
  if (tipo === 'mouse') {
    return resultado(await supabase.rpc('agregar_mouses', { p_id_producto: idProducto, p_cantidad: cantidad }))
  }
  return resultado(await supabase.rpc('agregar_unidades', { p_id: idProducto, p_cantidad: cantidad }))
}

export const obtenerPuertos = async (idMonitor) =>
  resultado(await supabase.rpc('puertos_de_monitor', { p_id: idMonitor }))

export const guardarMonitor = async (idMonitor, datos) => {
  await asegurarUnidadEditable('monitor', idMonitor)
  return resultado(await supabase.rpc('guardar_monitor', { p_id: idMonitor, p: datos }))
}

export const copiarFichaMonitor = async (idMonitor) => {
  await asegurarUnidadEditable('monitor', idMonitor)
  return resultado(await supabase.rpc('copiar_ficha_monitor', { p_monitor: idMonitor }))
}

export const guardarMouse = async (idMouse, datos) => {
  await asegurarUnidadEditable('mouse', idMouse)

  if (datos.codigounico) {
    const repetidos = resultado(
      await supabase.from('mouse').select('id').eq('codigounico', datos.codigounico).neq('id', idMouse),
    )
    if (repetidos.length) throw new Error('Ya existe un mouse con ese código único.')
  }

  return resultado(await supabase.rpc('guardar_mouse', { p_id: idMouse, p: datos }))
}
