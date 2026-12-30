import { useEffect, useRef, useState } from 'react'
import { useSesion } from '../../auth/hooks/useSession'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { formatoDolar, formatoMoneda, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { buscarPorSerie } from '../services/serieService'
import '../busqueda.css'

/**
 * Buscador integrado de equipos y artículos por número de serie
 * (coincidencia parcial, filtrado por sucursal y solo disponibles).
 */
export default function BuscadorSerie({ etiqueta = 'Buscar equipo por número de serie' }) {
  const { perfil, esAdmin } = useSesion()
  const [termino, setTermino] = useState('')
  const [resultados, setResultados] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const solicitud = useRef(0)

  useEffect(() => {
    const texto = termino.trim()
    if (texto.length < 2) return

    const token = ++solicitud.current
    const timer = setTimeout(() => {
      buscarPorSerie(texto, { idSucursal: perfil?.id_sucursal, esAdmin })
        .then((datos) => {
          if (token === solicitud.current) {
            setResultados(datos)
            setError('')
          }
        })
        .catch((err) => {
          if (token === solicitud.current) {
            setResultados(null)
            setError(mensajeError(err, 'No se pudo realizar la búsqueda por serie.'))
          }
        })
        .finally(() => {
          if (token === solicitud.current) setCargando(false)
        })
    }, 300)

    return () => clearTimeout(timer)
  }, [termino, perfil?.id_sucursal, esAdmin])

  const cambiarTermino = (valor) => {
    solicitud.current += 1
    setTermino(valor)
    setResultados(null)
    setError('')
    setCargando(valor.trim().length >= 2)
  }

  const buscando = termino.trim().length >= 2

  return (
    <section className="buscador-serie tarjeta" aria-label="Búsqueda por número de serie">
      <div className="buscador-serie__cabecera">
        <div>
          <h2 className="buscador-serie__titulo">Búsqueda por número de serie</h2>
          <p className="buscador-serie__ayuda">
            Localice un equipo específico por serial o coincidencia parcial en productos, componentes,
            equipos prearmados, monitores, mouses y reparaciones activas.
          </p>
        </div>
        <label className="buscador-serie__campo">
          <span className="sr-only">{etiqueta}</span>
          <input
            type="search"
            className="input"
            placeholder="Ingrese el número de serie…"
            aria-label={etiqueta}
            value={termino}
            onChange={(e) => cambiarTermino(e.target.value)}
            autoComplete="off"
          />
        </label>
      </div>

      {termino.trim().length === 1 && (
        <p className="campo__ayuda">Ingrese al menos 2 caracteres para buscar.</p>
      )}

      {cargando && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Buscando por serie…
        </div>
      )}

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn--secundario btn--sm"
            onClick={() => setTermino((t) => `${t} `)}
          >
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && buscando && resultados?.length === 0 && (
        <div className="estado-vacio buscador-serie__vacio" role="status">
          <p>No existe ningún equipo disponible con ese número de serie.</p>
        </div>
      )}

      {!cargando && !error && resultados?.length > 0 && (
        <div className="tabla-contenedor">
          <p className="consulta-conteo">
            {resultados.length} {resultados.length === 1 ? 'coincidencia' : 'coincidencias'} encontradas
          </p>
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Equipo / Artículo</th>
                <th scope="col">Serial</th>
                <th scope="col">Tipo</th>
                <th scope="col">Sucursal</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">Precio</th>
              </tr>
            </thead>
            <tbody>
              {resultados.map((r) => (
                <tr key={r.clave}>
                  <td className="td-principal" data-label="Equipo / Artículo">
                    <div className="buscador-serie__nombre">
                      <MiniaturaImagen src={r.imagen} nombre={r.nombre} tamano="sm" />
                      <div>
                        <strong>{r.nombre}</strong>
                        {r.detalle && <br />}
                        {r.detalle && <small className="consulta-detalle">{r.detalle}</small>}
                        {r.referencia && <br />}
                        {r.referencia && (
                          <small className="consulta-detalle">
                            {r.referencia.length > 120 ? `${r.referencia.slice(0, 120)}…` : r.referencia}
                          </small>
                        )}
                      </div>
                    </div>
                  </td>
                  <td data-label="Serial"><code>{r.serial || '—'}</code></td>
                  <td data-label="Tipo"><span className="badge badge--azul">{r.etiquetaTipo}</span></td>
                  <td data-label="Sucursal">{r.sucursal}</td>
                  <td data-label="Estado">
                    <span className={`badge ${r.estado === 'Disponible' ? 'badge--exito' : 'badge--gris'}`}>
                      {r.estado}
                    </span>
                  </td>
                  <td data-label="Precio" className="num">
                    {r.precio !== null ? (
                      <>
                        {formatoMoneda(r.precio)}
                        <br />
                        <small className="consulta-detalle">
                          {formatoDolar(obtenerPrecioEquivalenteDolar(r.precio))}
                        </small>
                      </>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
