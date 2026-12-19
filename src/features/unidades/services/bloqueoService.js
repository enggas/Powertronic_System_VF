import { supabase } from '../../../config/supabaseClient'

export const MENSAJE_UNIDAD_BLOQUEADA =
  'No es posible modificar esta unidad porque ya se encuentra registrada en una factura de venta.'

// Campo de det_ventas que identifica cada tipo de unidad individual.
// id_prod no se usa aquí: identifica al producto/modelo o a un artículo con stock,
// no a una unidad individual, y bloquearlo impediría editar productos con stock 0.
const CAMPOS_UNIDAD = {
  equipo: 'id_prod_pre',
  monitor: 'id_monitor',
  mouse: 'id_mouse',
  componente: 'id_componente',
}

const clave = (valor) => Number(valor)

/**
 * Ids de unidades que aparecen en det_ventas asociadas a una venta con factura.
 *
 * También se incluyen las facturas anuladas: el proyecto solo marca la factura
 * como anulada y no devuelve automáticamente las unidades al inventario, así que
 * no se liberan para edición sin una decisión explícita del negocio.
 */
export async function idsConFactura(tipo, ids = []) {
  const campo = CAMPOS_UNIDAD[tipo]
  const lista = [...new Set(ids.filter((id) => id !== null && id !== undefined).map(clave))]
  if (!campo || lista.length === 0) return new Set()

  const { data, error } = await supabase
    .from('det_ventas')
    .select(`${campo}, ventas!inner(id_factura)`)
    .in(campo, lista)

  if (error) throw error

  return new Set(
    (data ?? [])
      .filter((fila) => fila.ventas?.id_factura !== null && fila.ventas?.id_factura !== undefined)
      .map((fila) => clave(fila[campo])),
  )
}

export async function estaEnFactura(tipo, id) {
  if (id === null || id === undefined) return false
  const ids = await idsConFactura(tipo, [id])
  return ids.has(clave(id))
}

export async function asegurarUnidadEditable(tipo, id) {
  if (id === null || id === undefined) return
  if (await estaEnFactura(tipo, id)) throw new Error(MENSAJE_UNIDAD_BLOQUEADA)
}

/**
 * Protege un componente tanto si fue vendido directamente como si pertenece a
 * un equipo que ya fue vendido y está asociado a una factura.
 */
export async function asegurarComponenteEditable(idComponente) {
  if (idComponente === null || idComponente === undefined) return

  await asegurarUnidadEditable('componente', idComponente)

  const { data, error } = await supabase
    .from('componentes')
    .select('id_prod_pre')
    .eq('id_componente', idComponente)
    .maybeSingle()

  if (error) throw error
  if (data?.id_prod_pre) await asegurarUnidadEditable('equipo', data.id_prod_pre)
}
