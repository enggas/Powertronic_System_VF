import { supabase } from '../../../config/supabaseClient'
import { TIPOS_PIEZA } from '../utils/componentes'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

export async function cargarInventario() {
  const tablas = Object.values(TIPOS_PIEZA).filter((t) => t.tabla).map((t) => `${t.tabla}(*)`).join(', ')
  const [piezas, marcas, sucursales] = await Promise.all([
    supabase.from('componentes').select(`*, ${tablas}`).is('id_prod_pre', null).eq('estado', true).order('nombre_componente'),
    supabase.from('marcas').select('id_marca, nombre').order('nombre'),
    supabase.from('sucursal').select('id_sucursal, nombre_sucursal').eq('estado', true).order('nombre_sucursal'),
  ])
  return { piezas: resultado(piezas), marcas: resultado(marcas), sucursales: resultado(sucursales) }
}

export const guardarSuelta = async (p) =>
  resultado(await supabase.rpc('guardar_componente_equipo', { p_equipo: null, p }))

export const eliminarSuelta = async (id) =>
  resultado(await supabase.rpc('eliminar_pieza_inventario', { p_id: id }))