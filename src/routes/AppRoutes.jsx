import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../features/auth/pages/LoginPage'
import RutaProtegida from '../features/auth/components/RutaProtegida'
import BienvenidaRolPage from '../features/home/pages/BienvenidaRolPage'
import AdminLayout from '../features/admin/components/AdminLayout'
import AdminDashboardPage from '../features/admin/pages/AdminDashboardPage'
import AdminModuloPage from '../features/admin/pages/AdminModuloPage'
import { ROLES } from '../features/auth/utils/rolesConfig'

// Los demás roles siguen con la vista de bienvenida por ahora
const OTROS_ROLES = Object.entries(ROLES).filter(([rol]) => rol !== 'Administrador')

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Panel del administrador con rutas anidadas */}
      <Route
        path="/admin"
        element={
          <RutaProtegida rolPermitido="Administrador">
            {({ perfil }) => <AdminLayout perfil={perfil} />}
          </RutaProtegida>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path=":modulo" element={<AdminModuloPage />} />
      </Route>

      {OTROS_ROLES.map(([rol, { ruta }]) => (
        <Route
          key={rol}
          path={ruta}
          element={
            <RutaProtegida rolPermitido={rol}>
              {({ perfil }) => <BienvenidaRolPage perfil={perfil} />}
            </RutaProtegida>
          }
        />
      ))}

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}