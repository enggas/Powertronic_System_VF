import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { listarOrdenes, crearOrden, ESTADOS, ESTADO_COLOR } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

const FILTROS_ESTADO = [
  { clave: '', etiqueta: 'Todos los estados' },
  { clave: 'pendiente', etiqueta: 'Pendientes' },
  { clave: 'diagnostico', etiqueta: 'Diagnóstico' },
  { clave: 'en_proceso', etiqueta: 'En proceso' },
  { clave: 'completado', etiqueta: 'Completadas' },
  { clave: 'entregado', etiqueta: 'Entregadas' },
  { clave: 'cancelado', etiqueta: 'Canceladas' },
]

export default function TecnicoOrdenesPage() {
  const { perfil, cargando } = useSesion()
  const toast = useToast()
  const [ordenes, setOrdenes] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [abiertaNueva, setAbiertaNueva] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(() => {
    listarOrdenes({ estado: filtroEstado || undefined, busqueda: busqueda || undefined })
      .then((lista) => {
        setOrdenes(lista)
        setError('')
      })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar las órdenes.')))
  }, [filtroEstado, busqueda])

  useEffect(() => {
    if (!perfil) return
    cargar()
  }, [perfil, version, cargar])

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  const cambiarFiltro = (clave) => {
    setFiltroEstado(clave)
    recargar()
  }

  const buscar = (e) => {
    setBusqueda(e.target.value)
    recargar()
  }

  const limpiarBusqueda = () => {
    setBusqueda('')
    recargar()
  }

  const abrirNueva = () => {
    setError('')
    setAbiertaNueva(true)
  }

  const cerrarNueva = () => {
    setAbiertaNueva(false)
  }

  const guardarNueva = async () => {
    setGuardando(true)
    try {
      await crearOrden()
      toast.exito('Orden de reparación creada correctamente.')
      cerrarNueva()
      recargar()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la orden.'))
    } finally {
      setGuardando(false)
    }
  }

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando órdenes…
      </div>
    )
  }

  const termino = String(busqueda).toLowerCase()
  const visibles = ordenes.filter(
    (o) =>
      !termino ||
      String(o.id_reparacion || '').toLowerCase().includes(termino)
  )

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Órdenes de reparación</h1>
          <p>Gestione el diagnóstico, reparación y entrega de equipos.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn--primario" onClick={abrirNueva}>
            <Icono nombre="orden" /> Nueva orden
          </button>
        </div>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="tecnico-filtros">
        <div className="campo-busqueda">
          <label className="etiqueta-campo">Buscar por N° de orden</label>
          <input
            type="text"
            className="input"
            placeholder="Escriba el número de orden…"
            value={busqueda}
            onChange={buscar}
          />
          {busqueda && (
            <button type="button" className="btn btn--texto btn--sm" onClick={limpiarBusqueda}>
              Limpiar
            </button>
          )}
        </div>

        <div className="filtro-estados">
          <span className="etiqueta-filtro">Estado:</span>
          {FILTROS_ESTADO.map((f) => (
            <button
              key={f.clave}
              type="button"
              className={`chip-filtro ${filtroEstado === f.clave ? 'chip-filtro--activo' : ''}`}
              onClick={() => cambiarFiltro(f.clave)}
            >
              {f.etiqueta}
            </button>
          ))}
        </div>
      </div>

      {!visibles.length && !error && (
        <div className="estado-vacio">
          <p>No se encontraron órdenes de reparación.</p>
        </div>
      )}

      {visibles.length > 0 && (
        <div className="tabla__contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">Fecha orden</th>
                <th scope="col" className="num">Costo (C$)</th>
                <th scope="col">Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((o) => (
                <tr key={o.id_reparacion}>
                  <td data-label="Orden" className="td-principal">
                    <strong>ORD-{o.id_reparacion}</strong>
                  </td>
                  <td data-label="Estado">
                    <span className={'badge badge--' + (ESTADO_COLOR[o.estado] || 'gris-500')}>
                      {ESTADOS[o.estado] || o.estado}
                    </span>
                  </td>
                  <td data-label="Fecha orden" className="num">
                    {o.fecha_orden
                      ? new Date(o.fecha_orden).toLocaleDateString('es-NI', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—'}
                  </td>
                  <td data-label="Costo" className="num">
                    {Number(o.costo_cs || 0).toLocaleString('es-NI', {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td data-label="Acción">
                    <Link
                      to={`/tecnico/ordenes/${o.id_reparacion}`}
                      className="btn btn-link btn--sm"
                    >
                      Ver detalle
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal nueva orden */}
      <div
        className={
          'tecnico-modal-fondo ' + (abiertaNueva ? 'tecnico-modal-fondo--abierto' : '')
        }
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) cerrarNueva()
        }}
      >
        <div className="modal modal--md" role="dialog" aria-modal="true" aria-labelledby="titulo-nueva-orden">
          <header className="modal__cabecera">
            <h2 id="titulo-nueva-orden">Nueva orden de reparación</h2>
            <button type="button" className="btn-icono" onClick={cerrarNueva} aria-label="Cerrar">
              ×
            </button>
          </header>
          <div className="modal__cuerpo formulario">
            <p>Se creará una orden de reparación vacía. El diagnóstico, estado y repuestos se registran desde el detalle de la orden.</p>
            <div className="acciones-modal" style={{ marginTop: '1rem' }}>
              <button type="button" className="btn btn--secundario" onClick={cerrarNueva} disabled={guardando}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primario"
                disabled={guardando}
                onClick={guardarNueva}
              >
                {guardando ? 'Creando…' : 'Crear orden'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
