import { convertirACordobaADolar } from '../../productos/utils/formato.js'

export const IVA = 0.15
export const DIAS_VIGENCIA = 15

export const TIPOS_ARTICULO = {
  producto: 'Producto',
  componente: 'Componente',
  equipo: 'Equipo',
  monitor: 'Monitor',
  mouse: 'Mouse',
}

/** Totales en córdobas. Envío y descuento no forman parte de la base del IVA. */
export function calcularTotales(items, envioCs = 0, descuentoCs = 0) {
  const subtotal = items.reduce(
    (suma, item) => suma + (Number(item.precio_unitario_cs ?? item.precio) || 0) * (Number(item.cantidad) || 0),
    0,
  )
  const envio = Math.max(0, Number(envioCs) || 0)
  const descuento = Math.max(0, Number(descuentoCs) || 0)
  const iva = Math.round(subtotal * IVA * 100) / 100
  const total = Math.max(0, Math.round((subtotal + iva + envio - descuento) * 100) / 100)
  return { subtotal, iva, envio, descuento, total }
}

export const equivalenteDolar = (cordobas, tasa) =>
  convertirACordobaADolar(cordobas, tasa)

export function estaVigente(cotizacion) {
  if (!cotizacion?.fecha_vencimiento) return false
  return new Date(cotizacion.fecha_vencimiento).getTime() >= Date.now()
}

/** Solo el autor o el Administrador pueden manipularla, y solo mientras esté vigente. */
export function puedeManipular(cotizacion, perfil, esAdmin) {
  if (!cotizacion || !perfil) return false
  if (!estaVigente(cotizacion)) return false
  return esAdmin || Number(cotizacion.id_vendedor) === Number(perfil.id_perfil)
}

export const nombreCliente = (cliente) =>
  [cliente?.nombres, cliente?.apellidos].filter(Boolean).join(' ').trim() || 'Cliente'

export const nombreVendedor = (perfiles) =>
  [perfiles?.nombre, perfiles?.apellidos].filter(Boolean).join(' ').trim() || '—'
