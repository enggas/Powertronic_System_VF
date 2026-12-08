import { Navigate } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'
import { rutaPorRol } from '../utils/rolesConfig'

export default function RutaProtegida({ rolPermitido, children }) {
  const { estado, perfil, motivo } = useSesion()

  if (estado === 'cargando') {
    return (
      <div className="cargando" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        Verificando sesión…
      </div>
    )
  }

  if (estado === 'sinSesion') return <Navigate to="/login" replace />

  if (estado === 'invalido') {
    return <Navigate to="/login" replace state={{ motivo }} />
  }

  // Sesión válida pero rol distinto: lo llevamos a SU pantalla
  if (perfil.rol !== rolPermitido) {
    return <Navigate to={rutaPorRol(perfil.rol)} replace />
  }

  return children({ perfil })
}