import { PUERTOS_MONITOR, TIPOS_COMPONENTE } from './constantes'

const texto = (v) => (v === null || v === undefined ? '' : String(v))
const numero = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
const entero = (v) => (v === '' || v === null || v === undefined ? null : parseInt(v, 10))
const limpiar = (v) => {
  const t = texto(v).trim()
  return t === '' ? null : t
}

let secuencia = 0
export const nuevaClave = () => {
  secuencia += 1
  return `c${Date.now()}-${secuencia}`
}

// Primer registro de una relación 1:N ordenado por id (para relaciones 1:1 lógicas)
export const primero = (lista, campoId) =>
  lista?.length ? [...lista].sort((a, b) => a[campoId] - b[campoId])[0] : null

export const puertosVacios = () => Object.fromEntries(PUERTOS_MONITOR.map((p) => [p.campo, false]))

export function componenteVacio() {
  return {
    clave: nuevaClave(),
    id_componente: null,
    tipo: 'cpu',
    nombre_componente: '',
    codigo_serial: '',
    id_marca: '',
    id_color: '',
    precio_compra: '',
    precio_venta: '',
    stock: '1',
    observaciones: '',
    specs: {},
  }
}

export function formularioVacio() {
  return {
    id_producto: null,
    tipo: 'general',
    producto: {
      codigo_serial: '',
      nombre_prod: '',
      precio_compra: '',
      precio_venta: '',
      stock: '0',
      id_marca: '',
      id_categoria: '',
      id_color: '',
      id_sucursal: '',
      factor_forma: '',
      observaciones: '',
      imagen: '',
      estado: true,
    },
    monitor: { pulgadas: '', consumo: '', observaciones: '', puertos: puertosVacios() },
    prearmado: { codigo_serial: '', observaciones: '', componentes: [] },
  }
}

// Las relaciones mandan: un producto con unidades ya registradas se clasifica
// por ellas. Para mouses se admite además la categoría, porque un producto
// recién creado puede no tener unidades todavía.
export function detectarTipo(row) {
  if (row.prearmado) return 'prearmado'
  if (row.monitores?.length) return 'monitor'
  if (row.mouse?.length || row.categoria_producto?.tipo_registro === 'mouse') return 'mouse'
  return 'general'
}

export function tipoDeComponente(componente) {
  const def = TIPOS_COMPONENTE.find((t) => t.tabla && componente[t.tabla]?.length)
  return def ? def.valor : 'otro'
}

export function specsDeComponente(componente, tipo) {
  const def = TIPOS_COMPONENTE.find((t) => t.valor === tipo)
  if (!def?.tabla) return {}
  const fila = componente[def.tabla]?.[0] ?? {}
  return Object.fromEntries(def.campos.map((f) => [f.campo, texto(fila[f.campo])]))
}

export function componentesActivos(pre) {
  return (pre?.componentes ?? [])
    .filter((c) => c.estado)
    .sort((a, b) => a.id_componente - b.id_componente)
}

// Registro de la BD (con relaciones) -> estado del formulario
export function productoAFormulario(row) {
  const monitor = primero(row.monitores, 'id_monitor')
  const puertos = primero(monitor?.Puertos_Monitores, 'id')
  const pre = primero(row.productos_prearmado, 'id_prod_pre')

  return {
    id_producto: row.id_producto,
    tipo: detectarTipo(row),
    producto: {
      codigo_serial: texto(row.codigo_serial),
      nombre_prod: texto(row.nombre_prod),
      precio_compra: texto(row.precio_compra),
      precio_venta: texto(row.precio_venta),
      stock: texto(row.stock),
      id_marca: texto(row.id_marca),
      id_categoria: texto(row.id_categoria),
      id_color: texto(row.id_color),
      id_sucursal: texto(row.id_sucursal),
      factor_forma: texto(row.factor_forma),
      observaciones: texto(row.observaciones),
      imagen: texto(row.imagen),
      estado: row.estado,
    },
    monitor: {
      pulgadas: texto(monitor?.pulgadas),
      consumo: texto(monitor?.consumo),
      observaciones: texto(monitor?.observaciones),
      puertos: {
        ...puertosVacios(),
        ...(puertos
          ? Object.fromEntries(PUERTOS_MONITOR.map((p) => [p.campo, Boolean(puertos[p.campo])]))
          : {}),
      },
    },
    prearmado: {
      codigo_serial: texto(pre?.codigo_serial),
      observaciones: texto(pre?.observaciones),
      componentes: componentesActivos(pre).map((c) => {
        const tipo = tipoDeComponente(c)
        return {
          clave: nuevaClave(),
          id_componente: c.id_componente,
          tipo,
          nombre_componente: texto(c.nombre_componente),
          codigo_serial: texto(c.codigo_serial),
          id_marca: texto(c.id_marca),
          id_color: texto(c.id_color),
          precio_compra: texto(c.precio_compra),
          precio_venta: texto(c.precio_venta),
          stock: texto(c.stock),
          observaciones: texto(c.observaciones),
          specs: specsDeComponente(c, tipo),
        }
      }),
    },
  }
}

// Estado del formulario -> JSON que recibe la función guardar_producto
export function formularioAPayload(form) {
  const p = form.producto
  const payload = {
    id_producto: form.id_producto,
    tipo: form.tipo,
    producto: {
      codigo_serial: limpiar(p.codigo_serial),
      nombre_prod: p.nombre_prod.trim(),
      precio_compra: numero(p.precio_compra) ?? 0,
      precio_venta: numero(p.precio_venta) ?? 0,
      stock: entero(p.stock) ?? 0,
      id_marca: entero(p.id_marca),
      id_categoria: entero(p.id_categoria),
      id_color: entero(p.id_color),
      id_sucursal: entero(p.id_sucursal),
      factor_forma: limpiar(p.factor_forma),
      observaciones: limpiar(p.observaciones),
      imagen: limpiar(p.imagen),
      estado: p.estado,
    },
  }

  if (form.tipo === 'monitor') {
    payload.monitor = {
      pulgadas: entero(form.monitor.pulgadas),
      consumo: limpiar(form.monitor.consumo),
      observaciones: limpiar(form.monitor.observaciones),
      puertos: form.monitor.puertos,
    }
  }

  if (form.tipo === 'prearmado') {
    payload.prearmado = {
      codigo_serial: limpiar(form.prearmado.codigo_serial),
      observaciones: limpiar(form.prearmado.observaciones),
      componentes: form.prearmado.componentes.map((c) => ({
        id_componente: c.id_componente,
        tipo: c.tipo,
        nombre_componente: c.nombre_componente.trim(),
        codigo_serial: limpiar(c.codigo_serial),
        id_marca: entero(c.id_marca),
        id_color: entero(c.id_color),
        precio_compra: numero(c.precio_compra) ?? 0,
        precio_venta: numero(c.precio_venta) ?? 0,
        stock: entero(c.stock) ?? 1,
        observaciones: limpiar(c.observaciones),
        specs: Object.fromEntries(Object.entries(c.specs).map(([k, v]) => [k, limpiar(v)])),
      })),
    }
  }

  return payload
}