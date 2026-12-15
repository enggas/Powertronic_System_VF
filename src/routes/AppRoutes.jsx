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
import VendedorLayout from '../features/vendedor/components/VendedorLayout.jsx'
import VendedorInicioPage from '../features/vendedor/pages/VendedorInicioPage.jsx'
import ClientesPage from '../features/vendedor/pages/ClientesPage.jsx'
import ComponentesPage from '../features/vendedor/pages/ComponentesPage.jsx'
import NuevaVentaPage from '../features/vendedor/pages/NuevaVentaPage.jsx'
import FacturasPage from '../features/vendedor/pages/FacturasPage.jsx'
import AbonosPage from '../features/vendedor/pages/AbonosPage.jsx'
import { ROLES_TECNICO } from '../features/auth/utils/rolesConfig.js'
import TecnicoLayout from '../features/tecnico/components/TecnicoLayout.jsx'
import TecnicoInicioPage from '../features/tecnico/pages/TecnicoInicioPage.jsx'
import TecnicoOrdenesPage from '../features/tecnico/pages/TecnicoOrdenesPage.jsx'
import TecnicoOrdenDetallePage from '../features/tecnico/pages/TecnicoOrdenDetallePage.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RutaProtegida />}>
        <Route element={<RutaRol roles={TODOS_LOS_ROLES} />}>
          <Route path="/" element={<InicioPorRol />} />

          {/* Admin: solo Administrador, con AdminLayout */}
          <Route element={<AdminLayout />}>
            <Route element={<RutaRol roles={['Administrador']} />}>
              <Route path="/productos" element={<ProductosPage />} />
              <Route path="/productos/:id/unidades" element={<UnidadesPage />} />
              <Route
                path="/componentes/precios"
                element={<AdminPrecioComponentesPage />}
              />
            </Route>
          </Route>

          {/* Vendedor y Miscelaneo: con VendedorLayout */}
          <Route element={<VendedorLayout />}>
            <Route element={<RutaRol roles={ROLES_VENTAS} />}>
              <Route path="/vendedor" element={<VendedorInicioPage />} />
              <Route path="/vendedor/productos" element={<ProductosPage />} />
              <Route path="/vendedor/nueva-venta" element={<NuevaVentaPage />} />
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
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
