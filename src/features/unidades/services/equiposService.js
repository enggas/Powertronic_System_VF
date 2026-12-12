import { supabase } from '../../../config/supabaseClient'
import { TIPOS_PIEZA } from '../utils/componentes'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}
const rpc = async (nombre, args) => resultado(await supabase.rpc(nombre, args))

export async function guardarEquipo(id, datos) {
  if (datos.codigo_serial) {
    const repetidos = resultado(
      await supabase.from('productos_prearmado').select('id_prod_pre')
        .eq('codigo_serial', datos.codigo_serial).neq('id_prod_pre', id),
    )
    if (repetidos.length) throw new Error('Ya existe un equipo con ese serial.')
  }
  resultado(await supabase.from('productos_prearmado').update(datos).eq('id_prod_pre', id).select().single())
}

export async function cargarPiezas(idEquipo) {
  const tablas = Object.values(TIPOS_PIEZA).filter((t) => t.tabla).map((t) => `${t.tabla}(*)`).join(', ')
  const [instaladas, inventario, marcas] = await Promise.all([
    supabase.from('componentes').select(`*, ${tablas}`).eq('id_prod_pre', idEquipo).eq('estado', true).order('id_componente'),
    supabase.from('componentes').select('id_componente, nombre_componente, stock')
      .is('id_prod_pre', null).eq('estado', true).gt('stock', 0).order('nombre_componente'),
    supabase.from('marcas').select('id_marca, nombre').order('nombre'),
  ])
  return { instaladas: resultado(instaladas), inventario: resultado(inventario), marcas: resultado(marcas) }
}

export const guardarPieza = (idEquipo, p) => rpc('guardar_componente_equipo', { p_equipo: idEquipo, p })
export const instalarPieza = (p_equipo, p_componente, p_cantidad, p_mejora) =>
  rpc('instalar_componente', { p_equipo, p_componente, p_cantidad, p_mejora })
export const retirarPieza = (p_id, p_devolver) => rpc('retirar_componente', { p_id, p_devolver })
export const copiarPiezas = (p_equipo) => rpc('copiar_componentes', { p_equipo })