import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'

export default function RutaProtegida() {
  const { session, perfil, cargando, cerrarSesion } = useSesion()
  const location = useLocation()

  if (cargando) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando…
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }

  if (!perfil || !perfil.estado) {
    return (
      <div className="pantalla-centro">
        <div className="tarjeta login">
          <h1>Acceso no disponible</h1>
          <p className="login__sub">
            Su usuario no tiene un perfil activo en el sistema. Contacte al administrador.
          </p>
          <button type="button" className="btn btn--primario btn--bloque" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  return <Outlet />
}