import { useEffect, useState } from 'react'
import Modal from '../../admin/components/Modal'
import { formatoMoneda, formatoFecha, normalizar } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import {
  listarReparacionesDisponibles,
  asignarReparacionesAFactura,
} from '../services/reparacionesFacturaService'
import { ESTADOS_REPARACION } from '../utils/reparacionesFactura'
import '../facturaReparaciones.css'

/* --------------------------------------------------------------------------
   Modal compartido (Admin y Vendedor) para incorporar una o varias órdenes
   de reparación disponibles a una factura existente.
   Se monta con key cuando se abre, por lo que su estado inicia limpio.
   -------------------------------------------------------------------------- */

export default function SelectorReparacionesFactura({
  abierto,
  idFactura,
  numFactura,
  onCerrar,
  onAsignadas,
}) {
  const toast = useToast()
  const [ordenes, setOrdenes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [seleccionadas, setSeleccionadas] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    listarReparacionesDisponibles()
      .then((datos) => {
        if (activo) setOrdenes(datos)
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err, 'No se pudieron cargar las órdenes disponibles.'))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [])

  const texto = normalizar(busqueda)
  const filtradas = texto
    ? ordenes.filter((o) => {
        const cliente = [o.cliente?.nombres, o.cliente?.apellidos, o.cliente?.empresa]
          .filter(Boolean)
          .join(' ')
        return normalizar(
          `ORD-${o.id_reparacion} ${cliente} ${o.datos_equipo || ''} ${o.problema_reportado || ''}`,
        ).includes(texto)
      })
    : ordenes

  const seleccionTotales = ordenes.filter((o) => seleccionadas.includes(o.id_reparacion))
  const sumaSeleccion = seleccionTotales.reduce((s, o) => s + o.monto, 0)

  const alternar = (id) => {
    setSeleccionadas((actual) =>
      actual.includes(id) ? actual.filter((x) => x !== id) : [...actual, id],
    )
  }

  const confirmar = async () => {
    if (!idFactura || seleccionadas.length === 0) return
    setEnviando(true)
    setError('')
    try {
      const resultado = await asignarReparacionesAFactura(idFactura, seleccionadas)
      toast.exito(
        `${seleccionadas.length} reparación(es) agregada(s) a la factura ${numFactura || idFactura}.`,
      )
      onAsignadas?.(resultado)
      onCerrar?.()
    } catch (err) {
      const msg = mensajeError(err, 'No se pudieron asignar las reparaciones.')
      setError(msg)
      toast.error(msg)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      titulo={`Agregar reparaciones a la factura ${numFactura || idFactura || ''}`}
      onCerrar={onCerrar}
      ancho="lg"
      bloqueado={enviando}
    >
      {cargando ? (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando órdenes disponibles…
        </div>
      ) : (
        <>
          <p className="campo__ayuda" style={{ marginBottom: '0.75rem' }}>
            Solo se muestran órdenes sin factura con mano de obra definida por el técnico.
            El importe facturado se conserva al asignarlas.
          </p>

          <input
            type="search"
            className="input rep-selector__busqueda"
            placeholder="Buscar por orden, cliente, equipo o problema…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar reparaciones disponibles"
          />

          {error && (
            <div className="alerta alerta--error" role="alert" style={{ marginBottom: '0.75rem' }}>
              <span>{error}</span>
            </div>
          )}

          {filtradas.length === 0 ? (
            <div className="tarjeta estado-vacio">
              <p>No hay órdenes de reparación disponibles que coincidan con la búsqueda.</p>
            </div>
          ) : (
            <div className="rep-selector__lista">
              {filtradas.map((o) => {
                const seleccionada = seleccionadas.includes(o.id_reparacion)
                const cliente = [o.cliente?.nombres, o.cliente?.apellidos]
                  .filter(Boolean)
                  .join(' ')
                const tecnico = [o.tecnico?.nombre, o.tecnico?.apellidos]
                  .filter(Boolean)
                  .join(' ')
                return (
                  <label
                    key={o.id_reparacion}
                    className={
                      'rep-selector__opcion' +
                      (seleccionada ? ' rep-selector__opcion--seleccionada' : '')
                    }
                  >
                    <input
                      type="checkbox"
                      className="rep-selector__check"
                      checked={seleccionada}
                      onChange={() => alternar(o.id_reparacion)}
                      disabled={enviando}
                    />
                    <div className="rep-selector__contenido">
                      <div className="rep-selector__titulo">
                        <strong>ORD-{o.id_reparacion}</strong>
                        <span className="badge badge--azul">
                          {ESTADOS_REPARACION[o.estado] ?? o.estado}
                        </span>
                        {o.fecha_orden && <small>{formatoFecha(o.fecha_orden)}</small>}
                      </div>
                      <div className="rep-selector__meta">
                        <span>{cliente || 'Cliente general'}</span>
                        {o.datos_equipo && <span>Equipo: {o.datos_equipo}</span>}
                        {o.problema_reportado && <span>Problema: {o.problema_reportado}</span>}
                        {tecnico && <span>Técnico: {tecnico}</span>}
                        {o.total_repuestos > 0 && (
                          <span>Repuestos: {formatoMoneda(o.total_repuestos)}</span>
                        )}
                      </div>
                    </div>
                    <span className="rep-selector__costo">{formatoMoneda(o.monto)}</span>
                  </label>
                )
              })}
            </div>
          )}

          {seleccionadas.length > 0 && (
            <div className="rep-selector__resumen">
              {seleccionadas.length} orden(es) seleccionada(s) · Importe a incorporar:{' '}
              <strong>{formatoMoneda(sumaSeleccion)}</strong> (sin IVA)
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
              disabled={enviando || seleccionadas.length === 0}
            >
              {enviando ? 'Asignando…' : 'Agregar a la factura'}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}
