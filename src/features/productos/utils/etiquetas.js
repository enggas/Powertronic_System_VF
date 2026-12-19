import { detectarTipo } from './mapeos'

const EQUIPOS = { pc: 'PC', mini_pc: 'Mini PC', laptop: 'Laptop' }

export function etiquetaTipo(producto) {
  const tipo = detectarTipo(producto)
  if (tipo === 'monitor') return 'Monitor'
  if (tipo === 'mouse') return 'Mouse'
  if (tipo === 'prearmado') return EQUIPOS[producto.categoria_producto?.tipo_registro] ?? 'PC'
  return 'General'
}

export { detectarTipo }