import { Navigate } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'
import { rutaPorRol } from '../utils/rolesConfig'

export default function InicioPorRol() {
  const { rol } = useSesion()
  return <Navigate to={rutaPorRol(rol)} replace />
}