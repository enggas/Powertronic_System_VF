import Campo from './Campo'
import { TIPOS_COMPONENTE } from '../utils/constantes'
import { claseInput } from '../utils/estilos'
import { formatoMoneda } from '../utils/formato'

function ComponenteItem({ componente: c, indice, catalogos, errores, onActualizar, onActualizarSpec, onQuitar }) {
  const def = TIPOS_COMPONENTE.find((t) => t.valor === c.tipo) ?? TIPOS_COMPONENTE[TIPOS_COMPONENTE.length - 1]
  const err = (campo) => errores[`${c.clave}.${campo}`]
  const id = (campo) => `comp-${c.clave}-${campo}`
  const cambiar = (campo) => (e) => onActualizar(c.clave, campo, e.target.value)

  return (
    <div className="componente">
      <div className="componente__cabecera">
        <span className="componente__titulo">
          #{indice + 1} · {def.etiqueta}
          {!c.id_componente && <span className="badge badge--azul componente__nuevo">Nuevo</span>}
        </span>
        <button
          type="button"
          className="btn btn--texto btn--texto-peligro btn--sm"
          onClick={() => onQuitar(c.clave)}
          aria-label={`Quitar componente ${indice + 1}`}
        >
          Quitar
        </button>
      </div>

      <div className="grid grid--3">
        <Campo id={id('tipo')} etiqueta="Tipo de componente">
          <select id={id('tipo')} className="input" value={c.tipo} onChange={cambiar('tipo')}>
            {TIPOS_COMPONENTE.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </Campo>

        <Campo
          id={id('nombre_componente')}
          etiqueta="Nombre"
          requerido
          error={err('nombre_componente')}
          className="span-2"
        >
          <input
            id={id('nombre_componente')}
            className={claseInput(err('nombre_componente'))}
            value={c.nombre_componente}
            onChange={cambiar('nombre_componente')}
            placeholder="Ej. Ryzen 5 7600"
            maxLength={150}
            aria-invalid={Boolean(err('nombre_componente'))}
          />
        </Campo>

        <Campo id={id('codigo_serial')} etiqueta="Código serial">
          <input
            id={id('codigo_serial')}
            className="input"
            value={c.codigo_serial}
            onChange={cambiar('codigo_serial')}
            maxLength={100}
          />
        </Campo>

        <Campo id={id('id_marca')} etiqueta="Marca">
          <select id={id('id_marca')} className="input" value={c.id_marca} onChange={cambiar('id_marca')}>
            <option value="">Sin especificar</option>
            {catalogos.marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
        </Campo>

        <Campo id={id('id_color')} etiqueta="Color">
          <select id={id('id_color')} className="input" value={c.id_color} onChange={cambiar('id_color')}>
            <option value="">Sin especificar</option>
            {catalogos.colores.map((col) => (
              <option key={col.id} value={col.id}>
                {col.nombre}
              </option>
            ))}
          </select>
        </Campo>

        <Campo id={id('precio_compra')} etiqueta="Precio de compra (C$)" error={err('precio_compra')}>
          <input
            id={id('precio_compra')}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className={claseInput(err('precio_compra'))}
            value={c.precio_compra}
            onChange={cambiar('precio_compra')}
            aria-invalid={Boolean(err('precio_compra'))}
          />
        </Campo>

        <Campo id={id('precio_venta')} etiqueta="Precio de venta (C$)" error={err('precio_venta')}>
          <input
            id={id('precio_venta')}
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className={claseInput(err('precio_venta'))}
            value={c.precio_venta}
            onChange={cambiar('precio_venta')}
            aria-invalid={Boolean(err('precio_venta'))}
          />
        </Campo>

        <Campo id={id('stock')} etiqueta="Cantidad en el equipo" error={err('stock')}>
          <input
            id={id('stock')}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            className={claseInput(err('stock'))}
            value={c.stock}
            onChange={cambiar('stock')}
            aria-invalid={Boolean(err('stock'))}
          />
        </Campo>
      </div>

      {def.campos.length > 0 && (
        <div className="componente__specs">
          <p className="subtitulo">Especificaciones</p>
          <div className="grid grid--2">
            {def.campos.map((f) => {
              const error = err(`spec.${f.campo}`)
              return (
                <Campo key={f.campo} id={id(`spec-${f.campo}`)} etiqueta={f.etiqueta} error={error}>
                  <input
                    id={id(`spec-${f.campo}`)}
                    type={f.tipo}
                    step={f.step}
                    min={f.tipo === 'number' ? '0' : undefined}
                    inputMode={f.tipo === 'number' ? 'decimal' : undefined}
                    className={claseInput(error)}
                    value={c.specs[f.campo] ?? ''}
                    onChange={(e) => onActualizarSpec(c.clave, f.campo, e.target.value)}
                    placeholder={f.placeholder}
                    aria-invalid={Boolean(error)}
                  />
                </Campo>
              )
            })}
          </div>
        </div>
      )}

      <Campo id={id('observaciones')} etiqueta="Observaciones" className="componente__obs">
        <input
          id={id('observaciones')}
          className="input"
          value={c.observaciones}
          onChange={cambiar('observaciones')}
          maxLength={200}
        />
      </Campo>
    </div>
  )
}

export default function ComponentesEditor({
  prearmado,
  catalogos,
  errores,
  deshabilitado,
  onCambiarPre,
  onAgregar,
  onActualizar,
  onActualizarSpec,
  onQuitar,
}) {
  const componentes = prearmado.componentes
  const total = (campo) =>
    componentes.reduce((suma, c) => suma + (Number(c[campo]) || 0) * (Number(c.stock) || 0), 0)

  return (
    <fieldset className="seccion" disabled={deshabilitado}>
      <legend>PC prearmada</legend>

      <div className="grid grid--2">
        <Campo id="pre-serial" etiqueta="Código serial del equipo">
          <input
            id="pre-serial"
            className="input"
            value={prearmado.codigo_serial}
            onChange={(e) => onCambiarPre('codigo_serial', e.target.value)}
            maxLength={100}
          />
        </Campo>
        <Campo id="pre-obs" etiqueta="Observaciones del equipo">
          <input
            id="pre-obs"
            className="input"
            value={prearmado.observaciones}
            onChange={(e) => onCambiarPre('observaciones', e.target.value)}
            maxLength={200}
          />
        </Campo>
      </div>

      <div className="componentes-cabecera">
        <strong>Componentes ({componentes.length})</strong>
        {componentes.length > 0 && (
          <span className="componentes-totales">
            Costo: {formatoMoneda(total('precio_compra'))} · Venta por piezas: {formatoMoneda(total('precio_venta'))}
          </span>
        )}
      </div>

      {errores.componentes && (
        <p className="alerta alerta--error" role="alert">
          {errores.componentes}
        </p>
      )}

      {componentes.map((c, i) => (
        <ComponenteItem
          key={c.clave}
          componente={c}
          indice={i}
          catalogos={catalogos}
          errores={errores}
          onActualizar={onActualizar}
          onActualizarSpec={onActualizarSpec}
          onQuitar={onQuitar}
        />
      ))}

      <button type="button" className="btn btn--secundario btn--bloque" onClick={onAgregar}>
        + Agregar componente
      </button>
    </fieldset>
  )
}