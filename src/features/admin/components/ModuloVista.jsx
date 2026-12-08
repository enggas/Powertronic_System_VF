import { useCallback, useState } from 'react'
import Aviso from './Aviso'

export default function ModuloVista({ modulo }) {
  const [aviso, setAviso] = useState('')
  const cerrarAviso = useCallback(() => setAviso(''), [])

  const proximamente = (accion) =>
    setAviso(`"${accion}" en ${modulo.nombre} estará disponible próximamente.`)

  function buscar(evento) {
    evento.preventDefault()
    proximamente('Buscar')
  }

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">{modulo.grupo}</p>
          <h1 className="modulo__titulo">
            <span aria-hidden="true">{modulo.icono}</span> {modulo.nombre}
          </h1>
          <p className="modulo__descripcion">{modulo.descripcion}</p>
        </div>

        <button
          type="button"
          className="btn btn--primary"
          onClick={() => proximamente(modulo.accionNueva)}
        >
          + {modulo.accionNueva}
        </button>
      </header>

      <Aviso mensaje={aviso} onCerrar={cerrarAviso} />

      <form className="modulo__buscador" onSubmit={buscar} role="search">
        <label className="visualmente-oculto" htmlFor="buscar-modulo">
          Buscar en {modulo.nombre}
        </label>
        <input
          id="buscar-modulo"
          className="field__input modulo__input"
          type="search"
          placeholder={`Buscar en ${modulo.nombre.toLowerCase()}…`}
        />
        <button type="submit" className="btn btn--secondary">
          Buscar
        </button>
      </form>

      <p className="modulo__nota">Vista de ejemplo con datos ficticios.</p>

      <div className="tabla__contenedor">
        <table className="tabla">
          <thead>
            <tr>
              {modulo.columnas.map((col) => (
                <th key={col} scope="col">
                  {col}
                </th>
              ))}
              <th scope="col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {modulo.filas.map((fila, i) => (
              <tr key={i}>
                {fila.map((celda, j) => (
                  <td key={j} data-label={modulo.columnas[j]}>
                    {celda}
                  </td>
                ))}
                <td data-label="Acciones">
                  <div className="tabla__acciones">
                    <button type="button" className="btn-link" onClick={() => proximamente('Ver')}>
                      Ver
                    </button>
                    <button type="button" className="btn-link" onClick={() => proximamente('Editar')}>
                      Editar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}