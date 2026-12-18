import { useState } from 'react'
import { guardarDiagnostico } from '../services/ordenesReparacionService'
import { mensajeError } from '../../productos/utils/errores'
import { useToast } from '../../admin/hooks/useToast'
import '../tecnico.css'

export default function DiagnosticoForm({ idReparacion, diagnosticoActual, onGuardado }) {
  const toast = useToast()
  const [form, setForm] = useState({
    observaciones: diagnosticoActual?.observaciones ?? '',
    hallazgos: diagnosticoActual?.hallazgos ?? '',
    tiempoEstimado: String(diagnosticoActual?.tiempo_estimado ?? ''),
  })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  const cambiar = (campo, valor) =>
    setForm((prev) => ({ ...prev, [campo]: valor }))

  const guardar = async (e) => {
    e.preventDefault()
    setError('')
    setGuardando(true)
    try {
      if (!form.observaciones.trim()) {
        setError('Las observaciones son obligatorias.')
        setGuardando(false)
        return
      }
      if (!form.hallazgos.trim()) {
        setError('Los hallazgos son obligatorios.')
        setGuardando(false)
        return
      }

      await guardarDiagnostico(idReparacion, {
        observaciones: form.observaciones.trim(),
        hallazgos: form.hallazgos.trim(),
        tiempoEstimado: form.tiempoEstimado ? Number(form.tiempoEstimado) : null,
      })
      toast.exito('Diagnóstico guardado correctamente.')
      if (onGuardado) onGuardado()
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar el diagnóstico.'))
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

      <div className="campo-formulario">
        <label className="etiqueta-campo">Observaciones <span className="requerido">*</span></label>
        <textarea
          className="input input--area"
          placeholder="Observaciones del diagnóstico…"
          value={form.observaciones}
          onChange={(e) => cambiar('observaciones', e.target.value)}
          rows={3}
          required
        />
      </div>

      <div className="campo-formulario">
        <label className="etiqueta-campo">Hallazgos <span className="requerido">*</span></label>
        <textarea
          className="input input--area"
          placeholder="Hallazgos de la revisión…"
          value={form.hallazgos}
          onChange={(e) => cambiar('hallazgos', e.target.value)}
          rows={3}
          required
        />
      </div>

      <div className="campo-formulario">
        <label className="etiqueta-campo">Tiempo estimado (horas)</label>
        <input
          type="number"
          className="input"
          min="0"
          step="1"
          placeholder="Opcional"
          value={form.tiempoEstimado}
          onChange={(e) => cambiar('tiempoEstimado', e.target.value)}
        />
        <p className="texto-ayuda">Tiempo estimado para completar la reparación (opcional).</p>
      </div>

      <div className="acciones-modal" style={{ marginTop: '0' }}>
        <button type="button" className="btn btn--secundario btn--sm" onClick={() => window.location.reload()}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primario btn--sm" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar diagnóstico'}
        </button>
      </div>
    </form>
  )
}



