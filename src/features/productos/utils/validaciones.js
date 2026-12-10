import { TIPOS_COMPONENTE } from './constantes'

const vacio = (v) => String(v ?? '').trim() === ''

const numeroValido = (v, { entero = false, min = 0 } = {}) => {
  if (vacio(v)) return true
  const n = Number(v)
  if (!Number.isFinite(n) || n < min) return false
  return !entero || Number.isInteger(n)
}

const MSG_PRECIO = 'Debe ser un número mayor o igual a 0.'
const MSG_ENTERO = 'Debe ser un número entero mayor o igual a 0.'

// Devuelve { clave: mensaje }. Objeto vacío = formulario válido
export function validarProducto(form) {
  const e = {}
  const p = form.producto

  if (vacio(p.nombre_prod)) e.nombre_prod = 'El nombre es obligatorio.'
  if (vacio(p.id_sucursal)) e.id_sucursal = 'Seleccione la sucursal.'

  if (vacio(p.precio_venta)) e.precio_venta = 'Ingrese el precio de venta.'
  else if (!numeroValido(p.precio_venta)) e.precio_venta = MSG_PRECIO
  if (!numeroValido(p.precio_compra)) e.precio_compra = MSG_PRECIO
  if (!numeroValido(p.stock, { entero: true })) e.stock = MSG_ENTERO

  if (form.tipo === 'monitor' && !numeroValido(form.monitor.pulgadas, { entero: true, min: 1 })) {
    e['monitor.pulgadas'] = 'Ingrese pulgadas en número entero (ej. 24).'
  }

  if (form.tipo === 'prearmado') {
    const componentes = form.prearmado.componentes
    if (componentes.length === 0) e.componentes = 'Agregue al menos un componente.'

    componentes.forEach((c) => {
      if (vacio(c.nombre_componente)) e[`${c.clave}.nombre_componente`] = 'El nombre es obligatorio.'
      if (!numeroValido(c.precio_compra)) e[`${c.clave}.precio_compra`] = MSG_PRECIO
      if (!numeroValido(c.precio_venta)) e[`${c.clave}.precio_venta`] = MSG_PRECIO
      if (!numeroValido(c.stock, { entero: true })) e[`${c.clave}.stock`] = MSG_ENTERO

      const def = TIPOS_COMPONENTE.find((t) => t.valor === c.tipo)
      def?.campos.forEach((f) => {
        if (f.tipo === 'number' && !numeroValido(c.specs[f.campo], { entero: f.entero })) {
          e[`${c.clave}.spec.${f.campo}`] = f.entero ? 'Debe ser un número entero.' : 'Debe ser un número válido.'
        }
      })
    })
  }

  return e
}