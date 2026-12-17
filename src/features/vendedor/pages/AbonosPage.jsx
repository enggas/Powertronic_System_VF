import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { listarFacturas } from '../services/ventasService'
import {
  crearAbono,
  listarAbonosFactura,
  actualizarAbono,
} from '../services/abonosService'
import '../vendedor.css'

export default function AbonosPage() {
  const toast = useToast()
  const [facturas, setFacturas] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cargando, setCargando] = useState(false)

  // Modal de registro de abono
  const [modal, setModal] = useState(null) // null | 'registro' | 'historial' | 'edicion'
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null)
  const [abonoMonto, setAbonoMonto] = useState('')

  // Historial de abonos
  const [abonosHistorial, setAbonosHistorial] = useState([])
  const [historialCargando, setHistorialCargando] = useState(false)

  // Edición de abono
  const [abonoEditando, setAbonoEditando] = useState(null)
  const [editandoMonto, setEditandoMonto] = useState('')

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  useEffect(() => {
    let activo = true
    listarFacturas()
      .then((d) => activo && setFacturas(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar las facturas.')))
    return () => {
      activo = false
    }
  }, [version])

  const cerrarTodo = () => {
    setModal(null)
    setFacturaSeleccionada(null)
    setAbonoMonto('')
    setAbonoEditando(null)
    setEditandoMonto('')
    setError('')
  }

  const abrirRegistro = (idFactura, total, saldo) => {
    setError('')
    setFacturaSeleccionada({ id_factura: idFactura, num_factura: '', total, saldo })
    setAbonoMonto('')
    setModal('registro')
  }

  const registrarAbono = async () => {
    if (!facturaSeleccionada) return
    const monto = Number(abonoMonto)
    if (!monto || monto <= 0) {
      setError('Ingrese un monto válido.')
      return
    }

    setCargando(true)
    setError('')
    try {
      await crearAbono(facturaSeleccionada.id_factura, monto)
      toast.exito('Abono registrado correctamente.')
      recargar()
      cerrarTodo()
      if (facturaSeleccionada.id_factura) {
        cargarHistorial(facturaSeleccionada.id_factura)
      }
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar el abono.'))
    } finally {
      setCargando(false)
    }
  }

  const cargarHistorial = async (idFactura) => {
    setHistorialCargando(true)
    try {
      const abonos = await listarAbonosFactura(idFactura)
      setAbonosHistorial(abonos ?? [])
    } catch (err) {
      setError(mensajeError(err, 'No se pudo cargar el historial de abonos.'))
    } finally {
      setHistorialCargando(false)
    }
  }

  const abrirHistorial = (idFactura, numFactura) => {
    setFacturaSeleccionada({ id_factura: idFactura, num_factura: numFactura, total: 0, saldo: 0 })
    setModal('historial')
    cargarHistorial(idFactura)
  }

  const abrirEdicion = (abono) => {
    setAbonoEditando(abono)
    setEditandoMonto(String(abono.abono_total))
    setModal('edicion')
  }

  const guardarEdicion = async () => {
    if (!abonoEditando) return
    const monto = Number(editandoMonto)
    if (!monto || monto <= 0) {
      setError('Ingrese un monto válido.')
      return
    }

    setCargando(true)
    setError('')
    try {
      await actualizarAbono(abonoEditando.id_pago, monto)
      toast.exito('Abono actualizado correctamente.')
      cerrarTodo()
      recargar()
      if (abonoEditando.id_factura) {
        cargarHistorial(abonoEditando.id_factura)
      }
    } catch (err) {
      setError(mensajeError(err, 'No se pudo actualizar el abono.'))
    } finally {
      setCargando(false)
    }
  }

  const estadoFactura = (f) => {
    if (f.cancelada || f.anulada) return { texto: 'Anulada', clase: 'estado--anulada' }
    return { texto: 'Activa', clase: 'estado--activa' }
  }

  const facturasConSaldo = facturas.map((f) => {
    const estado = estadoFactura(f)
    const total = Number(f.total_cs) || 0
    const abonos = f.pagos_factura?.reduce((sum, p) => sum + Number(p.abono_total || 0), 0) ?? 0
    const saldo = total - abonos
    return { ...f, estado, total, abonos, saldo }
  })

  if (cargando && facturas.length === 0) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando facturas…
      </div>
    )
  }

  return (
    <section className="abonos-page">
      <div className="pagina-cabecera">
        <div>
          <h1>Abonos a Facturas</h1>
          <p>Registre y edite abonos a facturas con saldo pendiente.</p>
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

      {!facturas.length && !error && (
        <div className="tarjeta estado-vacio">
          <h3>No hay facturas registradas</h3>
          <p>Aún no se han generado facturas en el sistema.</p>
        </div>
      )}

      {facturas.length > 0 && (
        <>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">N° Factura</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" className="num">Total C$</th>
                  <th scope="col" className="num">Saldo C$</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {facturasConSaldo.map((f) => (
                  <tr key={f.id_factura}>
                    <td>
                      <strong>{f.num_factura}</strong>
                    </td>
                    <td>
                      {f.cliente?.nombres} {f.cliente?.apellidos ?? ''}
                      {f.cliente?.empresa && ` - ${f.cliente.empresa}`}
                    </td>
                    <td className="num">{formatoMoneda(f.total)}</td>
                    <td className="num">{formatoMoneda(f.saldo)}</td>
                    <td>
                      <span className={`badge ${f.estado.clase}`}>{f.estado.texto}</span>
                    </td>
                    <td>
                      <div className="acciones-fila">
                        {f.saldo > 0 && !f.cancelada && !f.anulada ? (
                          <button
                            type="button"
                            className="btn btn--primario btn--sm"
                            onClick={() => abrirRegistro(f.id_factura, f.total, f.saldo)}
                          >
                            Agregar Abono
                          </button>
                        ) : (
                          <span className="texto-gris">Sin saldo pendiente</span>
                        )}
                        <button
                          type="button"
                          className="btn btn--texto btn--sm"
                          onClick={() => abrirHistorial(f.id_factura, f.num_factura)}
                        >
                          Historial
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de registro de abono */}
      {modal === 'registro' && facturaSeleccionada && (
        <div className="modal-fondo" onClick={cerrarTodo}>
          <div
            className="modal modal--md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal__cabecera">
              <h2>Registrar Abono</h2>
              <button type="button" className="btn-icono" onClick={cerrarTodo} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <div className="abono-datos">
                <p><strong>Factura:</strong> {facturaSeleccionada.num_factura}</p>
                <p><strong>Total:</strong> {formatoMoneda(facturaSeleccionada.total)}</p>
                <p>
                  <strong>Ya abonado:</strong>{' '}
                  {formatoMoneda(facturaSeleccionada.total - facturaSeleccionada.saldo)}
                </p>
                <p><strong>Saldo pendiente:</strong> {formatoMoneda(facturaSeleccionada.saldo)}</p>
              </div>
              <div className="campo">
                <label htmlFor="abono-monto-input" className="campo__etiqueta">
                  Monto del abono (C$)
                </label>
                <input
                  id="abono-monto-input"
                  name="abono-monto"
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={abonoMonto}
                  onChange={(e) => {
                    setAbonoMonto(e.target.value)
                    setError('')
                  }}
                  placeholder="0.00"
                />
                <small className="campo__ayuda">
                  Máximo: {formatoMoneda(facturaSeleccionada.saldo)}
                </small>
              </div>
              {error && (
                <div className="alerta alerta--error" role="alert">
                  <span>{error}</span>
                </div>
              )}
            </div>
            <div className="modal__acciones">
              <button type="button" className="btn btn--secundario" onClick={cerrarTodo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                onClick={registrarAbono}
                disabled={cargando}
              >
                {cargando ? 'Procesando...' : 'Registrar Abono'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de historial y edición de abonos */}
      {modal === 'historial' && facturaSeleccionada && (
        <div className="modal-fondo" onClick={cerrarTodo}>
          <div
            className="modal modal--md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal__cabecera">
              <h2>Historial de Abonos</h2>
              <button type="button" className="btn-icono" onClick={cerrarTodo} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <p><strong>Factura:</strong> {facturaSeleccionada.num_factura}</p>
              {historialCargando ? (
                <div className="cargando">
                  <span className="spinner" aria-hidden="true" />
                  Cargando historial…
                </div>
              ) : (
                <div className="tabla-contenedor">
                  <table className="tabla">
                    <thead>
                      <tr>
                        <th scope="col">Fecha</th>
                        <th scope="col" className="num">Abono C$</th>
                        <th scope="col">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abonosHistorial.length > 0 ? (
                        abonosHistorial.map((a) => (
                          <tr key={a.id_pago}>
                            <td>{new Date(a.fecha_creacion).toLocaleDateString('es-NI')}</td>
                            <td className="num">{formatoMoneda(a.abono_total)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn--texto btn--sm"
                                onClick={() => abrirEdicion(a)}
                              >
                                Editar
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="3">No hay abonos registrados.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal__acciones">
              <button type="button" className="btn btn--primario" onClick={cerrarTodo}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de edición de abono */}
      {modal === 'edicion' && abonoEditando && (
        <div className="modal-fondo" onClick={cerrarTodo}>
          <div
            className="modal modal--md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal__cabecera">
              <h2>Editar Abono</h2>
              <button type="button" className="btn-icono" onClick={cerrarTodo} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <p><strong>Factura:</strong> {abonoEditando.id_factura}</p>
              <p><strong>Monto actual:</strong> {formatoMoneda(abonoEditando.abono_total)}</p>
              <div className="campo">
                <label htmlFor="editar-abono-monto-input" className="campo__etiqueta">
                  Nuevo monto (C$)
                </label>
                <input
                  id="editar-abono-monto-input"
                  name="editar-abono-monto"
                  type="number"
                  className="input"
                  min="0"
                  step="0.01"
                  value={editandoMonto}
                  onChange={(e) => {
                    setEditandoMonto(e.target.value)
                    setError('')
                  }}
                  placeholder="0.00"
                />
              </div>
              {error && (
                <div className="alerta alerta--error" role="alert">
                  <span>{error}</span>
                </div>
              )}
            </div>
            <div className="modal__acciones">
              <button type="button" className="btn btn--secundario" onClick={cerrarTodo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                onClick={guardarEdicion}
                disabled={cargando}
              >
                {cargando ? 'Procesando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
