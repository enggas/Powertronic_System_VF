import { supabase } from '../../../config/supabaseClient'

const numero = (valor) => Number(valor || 0)

const resultado = ({ data, error }) => {
  if (error) throw error
  return data
}

// Mapa id_producto -> imagen, para resolver imágenes de artículos que vienen
// de vistas (v_equipos) y no pueden usar un embed. Devuelve un Map vacío si
// no hay ids o si la consulta falla (degrada a la imagen predeterminada).
async function mapaImagenesPorProducto(ids) {
  const unicos = [...new Set(ids)]
  if (unicos.length === 0) return new Map()
  const { data, error } = await supabase
    .from('producto')
    .select('id_producto, imagen')
    .in('id_producto', unicos)
  if (error) return new Map()
  return new Map((data ?? []).map((p) => [p.id_producto, p.imagen]))
}

// ==================== CLIENTES ====================

export async function listarClientes() {
  const { data, error } = await supabase
    .from('cliente')
    .select('cliente_id, nombres, apellidos, empresa, telefono, direccion')
    .order('nombres')

  if (error) throw error
  return data ?? []
}

// ==================== TIPOS DE PAGO ====================

export async function listarTipoPagos() {
  const { data, error } = await supabase
    .from('tipo_pagos')
    .select('id_tipo_pago, nombre, descripcion')
    .eq('estado', true)
    .order('nombre')

  if (error) throw error
  return data ?? []
}

// ==================== ARTÍCULOS PARA VENTA ====================
// Todos se normalizan a: { clave, tipo, id, nombre, serial, detalle, precio, stock }
// tipo: 'producto' | 'componente' | 'equipo' | 'monitor' | 'mouse'

export async function listarArticulosVenta() {
  const [productos, componentes, equipos, monitores, mouses] = await Promise.all([
    supabase
      .from('producto')
      .select('id_producto, codigo_serial, nombre_prod, precio_venta, stock, prearmado, imagen, categoria_producto(tipo_registro), monitores(id_monitor), mouse(id)')
      .eq('estado', true)
      .gt('stock', 0)
      .order('nombre_prod'),
    supabase
      .from('componentes')
      .select('id_componente, codigo_serial, nombre_componente, precio_venta, stock, imagen')
      .eq('estado', true)
      .is('id_prod_pre', null)
      .gt('stock', 0)
      .order('nombre_componente'),
    supabase
      .from('v_equipos')
      .select('id_prod_pre, id_producto, codigo_serial, nombre_prod, precio_venta, num_componentes')
      .eq('estado', 'disponible')
      .order('nombre_prod'),
    supabase
      .from('v_monitores')
      .select('id_monitor, codigo_serial, nombre_prod, pulgadas, precio_venta')
      .eq('estado', 'disponible')
      .order('nombre_prod'),
    supabase
      .from('mouse')
      .select('id, codigounico, forma, tipo, producto(nombre_prod, precio_venta, estado, imagen), color_info:color(nombre)')
      .eq('estado', 'disponible')
      .order('id'),
  ])

  const generales = resultado(productos).filter(
    (p) =>
      !p.prearmado &&
      !p.monitores?.length &&
      !p.mouse?.length &&
      (p.categoria_producto?.tipo_registro ?? 'general') === 'general',
  )

  // v_equipos es una vista (sin relación de clave foránea), por lo que no
  // admite el embed producto(imagen). Se resuelven las imágenes de los equipos
  // con una única consulta batch a producto usando el id_producto que expone
  // la vista. Si falla, los equipos muestran la imagen predeterminada.
  const equiposLista = resultado(equipos)
  const imagenesEquipos = await mapaImagenesPorProducto(
    equiposLista.map((e) => e.id_producto).filter(Boolean),
  )

  return [
    ...generales.map((p) => ({
      clave: `producto-${p.id_producto}`,
      tipo: 'producto',
      id: p.id_producto,
      nombre: p.nombre_prod,
      serial: p.codigo_serial || '',
      detalle: '',
      precio: numero(p.precio_venta),
      stock: p.stock,
      imagen: p.imagen || '',
    })),
    ...resultado(componentes).map((c) => ({
      clave: `componente-${c.id_componente}`,
      tipo: 'componente',
      id: c.id_componente,
      nombre: c.nombre_componente,
      serial: c.codigo_serial || '',
      detalle: '',
      precio: numero(c.precio_venta),
      stock: c.stock,
      imagen: c.imagen || '',
    })),
    ...equiposLista.map((e) => ({
      clave: `equipo-${e.id_prod_pre}`,
      tipo: 'equipo',
      id: e.id_prod_pre,
      nombre: e.nombre_prod,
      serial: e.codigo_serial || '',
      detalle: `${e.num_componentes} componentes`,
      precio: numero(e.precio_venta),
      stock: 1,
      imagen: imagenesEquipos.get(e.id_producto) || '',
    })),
    ...resultado(monitores).map((m) => ({
      clave: `monitor-${m.id_monitor}`,
      tipo: 'monitor',
      id: m.id_monitor,
      nombre: m.nombre_prod,
      serial: m.codigo_serial || '',
      detalle: m.pulgadas ? `${m.pulgadas}"` : '',
      precio: numero(m.precio_venta),
      stock: 1,
      imagen: '',
    })),
    ...resultado(mouses)
      .filter((m) => m.producto?.estado)
      .map((m) => ({
        clave: `mouse-${m.id}`,
        tipo: 'mouse',
        id: m.id,
        nombre: m.producto?.nombre_prod ?? 'Mouse',
        serial: m.codigounico || '',
        detalle: [m.forma, m.tipo, m.color_info?.nombre].filter(Boolean).join(' · '),
        precio: numero(m.producto?.precio_venta),
        stock: 1,
        imagen: m.producto?.imagen || '',
      })),
  ]
}

