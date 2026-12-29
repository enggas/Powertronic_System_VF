import { useEffect, useState } from 'react'
import Modal from '../../admin/components/Modal'
import { formatoMoneda, formatoFecha, normalizar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import {
  listarFacturasEditables,
  asignarReparacionesAFactura,
  reasignarReparacionAFactura,
} from '../services/reparacionesFacturaService'
import '../facturaReparaciones.css'

/* --------------------------------------------------------------------------
   Modal lanzado desde el módulo de reparaciones para vincular una orden a una
   factura existente (Vendedor/Admin) o reasignarla (solo Administrador).
   Se monta con key cuando se abre, por lo que su estado inicia limpio.
   -------------------------------------------------------------------------- */

export default function AsignarFacturaReparacionModal({
  abierto,
  orden,
  onCerrar,
  onAsignada,
}) {
  const toast = useToast()
  const { perfil, esAdmin } = useSesion()
  const idSucursal = perfil?.id_sucursal
  const [facturas, setFacturas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [destino, setDestino] = useState(null)
  const [error, setError] = useState('')

  const esReasignacion = orden?.id_factura != null
  const idFacturaActual = orden?.id_factura

  useEffect(() => {
    let activo = true
    listarFacturasEditables(esAdmin ? undefined : { idSucursal })
      .then((datos) => {
        if (activo) setFacturas(datos)
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err, 'No se pudieron cargar las facturas.'))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [esAdmin, idSucursal])

  const texto = normalizar(busqueda)
  const filtradas = facturas.filter((f) => {
    if (esReasignacion && f.id_factura === idFacturaActual) return false
    if (!texto) return true
    const cliente = [f.cliente?.nombres, f.cliente?.apellidos, f.cliente?.empresa]
      .filter(Boolean)
      .join(' ')
    return normalizar(`${f.num_factura || f.id_factura} ${cliente}`).includes(texto)
  })

  const confirmar = async () => {
    if (!orden || !destino) return
    setEnviando(true)
    setError('')
    try {
      if (esReasignacion) {
        await reasignarReparacionAFactura(orden.id_reparacion, destino.id_factura)
        toast.exito(`Orden ORD-${orden.id_reparacion} reasignada a la factura ${destino.num_factura || destino.id_factura}.`)
      } else {
        await asignarReparacionesAFactura(destino.id_factura, [orden.id_reparacion])
        toast.exito(`Orden ORD-${orden.id_reparacion} agregada a la factura ${destino.num_factura || destino.id_factura}.`)
      }
      onAsignada?.()
      onCerrar?.()
    } catch (err) {
      const msg = mensajeError(err, 'No se pudo completar la asignación.')
      setError(msg)
      toast.error(msg)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      titulo={
        esReasignacion
          ? `Reasignar orden ORD-${orden?.id_reparacion ?? ''}`
          : `Asignar orden ORD-${orden?.id_reparacion ?? ''} a una factura`
      }
      onCerrar={onCerrar}
      ancho="md"
      bloqueado={enviando}
    >
      {cargando ? (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando facturas disponibles…
        </div>
      ) : (
        <>
          <p className="campo__ayuda" style={{ marginBottom: '0.75rem' }}>
            {esReasignacion
              ? 'Solo el Administrador puede reasignar una orden ya facturada. Ambas facturas deben estar sin abonos.'
              : 'Seleccione una factura pendiente sin abonos. El importe facturado se calcula y congela automáticamente.'}
          </p>

          <input
            type="search"
            className="input rep-selector__busqueda"
            placeholder="Buscar por número de factura o cliente…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar facturas"
          />

          {error && (
            <div className="alerta alerta--error" role="alert" style={{ marginBottom: '0.75rem' }}>
              <span>{error}</span>
            </div>
          )}

          {filtradas.length === 0 ? (
            <div className="tarjeta estado-vacio">
              <p>No hay facturas editables disponibles (sin abonos, cancelación o anulación).</p>
            </div>
          ) : (
            <div className="rep-facturas__lista">
              {filtradas.map((f) => {
                const activa = destino?.id_factura === f.id_factura
                const cliente = [f.cliente?.nombres, f.cliente?.apellidos]
                  .filter(Boolean)
                  .join(' ')
                return (
                  <button
                    key={f.id_factura}
                    type="button"
                    className={
                      'rep-facturas__opcion' + (activa ? ' rep-facturas__opcion--activa' : '')
                    }
                    onClick={() => setDestino(f)}
                    disabled={enviando}
                  >
                    <span>
                      <strong>{f.num_factura || f.id_factura}</strong>
                      <span className="rep-facturas__detalle">
                        {' · '}
                        {cliente || 'Cliente general'}
                        {' · '}
                        {formatoFecha(f.fecha_creacion)}
                      </span>
                    </span>
                    <span className="rep-selector__costo">{formatoMoneda(f.total_cs)}</span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="acciones-modal">
            <button
              type="button"
              className="btn btn--secundario"
              onClick={onCerrar}
              disabled={enviando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primario"
              onClick={confirmar}
              disabled={enviando || !destino}
            >
              {enviando ? 'Procesando…' : esReasignacion ? 'Reasignar' : 'Asignar a factura'}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
