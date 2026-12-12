import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Modal from '../../admin/components/Modal'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda } from '../../productos/utils/formato'
import EquipoForm from '../components/EquipoForm'
import MonitorForm from '../components/MonitorForm'
import { agregarUnidades, cambiarEstado, listarUnidades } from '../services/unidadesService'
import '../../productos/productos.css'

const ESTADOS = { disponible: 'Disponible', vendida: 'Vendida', reparacion: 'En reparación', baja: 'Baja' }

export default function UnidadesPage() {
  const id = Number(useParams().id)
  const toast = useToast()
  const { rol, esAdmin } = useSesion()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [cantidad, setCantidad] = useState('1')
  const [ocupado, setOcupado] = useState(false)
  const [editando, setEditando] = useState(null)
  const cerrar = useCallback(() => setEditando(null), [])
  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  const puedeCambiar = ['Administrador', 'Vendedor', 'Tecnico'].includes(rol)

  useEffect(() => {
    let activo = true
    listarUnidades(id)
      .then((d) => activo && setDatos(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar las unidades.')))
    return () => {
      activo = false
    }
  }, [id, version])

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true)
    try {
      await accion()
      toast.exito(mensaje)
      setVersion((v) => v + 1)
    } catch (e) {
      toast.error(mensajeError(e))
    } finally {
      setOcupado(false)
    }
  }

  const guardado = () => {
    cerrar()
    recargar()
  }

  const agregar = (e) => {
    e.preventDefault()
    ejecutar(() => agregarUnidades(id, Number(cantidad)), 'Unidades agregadas.')
  }

  return (
    <section>
      <Link to="/productos" className="btn btn--secundario btn--sm">← Volver a productos</Link>

      {error && <p className="alerta alerta--error" role="alert">{error}</p>}
      {!datos && !error && <div className="cargando">Cargando unidades…</div>}

      {datos && (
        <>
          <div className="pagina-cabecera">
            <div>
              <h1>{datos.nombre}</h1>
              <p>
                {datos.unidades.filter((u) => u.estado === 'disponible').length} disponibles de{' '}
                {datos.unidades.length}
              </p>
            </div>
            {esAdmin && (
              <form className="fila-crear" onSubmit={agregar}>
                <input
                  type="number"
                  className="input"
                  min="1"
                  max="500"
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  aria-label="Cantidad de unidades a agregar"
                />
                <button type="submit" className="btn btn--primario" disabled={ocupado}>
                  Agregar unidades
                </button>
              </form>
            )}
          </div>

          {datos.unidades.length === 0 ? (
            <div className="tarjeta estado-vacio">
              <p>Este producto aún no tiene unidades.</p>
            </div>
          ) : (
            <div className="tabla-contenedor">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Unidad</th>
                    <th>Serial</th>
                    <th>{datos.tipo === 'equipo' ? 'Componentes' : 'Pulgadas'}</th>
                    <th className="num">Precio</th>
                    <th>Estado</th>
                    {esAdmin && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {datos.unidades.map((u, i) => (
                    <tr key={u.id}>
                      <td data-label="Unidad">#{i + 1}</td>
                      <td data-label="Serial">{u.codigo_serial || 'Sin serial'}</td>
                      <td data-label={datos.tipo === 'equipo' ? 'Componentes' : 'Pulgadas'}>
                        {datos.tipo === 'equipo' ? u.num_componentes : (u.pulgadas ?? '—')}
                      </td>
                      <td data-label="Precio" className="num">{formatoMoneda(u.precio_venta)}</td>
                      <td data-label="Estado">
                        <select
                          className="input"
                          value={u.estado}
                          disabled={!puedeCambiar || ocupado}
                          aria-label={`Estado de la unidad ${i + 1}`}
                          onChange={(e) =>
                            ejecutar(() => cambiarEstado(datos.tipo, u.id, e.target.value), 'Estado actualizado.')
                          }
                        >
                          {Object.entries(ESTADOS).map(([valor, texto]) => (
                            <option key={valor} value={valor}>{texto}</option>
                          ))}
                        </select>
                      </td>
                      {esAdmin && (
                        <td className="td-acciones">
                          <button
                            type="button"
                            className="btn btn--primario btn--sm"
                            onClick={() => setEditando({ ...u, numero: i + 1 })}
                          >
                            Editar
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Modal
        abierto={Boolean(editando)}
        titulo={`Editar ${datos?.tipo ?? 'unidad'} #${editando?.numero ?? ''}`}
        onCerrar={cerrar}
        ancho="lg"
        cerrarFuera={false}
      >
        {editando && datos.tipo === 'monitor' && (
          <MonitorForm key={editando.id} monitor={editando} onCancelar={cerrar} onGuardado={guardado} />
        )}
        {editando && datos.tipo === 'equipo' && (
          <EquipoForm
            key={editando.id}
            equipo={editando}
            onCancelar={cerrar}
            onGuardado={guardado}
            onCambio={recargar}
          />
        )}
      </Modal>
    </section>
  )
}