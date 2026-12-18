import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import {
  listarOrdenes,
  ESTADOS,
  ESTADO_COLOR,
} from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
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
  const [ordenes, setOrdenes] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [filtroCliente, setFiltroCliente] = useState('')
  const [filtroFecha, setFiltroFecha] = useState('')
  const [filtroPrecioMin, setFiltroPrecioMin] = useState('')
  const [filtroPrecioMax, setFiltroPrecioMax] = useState('')
  const [error, setError] = useState('')

  const idTecnico = perfil?.id_perfil ?? null

  const cargar = useCallback(() => {
    listarOrdenes({ idTecnico })
      .then((lista) => {
        setOrdenes(lista)
        setError('')
      })
      .catch((e) => setError(mensajeError(e, 'No se pudieron cargar las órdenes.')))
  }, [idTecnico])

  useEffect(() => {
    if (!perfil) return
    cargar()
  }, [perfil, cargar])

  const recargar = cargar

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

  const termino = String(busqueda).toLowerCase()
  const clienteTermino = String(filtroCliente).toLowerCase()
  const precioMin = Number(filtroPrecioMin) || 0
  const precioMax = Number(filtroPrecioMax) || 0

  const visibles = ordenes.filter((o) => {
    if (filtroEstado && o.estado !== filtroEstado) return false
    if (termino && !String(o.id_reparacion || '').toLowerCase().includes(termino))
      return false
    if (clienteTermino) {
      const nombre = o.cliente
        ? `${o.cliente.nombres} ${o.cliente.apellidos || ''}`.toLowerCase()
        : ''
      if (!nombre.includes(clienteTermino)) return false
    }
    if (filtroFecha) {
      const fechaOrden = o.fecha_orden ? o.fecha_orden.slice(0, 10) : ''
      if (fechaOrden !== filtroFecha) return false
    }
    const costo = Number(o.costo_cs || 0)
    if (filtroPrecioMin && costo < precioMin) return false
    if (filtroPrecioMax && costo > precioMax) return false
    return true
  })

  if (cargando || !perfil) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando órdenes…
      </div>
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Mis órdenes de reparación</h1>
          <p>Órdenes asignadas a <strong>{perfil.nombre}</strong>.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link to="/tecnico/ordenes/nueva" className="btn btn--primario">
            <Icono nombre="orden" /> Nueva orden
          </Link>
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

        <div className="campo-busqueda" style={{ minWidth: '220px' }}>
          <label className="etiqueta-campo">Cliente</label>
          <input
            type="text"
            className="input"
            placeholder="Nombre del cliente…"
            value={filtroCliente}
            onChange={(e) => {
              setFiltroCliente(e.target.value)
              recargar()
            }}
          />
        </div>

        <div className="campo-busqueda" style={{ minWidth: '160px' }}>
          <label className="etiqueta-campo">Fecha de orden</label>
          <input
            type="date"
            className="input"
            value={filtroFecha}
            onChange={(e) => {
              setFiltroFecha(e.target.value)
              recargar()
            }}
          />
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

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', minWidth: '200px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label className="etiqueta-campo">Precio mín. (C$)</label>
            <input
              type="number"
              className="input"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={filtroPrecioMin}
              onChange={(e) => {
                setFiltroPrecioMin(e.target.value)
                recargar()
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <label className="etiqueta-campo">Precio máx. (C$)</label>
            <input
              type="number"
              className="input"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={filtroPrecioMax}
              onChange={(e) => {
                setFiltroPrecioMax(e.target.value)
                recargar()
              }}
            />
          </div>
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
                <th scope="col">Cliente</th>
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
                  <td data-label="Costo (C$)" className="num">
                    {Number(o.costo_cs || 0).toLocaleString('es-NI', {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td data-label="Cliente">
                    {o.cliente
                      ? `${o.cliente.nombres} ${o.cliente.apellidos || ''}`
                      : '—'}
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
    </section>
  )
}



