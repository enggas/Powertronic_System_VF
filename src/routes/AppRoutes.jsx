import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../features/auth/pages/LoginPage'
import RutaProtegida from '../features/auth/components/RutaProtegida'
import BienvenidaRolPage from '../features/home/pages/BienvenidaRolPage'
import { ROLES } from '../features/auth/utils/rolesConfig'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {Object.entries(ROLES).map(([rol, { ruta }]) => (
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