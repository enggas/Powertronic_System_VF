import { supabase } from '../../../config/supabaseClient'
import { normalizar } from '../../productos/utils/formato'

/* --------------------------------------------------------------------------
   Búsqueda por número de serie en todas las entidades que registran seriales:
     producto.codigo_serial, componentes.codigo_serial,
     productos_prearmado / v_equipos.codigo_serial,
     monitores / v_monitores.codigo_serial, mouse.codigounico y
     reparaciones.datos_equipo (texto libre).
   Coincidencia parcial, sin distinguir mayúsculas, solo registros disponibles
   y filtrados por sucursal según el rol. No modifica ningún registro.
   -------------------------------------------------------------------------- */

const resultado = ({ data, error }) => {
  if (error) throw error
  return data ?? []
}

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&')

async function mapaSucursalesProducto(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]
  if (unicos.length === 0) return new Map()
  const filas = await resultado(
    await supabase
      .from('producto')
      .select('id_producto, id_sucursal, sucursal(nombre_sucursal), imagen')
      .in('id_producto', unicos),
  )
  return new Map(filas.map((p) => [p.id_producto, p]))
}

function estadoReparacion(estado) {
  if (!estado) return 'Pendiente'
  if (estado.entregado) return 'Entregada'
  if (estado.finalizado) return 'Completada'
  if (estado.en_proceso) return 'En proceso'
  if (estado.diagnostico) return 'Diagnóstico'
  return 'Pendiente'
}

/**
 * @param {string} termino Texto a buscar (mínimo 2 caracteres).
 * @param {{ idSucursal?: number|string|null, esAdmin?: boolean }} opciones
 * @returns {Promise<Array>} Coincidencias normalizadas, etiquetadas por tipo/sucursal/estado.
 */
