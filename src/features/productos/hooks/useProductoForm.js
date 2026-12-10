import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../../admin/hooks/useToast'
import { eliminarImagen, guardarProducto, subirImagen } from '../services/productosService'
import { componenteVacio, formularioAPayload, formularioVacio } from '../utils/mapeos'
import { validarProducto } from '../utils/validaciones'
import { mensajeError } from '../utils/errores'
import { MAX_IMAGEN_MB, TIPOS_IMAGEN } from '../utils/constantes'

export function useProductoForm({ inicial, onGuardado }) {
  const toast = useToast()
  const [form, setForm] = useState(() => inicial ?? formularioVacio())
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)
  const [archivo, setArchivo] = useState(null)
  const [preview, setPreview] = useState(() => inicial?.producto.imagen ?? '')

  // Libera la URL temporal de la vista previa
  useEffect(
    () => () => {
      if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  const quitarError = useCallback((clave) => {
    setErrores((prev) => {
      if (!(clave in prev)) return prev
      const siguiente = { ...prev }
      delete siguiente[clave]
      return siguiente
    })
  }, [])

  const setProducto = (campo, valor) => {
    setForm((f) => ({ ...f, producto: { ...f.producto, [campo]: valor } }))
    quitarError(campo)
  }

  const setTipo = (tipo) => {
    const nuevo = componenteVacio()
    setForm((f) => {
      const agregarPrimero = tipo === 'prearmado' && f.prearmado.componentes.length === 0
      return {
        ...f,
        tipo,
        prearmado: agregarPrimero ? { ...f.prearmado, componentes: [nuevo] } : f.prearmado,
      }
    })
    quitarError('componentes')
  }

  const setMonitor = (campo, valor) => {
    setForm((f) => ({ ...f, monitor: { ...f.monitor, [campo]: valor } }))
    quitarError(`monitor.${campo}`)
  }

  const togglePuerto = (campo) => {
    setForm((f) => ({
      ...f,
      monitor: { ...f.monitor, puertos: { ...f.monitor.puertos, [campo]: !f.monitor.puertos[campo] } },
    }))
  }

  const setPrearmado = (campo, valor) => {
    setForm((f) => ({ ...f, prearmado: { ...f.prearmado, [campo]: valor } }))
  }

  const modificarComponentes = (fn) => {
    setForm((f) => ({ ...f, prearmado: { ...f.prearmado, componentes: fn(f.prearmado.componentes) } }))
  }

  const agregarComponente = () => {
    const nuevo = componenteVacio()
    modificarComponentes((lista) => [...lista, nuevo])
    quitarError('componentes')
  }

  const actualizarComponente = (clave, campo, valor) => {
    modificarComponentes((lista) =>
      lista.map((c) => {
        if (c.clave !== clave) return c
        // Al cambiar el tipo se reinician las especificaciones
        return campo === 'tipo' ? { ...c, tipo: valor, specs: {} } : { ...c, [campo]: valor }
      }),
    )
    quitarError(`${clave}.${campo}`)
  }

  const actualizarSpec = (clave, campo, valor) => {
    modificarComponentes((lista) =>
      lista.map((c) => (c.clave === clave ? { ...c, specs: { ...c.specs, [campo]: valor } } : c)),
    )
    quitarError(`${clave}.spec.${campo}`)
  }

  const quitarComponente = (clave) => {
    modificarComponentes((lista) => lista.filter((c) => c.clave !== clave))
  }

  const seleccionarImagen = (file) => {
    if (!TIPOS_IMAGEN.includes(file.type)) {
      toast.error('Formato no permitido. Use JPG, PNG o WEBP.')
      return
    }
    if (file.size > MAX_IMAGEN_MB * 1024 * 1024) {
      toast.error(`La imagen supera el máximo de ${MAX_IMAGEN_MB} MB.`)
      return
    }
    setArchivo(file)
    setPreview(URL.createObjectURL(file))
  }

  const quitarImagen = () => {
    setArchivo(null)
    setPreview('')
    setProducto('imagen', '')
  }

  const guardar = async (e) => {
    e?.preventDefault()
    if (guardando) return

    const nuevosErrores = validarProducto(form)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) {
      toast.error('Revise los campos marcados en rojo.')
      requestAnimationFrame(() => {
        document.querySelector('.form-producto [aria-invalid="true"]')?.focus()
      })
      return
    }

    setGuardando(true)
    let subida = null
    try {
      let datos = form
      if (archivo) {
        subida = await subirImagen(archivo)
        datos = { ...form, producto: { ...form.producto, imagen: subida.url } }
      }

      const id = await guardarProducto(formularioAPayload(datos))
      toast.exito(form.id_producto ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.')
      onGuardado?.(id)
    } catch (err) {
      // Si la BD rechazó el guardado, se borra la imagen recién subida
      if (subida) eliminarImagen(subida.ruta)
      toast.error(mensajeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return {
    form,
    errores,
    guardando,
    preview,
    setProducto,
    setTipo,
    setMonitor,
    togglePuerto,
    setPrearmado,
    agregarComponente,
    actualizarComponente,
    actualizarSpec,
    quitarComponente,
    seleccionarImagen,
    quitarImagen,
    guardar,
  }
}