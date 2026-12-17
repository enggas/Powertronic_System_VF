import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { listarComponentesSueltos } from '../../vendedor/services/componentesService'
import {
  obtenerOrden,
  actualizarEstado,
  cancelarOrden,
  agregarRepuestoOrden,
  quitarRepuestoOrden,
  ESTADOS,
  ESTADO_COLOR,
} from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function TecnicoOrdenDetallePage() {
  const { id } = useParams()
  const idReparacion = Number(id)
  const { perfil, cargando } = useSesion()
  const toast = useToast()
  const [orden, setOrden] = useState(null)
  const [componentes, setComponentes] = useState([])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [guardandoRepuesto, setGuardandoRepuesto] = useState(null)
  const [abiertaRepuesto, setAbiertaRepuesto] = useState(false)
  const [formRepuesto, setFormRepuesto] = useState({ id_componente: '', cantidad: '1' })

  useEffect(() => {
    if (!idReparacion) return
    let activo = true
    obtenerOrden(idReparacion)
      .then((o) => {
        if (activo) {
          setOrden(o)
          setError('')
        }
      })
      .catch((e) => {
        if (activo) setError(mensajeError(e, 'No se pudo cargar la orden.'))
      })
    return () => {
      activo = false
    }
  }, [idReparacion])

  useEffect(() => {
    let activo = true
    listarComponentesSueltos()
      .then((c) => {
        if (activo) {
          setComponentes(c)
          if (c.length === 0) setError('No hay componentes con stock disponibles para usar como repuestos.')
        }
      })
      .catch((e) => {
        if (activo) setError(mensajeError(e, 'No se pudieron cargar los componentes/repuestos.'))
      })
    return () => {
      activo = false
    }
  }, [])

  const recargar = () => {
    setError('')
    obtenerOrden(idReparacion)
      .then((o) => setOrden(o))
      .catch((e) => setError(mensajeError(e, 'No se pudo actualizar la orden.')))
  }

  const cambiarEstado = (estado) => {
    setGuardando(true)
    actualizarEstado(idReparacion, estado)
      .then(() => {
        toast.exito(`Estado actualizado a ${ESTADOS[estado] || estado}.`)
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo cambiar el estado.')))
      .finally(() => setGuardando(false))
  }

  const eliminarRepuesto = (idDetalle, idComponente) => {
    if (!window.confirm('¿Quitar este repuesto de la orden?')) return
    quitarRepuestoOrden(idDetalle, idComponente, 1)
      .then(() => {
        toast.exito('Repuesto quitado.')
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo quitar el repuesto.')))
  }

  const abrirRepuesto = () => {
    setFormRepuesto({ id_componente: '', cantidad: '1' })
    setError('')
    setAbiertaRepuesto(true)
  }
  const cerrarRepuesto = () => setAbiertaRepuesto(false)

  const guardarRepuesto = async () => {
    if (!formRepuesto.id_componente) {
      setError('Seleccione un componente/repuesto.')
      return
    }

    const cantidad = Number(formRepuesto.cantidad)
    if (!Number.isFinite(cantidad) || cantidad < 1) {
      setError('La cantidad debe ser mayor a 0.')
      return
    }

    const comp = componentes.find((c) => c.id === formRepuesto.id_componente)
    if (!comp) {
      setError('Componente no válido.')
      return
    }

    if ((comp.stock ?? 0) < cantidad) {
      setError('No hay suficiente stock disponible. Stock actual: ' + (comp.stock ?? 0))
      return
    }

    setGuardandoRepuesto(comp.id)
    agregarRepuestoOrden(idReparacion, comp.id, cantidad, comp.precio)
      .then(() => {
        toast.exito('Repuesto agregado a la orden.')
        cerrarRepuesto()
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo agregar el repuesto.')))
      .finally(() => setGuardandoRepuesto(null))
  }

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando orden…
      </div>
    )
  }

  if (error && !orden) {
    return (
      <section>
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
          <Link to="/tecnico/ordenes" className="btn btn--texto btn--sm" style={{ marginLeft: '0.5rem' }}>
            Volver a órdenes
          </Link>
        </div>
      </section>
    )
  }

  if (!orden) return null

  const nombreComponente = (idComponente) => {
    const c = componentes.find((x) => x.id === idComponente)
    return c ? c.nombre : 'Repuesto #' + idComponente
  }

  const repuestos = orden.detalle_reparacion ?? []
  const totalRepuestos = repuestos.reduce(
    (acc, d) => acc + (Number(d.costo_repuesto_cs) || 0),
    0
  )

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Orden ORD-{orden.id_reparacion}</h1>
          <p>Fecha de orden: {orden.fecha_orden ? new Date(orden.fecha_orden).toLocaleDateString('es-NI', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/tecnico/ordenes" className="btn btn--texto btn--sm">
            <Icono nombre="inicio" tamano={16} /> Volver
          </Link>
          <button
            type="button"
            className={`btn btn--peligro btn--sm`}
            onClick={() => {
              if (window.confirm('¿Cancelar esta orden de reparación?')) {
                cancelarOrden(idReparacion)
                  .then(() => {
                    toast.exito('Orden cancelada.')
                    recargar()
                  })
                  .catch((e) => setError(mensajeError(e, 'No se pudo cancelar la orden.')))
              }
            }}
            disabled={guardando || orden.estado === 'cancelado' || orden.estado === 'entregado'}
          >
            {guardando ? 'Procesando…' : 'Cancelar orden'}
          </button>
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

      <div className="orden-resumen">
        <article className="tarjeta orden-dato">
          <p>Número de orden</p>
          <strong>ORD-{orden.id_reparacion}</strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Estado</p>
          <strong>
            <span className={'badge badge--' + (ESTADO_COLOR[orden.estado] || 'gris-500')}>
              {ESTADOS[orden.estado] || orden.estado}
            </span>
          </strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Costo mano de obra (C$)</p>
          <strong>{Number(orden.costo_cs || 0).toLocaleString('es-NI', { minimumFractionDigits: 2 })}</strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Costo repuestos (C$)</p>
          <strong>{totalRepuestos.toLocaleString('es-NI', { minimumFractionDigits: 2 })}</strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Fecha entrega</p>
          <strong>
            {orden.fecha_entrega
              ? new Date(orden.fecha_entrega).toLocaleDateString('es-NI', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '—'}
          </strong>
        </article>
      </div>

      <div className="orden-bloques">
        <div className="orden-bloque orden-bloque--ancho">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h2 className="orden-subtitulo">Cambiar estado</h2>
            <span className="texto-ayuda">Estado actual: {ESTADOS[orden.estado] || orden.estado}</span>
          </div>
          <div className="estado-botones">
            {Object.entries(ESTADOS).map(([clave, etiqueta]) => {
              const yaEs = orden.estado === clave
              const noPermitido =
                orden.estado === 'entregado' ||
                orden.estado === 'cancelado' ||
                clave === 'entregado'
              return (
                <button
                  key={clave}
                  type="button"
                  className={
                    'chip-estado ' +
                    (yaEs ? 'chip-estado--activo' : '') +
                    ' ' +
                    (noPermitido ? 'chip-estado--bloqueado' : '')
                  }
                  onClick={() => (yaEs || noPermitido ? null : cambiarEstado(clave))}
                  disabled={yaEs || noPermitido || guardando}
                >
                  {etiqueta}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="orden-bloques">
        <div className="orden-bloque orden-bloque--ancho">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h2 className="orden-subtitulo">Repuestos y componentes usados</h2>
            <button
              type="button"
              className="btn btn--primario btn--sm"
              onClick={abrirRepuesto}
              disabled={guardandoRepuesto || orden.estado === 'entregado' || orden.estado === 'cancelado'}
            >
              <Icono nombre="repuesto" tamano={16} /> Agregar repuesto
            </button>
          </div>
          {repuestos.length === 0 && (
            <div className="estado-vacio" style={{ textAlign: 'center' }}>
              <p>Sin repuestos registrados todavía.</p>
            </div>
          )}
          <div className="tabla__contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Repuesto</th>
                  <th scope="col" className="num">Costo (C$)</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {repuestos.map((d) => {
                  const subtotal = Number(d.costo_repuesto_cs || 0)
                  return (
                    <tr key={d.id_det_reparacion}>
                      <td data-label="Repuesto" className="td-principal">
                        <strong>{nombreComponente(d.id_repuesto)}</strong>
                        {d.det_reparacion ? (
                          <>
                            <br />
                            <small className="texto-ayuda">{d.det_reparacion}</small>
                          </>
                        ) : null}
                      </td>
                      <td data-label="Costo" className="num">
                        {subtotal.toLocaleString('es-NI', { minimumFractionDigits: 2 })}
                      </td>
                      <td data-label="Acción">
                        <button
                          type="button"
                          className="btn btn-link btn--sm"
                          onClick={() => eliminarRepuesto(d.id_det_reparacion, d.id_repuesto)}
                          disabled={guardandoRepuesto}
                        >
                          Quitar
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal agregar repuesto */}
      <div
        className={
          'tecnico-modal-fondo ' + (abiertaRepuesto ? 'tecnico-modal-fondo--abierto' : '')
        }
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) cerrarRepuesto()
        }}
      >
        <div className="modal modal--md" role="dialog" aria-modal="true" aria-labelledby="titulo-agregar-repuesto">
          <header className="modal__cabecera">
            <h2 id="titulo-agregar-repuesto">Agregar repuesto</h2>
            <button type="button" className="btn-icono" onClick={cerrarRepuesto} aria-label="Cerrar">
              ×
            </button>
          </header>
          <form onSubmit={(e) => { e.preventDefault(); guardarRepuesto() }} className="modal__cuerpo formulario">
            <div className="campo-formulario">
              <label className="etiqueta-campo">Componente / repuesto <span className="requerido">*</span></label>
              <select
                className="input"
                value={formRepuesto.id_componente === null || formRepuesto.id_componente === undefined ? '' : String(formRepuesto.id_componente)}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, id_componente: Number(e.target.value) })}
                required
              >
                <option value="">Seleccione un componente</option>
                {componentes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} {c.serial ? '(' + c.serial + ')' : ''} - Stock: {c.stock}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo-formulario">
              <label className="etiqueta-campo">Cantidad <span className="requerido">*</span></label>
              <input
                type="number"
                className="input"
                min="1"
                value={formRepuesto.cantidad}
                onChange={(e) => setFormRepuesto({ ...formRepuesto, cantidad: e.target.value })}
                required
              />
            </div>
            <div className="acciones-modal" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn btn--secundario" onClick={cerrarRepuesto} disabled={guardandoRepuesto}>
                Cancelar
              </button>
              <button type="submit" className="btn btn--primario" disabled={guardandoRepuesto}>
                {guardandoRepuesto ? 'Agregando…' : 'Agregar repuesto'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
