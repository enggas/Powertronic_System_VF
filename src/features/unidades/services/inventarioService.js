import { supabase } from '../../../config/supabaseClient'
import { embedsTecnicas, faltaFuentePoder } from '../utils/componentes'
import { asegurarComponenteEditable, idsConFactura } from './bloqueoService'

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

const EMBEDS_RELACION = 'marcas(id_marca, nombre), sucursal(id_sucursal, nombre_sucursal), color(id_color, nombre)'

const consultaPiezas = (incluirFuente) =>
  supabase
    .from('componentes')
    .select(`*, ${embedsTecnicas(incluirFuente)}, ${EMBEDS_RELACION}`)
    .is('id_prod_pre', null)
    .order('nombre_componente')

// Si la tabla fuente_poder aún no existe (script SQL pendiente de ejecutar),
// se reintenta la consulta sin ese embed en lugar de romper el listado.
const cargarPiezas = async () => {
  const inicial = await consultaPiezas(true)
  return faltaFuentePoder(inicial.error) ? consultaPiezas(false) : inicial
}

export async function cargarInventario() {
  const [piezas, marcas, sucursales, colores] = await Promise.all([
    cargarPiezas(),
    supabase.from('marcas').select('id_marca, nombre').order('nombre'),
    supabase.from('sucursal').select('id_sucursal, nombre_sucursal').eq('estado', true).order('nombre_sucursal'),
    supabase.from('color').select('id_color, nombre').order('nombre'),
  ])

  const filas = resultado(piezas)
  const enFactura = await idsConFactura('componente', filas.map((c) => c.id_componente))

  return {
    piezas: filas.map((c) => ({ ...c, bloqueada: enFactura.has(Number(c.id_componente)) })),
    marcas: resultado(marcas),
    sucursales: resultado(sucursales),
    colores: resultado(colores),
  }
}

// Equipos prearmados disponibles para instalarles una pieza desde el inventario.
export async function listarEquiposDisponibles() {
  const { data, error } = await supabase
    .from('productos_prearmado')
    .select('id_prod_pre, codigo_serial, estado, producto(nombre_prod, id_sucursal, precio_venta)')
    .eq('estado', 'disponible')
    .order('id_prod_pre')

  if (error) throw error
  return data ?? []
}

// Alta y edición de piezas sueltas. Usa la RPC específica guardar_componente_suelto
// (atómica: fila maestra + fila técnica, cambio de tipo sin filas huérfanas).
// Requiere haber ejecutado supabase/fuente_poder_componentes.sql en el proyecto.
export const guardarSuelta = async (p) => {
  if (p?.id_componente) await asegurarComponenteEditable(p.id_componente)
  return resultado(await supabase.rpc('guardar_componente_suelto', { p }))
}

// Baja lógica: conserva el historial de la pieza.
export async function desactivarSuelta(id) {
  await asegurarComponenteEditable(id)
  const { error } = await supabase
    .from('componentes')
    .update({ estado: false })
    .eq('id_componente', id)
  if (error) throw error
}

// Reactivación especial (por ejemplo, cuando una pieza vuelve al local).
export async function reactivarSuelta(id) {
  const { data, error } = await supabase
    .from('componentes')
    .update({ estado: true, stock: 1 })
    .eq('id_componente', id)
    .select('id_componente, estado, stock')
    .single()
  if (error) throw error
  return data
}

// Eliminación física usada solo cuando no hay historial (limpieza controlada).
export const eliminarSuelta = async (id) => {
  await asegurarComponenteEditable(id)
  return resultado(await supabase.rpc('eliminar_pieza_inventario', { p_id: id }))
}
