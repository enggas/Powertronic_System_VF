import { useEffect, useState } from 'react'
import { obtenerSesionActual } from '../services/authService'

// estado: 'cargando' | 'ok' | 'sinSesion' | 'invalido'
export function useSesion() {
  const [estado, setEstado] = useState('cargando')
  const [perfil, setPerfil] = useState(null)
  const [motivo, setMotivo] = useState('')

  useEffect(() => {
    let cancelado = false

    async function cargar() {
      const r = await obtenerSesionActual()
      if (cancelado) return

      if (r.sinSesion) {
        setEstado('sinSesion')
      } else if (r.error) {
        setMotivo(r.error)
        setEstado('invalido')
      } else {
        setPerfil(r.perfil)
        setEstado('ok')
      }
    }

    cargar()
    return () => {
      cancelado = true
    }
  }, [])

  return { estado, perfil, motivo }
}