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

// "tabla" = tabla de especificaciones en la BD; "campos" = columnas de esa tabla
export const TIPOS_COMPONENTE = [
  {
    valor: 'cpu',
    etiqueta: 'Procesador (CPU)',
    tabla: 'cpu',
    campos: [
      { campo: 'arquitectura', etiqueta: 'Arquitectura / socket', tipo: 'text', placeholder: 'Ej. AM5, LGA1700' },
      { campo: 'ghz', etiqueta: 'Frecuencia (GHz)', tipo: 'number', step: '0.01', sufijo: ' GHz' },
    ],
  },
  {
    valor: 'motherboard',
    etiqueta: 'Tarjeta madre',
    tabla: 'motherboard',
    campos: [{ campo: 'arquitectura', etiqueta: 'Arquitectura / chipset', tipo: 'text', placeholder: 'Ej. B650, Z790' }],
  },
  {
    valor: 'ram',
    etiqueta: 'Memoria RAM',
    tabla: 'memoria_ram',
    campos: [
      { campo: 'capacidad', etiqueta: 'Capacidad (GB)', tipo: 'number', step: '1', entero: true, sufijo: ' GB' },
      { campo: 'tipo', etiqueta: 'Tipo', tipo: 'text', placeholder: 'Ej. DDR4, DDR5' },
    ],
  },
  {
    valor: 'disco',
    etiqueta: 'Almacenamiento',
    tabla: 'discos_duros',
    campos: [
      { campo: 'almacenamiento', etiqueta: 'Capacidad (GB)', tipo: 'number', step: '1', entero: true, sufijo: ' GB' },
      { campo: 'tipo', etiqueta: 'Tipo', tipo: 'text', placeholder: 'Ej. SSD NVMe, HDD' },
    ],
  },
  {
    valor: 'gpu',
    etiqueta: 'Tarjeta de video',
    tabla: 'gpu',
    campos: [
      { campo: 'vram', etiqueta: 'VRAM (GB)', tipo: 'number', step: '0.5', sufijo: ' GB' },
      { campo: 'bus', etiqueta: 'Bus', tipo: 'text', placeholder: 'Ej. PCIe 4.0 x16' },
    ],
  },
  { valor: 'otro', etiqueta: 'Otro (fuente, case, etc.)', tabla: null, campos: [] },
]

export const STOCK_BAJO = 3
export const BUCKET_IMAGENES = 'productos'
export const MAX_IMAGEN_MB = 2
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp']