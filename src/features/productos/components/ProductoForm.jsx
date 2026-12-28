import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../config/supabaseClient'
import { useToast } from '../../admin/hooks/useToast'
import { eliminarImagen, subirImagen } from '../services/productosService'
import { MAX_IMAGEN_MB, TIPOS_IMAGEN } from '../utils/constantes'
import { formatoDolar, obtenerPrecioEquivalenteDolar } from '../utils/formato'
import { mensajeError } from '../utils/errores'
import Campo from './Campo'
import ImagenCampo from './ImagenCampo'
import SelectConCrear from './SelectConCrear'

const TIPOS = { general: 'General', monitor: 'Monitor', pc: 'PC', mini_pc: 'Mini PC', laptop: 'Laptop', mouse: 'Mouse' }
const NUMEROS = ['id_marca', 'id_categoria', 'id_color', 'id_sucursal', 'precio_compra', 'precio_venta']

export default function ProductoForm({ inicial, catalogos, onCrearCatalogo, onCancelar, onGuardado }) {
  const toast = useToast()
  const id = inicial.id_producto
  const [p, setP] = useState(() => ({ ...inicial.producto, cantidad: '1' }))
  const [tipos, setTipos] = useState({})
  const [archivo, setArchivo] = useState(null)
  const [preview, setPreview] = useState(inicial.producto.imagen)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    supabase.from('categoria_producto').select('id_categoria, tipo_registro').then(({ data, error }) => {
      if (error) toast.error(mensajeError(error))
      else setTipos(Object.fromEntries(data.map((c) => [c.id_categoria, c.tipo_registro])))
    })
  }, [catalogos.categorias, toast])

  const tipo = tipos[p.id_categoria] ?? 'general'
  const tipoOriginal = tipos[inicial.producto.id_categoria] ?? 'general'
  const categorias = id
    ? catalogos.categorias.filter((c) => (tipos[c.id] ?? 'general') === tipoOriginal)
    : catalogos.categorias

  // Equivalente en dólares calculado automáticamente (solo lectura).
  const precioDolar = useMemo(
    () => obtenerPrecioEquivalenteDolar(p.precio_venta),
    [p.precio_venta]
  )

  const set = (campo, valor) => setP((actual) => ({ ...actual, [campo]: valor }))
  const campo = (nombre, props) => ({
    id: `prod-${nombre}`,
    className: 'input',
    value: p[nombre],
    onChange: (e) => set(nombre, e.target.value),
    ...props,
  })

  const cambiarTipo = async (nuevo) => {
    const { error } = await supabase
      .from('categoria_producto')
      .update({ tipo_registro: nuevo })
      .eq('id_categoria', p.id_categoria)
      .select()
      .single()
    if (error) return toast.error(mensajeError(error))
    setTipos((actual) => ({ ...actual, [p.id_categoria]: nuevo }))
    toast.exito('Tipo de categoría actualizado.')
  }

  const elegirImagen = (file) => {
    if (!TIPOS_IMAGEN.includes(file.type)) return toast.error('Use una imagen JPG, PNG o WEBP.')
    if (file.size > MAX_IMAGEN_MB * 1024 * 1024) return toast.error(`Máximo ${MAX_IMAGEN_MB} MB.`)
    setArchivo(file)
    setPreview(URL.createObjectURL(file))
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!p.id_categoria || !p.id_sucursal) return toast.error('Seleccione la categoría y la sucursal.')

    setGuardando(true)
    let subida = null
    try {
      if (archivo) subida = await subirImagen(archivo)
      const datos = {
        nombre_prod: p.nombre_prod.trim(),
        codigo_serial: tipo === 'general' ? p.codigo_serial.trim() || null : null,
        factor_forma: p.factor_forma.trim() || null,
        observaciones: p.observaciones.trim() || null,
        imagen: subida?.url ?? (preview ? p.imagen : null),
      }
      NUMEROS.forEach((n) => (datos[n] = p[n] === '' ? null : Number(p[n])))
      datos.precio_compra ??= 0

      let respuesta
      if (id) {
        if (tipo === 'general') datos.stock = Number(p.stock) || 0
        respuesta = await supabase.from('producto').update(datos).eq('id_producto', id).select().single()
      } else if (tipo === 'mouse') {
        // Los mouses se registran como unidades individuales desde el inicio.
        respuesta = await supabase.rpc('registrar_producto_mouse', {
          p: { producto: datos, cantidad: Number(p.cantidad) || 1 },
        })
      } else {
        respuesta = await supabase.rpc('registrar_producto', {
          p: { ...datos, cantidad: Number(p.cantidad) || 0 },
        })
      }
      if (respuesta.error) throw respuesta.error

      toast.exito(id ? 'Producto actualizado.' : 'Producto registrado.')
      onGuardado()
    } catch (err) {
      if (subida) eliminarImagen(subida.ruta)
      toast.error(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const select = (nombre, etiqueta, clave, catalogo) => (
    <SelectConCrear
      id={`prod-${nombre}`}
      etiqueta={etiqueta}
      textoNuevo={`Nombre de ${etiqueta.toLowerCase()}`}
      valor={p[nombre]}
      opciones={catalogo}
      onCambiar={(v) => set(nombre, v)}
      onCrear={clave && ((n) => onCrearCatalogo(clave, n))}
      requerido={nombre === 'id_categoria' || nombre === 'id_sucursal'}
    />
  )

  return (
    <form className="form-producto" onSubmit={guardar}>
      <fieldset className="seccion" disabled={guardando}>
        <legend>Modelo del producto</legend>
        <div className="grid grid--2">
          <Campo id="prod-nombre_prod" etiqueta="Nombre" requerido className="col-completa">
            <input {...campo('nombre_prod', { required: true, maxLength: 150, pattern: '.*\\S.*' })} />
          </Campo>
          {select('id_categoria', 'Categoría', 'categorias', categorias)}
          {!id && p.id_categoria && (
            <Campo id="prod-tipo" etiqueta="Esta categoría registra" ayuda="Se aplica a toda la categoría.">
              <select id="prod-tipo" className="input" value={tipo} onChange={(e) => cambiarTipo(e.target.value)}>
                {Object.entries(TIPOS).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            </Campo>
          )}
          {select('id_marca', 'Marca', 'marcas', catalogos.marcas)}
          {select('id_color', 'Color', 'colores', catalogos.colores)}
          {select('id_sucursal', 'Sucursal', null, catalogos.sucursales)}
          <Campo id="prod-factor_forma" etiqueta="Factor de forma">
            <input {...campo('factor_forma', { maxLength: 60 })} />
          </Campo>
          {tipo === 'general' && (
            <Campo id="prod-codigo_serial" etiqueta="Código">
              <input {...campo('codigo_serial', { maxLength: 100 })} />
            </Campo>
          )}
          <Campo id="prod-observaciones" etiqueta="Observaciones" className="col-completa">
            <textarea {...campo('observaciones', { rows: 2, maxLength: 500 })} />
          </Campo>
        </div>
      </fieldset>

      <fieldset className="seccion" disabled={guardando}>
        <legend>Precio y cantidad</legend>
        <div className="grid grid--3">
          <Campo id="prod-precio_compra" etiqueta="Precio de compra (C$)">
            <input {...campo('precio_compra', { type: 'number', min: 0, step: '0.01' })} />
          </Campo>
          <Campo id="prod-precio_venta" etiqueta="Precio de venta (C$)" requerido>
            <input {...campo('precio_venta', { type: 'number', min: 0, step: '0.01', required: true })} />
            {Number(p.precio_venta) > 0 && (
              <p className="campo__ayuda">
                Equivalente: <strong>{formatoDolar(precioDolar)}</strong> (tasa de cambio vigente)
              </p>
            )}
          </Campo>
          {!id && (
            <Campo id="prod-cantidad" etiqueta="Cantidad" requerido>
              <input
                {...campo('cantidad', { type: 'number', required: true, max: 500 })}
                min={tipo === 'general' ? 0 : 1}
              />
            </Campo>
          )}
          {id && tipo === 'general' && (
            <Campo id="prod-stock" etiqueta="Stock">
              <input {...campo('stock', { type: 'number', min: 0 })} />
            </Campo>
          )}
        </div>
        {tipo !== 'general' && (
          <p className="alerta alerta--aviso">
            {id
              ? 'El stock se calcula solo. Para agregar unidades use el botón Unidades.'
              : `Se crearán ${p.cantidad || 0} unidades sin serial para completarlas después.`}
          </p>
        )}
      </fieldset>

      <fieldset className="seccion" disabled={guardando}>
        <legend>Imagen</legend>
        <ImagenCampo
          preview={preview}
          onSeleccionar={elegirImagen}
          onQuitar={() => {
            setArchivo(null)
            setPreview('')
          }}
          deshabilitado={guardando}
        />
      </fieldset>

      <div className="form-pie">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : id ? 'Guardar cambios' : 'Registrar producto'}
        </button>
      </div>
    </form>
  )
}