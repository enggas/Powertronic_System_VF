import { supabase } from '../../../config/supabaseClient'

const CATALOGOS = {
  marcas: { tabla: 'marcas', id: 'id_marca', nombre: 'nombre', conEstado: true },
  categorias: { tabla: 'categoria_producto', id: 'id_categoria', nombre: 'nombre', conEstado: true },
  colores: { tabla: 'color', id: 'id_color', nombre: 'nombre', conEstado: false },
  sucursales: { tabla: 'sucursal', id: 'id_sucursal', nombre: 'nombre_sucursal', conEstado: true },
}

async function listar(clave) {
  const def = CATALOGOS[clave]
  let consulta = supabase.from(def.tabla).select(`${def.id}, ${def.nombre}`).order(def.nombre)
  if (def.conEstado) consulta = consulta.eq('estado', true)

  const { data, error } = await consulta
  if (error) throw error
  return data.map((r) => ({ id: r[def.id], nombre: r[def.nombre] }))
}

export async function listarCatalogos() {
  const claves = Object.keys(CATALOGOS)
  const resultados = await Promise.all(claves.map(listar))
  return Object.fromEntries(claves.map((clave, i) => [clave, resultados[i]]))
}

export async function crearItemCatalogo(clave, nombre) {
  if (clave === 'sucursales') {
    throw new Error('Las sucursales se registran en su propio módulo.')
  }
  const def = CATALOGOS[clave]
  const { data, error } = await supabase
    .from(def.tabla)
    .insert({ [def.nombre]: nombre.trim() })
    .select(`${def.id}, ${def.nombre}`)
    .single()

  if (error) throw error
  return { id: data[def.id], nombre: data[def.nombre] }
}