export async function buscarPorSerie(termino, { idSucursal = null, esAdmin = false } = {}) {
  const q = normalizar(termino)
  if (q.length < 2) return []
  const patron = `%${escaparLike(q)}%`
  const filtroSucursal = !esAdmin && idSucursal ? Number(idSucursal) : null

  const consultas = [
    // 1. Productos generales (no unidades individuales)
    (async () => {
      let c = supabase
        .from('producto')
        .select(
          'id_producto, codigo_serial, nombre_prod, precio_venta, stock, estado, id_sucursal, prearmado, imagen, sucursal(nombre_sucursal), marcas(nombre), categoria_producto(tipo_registro), monitores(id_monitor), mouse(id)',
        )
        .ilike('codigo_serial', patron)
        .eq('estado', true)
        .gt('stock', 0)
        .limit(20)
      if (filtroSucursal) c = c.eq('id_sucursal', filtroSucursal)
      const filas = await resultado(await c)
      return filas
        .filter((p) => !p.prearmado && !p.monitores?.length && !p.mouse?.length)
        .map((p) => ({
          clave: `producto-${p.id_producto}`,
          tipo: 'producto',
          etiquetaTipo: 'Producto',
          serial: p.codigo_serial,
          nombre: p.nombre_prod,
          detalle: [p.marcas?.nombre, p.categoria_producto?.nombre].filter(Boolean).join(' · '),
          estado: 'Disponible',
          sucursal: p.sucursal?.nombre_sucursal ?? '—',
          precio: Number(p.precio_venta) || 0,
          stock: p.stock,
          imagen: p.imagen || '',
        }))
    })(),

    // 2. Componentes sueltos e instalados
    (async () => {
      let c = supabase
        .from('componentes')
        .select(
          'id_componente, codigo_serial, nombre_componente, precio_venta, stock, estado, id_sucursal, id_prod_pre, sucursal(nombre_sucursal), marcas(nombre), imagen',
        )
        .ilike('codigo_serial', patron)
        .eq('estado', true)
        .limit(20)
      if (filtroSucursal) c = c.eq('id_sucursal', filtroSucursal)
      const filas = await resultado(await c)
      return filas
        .filter((p) => p.stock > 0)
        .map((p) => ({
          clave: `componente-${p.id_componente}`,
          tipo: 'componente',
          etiquetaTipo: p.id_prod_pre ? 'Componente instalado' : 'Componente',
          serial: p.codigo_serial,
          nombre: p.nombre_componente,
          detalle: [p.marcas?.nombre, p.id_prod_pre ? `Equipo #${p.id_prod_pre}` : '']
            .filter(Boolean)
            .join(' · '),
          estado: 'Disponible',
          sucursal: p.sucursal?.nombre_sucursal ?? '—',
          precio: Number(p.precio_venta) || 0,
          stock: p.stock,
          imagen: p.imagen || '',
        }))
    })(),

    // 3. Equipos prearmados (v_equipos)
    (async () => {
      const c = supabase
        .from('v_equipos')
        .select('id_prod_pre, id_producto, codigo_serial, nombre_prod, precio_venta, num_componentes, estado')
        .ilike('codigo_serial', patron)
        .eq('estado', 'disponible')
        .limit(20)
      const filas = await resultado(await c)
      const info = await mapaSucursalesProducto(filas.map((e) => e.id_producto))
      return filas
        .filter((e) => !filtroSucursal || Number(info.get(e.id_producto)?.id_sucursal) === filtroSucursal)
        .map((e) => ({
          clave: `equipo-${e.id_prod_pre}`,
          tipo: 'equipo',
          etiquetaTipo: 'Equipo prearmado',
          serial: e.codigo_serial,
          nombre: e.nombre_prod,
          detalle: `${e.num_componentes ?? 0} componentes`,
          estado: 'Disponible',
          sucursal: info.get(e.id_producto)?.sucursal?.nombre_sucursal ?? '—',
          precio: Number(e.precio_venta) || 0,
          stock: 1,
          imagen: info.get(e.id_producto)?.imagen || '',
        }))
    })(),

    // 4. Monitores (v_monitores)
    (async () => {
      const c = supabase
        .from('v_monitores')
        .select('id_monitor, id_producto, codigo_serial, nombre_prod, pulgadas, precio_venta, estado')
        .ilike('codigo_serial', patron)
        .eq('estado', 'disponible')
        .limit(20)
      const filas = await resultado(await c)
      const info = await mapaSucursalesProducto(filas.map((m) => m.id_producto))
      return filas
        .filter((m) => !filtroSucursal || Number(info.get(m.id_producto)?.id_sucursal) === filtroSucursal)
        .map((m) => ({
          clave: `monitor-${m.id_monitor}`,
          tipo: 'monitor',
          etiquetaTipo: 'Monitor',
          serial: m.codigo_serial,
          nombre: m.nombre_prod,
          detalle: m.pulgadas ? `${m.pulgadas}"` : '',
          estado: 'Disponible',
          sucursal: info.get(m.id_producto)?.sucursal?.nombre_sucursal ?? '—',
          precio: Number(m.precio_venta) || 0,
          stock: 1,
          imagen: info.get(m.id_producto)?.imagen || '',
        }))
    })(),

    // 5. Mouses (campo codigounico)
    (async () => {
      let c = supabase
        .from('mouse')
        .select(
          'id, codigounico, forma, tipo, observacion, estado, sucursal, producto(nombre_prod, precio_venta, estado, imagen), color_info:color(nombre), sucursal_info:sucursal(nombre_sucursal)',
        )
        .ilike('codigounico', patron)
        .eq('estado', 'disponible')
        .limit(20)
      if (filtroSucursal) c = c.eq('sucursal', filtroSucursal)
      const filas = await resultado(await c)
      return filas
        .filter((m) => m.producto?.estado !== false)
        .map((m) => ({
          clave: `mouse-${m.id}`,
          tipo: 'mouse',
          etiquetaTipo: 'Mouse',
          serial: m.codigounico,
          nombre: m.producto?.nombre_prod ?? 'Mouse',
          detalle: [m.forma, m.tipo, m.color_info?.nombre].filter(Boolean).join(' · '),
          estado: 'Disponible',
          sucursal: m.sucursal_info?.nombre_sucursal ?? '—',
          precio: Number(m.producto?.precio_venta) || 0,
          stock: 1,
          imagen: m.producto?.imagen || '',
        }))
    })(),

    // 6. Reparaciones (datos_equipo en texto libre): órdenes activas
    (async () => {
      const filas = await resultado(
        await supabase
          .from('reparaciones')
          .select(
            'id_reparacion, datos_equipo, fecha_orden, id_factura, factura(id_sucursal, num_factura, sucursal(nombre_sucursal)), estado_reparacion(diagnostico, en_proceso, finalizado, entregado), cliente(nombres, apellidos)',
          )
          .ilike('datos_equipo', patron)
          .limit(20),
      )
      return filas
        .filter((r) => !r.estado_reparacion?.entregado)
        .filter((r) => !filtroSucursal || Number(r.factura?.id_sucursal) === filtroSucursal)
        .map((r) => ({
          clave: `reparacion-${r.id_reparacion}`,
          tipo: 'reparacion',
          etiquetaTipo: 'Reparación',
          serial: q,
          nombre: [r.cliente?.nombres, r.cliente?.apellidos].filter(Boolean).join(' ') || 'Equipo en reparación',
          detalle: [
            `ORD-${r.id_reparacion}`,
            r.factura?.num_factura ? `Factura ${r.factura.num_factura}` : 'Sin factura',
          ].join(' · '),
          estado: estadoReparacion(r.estado_reparacion),
          sucursal: r.factura?.sucursal?.nombre_sucursal ?? '—',
          precio: null,
          stock: null,
          imagen: '',
          referencia: r.datos_equipo,
        }))
    })(),
  ]

  const resultados = await Promise.allSettled(consultas)
  const exitosos = resultados.filter((r) => r.status === 'fulfilled').flatMap((r) => r.value)
  if (resultados.every((r) => r.status === 'rejected')) {
    throw resultados[0].reason
  }
  return exitosos
}
