import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from '../features/auth/pages/LoginPage.jsx'
import RutaProtegida from '../features/auth/components/RutaProtegida.jsx'
import AdminLayout from '../features/admin/components/AdminLayout.jsx'
import ProductosPage from '../features/productos/pages/ProductosPage.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RutaProtegida />}>
        <Route element={<AdminLayout />}>
          <Route path="/productos" element={<ProductosPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/productos" replace />} />
    </Routes>
  )
}