import { useCallback, useEffect, useState } from 'react'
import { crearItemCatalogo, listarCatalogos } from '../services/catalogosService'
import { mensajeError } from '../utils/errores'
import { normalizar } from '../utils/formato'

const VACIO = { marcas: [], categorias: [], colores: [], sucursales: [] }

export function useCatalogos() {
  const [catalogos, setCatalogos] = useState(VACIO)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let activo = true
    listarCatalogos()
      .then((datos) => {
        if (activo) setCatalogos(datos)
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [])

  // Si ya existe (sin importar mayúsculas/tildes) se reutiliza en vez de duplicar
  const agregar = useCallback(
    async (clave, nombre) => {
      const existente = catalogos[clave].find((i) => normalizar(i.nombre) === normalizar(nombre))
      if (existente) return { item: existente, existia: true }

      const item = await crearItemCatalogo(clave, nombre)
      setCatalogos((c) => ({
        ...c,
        [clave]: [...c[clave], item].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      }))
      return { item, existia: false }
    },
    [catalogos],
  )

  return { catalogos, cargando, error, agregar }
}