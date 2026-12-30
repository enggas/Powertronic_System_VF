import { supabase } from '../../../config/supabaseClient'
import { listarArticulosVenta } from '../../vendedor/services/ventasService'

const SELECT_COTIZACION = `
  *,
  cliente(cliente_id, nombres, apellidos, empresa, telefono, direccion),
  perfiles(id_perfil, nombre, apellidos, telefono),
  sucursal(id_sucursal, nombre_sucursal, direccion, telefono)
`

// Los artículos disponibles se reutilizan del módulo de ventas; la cotización
// solo los consulta, nunca descuenta existencias ni crea factura.
export const listarArticulosCotizacion = listarArticulosVenta

export async function listarCotizaciones() {
  const { data, error } = await supabase
    .from('cotizacion')
    .select(`${SELECT_COTIZACION}, det_cotizacion(id_det_cotizacion)`)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function obtenerCotizacion(id) {
  const { data, error } = await supabase
    .from('cotizacion')
    .select(`${SELECT_COTIZACION}, det_cotizacion(*)`)
    .eq('id_cotizacion', id)
    .single()

  if (error) throw error
  return {
    ...data,
    det_cotizacion: [...(data.det_cotizacion ?? [])].sort((a, b) => a.orden - b.orden),
  }
}

export async function guardarCotizacion(payload) {
  const { data, error } = await supabase.rpc('guardar_cotizacion', { p: payload })
  if (error) throw error
  return data
}

export async function eliminarCotizacion(id) {
  const { error } = await supabase.rpc('eliminar_cotizacion', { p_id: id })
  if (error) throw error
}
