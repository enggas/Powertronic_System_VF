import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'

function PantallaAcceso({ titulo, mensaje, onReintentar, onCerrarSesion }) {
  return (
    <div className="pantalla-centro">
      <div className="tarjeta login">
        <h1>{titulo}</h1>
        <p className="login__sub">{mensaje}</p>
        {onReintentar && (
          <button type="button" className="btn btn--primario btn--bloque" onClick={onReintentar}>
            Reintentar
          </button>
        )}
        <button type="button" className="btn btn--secundario btn--bloque" onClick={onCerrarSesion}>
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}

export default function RutaProtegida() {
  const { session, perfil, cargando, errorPerfil, cerrarSesion, recargarPerfil } = useSesion()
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

  if (errorPerfil) {
    return (
      <PantallaAcceso
        titulo="No se pudo verificar su acceso"
        mensaje="Ocurrió un problema al consultar su perfil. Reintente o cierre sesión e ingrese de nuevo."
        onReintentar={recargarPerfil}
        onCerrarSesion={cerrarSesion}
      />
    )
  }

  if (!perfil) {
    return (
      <PantallaAcceso
        titulo="Acceso no disponible"
        mensaje="Su usuario no tiene un perfil en el sistema. Contacte al administrador."
        onCerrarSesion={cerrarSesion}
      />
    )
  }

  if (!perfil.estado) {
    return (
      <PantallaAcceso
        titulo="Acceso no disponible"
        mensaje="Su usuario está inactivo. Contacte al administrador."
        onCerrarSesion={cerrarSesion}
      />
    )
  }

  if (perfil.roles && perfil.roles.estado === false) {
    return (
      <PantallaAcceso
        titulo="Acceso no disponible"
        mensaje="El rol asignado a su usuario está inactivo. Contacte al administrador."
        onCerrarSesion={cerrarSesion}
      />
    )
  }

  return <Outlet />
}
