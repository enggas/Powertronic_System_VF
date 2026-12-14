import { supabase } from '../../../config/supabaseClient'

const CAMPOS = 'cliente_id, nombres, apellidos, empresa, telefono, direccion'

export async function listarClientes() {
  const { data, error } = await supabase.from('cliente').select(CAMPOS).order('nombres')
  if (error) throw error
  return data
}

// Con id actualiza; sin id crea. Devuelve el cliente guardado
export async function guardarCliente(datos, id) {
  const consulta = id
    ? supabase.from('cliente').update(datos).eq('cliente_id', id)
    : supabase.from('cliente').insert(datos)
  const { data, error } = await consulta.select(CAMPOS).single()
  if (error) throw error
  return data
}