import { supabase } from '../../../config/supabaseClient'
import { TIPOS_PIEZA } from '../utils/componentes'
import { asegurarComponenteEditable, idsConFactura } from './bloqueoService'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

export async function cargarInventario() {
  const tablas = Object.values(TIPOS_PIEZA).filter((t) => t.tabla).map((t) => `${t.tabla}(*)`).join(', ')
  const [piezas, marcas, sucursales] = await Promise.all([
    supabase.from('componentes').select(`*, ${tablas}`).is('id_prod_pre', null).order('nombre_componente'),
    supabase.from('marcas').select('id_marca, nombre').order('nombre'),
    supabase.from('sucursal').select('id_sucursal, nombre_sucursal').eq('estado', true).order('nombre_sucursal'),
  ])

  const filas = resultado(piezas)
  const enFactura = await idsConFactura('componente', filas.map((c) => c.id_componente))

  return {
    piezas: filas.map((c) => ({ ...c, bloqueada: enFactura.has(Number(c.id_componente)) })),
    marcas: resultado(marcas),
    sucursales: resultado(sucursales),
  }
}

export const guardarSuelta = async (p) => {
  if (p?.id_componente) await asegurarComponenteEditable(p.id_componente)
  return resultado(await supabase.rpc('guardar_componente_equipo', { p_equipo: null, p }))
}

export const eliminarSuelta = async (id) => {
  await asegurarComponenteEditable(id)
  return resultado(await supabase.rpc('eliminar_pieza_inventario', { p_id: id }))
}
