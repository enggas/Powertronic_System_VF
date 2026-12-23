// Catálogo único de tipos de componente.
// "tabla" es la tabla de especificaciones en la BD (null si el tipo no tiene).
// "campos" describe las columnas de esa tabla; se reutiliza en todos los módulos.

export const TIPOS_COMPONENTE = [
  {
    valor: 'cpu',
    etiqueta: 'Procesador (CPU)',
    tabla: 'cpu',
    campos: [
      { campo: 'arquitectura', etiqueta: 'Arquitectura / socket', tipo: 'text', placeholder: 'Ej. AM5, LGA1700' },
      { campo: 'ghz', etiqueta: 'Frecuencia (GHz)', tipo: 'number', step: '0.01' },
    ],
  },
  {
    valor: 'motherboard',
    etiqueta: 'Tarjeta madre',
    tabla: 'motherboard',
    campos: [
      { campo: 'arquitectura', etiqueta: 'Arquitectura / chipset', tipo: 'text', placeholder: 'Ej. B650, Z790' },
    ],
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
      { campo: 'conector', etiqueta: 'Conector', tipo: 'text', placeholder: 'Ej. SATA, NVMe' },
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
  {
    valor: 'bateria',
    etiqueta: 'Batería',
    tabla: 'bateria',
    campos: [
      { campo: 'capacidad_wh', etiqueta: 'Capacidad (Wh)', tipo: 'number' },
      { campo: 'celdas', etiqueta: 'Celdas', tipo: 'number', step: '1', entero: true },
    ],
  },
  {
    valor: 'cargador',
    etiqueta: 'Cargador',
    tabla: 'cargador',
    campos: [
      { campo: 'potencia_w', etiqueta: 'Potencia (W)', tipo: 'number', step: '1', entero: true },
      { campo: 'conector', etiqueta: 'Conector', tipo: 'text' },
    ],
  },
  {
    valor: 'fuente',
    etiqueta: 'Fuente de poder',
    tabla: 'fuente_poder',
    campos: [
      { campo: 'potencia_w', etiqueta: 'Potencia (W)', tipo: 'number', step: '1', entero: true },
      { campo: 'conector', etiqueta: 'Conector', tipo: 'text', placeholder: 'Ej. modular, semimodular' },
      { campo: 'certificacion', etiqueta: 'Certificación', tipo: 'text', placeholder: 'Ej. 80 Plus Bronze' },
    ],
  },
  // Sin tabla de especificaciones: solo se guarda la fila maestra en componentes.
  { valor: 'otro', etiqueta: 'Otro (case, cooler, etc.)', tabla: null, campos: [] },
]

// Vista con el formato que ya consumían inventario y equipos:
// campos como tuplas [nombre, etiqueta, tipo, step].
export const TIPOS_PIEZA = Object.fromEntries(
  TIPOS_COMPONENTE.map((tipo) => [
    tipo.valor,
    {
      etiqueta: tipo.etiqueta,
      tabla: tipo.tabla,
      campos: tipo.campos.map((c) => [c.campo, c.etiqueta, c.tipo ?? 'text', c.step ?? 'any']),
    },
  ]),
)

export const tipoDePieza = (pieza) =>
  TIPOS_COMPONENTE.find((t) => t.tabla && pieza?.[t.tabla]?.length)?.valor ?? 'otro'

export const etiquetaTipoComponente = (valor) =>
  TIPOS_COMPONENTE.find((t) => t.valor === valor)?.etiqueta ?? 'Otro'

// Embeds de las tablas técnicas para las consultas de Supabase ("tabla(*)").
// incluirFuente = false omite fuente_poder; se usa para reintentar la consulta
// cuando el script supabase/fuente_poder_componentes.sql aún no se ejecutó
// (mientras tanto las fuentes se ven como "otro", sin romper el listado).
export const embedsTecnicas = (incluirFuente = true) =>
  TIPOS_COMPONENTE
    .filter((t) => t.tabla && (incluirFuente || t.valor !== 'fuente'))
    .map((t) => `${t.tabla}(*)`)
    .join(', ')

// PGRST205: la tabla no existe en el schema cache de PostgREST.
export const faltaFuentePoder = (error) =>
  error?.code === 'PGRST205' && /fuente_poder/.test(error.message ?? '')
