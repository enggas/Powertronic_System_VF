import { useState } from 'react'
import { iniciarSesion } from '../services/authService'

export function useLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Ingrese su correo y contraseña.')
      return
    }
    setCargando(true)
    setError('')
    try {
      await iniciarSesion(email.trim(), password)
      // La redirección la hace LoginPage cuando la sesión está lista
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return { email, setEmail, password, setPassword, error, cargando, enviar }
}