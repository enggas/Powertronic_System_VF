import { supabase } from '../../../config/supabaseClient'
import { asegurarUnidadEditable, idsConFactura } from './bloqueoService'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

export async function listarUnidades(idProducto) {
  const producto = resultado(
    await supabase.from('producto').select('nombre_prod, prearmado').eq('id_producto', idProducto).single(),
  )
  const tipo = producto.prearmado ? 'equipo' : 'monitor'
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
    nombre: producto.nombre_prod,
    tipo,
    unidades: conId.map((u) => ({ ...u, bloqueada: enFactura.has(Number(u.id)) })),
  }
}

export const cambiarEstado = async (tipo, id, estado) => {
  await asegurarUnidadEditable(tipo, id)
  return resultado(await supabase.rpc('cambiar_estado_unidad', { p_tipo: tipo, p_id: id, p_estado: estado }))
}

export const agregarUnidades = async (idProducto, cantidad) =>
  resultado(await supabase.rpc('agregar_unidades', { p_id: idProducto, p_cantidad: cantidad }))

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
