import { useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import {
  listarFacturas,
  calcularSaldoFactura,
} from '../services/ventasService'
import { crearAbono } from '../services/abonosService'
import '../vendedor.css'

export default function FacturasPage() {
  const toast = useToast()
  const [facturas, setFacturas] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null) // { id, total, saldo }
  const [abonoMonto, setAbonoMonto] = useState('')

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
    try {
      const saldo = await calcularSaldoFactura(idFactura)
      setFacturaSeleccionada({ id: idFactura, ...saldo })
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo obtener el saldo de la factura.'))
    } finally {
      setCargando(false)
    }
  }

  const cerrarAbono = () => {
    setFacturaSeleccionada(null)
    setAbonoMonto('')
  }

  const registrarAbono = async () => {
    if (!facturaSeleccionada) return
    const monto = Number(abonoMonto)
    if (!monto || monto <= 0) {
      setError('Ingrese un monto válido.')
      return
    }
    if (monto > facturaSeleccionada.saldo) {
      setError('El abono no puede ser mayor al saldo pendiente.')
      return
    }

    setCargando(true)
    try {
      await crearAbono(facturaSeleccionada.id, monto)
      toast.exito('Abono registrado correctamente.')
      recargar()
      cerrarAbono()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo registrar el abono.'))
    } finally {
      setCargando(false)
    }
  }

  const estadoFactura = (f) => {
    if (f.cancelada || f.anulada) return { texto: 'Anulada', clase: 'estado--anulada' }
    return { texto: 'Activa', clase: 'estado--activa' }
  }

  if (cargando && facturas.length === 0) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando facturas…
      </div>
    )
  }

  return (
    <section className="facturas-page">
      <div className="pagina-cabecera">
        <div>
          <h1>Facturas</h1>
          <p>Consulta y registra abonos a las facturas emitidas.</p>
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
                  <th scope="col">Fecha</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {facturas.map((f) => {
                  const estado = estadoFactura(f)
                  const total = Number(f.total_cs) || 0
                  const abonos = f.pagos_factura?.reduce((sum, p) => sum + Number(p.abono_total || 0), 0) ?? 0
                  const saldo = total - abonos
                  return (
                    <tr key={f.id_factura}>
                      <td>
                        <strong>{f.num_factura}</strong>
                      </td>
                      <td>
                        {f.cliente?.nombres} {f.cliente?.apellidos ?? ''}
                        {f.cliente?.empresa && ` - ${f.cliente.empresa}`}
                      </td>
                      <td className="num">{formatoMoneda(total)}</td>
                      <td className="num">{formatoMoneda(saldo)}</td>
                      <td>
                        <span className={`badge ${estado.clase}`}>{estado.texto}</span>
                      </td>
                      <td>{new Date(f.fecha_creacion).toLocaleDateString('es-NI')}</td>
                      <td>
                        {saldo > 0 && !f.cancelada && !f.anulada ? (
                          <button
                            type="button"
                            className="btn btn--primario btn--sm"
                            onClick={() => abrirAbono(f.id_factura)}
                          >
                            Registrar abono
                          </button>
                        ) : (
                          <span className="texto-gris">Sin saldo</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de abono */}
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
                <p><strong>Factura:</strong> {facturaSeleccionada.id}</p>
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
    </section>
  )
}
