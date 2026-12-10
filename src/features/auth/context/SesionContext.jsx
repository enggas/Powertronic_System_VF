import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../../config/supabaseClient'
import { cerrarSesion, obtenerPerfil } from '../services/authService'
import { SesionContext } from './SesionContextValue'

export default function SesionProvider({ children }) {
  const [session, setSession] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const usuarioActual = useRef(undefined)

  useEffect(() => {
    let activo = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      // Supabase recomienda no llamar a otros métodos dentro de este callback
      setTimeout(async () => {
        if (!activo) return
        setSession(nuevaSesion)

        const idUsuario = nuevaSesion?.user?.id ?? null
        if (idUsuario === usuarioActual.current) return
        usuarioActual.current = idUsuario

        if (!idUsuario) {
          setPerfil(null)
          setCargando(false)
          return
        }

        setCargando(true)
        try {
          const datos = await obtenerPerfil(idUsuario)
          if (activo) setPerfil(datos)
        } catch {
          if (activo) setPerfil(null)
        } finally {
          if (activo) setCargando(false)
        }
      }, 0)
    })

    return () => {
      activo = false
      subscription.unsubscribe()
    }
  }, [])

  const valor = useMemo(
    () => ({
      session,
      perfil,
      cargando,
      rol: perfil?.roles?.nombre ?? null,
      esAdmin: perfil?.roles?.nombre === 'Administrador',
      cerrarSesion,
    }),
    [session, perfil, cargando],
  )

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}