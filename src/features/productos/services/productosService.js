import { supabase } from '../../../config/supabaseClient'
import { BUCKET_IMAGENES } from '../utils/constantes'

const SELECT_LISTA = `
  id_producto, codigo_serial, nombre_prod, precio_compra, precio_venta, stock,
  prearmado, imagen, estado, fecha_creacion, id_marca, id_categoria, id_sucursal,
  marcas(nombre),
  categoria_producto(nombre),
  sucursal(nombre_sucursal),
  monitores(id_monitor)
`

const SELECT_DETALLE = `
  *,
  marcas(nombre),
  categoria_producto(nombre),
  color(nombre),
  sucursal(nombre_sucursal),
  monitores(*, Puertos_Monitores(*)),
  productos_prearmado(
    *,
    componentes(
      *,
      marcas(nombre),
      color(nombre),
      memoria_ram(*),
      discos_duros(*),
      gpu(*),
      motherboard(*),
      cpu(*)
    )
  )
`

export async function listarProductos() {
  const { data, error } = await supabase
    .from('producto')
    .select(SELECT_LISTA)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data
}

export async function obtenerProducto(id) {
  const { data, error } = await supabase
    .from('producto')
    .select(SELECT_DETALLE)
    .eq('id_producto', id)
    .single()

  if (error) throw error
  return data
}

// Crea o actualiza todo (producto + monitor/puertos o prearmado/componentes) en una transacción
export async function guardarProducto(payload) {
  const { data, error } = await supabase.rpc('guardar_producto', { p: payload })
  if (error) throw error
  return data
}

// Devuelve 'eliminado' o 'desactivado' (si tiene historial)
export async function eliminarProducto(id) {
  const { data, error } = await supabase.rpc('eliminar_producto', { p_id: id })
  if (error) throw error
  return data
}

export async function cambiarEstadoProducto(id, estado) {
  const { error } = await supabase.from('producto').update({ estado }).eq('id_producto', id)
  if (error) throw error
}

export async function subirImagen(archivo) {
  const extension = archivo.name.split('.').pop()?.toLowerCase() || 'jpg'
  const ruta = `productos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`

  const { error } = await supabase.storage
    .from(BUCKET_IMAGENES)
    .upload(ruta, archivo, { cacheControl: '3600', upsert: false, contentType: archivo.type })

  if (error) throw error

  const { data } = supabase.storage.from(BUCKET_IMAGENES).getPublicUrl(ruta)
  return { ruta, url: data.publicUrl }
}

export async function eliminarImagen(ruta) {
  await supabase.storage.from(BUCKET_IMAGENES).remove([ruta])
}