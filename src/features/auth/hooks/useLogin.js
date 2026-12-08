import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { iniciarSesion } from '../services/authService'
import { rutaPorRol } from '../utils/rolesConfig'

export function useLogin() {
  const navigate = useNavigate()
  const location = useLocation()

  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState(location.state?.motivo ?? '')
  const [cargando, setCargando] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    if (!correo.trim() || !clave) {
      setError('Escribe tu correo y tu contraseña.')
      return
    }

    setCargando(true)
    setError('')

    const { perfil, error: mensaje } = await iniciarSesion(correo.trim(), clave)

    if (mensaje) {
      setError(mensaje)
      setCargando(false)
      return
    }

    navigate(rutaPorRol(perfil.rol), { replace: true })
  }

  return { correo, setCorreo, clave, setClave, error, cargando, enviar }
}