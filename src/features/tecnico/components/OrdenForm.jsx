import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { crearOrden } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function OrdenForm({ onCreada }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      const orden = await crearOrden()
      toast.exito('Orden de reparación creada correctamente.')
      if (onCreada) onCreada(orden)
      navigate(`/tecnico/ordenes/${orden.id_reparacion}`)
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la orden.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} className="formulario">
      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
        </div>
      )}
      <p className="texto-ayuda">
        Se creará una orden de reparación vacía. El número de orden se asignará al crearla.
        Complete los datos del equipo, diagnóstico y repuestos desde el detalle de la orden.
      </p>
      <div className="acciones-modal" style={{ marginTop: '1rem' }}>
        <Link to="/tecnico/ordenes" className="btn btn--secundario btn--sm" disabled={guardando}>
          Cancelar
        </Link>
        <button type="submit" className="btn btn--primario btn--sm" disabled={guardando}>
          {guardando ? 'Creando…' : 'Crear orden'}
        </button>
      </div>
    </form>
  )
}



