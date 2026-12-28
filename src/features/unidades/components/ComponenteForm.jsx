import { useMemo, useState } from 'react'
import Campo from '../../productos/components/Campo'
import MiniaturaImagen from '../../productos/components/MiniaturaImagen'
import { formatoDolar, obtenerPrecioEquivalenteDolar } from '../../productos/utils/formato'
import { TIPOS_PIEZA, tipoDePieza } from '../utils/componentes'

const vacio = (v) => v === '' || v === null || v === undefined

export default function ComponenteForm({
  pieza,
  marcas,
  sucursales = [],
  colores = [],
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
    id_color: pieza.id_color ?? '',
    id_sucursal: pieza.id_sucursal ?? '',
    cantidad: pieza.stock ?? 1,
    precio_compra: pieza.precio_compra ?? '',
    precio_venta: pieza.precio_venta ?? '',
    observaciones: pieza.observaciones ?? '',
    imagen: pieza.imagen ?? '',
    es_mejora: pieza.es_mejora ?? false,
  })
  const [specs, setSpecs] = useState(() => pieza[TIPOS_PIEZA[tipo].tabla]?.[0] ?? {})
  const [error, setError] = useState('')

  const def = TIPOS_PIEZA[tipo]

  // Equivalente en dólares calculado automáticamente (solo lectura).
  const precioDolar = useMemo(
    () => obtenerPrecioEquivalenteDolar(f.precio_venta),
    [f.precio_venta]
  )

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
    if (soloLectura) return

    if (!f.nombre_componente.trim()) {
      setError('El nombre del componente es obligatorio.')
      return
    }
    if (enInventario && !String(f.codigo_serial).trim()) {
      setError('El serial es obligatorio para registrar una pieza individual.')
      return
    }
    if (enInventario && !f.id_sucursal) {
      setError('Seleccione la sucursal del componente.')
      return
    }
    if (vacio(f.precio_venta) || Number(f.precio_venta) < 0) {
      setError('El precio de venta es obligatorio y debe ser mayor o igual a 0.')
      return
    }
    if (!vacio(f.precio_compra) && Number(f.precio_compra) < 0) {
      setError('El precio de compra no puede ser negativo.')
      return
    }
    if (!enInventario && (Number(f.cantidad) < 1 || !Number.isInteger(Number(f.cantidad)))) {
      setError('La cantidad debe ser un entero mayor o igual a 1.')
      return
    }

    const specsPayload = Object.fromEntries(
      def.campos.map(([nombre, , tipoCampo]) => {
        const valor = specs[nombre]
        if (vacio(valor)) return [nombre, null]
        return [nombre, tipoCampo === 'number' ? Number(valor) : String(valor).trim()]
      }),
    )

    onGuardar({
      id_componente: pieza.id_componente ?? null,
      nombre_componente: f.nombre_componente.trim(),
      codigo_serial: String(f.codigo_serial).trim() || null,
      id_marca: f.id_marca ? Number(f.id_marca) : null,
      id_color: f.id_color ? Number(f.id_color) : null,
      id_sucursal: f.id_sucursal ? Number(f.id_sucursal) : null,
      cantidad: enInventario ? Number(f.cantidad) : Number(f.cantidad) || 1,
      precio_compra: vacio(f.precio_compra) ? 0 : Number(f.precio_compra),
      precio_venta: Number(f.precio_venta),
      observaciones: f.observaciones.trim() || null,
      imagen: f.imagen.trim() || null,
      es_mejora: enInventario ? false : f.es_mejora === true,
      tipo,
      specs: specsPayload,
    })
  }

  return (
    <form className="tarjeta" onSubmit={enviar}>
      {f.imagen && (
        <div className="campo" style={{ marginBottom: '1rem' }}>
          <span className="campo__etiqueta">Imagen del componente</span>
          <MiniaturaImagen src={f.imagen} nombre={f.nombre_componente} tamano="lg" />
        </div>
      )}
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
                setError('')
              }}
            >
              {Object.entries(TIPOS_PIEZA).map(([valor, t]) => (
                <option key={valor} value={valor}>{t.etiqueta}</option>
              ))}
            </select>
          </Campo>

          {entrada('nombre_componente', 'Nombre o modelo', { maxLength: 150, pattern: '.*\\S.*' }, true)}
          {entrada(
            'codigo_serial',
            'Serial',
            { maxLength: 100, required: enInventario },
            enInventario,
          )}

          <Campo id="pza-id_marca" etiqueta="Marca">
            <select {...campo('id_marca')}>
              <option value="">Sin marca</option>
              {marcas.map((m) => (
                <option key={m.id_marca} value={m.id_marca}>{m.nombre}</option>
              ))}
            </select>
          </Campo>

          <Campo id="pza-id_color" etiqueta="Color">
            <select {...campo('id_color')}>
              <option value="">Sin color</option>
              {colores.map((c) => (
                <option key={c.id_color} value={c.id_color}>{c.nombre}</option>
              ))}
            </select>
          </Campo>

          {def.campos.map(([nombre, etiqueta, type = 'text', step = 'any']) => (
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

          {enInventario ? (
            <Campo
              id="pza-cantidad"
              etiqueta="Existencias"
              ayuda="Cada pieza individual se registra con stock 1."
            >
              <input
                id="pza-cantidad"
                className="input"
                type="number"
                value={f.cantidad}
                disabled
              />
            </Campo>
          ) : (
            entrada(
              'cantidad',
              'Cantidad en el equipo',
              { type: 'number', min: 1, step: 1, disabled: Boolean(pieza.id_origen) },
              true,
            )
          )}

          {enInventario && (
            <Campo id="pza-id_sucursal" etiqueta="Sucursal" requerido>
              <select {...campo('id_sucursal', { required: true })}>
                <option value="">Seleccione una sucursal</option>
                {sucursales.map((x) => (
                  <option key={x.id_sucursal} value={x.id_sucursal}>{x.nombre_sucursal}</option>
                ))}
              </select>
            </Campo>
          )}

          {entrada('precio_compra', 'Precio de compra (C$)', { type: 'number', min: 0, step: '0.01' })}
          <Campo id="pza-precio_venta" etiqueta="Precio de venta (C$)" requerido>
            <input {...campo('precio_venta', { type: 'number', min: 0, step: '0.01', required: true })} />
            {Number(f.precio_venta) > 0 && (
              <p className="campo__ayuda">
                Equivalente: <strong>{formatoDolar(precioDolar)}</strong> (tasa de cambio vigente)
              </p>
            )}
          </Campo>
          {entrada('observaciones', 'Observaciones', { maxLength: 200 })}
          {enInventario && (
            <Campo
              id="pza-imagen"
              etiqueta="Imagen (URL)"
              ayuda="Opcional. Dirección de la imagen del componente."
              className="col-completa"
            >
              <input {...campo('imagen', { maxLength: 500, placeholder: 'https://…' })} />
            </Campo>
          )}
        </div>

        {!enInventario && !soloLectura && (
          <label className="interruptor">
            <input
              type="checkbox"
              checked={f.es_mejora}
              onChange={(e) => setF((a) => ({ ...a, es_mejora: e.target.checked }))}
            />
            <span>Es una mejora (suma al precio del equipo)</span>
          </label>
        )}

        {error && (
          <p className="alerta alerta--error" role="alert">{error}</p>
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
