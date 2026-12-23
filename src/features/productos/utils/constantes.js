export const TIPOS_PRODUCTO = [
  { valor: 'general', etiqueta: 'General', descripcion: 'Accesorios, periféricos y otros' },
  { valor: 'monitor', etiqueta: 'Monitor', descripcion: 'Incluye pulgadas, consumo y puertos' },
  { valor: 'prearmado', etiqueta: 'Equipo', descripcion: 'PC, Mini PC o Laptop' },
  { valor: 'mouse', etiqueta: 'Mouse', descripcion: 'Unidades individuales con código único' },
]

export const AVISO_CAMBIO_TIPO = {
  monitor: 'Al guardar se eliminarán los datos de monitor (pulgadas, consumo y puertos).',
  prearmado:
    'Al guardar se retirarán los componentes de esta PC. Los que tengan ventas, compras o reparaciones quedarán inactivos para conservar el historial.',
}

export const PUERTOS_MONITOR = [
  { campo: 'PuertoHDMI', etiqueta: 'HDMI' },
  { campo: 'PuertoDisplay', etiqueta: 'DisplayPort' },
  { campo: 'PuertoVGA', etiqueta: 'VGA' },
  { campo: 'PuertoDVI', etiqueta: 'DVI' },
  { campo: 'PuertoFuentePoder', etiqueta: 'Fuente de poder integrada' },
  { campo: 'Cargador', etiqueta: 'Incluye cargador' },
]

// "tabla" = tabla de especificaciones en la BD; "campos" = columnas de esa tabla.
// El catálogo vive en un solo lugar y se comparte con inventario y equipos.
export { TIPOS_COMPONENTE } from '../../unidades/utils/componentes'

export const STOCK_BAJO = 3
export const BUCKET_IMAGENES = 'productos'
export const MAX_IMAGEN_MB = 2
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp']