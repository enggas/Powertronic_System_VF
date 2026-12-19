import { supabase } from '../../../config/supabaseClient'
import { TIPOS_PIEZA, tipoDePieza } from '../../unidades/utils/componentes'
import { asegurarComponenteEditable } from '../../unidades/services/bloqueoService'

const TABLAS = Object.values(TIPOS_PIEZA)
  .filter((t) => t.tabla)
  .map((t) => `${t.tabla}(*)`)
  .join(', ')

// Componentes sueltos (no instalados en un equipo) y con existencias
export async function listarComponentesSueltos() {
  const { data, error } = await supabase
    .from('componentes')
    .select(`id_componente, nombre_componente, codigo_serial, precio_venta, stock, marcas(nombre), ${TABLAS}`)
    .is('id_prod_pre', null)
    .eq('estado', true)
    .gt('stock', 0)
    .order('nombre_componente')

  if (error) throw error

  return data.map((c) => {
    const def = TIPOS_PIEZA[tipoDePieza(c)]
    const fila = c[def.tabla]?.[0]
    return {
      id: c.id_componente,
      nombre: c.nombre_componente,
      serial: c.codigo_serial,
      marca: c.marcas?.nombre ?? 'Sin marca',
      precio: Number(c.precio_venta),
      stock: c.stock,
      tipo: def.etiqueta,
      specs: def.campos.map(([campo]) => fila?.[campo]).filter(Boolean).join(' · '),
    }
  })
}

// Cambia el precio de venta de un componente suelto (solo administrador)
export async function actualizarPrecioComponente(id, precio) {
  await asegurarComponenteEditable(id)

  const { error } = await supabase
    .from('componentes')
    .update({ precio_venta: Number(precio) })
    .eq('id_componente', id)

  if (error) throw error
}