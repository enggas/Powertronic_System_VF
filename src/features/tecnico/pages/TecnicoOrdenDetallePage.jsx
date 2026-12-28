import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { listarComponentesSueltos } from '../../vendedor/services/componentesService'
import EquipoRecepcionForm from '../components/EquipoRecepcionForm'
import DiagnosticoForm from '../components/DiagnosticoForm'
import {
  obtenerOrden,
  actualizarEstado,
  cancelarOrden,
  reactivarOrden,
  obtenerDiagnostico,
  actualizarCostoManoObra,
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
  const [diagnostico, setDiagnostico] = useState(null)
  const [componentes, setComponentes] = useState([])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [guardandoRepuesto, setGuardandoRepuesto] = useState(null)
  const [abiertaRepuesto, setAbiertaRepuesto] = useState(false)
  const [abiertaEquipo, setAbiertaEquipo] = useState(false)
  const [abiertaDiagnostico, setAbiertaDiagnostico] = useState(false)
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
    if (!idReparacion) return
    let activo = true
    obtenerDiagnostico(idReparacion)
      .then((d) => {
        if (activo) setDiagnostico(d)
      })
      .catch((e) => {
        if (activo) {
          setDiagnostico(null)
          setError(mensajeError(e, 'No se pudo cargar el diagnóstico.'))
        }
      })
    return () => {
      activo = false
    }
  }, [idReparacion])

  useEffect(() => {
    let activo = true
    listarComponentesSueltos()
      .then((c) => {
        if (activo) setComponentes(c)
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

  const rol = perfil?.roles?.nombre ?? ''
  const esAdmin = rol === 'Administrador'
  const esTecnicoAsignado = orden ? orden.id_tecnico === (perfil?.id_perfil ?? null) : false
  const puedeCambiarEstado = esAdmin || esTecnicoAsignado

  // Admin solo puede cambiar a cancelado si la orden no le pertenece
  const adminSoloCancelar = esAdmin && !esTecnicoAsignado && orden?.id_tecnico != null

  const cambiarEstado = (estado) => {
    if (!puedeCambiarEstado) return
    if (adminSoloCancelar && estado !== 'cancelado') return
    // Impedir entregar una orden ya entregada
    if (estado === 'entregado' && orden?.estado === 'entregado') {
      setError('Esta orden ya fue entregada previamente.')
      return
    }
    // Regla de negocio: no se puede entregar sin factura asociada
    if (estado === 'entregado' && !orden?.id_factura) {
      setError('No se puede entregar el equipo: la orden está pendiente de facturación. El vendedor debe generar la factura antes de la entrega.')
      return
    }
    setGuardando(true)
    actualizarEstado(idReparacion, estado)
      .then(() => {
        toast.exito(`Estado actualizado a ${ESTADOS[estado] || estado}.`)
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo cambiar el estado.')))
      .finally(() => setGuardando(false))
  }

  const guardarCostoManoObra = async (costoCs) => {
    setGuardando(true)
    try {
      await actualizarCostoManoObra(idReparacion, costoCs)
      toast.exito('Costo de mano de obra actualizado.')
      recargar()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo actualizar el costo.'))
    } finally {
      setGuardando(false)
    }
  }

  const eliminarRepuesto = (idDetalle, idComponente, cantidad) => {
    if (!window.confirm('¿Quitar este repuesto de la orden?')) return
    quitarRepuestoOrden(idDetalle, idComponente, cantidad)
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

  const cancelarOrdenPage = () => {
    if (!window.confirm('¿Cancelar esta orden de reparación?')) return
    cancelarOrden(idReparacion)
      .then(() => {
        toast.exito('Orden cancelada.')
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo cancelar la orden.')))
  }

  const confirmarEntrega = () => {
    // Regla de negocio: no se puede entregar sin factura asociada
    if (!orden?.id_factura) {
      setError('No se puede entregar el equipo: la orden está pendiente de facturación. El vendedor debe generar la factura antes de la entrega.')
      return
    }
    if (!window.confirm('¿Confirmar la entrega del equipo al cliente? Esta acción registrará la fecha y hora de entrega y no se puede deshacer.')) return
    setGuardando(true)
    actualizarEstado(idReparacion, 'entregado')
      .then(() => {
        toast.exito('Equipo entregado. Fecha de entrega registrada.')
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo registrar la entrega.')))
      .finally(() => setGuardando(false))
  }

  const reactivarOrdenPage = () => {
    if (!window.confirm('¿Reactivar esta orden cancelada?')) return
    reactivarOrden(idReparacion)
      .then(() => {
        toast.exito('Orden reactivada.')
        recargar()
      })
      .catch((e) => setError(mensajeError(e, 'No se pudo reactivar la orden.')))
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
    (acc, d) => acc + (Number(d.costo_repuesto_cs || 0) * Number(d.cantidad || 1)),
    0
  )
  const totalReparacion = Number(orden.costo_cs || 0) + totalRepuestos

  const fecha = orden.fecha_orden
    ? new Date(orden.fecha_orden).toLocaleDateString('es-NI', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  const fechaEntrega = orden.fecha_entrega
    ? new Date(orden.fecha_entrega).toLocaleDateString('es-NI', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Orden ORD-{orden.id_reparacion}</h1>
          <p>Fecha de orden: {fecha}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/tecnico/ordenes" className="btn btn--texto btn--sm">
            <Icono nombre="inicio" tamano={16} /> Volver
          </Link>
          {orden.estado !== 'cancelado' && orden.estado !== 'entregado' && (
            <button
              type="button"
              className="btn btn--peligro btn--sm"
              onClick={cancelarOrdenPage}
              disabled={guardando || !puedeCambiarEstado}
            >
              Cancelar orden
            </button>
          )}
          {orden.estado === 'cancelado' && puedeCambiarEstado && (
            <button
              type="button"
              className="btn btn--secundario btn--sm"
              onClick={reactivarOrdenPage}
              disabled={guardando || !puedeCambiarEstado}
            >
              Reactivar orden
            </button>
          )}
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
          <p>Total reparación (C$)</p>
          <strong style={{ color: 'var(--azul-900)' }}>{totalReparacion.toLocaleString('es-NI', { minimumFractionDigits: 2 })}</strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Fecha entrega</p>
          <strong>{fechaEntrega}</strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Factura</p>
          <strong style={{ color: orden.id_factura ? 'var(--exito)' : 'var(--aviso)' }}>
            {orden.id_factura ? `Asociada (N° ${orden.id_factura})` : 'Pendiente'}
          </strong>
        </article>
        <article className="tarjeta orden-dato">
          <p>Cliente</p>
          <strong>
            {orden.cliente
              ? `${orden.cliente.nombres} ${orden.cliente.apellidos || ''}${orden.cliente.empresa ? ` (${orden.cliente.empresa})` : ''}`
              : '—'}
          </strong>
        </article>
      </div>

      <div className="orden-bloques">
        <div className="orden-bloque orden-bloque--ancho">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h2 className="orden-subtitulo">Acciones de la orden</h2>
          </div>
          <div className="estado-botones" style={{ gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn--primario btn--sm"
              onClick={() => setAbiertaEquipo(true)}
              disabled={guardando || orden.estado === 'entregado' || orden.estado === 'cancelado' || !puedeCambiarEstado}
            >
              <Icono nombre="orden" tamano={16} /> Registrar recepción de equipo
            </button>
            <button
              type="button"
              className="btn btn--primario btn--sm"
              onClick={() => setAbiertaDiagnostico(true)}
              disabled={guardando || orden.estado === 'entregado' || orden.estado === 'cancelado' || !puedeCambiarEstado}
            >
              <Icono nombre="diagnostico" tamano={16} /> Registrar diagnóstico
            </button>
            {orden.estado === 'completado' && orden.estado !== 'entregado' && puedeCambiarEstado ? (
              <>
                {!orden.id_factura && (
                  <div className="alerta alerta--aviso" role="status">
                    <span>
                      Este equipo todavía no puede entregarse: la orden está
                      pendiente de facturación. El vendedor debe generar la
                      factura antes de que el técnico pueda entregar.
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn--primario btn--sm"
                  onClick={() => confirmarEntrega()}
                  disabled={
                    guardando ||
                    orden.estado === 'entregado' ||
                    !puedeCambiarEstado ||
                    !orden.id_factura
                  }
                >
                  <Icono nombre="entrega" tamano={16} /> Entregar equipo
                </button>
              </>
            ) : null}
            {orden.estado === 'completado' || orden.estado === 'entregado' ? (
              <button
                type="button"
                className="btn btn--primario btn--sm"
                onClick={() => {
                  const v = window.prompt('Costo de mano de obra (C$):', String(orden.costo_cs || 0))
                  if (v !== null) guardarCostoManoObra(v)
                }}
                disabled={guardando || !puedeCambiarEstado}
              >
                <Icono nombre="repuesto" tamano={16} /> Definir costo mano de obra
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primario btn--sm chip-estado--bloqueado"
                disabled
              >
                Definir costo mano de obra
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="orden-bloques">
        <div className="orden-bloque orden-bloque--ancho">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h2 className="orden-subtitulo">Cambiar estado</h2>
            <span className="texto-ayuda">
              Estado actual: {ESTADOS[orden.estado] || orden.estado}
              {!puedeCambiarEstado && ' (solo el técnico asignado o el administrador pueden cambiarlo)'}
            </span>
          </div>
          <div className="estado-botones">
            {Object.entries(ESTADOS).map(([clave, etiqueta]) => {
              const yaEs = orden.estado === clave
              const noPermitido =
                orden.estado === 'entregado' ||
                orden.estado === 'cancelado' ||
                !puedeCambiarEstado ||
                (adminSoloCancelar && clave !== 'cancelado') ||
                (clave === 'entregado' && orden.estado !== 'completado') ||
                // No se puede entregar una orden sin factura asociada
                (clave === 'entregado' && !orden.id_factura)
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
              disabled={
                guardandoRepuesto ||
                orden.estado === 'entregado' ||
                orden.estado === 'cancelado' ||
                !puedeCambiarEstado
              }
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
                  <th scope="col" className="num">Cant.</th>
                  <th scope="col" className="num">Costo unit. (C$)</th>
                  <th scope="col" className="num">Subtotal (C$)</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {repuestos.map((d) => {
                  const cantidad = Number(d.cantidad || 1)
                  const unitario = Number(d.costo_repuesto_cs || 0)
                  const subtotal = unitario * cantidad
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
                      <td data-label="Cant." className="num">{cantidad}</td>
                      <td data-label="Costo unit." className="num">
                        {unitario.toLocaleString('es-NI', { minimumFractionDigits: 2 })}
                      </td>
                      <td data-label="Subtotal" className="num">
                        {subtotal.toLocaleString('es-NI', { minimumFractionDigits: 2 })}
                      </td>
                      <td data-label="Acción">
                        {puedeCambiarEstado && orden.estado !== 'entregado' && orden.estado !== 'cancelado' ? (
                          <button
                            type="button"
                            className="btn btn-link btn--sm"
                            onClick={() => eliminarRepuesto(d.id_det_reparacion, d.id_repuesto, cantidad)}
                            disabled={guardandoRepuesto}
                          >
                            Quitar
                          </button>
                        ) : (
                          <span className="texto-ayuda">—</span>
                        )}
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

      {/* Modal recepcion de equipo */}
      <div
        className={
          'tecnico-modal-fondo ' + (abiertaEquipo ? 'tecnico-modal-fondo--abierto' : '')
        }
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setAbiertaEquipo(false)
        }}
      >
        <div className="modal modal--md" role="dialog" aria-modal="true" aria-labelledby="titulo-recepcion-equipo">
          <header className="modal__cabecera">
            <h2 id="titulo-recepcion-equipo">Recepción de equipo</h2>
            <button type="button" className="btn-icono" onClick={() => setAbiertaEquipo(false)} aria-label="Cerrar">
              ×
            </button>
          </header>
          <div className="modal__cuerpo formulario">
            <EquipoRecepcionForm
              idReparacion={idReparacion}
              datosActual={orden}
              onGuardado={() => {
                setAbiertaEquipo(false)
                recargar()
              }}
            />
          </div>
        </div>
      </div>

      {/* Modal diagnostico */}
      <div
        className={
          'tecnico-modal-fondo ' + (abiertaDiagnostico ? 'tecnico-modal-fondo--abierto' : '')
        }
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setAbiertaDiagnostico(false)
        }}
      >
        <div className="modal modal--md" role="dialog" aria-modal="true" aria-labelledby="titulo-diagnostico">
          <header className="modal__cabecera">
            <h2 id="titulo-diagnostico">Diagnóstico</h2>
            <button type="button" className="btn-icono" onClick={() => setAbiertaDiagnostico(false)} aria-label="Cerrar">
              ×
            </button>
          </header>
          <div className="modal__cuerpo formulario">
            <DiagnosticoForm
              idReparacion={idReparacion}
              diagnosticoActual={diagnostico}
              onGuardado={() => {
                setAbiertaDiagnostico(false)
                recargar()
              }}
            />
          </div>
        </div>
      </div>

    </section>
  )
}



