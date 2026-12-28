import { useEffect, useState } from 'react'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda, formatoDolar, normalizar, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { listarComponentesSueltos } from '../services/componentesService'
import '../consultas.css'

export default function ComponentesPage() {
  const [componentes, setComponentes] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState('')

  useEffect(() => {
    let activo = true
    listarComponentesSueltos()
      .then((d) => activo && setComponentes(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los componentes.')))
    return () => {
      activo = false
    }
  }, [version])

  const reintentar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  const lista = componentes ?? []
  const tipos = [...new Set(lista.map((c) => c.tipo))].sort()
  const busqueda = normalizar(texto)
  const visibles = lista.filter(
    (c) =>
      (!tipo || c.tipo === tipo) && normalizar([c.nombre, c.serial, c.marca, c.specs].join(' ')).includes(busqueda),
  )

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Componentes</h1>
          <p>Piezas sueltas disponibles para la venta.</p>
        </div>
      </div>

      <div className="consulta-filtros">
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre, serial, marca o capacidad…"
          aria-label="Buscar componentes"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <select className="input" aria-label="Filtrar por tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {tipos.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={reintentar}>
            Reintentar
          </button>
        </div>
      )}

      {!componentes && !error && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando componentes…
        </div>
      )}

      {componentes && visibles.length === 0 && (
        <div className="tarjeta estado-vacio">
          <p>No hay componentes que coincidan.</p>
        </div>
      )}

      {visibles.length > 0 && (
        <>
          <p className="consulta-conteo">
            Mostrando {visibles.length} de {lista.length}
          </p>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Imagen</th>
                  <th>Componente</th>
                  <th>Tipo</th>
                  <th>Serial</th>
                  <th className="num">Precio venta</th>
                  <th className="num">Stock</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Imagen">
                      <MiniaturaImagen src={c.imagen} nombre={c.nombre} tamano="md" />
                    </td>
                    <td className="td-principal">
                      <strong>{c.nombre}</strong>
                      <small className="consulta-detalle">
                        {c.marca}
                        {c.specs && ` · ${c.specs}`}
                      </small>
                    </td>
                    <td data-label="Tipo">{c.tipo}</td>
                    <td data-label="Serial">{c.serial || 'Sin serial'}</td>
                    <td data-label="Precio venta" className="num">
                      <div className="precio-dual">
                        {c.precio > 0 ? (
                          <>
                            {formatoMoneda(c.precio)} <br />
                            <span className="precio-dolar">{formatoDolar(obtenerPrecioEquivalenteDolar(c.precio))}</span>
                          </>
                        ) : (
                          <span className="badge">Sin precio</span>
                        )}
                      </div>
                    </td>
                    <td data-label="Stock" className="num">
                      {c.stock}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}