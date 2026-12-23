import { supabase } from '../../../config/supabaseClient'
import { embedsTecnicas, faltaFuentePoder } from '../utils/componentes'
import { asegurarComponenteEditable, asegurarUnidadEditable } from './bloqueoService'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}
const rpc = async (nombre, args) => resultado(await supabase.rpc(nombre, args))

export async function guardarEquipo(id, datos) {
  await asegurarUnidadEditable('equipo', id)

  if (datos.codigo_serial) {
    const repetidos = resultado(
      await supabase.from('productos_prearmado').select('id_prod_pre')
        .eq('codigo_serial', datos.codigo_serial).neq('id_prod_pre', id),
    )
    if (repetidos.length) throw new Error('Ya existe un equipo con ese serial.')
  }
  resultado(await supabase.from('productos_prearmado').update(datos).eq('id_prod_pre', id).select().single())
}

const consultaInstaladas = (idEquipo, incluirFuente) =>
  supabase
    .from('componentes')
    .select(`*, ${embedsTecnicas(incluirFuente)}`)
    .eq('id_prod_pre', idEquipo)
    .eq('estado', true)
    .order('id_componente')

// Si fuente_poder aún no existe (script SQL pendiente), se reintenta sin ese embed.
const cargarInstaladas = async (idEquipo) => {
  const inicial = await consultaInstaladas(idEquipo, true)
  return faltaFuentePoder(inicial.error) ? consultaInstaladas(idEquipo, false) : inicial
}

export async function cargarPiezas(idEquipo) {
  const [instaladas, inventario, marcas] = await Promise.all([
    cargarInstaladas(idEquipo),
    supabase.from('componentes').select('id_componente, nombre_componente, stock')
      .is('id_prod_pre', null).eq('estado', true).gt('stock', 0).order('nombre_componente'),
    supabase.from('marcas').select('id_marca, nombre').order('nombre'),
  ])
  return { instaladas: resultado(instaladas), inventario: resultado(inventario), marcas: resultado(marcas) }
}

export const guardarPieza = async (idEquipo, p) => {
  if (idEquipo !== null && idEquipo !== undefined) await asegurarUnidadEditable('equipo', idEquipo)
  if (p?.id_componente) await asegurarComponenteEditable(p.id_componente)
  return rpc('guardar_componente_equipo', { p_equipo: idEquipo, p })
}

export const instalarPieza = async (p_equipo, p_componente, p_cantidad, p_mejora) => {
  await asegurarUnidadEditable('equipo', p_equipo)
  return rpc('instalar_componente', { p_equipo, p_componente, p_cantidad, p_mejora })
}

export const retirarPieza = async (p_id, p_devolver) => {
  await asegurarComponenteEditable(p_id)
  return rpc('retirar_componente', { p_id, p_devolver })
}

export const copiarPiezas = async (p_equipo) => {
  await asegurarUnidadEditable('equipo', p_equipo)
  return rpc('copiar_componentes', { p_equipo })
}
