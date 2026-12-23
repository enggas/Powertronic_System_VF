import { useCallback, useEffect, useState } from 'react'
import { cargarInventario, listarEquiposDisponibles } from '../../unidades/services/inventarioService'
import { mensajeError } from '../../productos/utils/errores'

export function useComponentesInventario() {
  const [datos, setDatos] = useState(null)
  const [equipos, setEquipos] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let activo = true
    Promise.all([cargarInventario(), listarEquiposDisponibles()])
      .then(([inventario, prearmados]) => {
        if (!activo) return
        setDatos(inventario)
        setEquipos(prearmados)
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err, 'No se pudo cargar el inventario de componentes.'))
      })
    return () => {
      activo = false
    }
  }, [version])

  const recargar = useCallback(() => {
    setError('')
    setVersion((v) => v + 1)
  }, [])

  return { datos, equipos, error, recargar, setError }
}
