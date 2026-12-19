import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda } from '../../productos/utils/formato'
import { cargarPiezas, copiarPiezas, guardarPieza, instalarPieza, retirarPieza } from '../services/equiposService'
import { TIPOS_PIEZA, tipoDePieza } from '../utils/componentes'
import ComponenteForm from './ComponenteForm'

export default function ComponentesTab({ idEquipo, onCambio, soloLectura = false }) {
  const toast = useToast()
  const [datos, setDatos] = useState(null)
  const [version, setVersion] = useState(0)
  const [editando, setEditando] = useState(null) // pieza en el formulario
  const [quitando, setQuitando] = useState(null)
  const [elegida, setElegida] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [mejora, setMejora] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    cargarPiezas(idEquipo)
      .then(setDatos)
      .catch((e) => toast.error(mensajeError(e, 'No se pudieron cargar los componentes.')))
  }, [idEquipo, version, toast])

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    try {
      const r = await accion()
      toast.exito(typeof mensaje === 'function' ? mensaje(r) : mensaje)
      setEditando(null)
      setQuitando(null)
      setElegida('')
      setVersion((v) => v + 1)
      onCambio()
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setOcupado(false)
    }
  }

  if (!datos) return <div className="cargando">Cargando componentes…</div>

  if (editando && !soloLectura) {
    return (
      <ComponenteForm
        pieza={editando}
        marcas={datos.marcas}
        ocupado={ocupado}
        onCancelar={() => setEditando(null)}
        onGuardar={(p) => ejecutar(() => guardarPieza(idEquipo, p), 'Pieza guardada.')}
      />
    )
  }

  const extra = datos.instaladas
    .filter((c) => c.es_mejora)
    .reduce((total, c) => total + Number(c.precio_venta) * c.stock, 0)

  return (
    <div>
      <p>{datos.instaladas.length} piezas · Mejoras: {formatoMoneda(extra)}</p>

      {datos.instaladas.length === 0 ? (
        <p className="alerta alerta--aviso">Este equipo aún no tiene componentes.</p>
      ) : (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr><th>Pieza</th><th>Tipo</th><th className="num">Cant.</th><th className="num">Precio</th>{!soloLectura && <th>Acciones</th>}</tr>
            </thead>
            <tbody>
              {datos.instaladas.map((c) => (
                <tr key={c.id_componente}>
                  <td data-label="Pieza">
                    {c.nombre_componente} {c.es_mejora && <span className="badge badge--azul">Mejora</span>}
                  </td>
                  <td data-label="Tipo">{TIPOS_PIEZA[tipoDePieza(c)].etiqueta}</td>
                  <td data-label="Cant." className="num">{c.stock}</td>
                  <td data-label="Precio" className="num">{formatoMoneda(c.precio_venta)}</td>
                  {!soloLectura && (
                    <td className="td-acciones">
                      <div className="acciones-fila">
                        {quitando === c.id_componente ? (
                          <>
                            <button type="button" className="btn btn--primario btn--sm" disabled={ocupado}
                              onClick={() => ejecutar(() => retirarPieza(c.id_componente, true), 'Pieza devuelta al inventario.')}>
                              Al inventario
                            </button>
                            <button type="button" className="btn btn--texto btn--texto-peligro btn--sm" disabled={ocupado}
                              onClick={() => ejecutar(() => retirarPieza(c.id_componente, false), 'Pieza eliminada.')}>
                              Eliminar
                            </button>
                            <button type="button" className="btn btn--texto btn--sm" onClick={() => setQuitando(null)}>No</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn--texto btn--sm" onClick={() => setEditando(c)}>Editar</button>
                            <button type="button" className="btn btn--texto btn--texto-peligro btn--sm" onClick={() => setQuitando(c.id_componente)}>Quitar</button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!soloLectura && (
        <>
          <div className="form-pie">
            <button type="button" className="btn btn--secundario" disabled={ocupado || !datos.instaladas.length}
              onClick={() => ejecutar(() => copiarPiezas(idEquipo), (n) => `Piezas copiadas a ${n} equipos sin componentes.`)}>
              Copiar a equipos sin piezas
            </button>
            <button type="button" className="btn btn--primario" onClick={() => setEditando({})}>Escribir pieza nueva</button>
          </div>

          <form
            className="tarjeta"
            onSubmit={(e) => {
              e.preventDefault()
              ejecutar(() => instalarPieza(idEquipo, Number(elegida), Number(cantidad), mejora), 'Pieza asignada.')
            }}
          >
            <p className="subtitulo">Asignar desde el inventario</p>
            {datos.inventario.length === 0 ? (
              <p>No hay piezas sueltas en inventario.</p>
            ) : (
              <div className="grid grid--2">
                <select className="input" required value={elegida} onChange={(e) => setElegida(e.target.value)} aria-label="Pieza del inventario">
                  <option value="">Seleccione una pieza</option>
                  {datos.inventario.map((c) => (
                    <option key={c.id_componente} value={c.id_componente}>{c.nombre_componente} ({c.stock})</option>
                  ))}
                </select>
                <input type="number" className="input" min="1" required value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cantidad" />
                <label className="interruptor">
                  <input type="checkbox" checked={mejora} onChange={(e) => setMejora(e.target.checked)} />
                  <span>Es una mejora</span>
                </label>
                <button type="submit" className="btn btn--primario" disabled={ocupado}>Asignar pieza</button>
              </div>
            )}
          </form>
        </>
      )}
    </div>
  )
}