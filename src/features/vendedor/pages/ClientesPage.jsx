import { useCallback, useEffect, useState } from 'react'
import Modal from '../../admin/components/Modal'
import { mensajeError } from '../../productos/utils/errores'
import { normalizar } from '../../productos/utils/formato'
import ClienteForm from '../components/ClienteForm'
import { listarClientes } from '../services/clientesService'
import '../consultas.css'

export default function ClientesPage() {
  const [clientes, setClientes] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [texto, setTexto] = useState('')
  const [editando, setEditando] = useState(null) // { cliente } | null

  useEffect(() => {
    let activo = true
    listarClientes()
      .then((d) => activo && setClientes(d))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudieron cargar los clientes.')))
    return () => {
      activo = false
    }
  }, [version])

  const recargar = () => {
    setError('')
    setVersion((v) => v + 1)
  }
  const cerrar = useCallback(() => setEditando(null), [])

  const busqueda = normalizar(texto)
  const visibles = (clientes ?? []).filter((c) =>
    normalizar([c.nombres, c.apellidos, c.empresa, c.telefono].join(' ')).includes(busqueda),
  )

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Clientes</h1>
          <p>Busque, registre y actualice los datos de sus clientes.</p>
        </div>
        <button type="button" className="btn btn--primario" onClick={() => setEditando({ cliente: null })}>
          + Nuevo cliente
        </button>
      </div>

      <div className="consulta-filtros">
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre, empresa o teléfono…"
          aria-label="Buscar clientes"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      )}

      {!clientes && !error && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando clientes…
        </div>
      )}

      {clientes && visibles.length === 0 && (
        <div className="tarjeta estado-vacio">
          <p>{clientes.length === 0 ? 'Aún no hay clientes registrados.' : 'Ningún cliente coincide con la búsqueda.'}</p>
        </div>
      )}

      {visibles.length > 0 && (
        <div className="tabla-contenedor">
          <table className="tabla">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Empresa</th>
                <th>Teléfono</th>
                <th>Dirección</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c.cliente_id}>
                  <td className="td-principal">
                    <strong>
                      {c.nombres} {c.apellidos}
                    </strong>
                  </td>
                  <td data-label="Empresa">{c.empresa || '—'}</td>
                  <td data-label="Teléfono">{c.telefono || '—'}</td>
                  <td data-label="Dirección">{c.direccion || '—'}</td>
                  <td className="td-acciones">
                    <button type="button" className="btn btn--texto btn--sm" onClick={() => setEditando({ cliente: c })}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        abierto={Boolean(editando)}
        titulo={editando?.cliente ? 'Editar cliente' : 'Nuevo cliente'}
        onCerrar={cerrar}
        cerrarFuera={false}
      >
        {editando && (
          <ClienteForm
            cliente={editando.cliente}
            existentes={clientes ?? []}
            onCancelar={cerrar}
            onGuardado={() => {
              cerrar()
              recargar()
            }}
          />
        )}
      </Modal>
    </section>
  )
}