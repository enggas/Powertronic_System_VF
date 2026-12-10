import { useId } from 'react'
import { MAX_IMAGEN_MB, TIPOS_IMAGEN } from '../utils/constantes'

export default function ImagenCampo({ preview, onSeleccionar, onQuitar, deshabilitado }) {
  const inputId = useId()

  return (
    <div className="imagen-campo">
      {preview ? (
        <img src={preview} alt="Vista previa del producto" className="imagen-preview" />
      ) : (
        <div className="imagen-preview imagen-vacia">Sin imagen</div>
      )}

      <div className="imagen-acciones">
        <label
          htmlFor={inputId}
          className={`btn btn--secundario btn--sm ${deshabilitado ? 'is-disabled' : ''}`}
        >
          {preview ? 'Cambiar imagen' : 'Subir imagen'}
        </label>
        <input
          id={inputId}
          type="file"
          accept={TIPOS_IMAGEN.join(',')}
          className="sr-only"
          disabled={deshabilitado}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onSeleccionar(file)
            e.target.value = ''
          }}
        />
        {preview && (
          <button
            type="button"
            className="btn btn--texto btn--texto-peligro btn--sm"
            onClick={onQuitar}
            disabled={deshabilitado}
          >
            Quitar imagen
          </button>
        )}
        <small className="campo__ayuda">JPG, PNG o WEBP. Máximo {MAX_IMAGEN_MB} MB.</small>
      </div>
    </div>
  )
}