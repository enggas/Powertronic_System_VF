// Catálogo de módulos del panel de administración.
// Cada módulo alimenta el menú y las accesos rápidos del dashboard.
// Las rutas apuntan a las páginas del módulo de administrador.

export const MENU_ADMIN = [
  {
    grupo: 'Inicio',
    items: [
      {
        id: 'dashboard',
        nombre: 'Panel principal',
        icono: '📊',
        descripcion: 'Indicadores, estadísticas y alertas del negocio.',
        ruta: '/admin',
      },
    ],
  },
  {
    grupo: 'Inventario',
    items: [
      {
        id: 'productos',
        nombre: 'Productos',
        icono: '🖥️',
        descripcion: 'Equipos, monitores, mouses y PCs prearmadas.',
        ruta: '/productos',
      },
      {
        id: 'inventario',
        nombre: 'Inventario por sucursal',
        icono: '📦',
        descripcion: 'Existencias y movimientos de stock.',
        ruta: '/admin/inventario',
      },
      {
        id: 'componentes',
        nombre: 'Componentes',
        icono: '🔧',
        descripcion: 'Registro individual de piezas y asignación a equipos.',
        ruta: '/admin/componentes',
      },
    ],
  },
  {
    grupo: 'Administración',
    items: [
      {
        id: 'usuarios',
        nombre: 'Usuarios',
        icono: '🧑‍💼',
        descripcion: 'Empleados, roles y sucursal asignada.',
        ruta: '/admin/usuarios',
      },
      {
        id: 'sucursales',
        nombre: 'Sucursales',
        icono: '🏬',
        descripcion: 'Locales del negocio y encargados.',
        ruta: '/admin/sucursales',
      },
    ],
  },
  {
    grupo: 'Catálogos',
    items: [
      {
        id: 'marcas',
        nombre: 'Marcas',
        icono: '🏷️',
        descripcion: 'Catálogo de marcas de productos.',
        ruta: '/admin/catalogo/marcas',
      },
      {
        id: 'categorias',
        nombre: 'Categorías',
        icono: '🗂️',
        descripcion: 'Categorías de productos.',
        ruta: '/admin/catalogo/categorias',
      },
      {
        id: 'colores',
        nombre: 'Colores',
        icono: '🎨',
        descripcion: 'Colores disponibles.',
        ruta: '/admin/catalogo/colores',
      },
      {
        id: 'tipos-pago',
        nombre: 'Tipos de pago',
        icono: '💰',
        descripcion: 'Formas de pago aceptadas.',
        ruta: '/admin/catalogo/tiposPago',
      },
    ],
  },
  {
    grupo: 'Compras',
    items: [
      {
        id: 'compras',
        nombre: 'Compras',
        icono: '🛒',
        descripcion: 'Adquisiciones a proveedores y abonos.',
        ruta: '/admin/compras',
      },
    ],
  },
  {
    grupo: 'Ventas',
    items: [
      {
        id: 'facturas',
        nombre: 'Facturas',
        icono: '🧾',
        descripcion: 'Consulta, anulación y abonos de facturas.',
        ruta: '/admin/facturas',
      },
      {
        id: 'cotizaciones',
        nombre: 'Cotizaciones',
        icono: '📄',
        descripcion: 'Elaboración, historial e impresión de cotizaciones.',
        ruta: '/admin/cotizaciones',
      },
    ],
  },
  {
    grupo: 'Reparaciones',
    items: [
      {
        id: 'reparaciones',
        nombre: 'Reparaciones',
        icono: '🛠️',
        descripcion: 'Órdenes, estados, costos y entregas.',
        ruta: '/admin/reparaciones',
      },
    ],
  },
  {
    grupo: 'Configuración',
    items: [
      {
        id: 'configuracion',
        nombre: 'Configuración',
        icono: '⚙️',
        descripcion: 'IVA, tasa de cambio y nombre del negocio.',
        ruta: '/admin/configuracion',
      },
    ],
  },
]

// Secciones del dashboard agrupadas para acceso rápido.
// Cada módulo con ruta real enlaza a ella; los que no tienen ruta propia
// se muestran solo como etiqueta informativa dentro de la sección.
export const SECCIONES_SISTEMA = [
  {
    id: 'inventario',
    nombre: 'Inventario',
    descripcion: 'Equipos, piezas y existencias.',
    icono: 'inventario',
    ruta: '/admin/inventario',
    modulos: [
      { nombre: 'Productos', ruta: '/productos' },
      { nombre: 'Inventario por sucursal', ruta: '/admin/inventario' },
      { nombre: 'Componentes', ruta: '/admin/componentes' },
    ],
  },
  {
    id: 'administracion',
    nombre: 'Administración',
    descripcion: 'Gestión de personal y locales.',
    icono: 'usuarios',
    ruta: '/admin/usuarios',
    modulos: [
      { nombre: 'Usuarios', ruta: '/admin/usuarios' },
      { nombre: 'Sucursales', ruta: '/admin/sucursales' },
    ],
  },
  {
    id: 'catalogos',
    nombre: 'Catálogos',
    descripcion: 'Atributos y tipologías de producto.',
    icono: 'etiqueta',
    ruta: '/admin/catalogo/marcas',
    modulos: [
      { nombre: 'Marcas', ruta: '/admin/catalogo/marcas' },
      { nombre: 'Categorías', ruta: '/admin/catalogo/categorias' },
      { nombre: 'Colores', ruta: '/admin/catalogo/colores' },
    ],
  },
  {
    id: 'formas-pago',
    nombre: 'Formas de pago',
    descripcion: 'Métodos y condiciones de pago.',
    icono: 'tarjeta',
    ruta: '/admin/catalogo/tiposPago',
    modulos: [{ nombre: 'Tipos de pago', ruta: '/admin/catalogo/tiposPago' }],
  },
  {
    id: 'compras',
    nombre: 'Compras',
    descripcion: 'Gestión de abastecimiento.',
    icono: 'compras',
    ruta: '/admin/compras',
    modulos: [
      { nombre: 'Proveedores' },
      { nombre: 'Adquisiciones' },
      { nombre: 'Abonos' },
    ],
  },
  {
    id: 'ventas',
    nombre: 'Ventas y facturas',
    descripcion: 'Facturación y registro de ventas.',
    icono: 'facturas',
    ruta: '/admin/facturas',
    modulos: [
      { nombre: 'Facturas', ruta: '/admin/facturas' },
      { nombre: 'Cotizaciones', ruta: '/admin/cotizaciones' },
      { nombre: 'Consultas' },
      { nombre: 'Abonos' },
    ],
  },
  {
    id: 'reparaciones',
    nombre: 'Reparaciones',
    descripcion: 'Servicio técnico y mantenimiento.',
    icono: 'reparaciones',
    ruta: '/admin/reparaciones',
    modulos: [
      { nombre: 'Órdenes' },
      { nombre: 'Estados' },
      { nombre: 'Entregas' },
    ],
  },
  {
    id: 'configuracion',
    nombre: 'Configuración',
    descripcion: 'Configuración general del sistema.',
    icono: 'configuracion',
    ruta: '/admin/configuracion',
    modulos: [
      { nombre: 'IVA' },
      { nombre: 'Tasa de cambio' },
      { nombre: 'Información del negocio' },
    ],
  },
]

export const MODULOS = MENU_ADMIN.flatMap((g) =>
  g.items.map((item) => ({ ...item, grupo: g.grupo })),
)

export function buscarModulo(id) {
  return MODULOS.find((m) => m.id === id) ?? null
}