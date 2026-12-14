import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../features/auth/pages/LoginPage.jsx'
import RutaProtegida from '../features/auth/components/RutaProtegida.jsx'
import RutaRol from '../features/auth/components/RutaRol.jsx'
import InicioPorRol from '../features/auth/components/InicioPorRol.jsx'
import { ROLES_VENTAS, TODOS_LOS_ROLES } from '../features/auth/utils/rolesConfig.js'
import AdminLayout from '../features/admin/components/AdminLayout.jsx'
import AdminPrecioComponentesPage from '../features/admin/pages/AdminPrecioComponentesPage.jsx'
import ProductosPage from '../features/productos/pages/ProductosPage.jsx'
import UnidadesPage from '../features/unidades/pages/UnidadesPage.jsx'
import VendedorInicioPage from '../features/vendedor/pages/VendedorInicioPage.jsx'
import ClientesPage from '../features/vendedor/pages/ClientesPage.jsx'
import ComponentesPage from '../features/vendedor/pages/ComponentesPage.jsx'
import EnConstruccionPage from '../features/vendedor/pages/EnConstruccionPage.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RutaProtegida />}>
        <Route element={<RutaRol roles={TODOS_LOS_ROLES} />}>
          <Route path="/" element={<InicioPorRol />} />

          <Route element={<AdminLayout />}>
            <Route path="/productos" element={<ProductosPage />} />
            <Route path="/productos/:id/unidades" element={<UnidadesPage />} />
            <Route
              path="/componentes/precios"
              element={<AdminPrecioComponentesPage />}
            />

            <Route element={<RutaRol roles={ROLES_VENTAS} />}>
              <Route path="/vendedor" element={<VendedorInicioPage />} />
              <Route
                path="/vendedor/nueva-venta"
                element={<EnConstruccionPage titulo="Nueva venta" fase={4} />}
              />
              <Route path="/vendedor/componentes" element={<ComponentesPage />} />
              <Route path="/vendedor/clientes" element={<ClientesPage />} />
              <Route path="/vendedor/facturas" element={<EnConstruccionPage titulo="Facturas" fase={5} />} />
              <Route path="/vendedor/abonos" element={<EnConstruccionPage titulo="Abonos" fase={5} />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}