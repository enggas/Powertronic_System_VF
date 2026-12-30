import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../features/auth/pages/LoginPage.jsx'
import RutaProtegida from '../features/auth/components/RutaProtegida.jsx'
import RutaRol from '../features/auth/components/RutaRol.jsx'
import InicioPorRol from '../features/auth/components/InicioPorRol.jsx'
import { ROLES_COTIZACIONES, ROLES_VENTAS, TODOS_LOS_ROLES } from '../features/auth/utils/rolesConfig.js'
import AdminLayout from '../features/admin/components/AdminLayout.jsx'
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage.jsx'
import AdminPrecioComponentesPage from '../features/admin/pages/AdminPrecioComponentesPage.jsx'
import ProductosPage from '../features/productos/pages/ProductosPage.jsx'
import UnidadesPage from '../features/unidades/pages/UnidadesPage.jsx'
import VendedorLayout from '../features/vendedor/components/VendedorLayout.jsx'
import VendedorInicioPage from '../features/vendedor/pages/VendedorInicioPage.jsx'
import ClientesPage from '../features/vendedor/pages/ClientesPage.jsx'
import ComponentesPage from '../features/vendedor/pages/ComponentesPage.jsx'
import NuevaVentaPage from '../features/vendedor/pages/NuevaVentaPage.jsx'
import ReparacionesPage from '../features/vendedor/pages/ReparacionesPage.jsx'
import ProductosVendedorPage from '../features/vendedor/pages/ProductosVendedorPage.jsx'
import FacturasPage from '../features/vendedor/pages/FacturasPage.jsx'
import AbonosPage from '../features/vendedor/pages/AbonosPage.jsx'
import { ROLES_TECNICO } from '../features/auth/utils/rolesConfig.js'
import TecnicoLayout from '../features/tecnico/components/TecnicoLayout.jsx'
import TecnicoInicioPage from '../features/tecnico/pages/TecnicoInicioPage.jsx'
import TecnicoOrdenesPage from '../features/tecnico/pages/TecnicoOrdenesPage.jsx'
import TecnicoOrdenDetallePage from '../features/tecnico/pages/TecnicoOrdenDetallePage.jsx'
import TecnicoOrdenesDisponiblesPage from '../features/tecnico/pages/TecnicoOrdenesDisponiblesPage.jsx'
import TecnicoEntregadasPage from '../features/tecnico/pages/TecnicoEntregadasPage.jsx'
import TecnicoNuevaOrdenPage from '../features/tecnico/pages/TecnicoNuevaOrdenPage.jsx'

// Páginas del módulo admin (se crean conforme se implementan)
import AdminInventarioPage from '../features/admin/pages/AdminInventarioPage.jsx'
import AdminComponentesPage from '../features/admin/pages/AdminComponentesPage.jsx'
import AdminUsuariosPage from '../features/admin/pages/AdminUsuariosPage.jsx'
import AdminSucursalesPage from '../features/admin/pages/AdminSucursalesPage.jsx'
import AdminCatalogoPage from '../features/admin/pages/AdminCatalogoPage.jsx'
import AdminComprasPage from '../features/admin/pages/AdminComprasPage.jsx'
import AdminFacturasPage from '../features/admin/pages/AdminFacturasPage.jsx'
import AdminReparacionesPage from '../features/admin/pages/AdminReparacionesPage.jsx'
import AdminConfiguracionPage from '../features/admin/pages/AdminConfiguracionPage.jsx'

import CotizacionesPage from '../features/cotizaciones/pages/CotizacionesPage.jsx'
import CotizacionFormPage from '../features/cotizaciones/pages/CotizacionFormPage.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RutaProtegida />}>
        <Route element={<RutaRol roles={TODOS_LOS_ROLES} />}>
          <Route path="/" element={<InicioPorRol />} />

          {/* Admin: panel administrativo + operaciones de ventas reutilizadas */}
          <Route element={<AdminLayout />}>
            <Route element={<RutaRol roles={['Administrador']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/productos" element={<ProductosPage />} />
              <Route path="/productos/:id/unidades" element={<UnidadesPage />} />
              <Route path="/componentes/precios" element={<AdminPrecioComponentesPage />} />
              <Route path="/admin/inventario" element={<AdminInventarioPage />} />
              <Route path="/admin/componentes" element={<AdminComponentesPage />} />
              <Route path="/admin/usuarios" element={<AdminUsuariosPage />} />
              <Route path="/admin/sucursales" element={<AdminSucursalesPage />} />
              <Route path="/admin/catalogo/:catalogo" element={<AdminCatalogoPage />} />
              <Route path="/admin/compras" element={<AdminComprasPage />} />
              <Route path="/admin/facturas" element={<AdminFacturasPage />} />
              <Route path="/admin/reparaciones" element={<AdminReparacionesPage />} />
              <Route path="/admin/configuracion" element={<AdminConfiguracionPage />} />

              {/* Unión de permisos: operaciones del Vendedor ejecutables por el Administrador */}
              <Route path="/admin/nueva-venta" element={<NuevaVentaPage />} />
              <Route path="/admin/reparaciones-venta" element={<ReparacionesPage />} />
              <Route path="/admin/clientes" element={<ClientesPage />} />
              <Route path="/admin/facturas-ventas" element={<FacturasPage />} />
              <Route path="/admin/abonos" element={<AbonosPage />} />
              <Route path="/admin/productos-venta" element={<ProductosVendedorPage />} />
              <Route path="/admin/componentes-venta" element={<ComponentesPage />} />
            </Route>

            {/* Cotizaciones: Administrador (todas) y Vendedor (las suyas) */}
            <Route element={<RutaRol roles={ROLES_COTIZACIONES} />}>
              <Route path="/admin/cotizaciones" element={<CotizacionesPage />} />
              <Route path="/admin/cotizaciones/nueva" element={<CotizacionFormPage />} />
              <Route path="/admin/cotizaciones/:id/editar" element={<CotizacionFormPage />} />
            </Route>
          </Route>

          {/* Vendedor y Miscelaneo: rutas originales intactas */}
          <Route element={<VendedorLayout />}>
            <Route element={<RutaRol roles={ROLES_VENTAS} />}>
              <Route path="/vendedor" element={<VendedorInicioPage />} />
              <Route path="/vendedor/productos" element={<ProductosVendedorPage />} />
              <Route path="/vendedor/nueva-venta" element={<NuevaVentaPage />} />
              <Route path="/vendedor/reparaciones" element={<ReparacionesPage />} />
              <Route path="/vendedor/componentes" element={<ComponentesPage />} />
              <Route path="/vendedor/clientes" element={<ClientesPage />} />
              <Route path="/vendedor/facturas" element={<FacturasPage />} />
              <Route path="/vendedor/abonos" element={<AbonosPage />} />
            </Route>
          </Route>

          {/* Tecnico y Miscelaneo: con TecnicoLayout */}
          <Route element={<TecnicoLayout />}>
            <Route element={<RutaRol roles={ROLES_TECNICO} />}>
              <Route path="/tecnico" element={<TecnicoInicioPage />} />
              <Route path="/tecnico/ordenes" element={<TecnicoOrdenesPage />} />
              <Route path="/tecnico/ordenes/:id" element={<TecnicoOrdenDetallePage />} />
              <Route path="/tecnico/ordenes/nueva" element={<TecnicoNuevaOrdenPage />} />
              <Route path="/tecnico/ordenes/disponibles" element={<TecnicoOrdenesDisponiblesPage />} />
              <Route path="/tecnico/entregadas" element={<TecnicoEntregadasPage />} />
              <Route path="/tecnico/componentes" element={<ComponentesPage />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
