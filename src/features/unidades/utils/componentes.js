// Tipos de pieza, su tabla en la BD y sus campos técnicos
export const TIPOS_PIEZA = {
  cpu: { etiqueta: 'Procesador', tabla: 'cpu', campos: [['arquitectura', 'Arquitectura'], ['ghz', 'GHz', 'number']] },
  ram: { etiqueta: 'Memoria RAM', tabla: 'memoria_ram', campos: [['capacidad', 'Capacidad (GB)', 'number', 1], ['tipo', 'Tipo (DDR4, DDR5)']] },
  disco: { etiqueta: 'Disco', tabla: 'discos_duros', campos: [['almacenamiento', 'Capacidad (GB)', 'number', 1], ['tipo', 'Tipo (SSD, HDD)']] },
  gpu: { etiqueta: 'Tarjeta gráfica', tabla: 'gpu', campos: [['vram', 'VRAM (GB)', 'number'], ['bus', 'Bus']] },
  motherboard: { etiqueta: 'Placa base', tabla: 'motherboard', campos: [['arquitectura', 'Arquitectura / socket']] },
  bateria: { etiqueta: 'Batería', tabla: 'bateria', campos: [['capacidad_wh', 'Capacidad (Wh)', 'number'], ['celdas', 'Celdas', 'number', 1]] },
  cargador: { etiqueta: 'Cargador', tabla: 'cargador', campos: [['potencia_w', 'Potencia (W)', 'number', 1], ['conector', 'Conector']] },
  otro: { etiqueta: 'Otro', tabla: null, campos: [] },
}

export const tipoDePieza = (pieza) =>
  Object.keys(TIPOS_PIEZA).find((k) => pieza[TIPOS_PIEZA[k].tabla]?.length) ?? 'otro'