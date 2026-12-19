import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../../config/supabaseClient'
import { cerrarSesion as cerrarSesionServicio, obtenerPerfil } from '../services/authService'
import { SesionContext } from './SesionContextValue'

export default function SesionProvider({ children }) {
  const [session, setSession] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [errorPerfil, setErrorPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const usuarioActual = useRef(undefined)
  const solicitud = useRef(0)

  const cargarPerfil = useCallback(async (idUsuario) => {
    if (idUsuario === usuarioActual.current) return
    usuarioActual.current = idUsuario
    const token = ++solicitud.current

    if (!idUsuario) {
      setPerfil(null)
      setErrorPerfil(null)
      setCargando(false)
      return
    }

    setCargando(true)
    setErrorPerfil(null)
    try {
      const datos = await obtenerPerfil(idUsuario)
      if (token !== solicitud.current) return
      setPerfil(datos)
    } catch (error) {
      console.error('No se pudo cargar el perfil del usuario:', error)
      if (token !== solicitud.current) return
      setPerfil(null)
      setErrorPerfil(error)
    } finally {
      if (token === solicitud.current) setCargando(false)
    }
  }, [])

  useEffect(() => {
    let activo = true

    const aplicarSesion = (nuevaSesion) => {
      if (!activo) return
      setSession(nuevaSesion)
      cargarPerfil(nuevaSesion?.user?.id ?? null)
    }

    // Restaura la sesión persistida antes de decidir cualquier redirección.
    supabase.auth.getSession().then(({ data, error }) => {
      if (!activo) return
      if (error) {
        console.error('No se pudo restaurar la sesión:', error)
        setCargando(false)
        return
      }
      aplicarSesion(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      // Supabase recomienda no llamar a otros métodos dentro de este callback.
      setTimeout(() => aplicarSesion(nuevaSesion), 0)
    })

    return () => {
      activo = false
      usuarioActual.current = undefined // permite recargar en el siguiente montaje
      solicitud.current += 1 // descarta respuestas en vuelo
      subscription.unsubscribe()
    }
  }, [cargarPerfil])

  const recargarPerfil = useCallback(() => {
    usuarioActual.current = undefined
    return cargarPerfil(session?.user?.id ?? null)
  }, [cargarPerfil, session])

  // Limpia el estado local incluso si el cierre de sesión remoto falla.
  const salir = useCallback(async () => {
    try {
      await cerrarSesionServicio()
    } catch (error) {
      console.error('No se pudo cerrar la sesión:', error)
    } finally {
      usuarioActual.current = undefined
      solicitud.current += 1
      setSession(null)
      setPerfil(null)
      setErrorPerfil(null)
      setCargando(false)
    }
  }, [])

  const valor = useMemo(() => {
    const rolActivo = perfil?.roles ? perfil.roles.estado !== false : false
    const rol = rolActivo ? perfil.roles.nombre : null

    return {
      session,
      perfil,
      cargando,
      errorPerfil,
      rol,
      esAdmin: rol === 'Administrador',
      esVendedor: rol === 'Vendedor',
      esTecnico: rol === 'Tecnico',
      esMiscelaneo: rol === 'Miscelaneo',
      enVentas: rol === 'Vendedor' || rol === 'Miscelaneo',
      enTecnico: rol === 'Tecnico' || rol === 'Miscelaneo',
      cerrarSesion: salir,
      recargarPerfil,
    }
  }, [session, perfil, cargando, errorPerfil, recargarPerfil, salir])

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>
}
