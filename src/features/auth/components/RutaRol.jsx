import { Navigate, Outlet } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'
import { rolValido, rutaPorRol } from '../utils/rolesConfig'

// Deja pasar solo a los roles indicados; a los demás los envía a su inicio
export default function RutaRol({ roles }) {
  const { rol, cerrarSesion } = useSesion()

  if (!rolValido(rol)) {
    return (
      <div className="pantalla-centro">
        <div className="tarjeta login">
          <h1>Sin rol asignado</h1>
          <p className="login__sub">Pida al administrador que le asigne un rol.</p>
          <button type="button" className="btn btn--primario btn--bloque" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  if (!roles.includes(rol)) return <Navigate to={rutaPorRol(rol)} replace />

  return <Outlet />
}