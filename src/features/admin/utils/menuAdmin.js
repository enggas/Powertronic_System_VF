// Catálogo de módulos del panel de administración.
// Cada módulo alimenta el menú, el inicio y su propia vista.
// Las filas son datos de EJEMPLO, solo para visualizar la interfaz.

export const MENU_ADMIN = [
  {
    grupo: 'Ventas',
    items: [
      {
        id: 'facturas',
        nombre: 'Facturas',
        icono: '🧾',
        descripcion: 'Crea, consulta y cancela facturas de venta.',
        accionNueva: 'Nueva factura',
        columnas: ['N° factura', 'Cliente', 'Vendedor', 'Total', 'Estado'],
        filas: [
          ['0001', 'Juan Pérez', 'María López', 'C$ 2,450.00', 'Pagada'],
          ['0002', 'Taller Gómez', 'María López', 'C$ 8,900.00', 'Pendiente'],
        ],
      },
      {
        id: 'clientes',
        nombre: 'Clientes',
        icono: '👥',
        descripcion: 'Administra los datos de tus clientes.',
        accionNueva: 'Nuevo cliente',
        columnas: ['Nombre', 'Empresa', 'Teléfono', 'Dirección'],
        filas: [
          ['Juan Pérez', '—', '8888-1111', 'Managua'],
          ['Ana Gómez', 'Taller Gómez', '8888-2222', 'Masaya'],
        ],
      },
      {
        id: 'abonos-clientes',
        nombre: 'Abonos de clientes',
        icono: '💵',
        descripcion: 'Registra los abonos y pagos de las facturas.',
        accionNueva: 'Registrar abono',
        columnas: ['Factura', 'Cliente', 'Abono', 'Fecha'],
        filas: [
          ['0002', 'Taller Gómez', 'C$ 3,000.00', '05/12/2026'],
          ['0002', 'Taller Gómez', 'C$ 2,000.00', '06/12/2026'],
        ],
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
        descripcion: 'Equipos y productos disponibles para la venta.',
        accionNueva: 'Nuevo producto',
        columnas: ['Código', 'Producto', 'Marca', 'Precio venta', 'Stock'],
        filas: [
          ['PC-001', 'Computadora prearmada Gamer', 'Asus', 'C$ 25,000.00', '4'],
          ['LP-014', 'Laptop 15" i5', 'HP', 'C$ 18,500.00', '7'],
        ],
      },
      {
        id: 'componentes',
        nombre: 'Componentes',
        icono: '🔧',
        descripcion: 'RAM, discos, GPU, CPU, motherboards y repuestos.',
        accionNueva: 'Nuevo componente',
        columnas: ['Código', 'Componente', 'Marca', 'Precio venta', 'Stock'],
        filas: [
          ['RAM-8D4', 'Memoria RAM 8 GB DDR4', 'Kingston', 'C$ 950.00', '20'],
          ['SSD-512', 'Disco SSD 512 GB', 'Crucial', 'C$ 1,400.00', '12'],
        ],
      },
      {
        id: 'marcas',
        nombre: 'Marcas',
        icono: '🏷️',
        descripcion: 'Catálogo de marcas de productos y componentes.',
        accionNueva: 'Nueva marca',
        columnas: ['Nombre', 'Descripción', 'Estado'],
        filas: [
          ['Kingston', 'Memorias y almacenamiento', 'Activa'],
          ['Asus', 'Computadoras y tarjetas', 'Activa'],
        ],
      },
      {
        id: 'categorias',
        nombre: 'Categorías',
        icono: '🗂️',
        descripcion: 'Organiza los productos por categoría.',
        accionNueva: 'Nueva categoría',
        columnas: ['Nombre', 'Descripción', 'Estado'],
        filas: [
          ['Laptops', 'Portátiles de todas las marcas', 'Activa'],
          ['Periféricos', 'Teclados, mouse y monitores', 'Activa'],
        ],
      },
      {
        id: 'colores',
        nombre: 'Colores',
        icono: '🎨',
        descripcion: 'Colores disponibles para productos y componentes.',
        accionNueva: 'Nuevo color',
        columnas: ['Nombre'],
        filas: [['Negro'], ['Blanco'], ['Plateado']],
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
        descripcion: 'Órdenes de reparación, diagnóstico y entrega.',
        accionNueva: 'Nueva orden',
        columnas: ['Orden', 'Equipo', 'Costo', 'Fecha orden', 'Estado'],
        filas: [
          ['R-0001', 'Laptop HP 15"', 'C$ 1,200.00', '02/12/2026', 'En proceso'],
          ['R-0002', 'PC de escritorio', 'C$ 650.00', '03/12/2026', 'Diagnóstico'],
        ],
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
        descripcion: 'Compras a proveedores y entrada de inventario.',
        accionNueva: 'Nueva compra',
        columnas: ['N° factura', 'Tipo de pago', 'Total', 'Fecha', 'Estado'],
        filas: [
          ['F-5521', 'Crédito', 'C$ 42,000.00', '01/12/2026', 'Pendiente'],
          ['F-5530', 'Contado', 'C$ 15,300.00', '04/12/2026', 'Pagada'],
        ],
      },
      {
        id: 'pagos-proveedores',
        nombre: 'Pagos a proveedores',
        icono: '💳',
        descripcion: 'Abonos realizados a las compras a crédito.',
        accionNueva: 'Registrar pago',
        columnas: ['Compra', 'Abono', 'Fecha'],
        filas: [
          ['F-5521', 'C$ 10,000.00', '03/12/2026'],
          ['F-5521', 'C$ 8,000.00', '06/12/2026'],
        ],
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
        descripcion: 'Cuentas del personal, su rol y su estado.',
        accionNueva: 'Nuevo usuario',
        columnas: ['Nombre', 'Rol', 'Teléfono', 'Estado'],
        filas: [
          ['María López', 'Vendedor', '8888-3333', 'Activo'],
          ['Carlos Ruiz', 'Técnico', '8888-4444', 'Activo'],
        ],
      },
      {
        id: 'roles',
        nombre: 'Roles',
        icono: '🔐',
        descripcion: 'Perfiles de acceso del sistema.',
        accionNueva: 'Nuevo rol',
        columnas: ['Rol', 'Descripción', 'Estado'],
        filas: [
          ['Administrador', 'Acceso total al sistema', 'Activo'],
          ['Vendedor', 'Clientes, facturación y abonos', 'Activo'],
        ],
      },
      {
        id: 'sucursales',
        nombre: 'Sucursales',
        icono: '🏬',
        descripcion: 'Locales del negocio y su encargado.',
        accionNueva: 'Nueva sucursal',
        columnas: ['Sucursal', 'Dirección', 'Teléfono', 'Encargado'],
        filas: [
          ['Casa Matriz', 'Managua, Centro', '2222-0000', 'María López'],
          ['Sucursal Masaya', 'Masaya, Parque', '2522-0000', 'Carlos Ruiz'],
        ],
      },
      {
        id: 'tipos-pago',
        nombre: 'Tipos de pago',
        icono: '💰',
        descripcion: 'Formas de pago aceptadas (contado, crédito, etc.).',
        accionNueva: 'Nuevo tipo de pago',
        columnas: ['Nombre', 'Descripción', 'Estado'],
        filas: [
          ['Contado', 'Pago completo al momento', 'Activo'],
          ['Crédito', 'Pago en abonos', 'Activo'],
        ],
      },
    ],
  },
  {
    grupo: 'Análisis',
    items: [
      {
        id: 'reportes',
        nombre: 'Reportes',
        icono: '📊',
        descripcion: 'Ventas, compras, inventario y reparaciones por período.',
        accionNueva: 'Generar reporte',
        columnas: ['Reporte', 'Período', 'Formato'],
        filas: [
          ['Ventas por vendedor', 'Diciembre 2026', 'PDF / Excel'],
          ['Inventario con stock bajo', 'Actual', 'PDF / Excel'],
        ],
      },
      {
        id: 'configuracion',
        nombre: 'Configuración',
        icono: '⚙️',
        descripcion: 'Datos del negocio, IVA, tasa de cambio y preferencias.',
        accionNueva: 'Editar configuración',
        columnas: ['Parámetro', 'Valor'],
        filas: [
          ['IVA', '15%'],
          ['Tasa de cambio (C$ / US$)', '36.80'],
        ],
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