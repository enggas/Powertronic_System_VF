import { supabase } from '../../../config/supabaseClient'

const unir = (...partes) => partes.filter(Boolean).join(' · ')

// Tabla de especificaciones -> tipo visible y resumen
const TIPOS = [
  { tabla: 'cpu', tipo: 'Procesador', resumen: (s) => unir(s.arquitectura, s.ghz && `${s.ghz} GHz`) },
  { tabla: 'memoria_ram', tipo: 'Memoria RAM', resumen: (s) => unir(s.capacidad && `${s.capacidad} GB`, s.tipo) },
  {
    tabla: 'discos_duros',
    tipo: 'Almacenamiento',
    resumen: (s) => unir(s.almacenamiento && `${s.almacenamiento} GB`, s.tipo),
  },
  { tabla: 'gpu', tipo: 'Tarjeta de video', resumen: (s) => unir(s.vram && `${s.vram} GB`, s.bus) },
  { tabla: 'motherboard', tipo: 'Tarjeta madre', resumen: (s) => unir(s.arquitectura) },
]

// Componentes sueltos (no instalados en un equipo) y con existencias
export async function listarComponentesSueltos() {
  const { data, error } = await supabase
    .from('componentes')
    .select(
      `id_componente, nombre_componente, codigo_serial, precio_venta, stock, marcas(nombre),
       cpu(arquitectura, ghz), memoria_ram(capacidad, tipo), discos_duros(almacenamiento, tipo),
       gpu(vram, bus), motherboard(arquitectura)`,
    )
    .is('id_prod_pre', null)
    .eq('estado', true)
    .gt('stock', 0)
    .order('nombre_componente')

  if (error) throw error

  return data.map((c) => {
    const def = TIPOS.find((t) => c[t.tabla]?.length)
    return {
      id: c.id_componente,
      nombre: c.nombre_componente,
      serial: c.codigo_serial,
      marca: c.marcas?.nombre ?? 'Sin marca',
      precio: Number(c.precio_venta),
      stock: c.stock,
      tipo: def?.tipo ?? 'Otro',
      specs: def ? def.resumen(c[def.tabla][0]) : '',
    }
  })
}

// Cambia el precio de venta de un componente suelto (solo administrador)
export async function actualizarPrecioComponente(id, precio) {
  const { error } = await supabase
    .from('componentes')
    .update({ precio_venta: Number(precio) })
    .eq('id_componente', id)

  if (error) throw error
}