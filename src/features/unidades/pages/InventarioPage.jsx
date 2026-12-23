import { useCallback, useEffect, useState } from 'react'
import Modal from '../../admin/components/Modal'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda } from '../../productos/utils/formato'
import ComponenteForm from '../components/ComponenteForm'
import { MENSAJE_UNIDAD_BLOQUEADA } from '../services/bloqueoService'
import { cargarInventario, eliminarSuelta, guardarSuelta } from '../services/inventarioService'
import { TIPOS_PIEZA, tipoDePieza } from '../utils/componentes'
import { ESTADOS_COMPONENTE } from '../utils/estados'
import '../../productos/productos.css'

const AVISOS = {
  eliminada: 'Pieza eliminada.',
  agotada: 'Hay equipos con esta pieza: se dejó con 0 existencias.',
  archivada: 'La pieza tiene historial: se archivó.',
}

export default function InventarioPage() {
  const toast = useToast()
  const { esAdmin } = useSesion()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [tipo, setTipo] = useState('')
  const [estado, setEstado] = useState('')
  const [editando, setEditando] = useState(null)
  const [viendo, setViendo] = useState(null)
  const [eliminando, setEliminando] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const cerrar = useCallback(() => setEditando(null), [])
  const cerrarDetalle = useCallback(() => setViendo(null), [])

  useEffect(() => {
    cargarInventario()
      .then(setDatos)
      .catch((e) => setError(mensajeError(e, 'No se pudo cargar el inventario.')))
  }, [version])

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    try {
      const r = await accion()
      toast.exito(typeof mensaje === 'function' ? mensaje(r) : mensaje)
      setEditando(null)
      setEliminando(null)
      setVersion((v) => v + 1)
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setOcupado(false)
    }
  }

  const texto = busqueda.trim().toLowerCase()
  const visibles = (datos?.piezas ?? []).filter((c) => {
    if (estado === 'activo' && !c.estado) return false
    if (estado === 'inactivo' && c.estado) return false
    return (
      (!tipo || tipoDePieza(c) === tipo) &&
      `${c.nombre_componente} ${c.codigo_serial ?? ''}`.toLowerCase().includes(texto)
    )
  })

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Componentes</h1>
          <p>Piezas sueltas del inventario, con filtro por tipo y estado.</p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn--primario" disabled={!datos} onClick={() => setEditando({})}>
            Nueva pieza
          </button>
        )}
      </div>

      <div className="grid grid--3">
        <input type="search" className="input" placeholder="Buscar por nombre o serial" aria-label="Buscar pieza"
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <select className="input" aria-label="Filtrar por tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {Object.entries(TIPOS_PIEZA).map(([valor, t]) => (
            <option key={valor} value={valor}>{t.etiqueta}</option>
          ))}
        </select>
        <select className="input" aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS_COMPONENTE).map(([valor, texto]) => (
            <option key={valor} value={valor}>{texto}s</option>
          ))}
        </select>
      </div>

      {error && <p className="alerta alerta--error" role="alert">{error}</p>}
      {!datos && !error && <div className="cargando">Cargando piezas…</div>}
      {datos && visibles.length === 0 && (
        <div className="tarjeta estado-vacio">
          <p>{datos.piezas.length ? 'Ninguna pieza coincide con los filtros.' : 'Aún no hay piezas en el inventario.'}</p>
        </div>
      )}

      {visibles.length > 0 && (
        <>
          <p className="filtros-unidades__resumen">
            Mostrando {visibles.length} de {datos.piezas.length} piezas
          </p>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Pieza</th><th>Tipo</th><th>Estado</th><th className="num">Existencias</th><th className="num">Precio venta</th>
                  {esAdmin && <th>Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.id_componente}>
                    <td data-label="Pieza">
                      {c.nombre_componente} {c.codigo_serial && <small>({c.codigo_serial})</small>}
                    </td>
                    <td data-label="Tipo">{TIPOS_PIEZA[tipoDePieza(c)].etiqueta}</td>
                    <td data-label="Estado">
                      <span className={`badge ${c.estado ? 'badge--exito' : 'badge--error'}`}>
                        {ESTADOS_COMPONENTE[c.estado ? 'activo' : 'inactivo']}
                      </span>
                    </td>
                    <td data-label="Existencias" className="num">
                      {c.stock > 0 ? c.stock : <span className="badge badge--error">Agotado</span>}
                    </td>
                    <td data-label="Precio venta" className="num">{formatoMoneda(c.precio_venta)}</td>
                    {esAdmin && (
                      <td className="td-acciones">
                        <div className="acciones-fila">
                          {c.bloqueada ? (
                            <>
                              <button type="button" className="btn btn--texto btn--sm" onClick={() => setViendo(c)}>
                                Ver
                              </button>
                              <button
                                type="button"
                                className="btn btn--texto btn--texto-peligro btn--sm"
                                title={MENSAJE_UNIDAD_BLOQUEADA}
                                onClick={() => toast.info(MENSAJE_UNIDAD_BLOQUEADA)}
                              >
                                🔒 Bloqueada
                              </button>
                            </>
                          ) : eliminando === c.id_componente ? (
                            <>
                              <button type="button" className="btn btn--texto btn--texto-peligro btn--sm" disabled={ocupado}
                                onClick={() => ejecutar(() => eliminarSuelta(c.id_componente), (r) => AVISOS[r])}>
                                Sí, eliminar
                              </button>
                              <button type="button" className="btn btn--texto btn--sm" onClick={() => setEliminando(null)}>No</button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="btn btn--primario btn--sm" onClick={() => setEditando(c)}>Editar</button>
                              <button type="button" className="btn btn--texto btn--texto-peligro btn--sm" onClick={() => setEliminando(c.id_componente)}>Eliminar</button>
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
        </>
      )}

      <Modal abierto={Boolean(editando)} titulo={editando?.id_componente ? 'Editar pieza' : 'Nueva pieza'}
        onCerrar={cerrar} ancho="lg" cerrarFuera={false}>
        {editando && (
          <ComponenteForm
            key={editando.id_componente ?? 'nueva'}
            pieza={editando}
            marcas={datos.marcas}
            sucursales={datos.sucursales}
            colores={datos.colores}
            enInventario
            ocupado={ocupado}
            onCancelar={cerrar}
            onGuardar={(p) => ejecutar(() => guardarSuelta(p), 'Pieza guardada.')}
          />
        )}
      </Modal>

      <Modal abierto={Boolean(viendo)} titulo="Detalle de la pieza" onCerrar={cerrarDetalle} ancho="lg">
        {viendo && (
          <ComponenteForm
            key={`ver-${viendo.id_componente}`}
            pieza={viendo}
            marcas={datos.marcas}
            sucursales={datos.sucursales}
            colores={datos.colores}
            enInventario
            soloLectura
            onCancelar={cerrarDetalle}
          />
        )}
      </Modal>
    </section>
  )
}
