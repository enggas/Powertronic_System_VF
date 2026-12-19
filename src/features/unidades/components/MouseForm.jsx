import { useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import Campo from '../../productos/components/Campo'
import { mensajeError } from '../../productos/utils/errores'
import { guardarMouse } from '../services/unidadesService'

export default function MouseForm({
  mouse,
  colores = [],
  sucursales = [],
  sucursalDefecto,
  colorDefecto,
  onCancelar,
  onGuardado,
  soloLectura = false,
}) {
  const toast = useToast()
  const [form, setForm] = useState({
    codigounico: mouse.codigounico ?? '',
    forma: mouse.forma ?? '',
    tipo: mouse.tipo ?? '',
    color: mouse.color ?? colorDefecto ?? '',
    sucursal: mouse.sucursal ?? sucursalDefecto ?? '',
    observacion: mouse.observacion ?? '',
  })
  const [guardando, setGuardando] = useState(false)

  const campo = (nombre, props) => ({
    id: `mouse-${nombre}`,
    className: 'input',
    value: form[nombre],
    onChange: (e) => setForm((f) => ({ ...f, [nombre]: e.target.value })),
    ...props,
  })

  const guardar = async (e) => {
    e.preventDefault()
    if (!form.color || !form.sucursal) {
      toast.error('Seleccione el color y la sucursal.')
      return
    }

    setGuardando(true)
    try {
      await guardarMouse(mouse.id, {
        codigounico: form.codigounico.trim() || null,
        forma: form.forma.trim() || null,
        tipo: form.tipo.trim() || null,
        color: Number(form.color),
        sucursal: Number(form.sucursal),
        observacion: form.observacion.trim() || null,
      })
      toast.exito('Mouse guardado.')
      onGuardado()
    } catch (err) {
      toast.error(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="form-producto" onSubmit={guardar}>
      <fieldset className="seccion" disabled={guardando || soloLectura}>
        <legend>Esta unidad</legend>
        <div className="grid grid--2">
          <Campo
            id="mouse-codigounico"
            etiqueta="Código único"
            ayuda="Serial o identificador individual. Déjelo vacío si el mouse no trae."
          >
            <input {...campo('codigounico', { maxLength: 100, autoFocus: true })} />
          </Campo>
          <Campo id="mouse-forma" etiqueta="Forma">
            <input {...campo('forma', { maxLength: 100, placeholder: 'Ej. ergonómico, estándar' })} />
          </Campo>
          <Campo id="mouse-tipo" etiqueta="Tipo">
            <input {...campo('tipo', { maxLength: 100, placeholder: 'Ej. alámbrico, inalámbrico' })} />
          </Campo>
          <Campo id="mouse-color" etiqueta="Color" requerido>
            <select {...campo('color', { required: true })}>
              <option value="">Seleccionar color…</option>
              {colores.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </Campo>
          <Campo id="mouse-sucursal" etiqueta="Sucursal" requerido>
            <select {...campo('sucursal', { required: true })}>
              <option value="">Seleccionar sucursal…</option>
              {sucursales.map((s) => (
                <option key={s.id} value={s.id}>{s.nombre}</option>
              ))}
            </select>
          </Campo>
          <Campo id="mouse-observacion" etiqueta="Observación" className="col-completa">
            <textarea {...campo('observacion', { rows: 2, maxLength: 500 })} />
          </Campo>
        </div>
      </fieldset>

      <div className="form-pie">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
          {soloLectura ? 'Cerrar' : 'Cancelar'}
        </button>
        {!soloLectura && (
          <button type="submit" className="btn btn--primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar mouse'}
          </button>
        )}
      </div>
    </form>
  )
}
