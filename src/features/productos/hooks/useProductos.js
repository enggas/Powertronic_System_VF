import { useCallback, useEffect, useMemo, useState } from 'react'
import { listarProductos } from '../services/productosService'
import { detectarTipo } from '../utils/mapeos'
import { mensajeError } from '../utils/errores'
import { normalizar } from '../utils/formato'

const FILTROS_INICIALES = { texto: '', tipo: '', categoria: '', sucursal: '', estado: 'activos' }

export function useProductos() {
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)

  useEffect(() => {
    let activo = true
    listarProductos()
      .then((datos) => {
        if (activo) setProductos(datos)
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err, 'No se pudieron cargar los productos.'))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [version])

  const recargar = useCallback(() => {
    setCargando(true)
    setError(null)
    setVersion((v) => v + 1)
  }, [])

  const setFiltro = useCallback((campo, valor) => {
    setFiltros((f) => ({ ...f, [campo]: valor }))
  }, [])

  const limpiarFiltros = useCallback(() => setFiltros(FILTROS_INICIALES), [])

  const filtrados = useMemo(() => {
    const busqueda = normalizar(filtros.texto)
    return productos.filter((p) => {
      if (filtros.estado === 'activos' && !p.estado) return false
      if (filtros.estado === 'inactivos' && p.estado) return false
      if (filtros.tipo && detectarTipo(p) !== filtros.tipo) return false
      if (filtros.categoria && String(p.id_categoria) !== filtros.categoria) return false
      // Los productos sin sucursal solo aparecen en “Todas las sucursales”.
      if (filtros.sucursal && String(p.id_sucursal ?? '') !== filtros.sucursal) return false
      if (busqueda) {
        const contenido = normalizar(
          [p.nombre_prod, p.codigo_serial, p.marcas?.nombre, p.categoria_producto?.nombre].join(' '),
        )
        if (!contenido.includes(busqueda)) return false
      }
      return true
    })
  }, [productos, filtros])

  return { productos, filtrados, cargando, error, filtros, setFiltro, limpiarFiltros, recargar }
}