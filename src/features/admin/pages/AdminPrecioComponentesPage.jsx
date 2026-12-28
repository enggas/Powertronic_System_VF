import { useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { listarComponentesSueltos, actualizarPrecioComponente } from '../../vendedor/services/componentesService'
import { formatoMoneda, formatoDolar, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import '../admin.css'

export default function AdminPrecioComponentesPage() {
  const toast = useToast()
  const [componentes, setComponentes] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [editando, setEditando] = useState(null) // id del componente en edición
  const [nuevoPrecio, setNuevoPrecio] = useState('')
  const [guardando, setGuardando] = useState(null) // id que se está guardando

  useEffect(() => {
    let activo = true
    listarComponentesSueltos()
      .then((d) => activo && setComponentes(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los componentes.')))
    return () => {
      activo = false
    }
  }, [version])

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  const iniciarEdicion = (id, precioActual) => {
    setEditando(id)
    setNuevoPrecio(String(precioActual ?? ''))
    setError('')
  }

  const cancelarEdicion = () => {
    setEditando(null)
    setNuevoPrecio('')
    setError('')
  }

  const guardarPrecio = async (id) => {
    const precio = Number(nuevoPrecio)
    if (!Number.isFinite(precio) || precio < 0) {
      setError('Ingrese un precio válido (mayor o igual a 0).')
      return
    }

    setGuardando(id)
    try {
      await actualizarPrecioComponente(id, precio)
      toast.exito('Precio actualizado correctamente.')
      recargar()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo actualizar el precio.'))
    } finally {
      setGuardando(null)
      setEditando(null)
      setNuevoPrecio('')
    }
  }

  const alPresionarEnter = (e, id) => {
    if (e.key === 'Enter') guardarPrecio(id)
  }

  const lista = componentes
  const visibles = error ? [] : lista

  if (error && componentes.length === 0) {
    return (
      <section className="modulo">
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="modulo">
      <div className="pagina-cabecera">
        <div>
          <h1 className="modulo__titulo">🔧 Cambiar precio de componentes</h1>
          <p className="modulo__descripcion">
            Edite el precio de venta de los componentes sueltos con stock disponible.
          </p>
        </div>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={() => setError('')}>
            Cerrar
          </button>
        </div>
      )}

      {!componentes.length && !error && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando componentes…
        </div>
      )}

      {componentes.length > 0 && (
        <>
          <p className="consulta-conteo">
            {componentes.length} componente{componentes.length !== 1 ? 's' : ''} disponible{componentes.length !== 1 ? 's' : ''}
          </p>
          <div className="tabla__contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Componente</th>
                  <th scope="col">Tipo</th>
                  <th scope="col" className="num">Stock</th>
                  <th scope="col" className="num">Precio venta</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.id}>
                    <td className="td-principal" data-label="Componente">
                      <strong>{c.nombre}</strong>
                      <small className="consulta-detalle">
                        {c.marca}
                        {c.specs && ` · ${c.specs}`}
                        {c.serial && ` · Serial: ${c.serial}`}
                      </small>
                    </td>
                    <td data-label="Tipo">{c.tipo}</td>
                    <td data-label="Stock" className="num">
                      {c.stock}
                    </td>
                    <td data-label="Precio venta" className="num">
                      {editando === c.id ? (
                        <div className="precio-edicion">
                          <input
                            type="number"
                            className="input"
                            min="0"
                            step="0.01"
                            value={nuevoPrecio}
                            onChange={(e) => {
                              setNuevoPrecio(e.target.value)
                              setError('')
                            }}
                            onKeyDown={(e) => alPresionarEnter(e, c.id)}
                            autoFocus
                            placeholder="0.00"
                          />
                          <div className="precio-acciones">
                            <button
                              type="button"
                              className="btn btn--primario btn--sm"
                              onClick={() => guardarPrecio(c.id)}
                              disabled={guardando === c.id}
                            >
                              {guardando === c.id ? 'Guardando…' : 'Guardar'}
                            </button>
                            <button
                              type="button"
                              className="btn btn--secundario btn--sm"
                              onClick={cancelarEdicion}
                              disabled={guardando === c.id}
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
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
                          <button
                            type="button"
                            className="btn btn-link btn--sm"
                            onClick={() => iniciarEdicion(c.id, c.precio)}
                          >
                            Editar precio
                          </button>
                        </>
                      )}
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