// ==================== FACTURAS ====================

export async function listarFacturas() {
  const { data, error } = await supabase
    .from('factura')
    .select(`
      id_factura,
      num_factura,
      subtotal_cs,
      subtotal_d,
      iva,
      total_cs,
      total_d,
      cancelada,
      anulada,
      fecha_creacion,
      tasa_cambio,
      cliente(nombres, apellidos, empresa),
      perfiles(nombre),
      pagos_factura(abono_total)
    `)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function obtenerFactura(id) {
  const { data, error } = await supabase
    .from('factura')
    .select(`
      *,
      cliente(nombres, apellidos, empresa, telefono, direccion),
      perfiles(nombre),
      pagos_factura(abono_total, fecha_creacion)
    `)
    .eq('id_factura', id)
    .single()

  if (error) throw error
  return data
}

// ==================== VENTAS ====================
// Todo ocurre en una sola transacción dentro de la función SQL crear_venta.
// items: [{ tipo, id, cantidad }]. Los precios, IVA y stock los calcula el servidor.

export async function crearVenta({ id_cliente, id_tipo_pago, tasa_cambio, pago_inicial, items }) {
  // Los mouses se venden como unidad individual y necesitan asociarse a la
  // factura. El resto de artículos sigue usando la función de siempre.
  const conMouse = items.some((i) => i.tipo === 'mouse')
  const { data, error } = await supabase.rpc(conMouse ? 'crear_venta_con_mouse' : 'crear_venta', {
    p: {
      id_cliente,
      id_tipo_pago,
      tasa_cambio,
      pago_inicial,
      items: items.map((i) => ({ tipo: i.tipo, id: i.id, cantidad: i.cantidad })),
    },
  })

  if (error) throw error
  return data
}

// ==================== ABONOS A FACTURAS ====================

export async function crearAbonoFactura(idFactura, monto) {
  const { data, error } = await supabase
    .from('pagos_factura')
    .insert([
      {
        id_factura: idFactura,
        abono_total: monto,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function calcularSaldoFactura(idFactura) {
  const { data: factura, error } = await supabase
    .from('factura')
    .select('total_cs, pagos_factura(abono_total)')
    .eq('id_factura', idFactura)
    .single()

  if (error) throw error

  const totalAbonos =
    factura.pagos_factura?.reduce((sum, p) => sum + numero(p.abono_total), 0) ?? 0

  return {
    total: numero(factura.total_cs),
    abonados: totalAbonos,
    saldo: numero(factura.total_cs) - totalAbonos,
  }
}