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

export const MODULOS = MENU_ADMIN.flatMap((g) =>
  g.items.map((item) => ({ ...item, grupo: g.grupo })),
)

export function buscarModulo(id) {
  return MODULOS.find((m) => m.id === id) ?? null
}