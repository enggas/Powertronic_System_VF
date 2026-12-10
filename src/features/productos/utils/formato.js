const moneda = new Intl.NumberFormat('es-NI', {
  style: 'currency',
  currency: 'NIO',
  minimumFractionDigits: 2,
})

export const formatoMoneda = (valor) => moneda.format(Number(valor) || 0)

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