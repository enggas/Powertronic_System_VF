import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { listarFacturas, calcularSaldoFactura } from '../services/ventasService'
import { crearAbono, listarAbonosFactura } from '../services/abonosService'
import '../vendedor.css'

export default function AbonosPage() {
  const toast = useToast()
  const [facturas, setFacturas] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null)
  const [abonoMonto, setAbonoMonto] = useState('')
  const [abonosHistorial, setAbonosHistorial] = useState([])
  const [historialCargando, setHistorialCargando] = useState(false)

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

  const abrirAbono = async (idFactura) => {
    setCargando(true)
    setError('')
    try {
      const saldo = await calcularSaldoFactura(idFactura)
      if (!saldo.puedeAbonar) {
        setError('Esta factura no tiene saldo pendiente o está anulada.')
        setFacturaSeleccionada(null)
        return
      }
      setFacturaSeleccionada(saldo)
      setAbonoMonto('')
    } catch (err) {
      setError(mensajeError(err, 'No se pudo obtener el saldo de la factura.'))
    } finally {
      setCargando(false)
    }
  }

  const cerrarAbono = () => {
    setFacturaSeleccionada(null)
    setAbonoMonto('')
    setError('')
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
      cerrarAbono()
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
          <p>Registre abonos a facturas con saldo pendiente.</p>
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
                      {f.saldo > 0 && !f.cancelada && !f.anulada ? (
                        <button
                          type="button"
                          className="btn btn--primario btn--sm"
                          onClick={() => abrirAbono(f.id_factura)}
                        >
                          Abonar
                        </button>
                      ) : (
                        <span className="texto-gris">Sin saldo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de registro de abono */}
      {facturaSeleccionada && (
        <div className="modal-fondo" onClick={cerrarAbono}>
          <div
            className="modal modal--md"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="modal__cabecera">
              <h2>Registrar Abono</h2>
              <button type="button" className="btn-icono" onClick={cerrarAbono} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <div className="abono-datos">
                <p><strong>Factura:</strong> {facturaSeleccionada.num_factura}</p>
                <p><strong>Total:</strong> {formatoMoneda(facturaSeleccionada.total)}</p>
                <p><strong>Ya abonado:</strong> {formatoMoneda(facturaSeleccionada.total - facturaSeleccionada.saldo)}</p>
                <p><strong>Saldo pendiente:</strong> {formatoMoneda(facturaSeleccionada.saldo)}</p>
              </div>
              <div className="campo">
                <label className="campo__etiqueta">Monto del abono (C$)</label>
                <input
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
              <button type="button" className="btn btn--secundario" onClick={cerrarAbono}>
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

      {/* Historial de abonos de la factura seleccionada */}
      {facturaSeleccionada && facturaSeleccionada.puedeAbonar === false && (
        <div className="modal-fondo" onClick={cerrarAbono}>
          <div className="modal modal--md" onClick={(e) => e.stopPropagation()}>
            <header className="modal__cabecera">
              <h2>Historial de Abonos</h2>
              <button type="button" className="btn-icono" onClick={cerrarAbono} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="modal__cuerpo">
              <p><strong>Factura:</strong> {facturaSeleccionada.num_factura}</p>
              <p><strong>Estado:</strong> Sin saldo pendiente para abonar.</p>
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
                        <th scope="col" className="monto">Abono C$</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abonosHistorial.length > 0 ? (
                        abonosHistorial.map((a) => (
                          <tr key={a.id_pago}>
                            <td>{new Date(a.fecha_creacion).toLocaleDateString('es-NI')}</td>
                            <td className="monto num">{formatoMoneda(a.abono_total)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="2">No hay abonos registrados.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal__acciones">
              <button type="button" className="btn btn--primario" onClick={cerrarAbono}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
