import { useState } from 'react'
import './miniatura.css'

/**
 * Miniatura reutilizable para mostrar la imagen de un producto o componente
 * con tamaño uniforme en listados, tarjetas y resultados de búsqueda.
 *
 * - Si no hay imagen (nula, vacía o inválida) muestra un marcador con la
 *   inicial del nombre, sin deformar el layout.
 * - Si la URL falla al cargar (onError) cae al mismo marcador.
 */
export default function MiniaturaImagen({ src, nombre, tamano = 'md', className = '' }) {
  const [fallo, setFallo] = useState(false)
  const inicial = nombre?.trim()?.charAt(0)?.toUpperCase() || '?'

  if (!src || fallo) {
    return (
      <div
        className={`miniatura miniatura--vacia miniatura--${tamano} ${className}`.trim()}
        aria-hidden="true"
      >
        <span>{inicial}</span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt=""
      className={`miniatura miniatura--${tamano} ${className}`.trim()}
      loading="lazy"
      onError={() => setFallo(true)}
    />
  )
}
