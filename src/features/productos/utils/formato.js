const moneda = new Intl.NumberFormat('es-NI', {
  style: 'currency',
  currency: 'NIO',
  minimumFractionDigits: 2,
})

const dolar = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
})

const KEY_TASA_CAMBIO = 'powertronic_tasa_cambio'
const TASA_POR_DEFECTO = 36.80

export const formatoMoneda = (valor) => moneda.format(Number(valor) || 0)

export const formatoDolar = (valor) => {
  const v = Number(valor) || 0
  return Number.isFinite(v) ? dolar.format(v) : 'US$ 0.00'
}

// Lee la tasa de cambio configurada en el navegador (localStorage),
// igual que lo hace la página de Configuración del negocio.
export const obtenerTasaCambio = () => {
  try {
    const guardada = localStorage.getItem(KEY_TASA_CAMBIO)
    const tasa = guardada ? Number(guardada) : TASA_POR_DEFECTO
    return Number.isFinite(tasa) && tasa > 0 ? tasa : TASA_POR_DEFECTO
  } catch {
    return TASA_POR_DEFECTO
  }
}

// Precio en dólares = Precio en córdobas / Tasa de cambio.
// Redondeo monetario a dos decimales.
export const convertirACordobaADolar = (cordobas, tasa) => {
  const c = Number(cordobas) || 0
  const t = Number(tasa) || 0
  if (!Number.isFinite(t) || t <= 0) return 0
  return Math.round((c / t) * 100) / 100
}

// Obtiene el equivalente en dólares usando la tasa de cambio vigente.
export const obtenerPrecioEquivalenteDolar = (cordobas) =>
  convertirACordobaADolar(cordobas, obtenerTasaCambio())

export const formatoFecha = (valor) =>
  valor
    ? new Date(valor).toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—'

// Minúsculas y sin tildes, para búsquedas
export const normalizar = (texto) =>
  String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()