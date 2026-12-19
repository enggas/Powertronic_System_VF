import { useState } from 'react'
import Campo from '../../productos/components/Campo'
import { TIPOS_PIEZA, tipoDePieza } from '../utils/componentes'

export default function ComponenteForm({
  pieza,
  marcas,
  sucursales = [],
  enInventario = false,
  ocupado,
  onGuardar,
  onCancelar,
  soloLectura = false,
}) {
  const [tipo, setTipo] = useState(() => (pieza.id_componente ? tipoDePieza(pieza) : 'cpu'))
  const [f, setF] = useState({
    nombre_componente: pieza.nombre_componente ?? '',
    codigo_serial: pieza.codigo_serial ?? '',
    id_marca: pieza.id_marca ?? '',
    id_sucursal: pieza.id_sucursal ?? '',
    cantidad: pieza.stock ?? 1,
    precio_compra: pieza.precio_compra ?? '',
    precio_venta: pieza.precio_venta ?? '',
    observaciones: pieza.observaciones ?? '',
    es_mejora: pieza.es_mejora ?? false,
  })
  const [specs, setSpecs] = useState(() => pieza[TIPOS_PIEZA[tipo].tabla]?.[0] ?? {})

  const campo = (nombre, props) => ({
    id: `pza-${nombre}`,
    className: 'input',
    value: f[nombre],
    onChange: (e) => setF((a) => ({ ...a, [nombre]: e.target.value })),
    ...props,
  })
  const entrada = (nombre, etiqueta, props, requerido) => (
    <Campo id={`pza-${nombre}`} etiqueta={etiqueta} requerido={requerido}>
      <input {...campo(nombre, { ...props, required: requerido })} />
    </Campo>
  )

  const enviar = (e) => {
    e.preventDefault()
    // Los campos vacíos se envían como null u omitidos
    const limpio = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === '' ? null : v]))
    onGuardar({
      ...limpio(f),
      id_componente: pieza.id_componente ?? null,
      id_color: pieza.id_color ?? null,
      tipo,
      specs: limpio(Object.fromEntries(TIPOS_PIEZA[tipo].campos.map(([k]) => [k, specs[k] ?? '']))),
    })
  }

  return (
    <form className="tarjeta" onSubmit={enviar}>
      <fieldset className="form-lectura" disabled={soloLectura}>
        <div className="grid grid--2">
        <Campo id="pza-tipo" etiqueta="Tipo de pieza">
          <select
            id="pza-tipo"
            className="input"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value)
              setSpecs({})
            }}
          >
            {Object.entries(TIPOS_PIEZA).map(([valor, t]) => (
              <option key={valor} value={valor}>{t.etiqueta}</option>
            ))}
          </select>
        </Campo>
        {entrada('nombre_componente', 'Nombre o modelo', { maxLength: 150, pattern: '.*\\S.*' }, true)}
        <Campo id="pza-id_marca" etiqueta="Marca">
          <select {...campo('id_marca')}>
            <option value="">Sin marca</option>
            {marcas.map((m) => (
              <option key={m.id_marca} value={m.id_marca}>{m.nombre}</option>
            ))}
          </select>
        </Campo>
        {entrada('codigo_serial', 'Serial', { maxLength: 100 })}
        {TIPOS_PIEZA[tipo].campos.map(([nombre, etiqueta, type = 'text', step = 'any']) => (
          <Campo key={nombre} id={`esp-${nombre}`} etiqueta={etiqueta}>
            <input
              id={`esp-${nombre}`}
              className="input"
              type={type}
              min={type === 'number' ? 0 : undefined}
              step={type === 'number' ? step : undefined}
              value={specs[nombre] ?? ''}
              onChange={(e) => setSpecs((a) => ({ ...a, [nombre]: e.target.value }))}
            />
          </Campo>
        ))}
        {entrada(
          'cantidad',
          enInventario ? 'Existencias' : 'Cantidad en el equipo',
          { type: 'number', min: enInventario ? 0 : 1, step: 1, disabled: Boolean(pieza.id_origen) },
          true,
        )}
        {enInventario && (
          <Campo id="pza-id_sucursal" etiqueta="Sucursal">
            <select {...campo('id_sucursal')}>
              <option value="">Sin sucursal</option>
              {sucursales.map((x) => (
                <option key={x.id_sucursal} value={x.id_sucursal}>{x.nombre_sucursal}</option>
              ))}
            </select>
          </Campo>
        )}
        {entrada('precio_compra', 'Precio de compra (C$)', { type: 'number', min: 0, step: '0.01' })}
        {entrada('precio_venta', 'Precio de venta (C$)', { type: 'number', min: 0, step: '0.01' })}
        {entrada('observaciones', 'Observaciones', { maxLength: 200 })}
      </div>

      {!enInventario && !soloLectura && (
        <label className="interruptor">
          <input type="checkbox" checked={f.es_mejora} onChange={(e) => setF((a) => ({ ...a, es_mejora: e.target.checked }))} />
          <span>Es una mejora (suma al precio del equipo)</span>
        </label>
      )}
      </fieldset>

      <div className="form-pie">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={ocupado}>
          {soloLectura ? 'Cerrar' : 'Cancelar'}
        </button>
        {!soloLectura && (
          <button type="submit" className="btn btn--primario" disabled={ocupado}>
            {ocupado ? 'Guardando…' : 'Guardar pieza'}
          </button>
        )}
      </div>
    </form>
  )
}