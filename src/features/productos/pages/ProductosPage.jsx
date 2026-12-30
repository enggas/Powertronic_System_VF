import { useCallback, useState } from 'react'
import Modal from '../../admin/components/Modal'
import ConfirmModal from '../../admin/components/ConfirmModal'
import { useToast } from '../../admin/hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import ProductoFiltros from '../components/ProductoFiltros'
import ProductosGrid from '../components/ProductosGrid'
import ProductoForm from '../components/ProductoForm'
import ProductoDetalle from '../components/ProductoDetalle'
import { useProductos } from '../hooks/useProductos'
import { useCatalogos } from '../hooks/useCatalogos'
import { cambiarEstadoProducto, eliminarProducto, obtenerProducto } from '../services/productosService'
import { formularioVacio, productoAFormulario } from '../utils/mapeos'
import { mensajeError } from '../utils/errores'
import BuscadorSerie from '../../busqueda/components/BuscadorSerie'
import '../productos.css'

const TEXTO_CATALOGO = {
  marcas: 'Marca agregada.',
  categorias: 'Categoría agregada.',
  colores: 'Color agregado.',
}

export default function ProductosPage() {
  const { esAdmin } = useSesion()
  const toast = useToast()
  const { productos, filtrados, cargando, error, filtros, setFiltro, limpiarFiltros, recargar } = useProductos()
  const { catalogos, error: errorCatalogos, agregar } = useCatalogos()

  const [formulario, setFormulario] = useState(null) // { clave, inicial }
  const [detalle, setDetalle] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null) // { accion, producto }
  const [procesando, setProcesando] = useState(false)
  const [cargandoId, setCargandoId] = useState(null)

  const abrirNuevo = () => {
    const inicial = formularioVacio()
    if (catalogos.sucursales.length === 1) {
      inicial.producto.id_sucursal = String(catalogos.sucursales[0].id)
    }
    setFormulario({ clave: Date.now(), inicial })
  }

  const cargarProducto = async (producto, modo) => {
    setCargandoId(producto.id_producto)
    try {
      const row = await obtenerProducto(producto.id_producto)
      if (modo === 'editar') setFormulario({ clave: Date.now(), inicial: productoAFormulario(row) })
      else setDetalle(row)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cargar el producto.'))
    } finally {
      setCargandoId(null)
    }
  }

  const editarDesdeDetalle = () => {
    setFormulario({ clave: Date.now(), inicial: productoAFormulario(detalle) })
    setDetalle(null)
  }

  const cerrarFormulario = useCallback(() => setFormulario(null), [])
  const cerrarDetalle = useCallback(() => setDetalle(null), [])
  const cerrarConfirmacion = useCallback(() => setConfirmacion(null), [])

  const alGuardar = () => {
    setFormulario(null)
    recargar()
  }

  const crearCatalogo = async (clave, nombre) => {
    try {
      const { item, existia } = await agregar(clave, nombre)
      if (existia) toast.info(`“${item.nombre}” ya existía y fue seleccionado.`)
      else toast.exito(TEXTO_CATALOGO[clave])
      return item
    } catch (err) {
      toast.error(mensajeError(err))
      return null
    }
  }

  const confirmarAccion = async () => {
    const { accion, producto } = confirmacion
    setProcesando(true)
    try {
      if (accion === 'eliminar') {
        const resultado = await eliminarProducto(producto.id_producto)
        if (resultado === 'desactivado') {
          toast.info(
            `“${producto.nombre_prod}” tiene ventas, compras o reparaciones registradas; se desactivó para conservar el historial.`,
          )
        } else {
          toast.exito(`“${producto.nombre_prod}” se eliminó.`)
        }
      } else {
        await cambiarEstadoProducto(producto.id_producto, !producto.estado)
        toast.exito(producto.estado ? 'Producto desactivado.' : 'Producto activado.')
      }
      setConfirmacion(null)
      recargar()
    } catch (err) {
      toast.error(mensajeError(err))
    } finally {
      setProcesando(false)
    }
  }

  const textosConfirmacion = (() => {
    if (!confirmacion) return {}
    const { accion, producto } = confirmacion
    if (accion === 'eliminar') {
      return {
        titulo: 'Eliminar producto',
        mensaje: `¿Eliminar “${producto.nombre_prod}”? Si tiene ventas, compras o reparaciones registradas, se desactivará en lugar de eliminarse para no perder el historial.`,
        textoConfirmar: 'Eliminar',
        peligro: true,
      }
    }
    return producto.estado
      ? {
          titulo: 'Desactivar producto',
          mensaje: `“${producto.nombre_prod}” dejará de aparecer para la venta. Puede activarlo de nuevo cuando quiera.`,
          textoConfirmar: 'Desactivar',
          peligro: true,
        }
      : {
          titulo: 'Activar producto',
          mensaje: `“${producto.nombre_prod}” volverá a estar disponible para la venta.`,
          textoConfirmar: 'Activar',
          peligro: false,
        }
  })()

  let contenido
  if (cargando && productos.length === 0) {
    contenido = (
      <div className="cargando">
        <span className="spinner" aria-hidden="true" />
        Cargando productos…
      </div>
    )
  } else if (error) {
    contenido = (
      <div className="alerta alerta--error" role="alert">
        <span>{error}</span>
        <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
          Reintentar
        </button>
      </div>
    )
  } else if (productos.length === 0) {
    contenido = (
      <div className="tarjeta estado-vacio">
        <h3>Aún no hay productos</h3>
        <p>Registre su primer producto para empezar a controlar el inventario.</p>
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
            + Nuevo producto
          </button>
        )}
      </div>
    )
  } else if (filtrados.length === 0) {
    contenido = (
      <div className="tarjeta estado-vacio">
        <h3>Sin resultados</h3>
        <p>Ningún producto coincide con la búsqueda o los filtros seleccionados.</p>
        <button type="button" className="btn btn--secundario" onClick={limpiarFiltros}>
          Limpiar filtros
        </button>
      </div>
    )
  } else {
    contenido = (
      <ProductosGrid
        productos={filtrados}
        esAdmin={esAdmin}
        cargandoId={cargandoId}
        onVer={(p) => cargarProducto(p, 'ver')}
        onEditar={(p) => cargarProducto(p, 'editar')}
        onCambiarEstado={(p) => setConfirmacion({ accion: 'estado', producto: p })}
        onEliminar={(p) => setConfirmacion({ accion: 'eliminar', producto: p })}
      />
    )
  }

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Productos</h1>
          <p>Inventario de productos, monitores, mouses y PCs prearmadas.</p>
        </div>
        {esAdmin && (
          <button type="button" className="btn btn--primario" onClick={abrirNuevo}>
            + Nuevo producto
          </button>
        )}
      </div>

      {errorCatalogos && (
        <div className="alerta alerta--aviso" role="alert">
          No se pudieron cargar marcas, categorías, colores o sucursales: {errorCatalogos}
        </div>
      )}

      <ProductoFiltros
        filtros={filtros}
        onCambiar={setFiltro}
        onLimpiar={limpiarFiltros}
        categorias={catalogos.categorias}
        sucursales={catalogos.sucursales}
        total={productos.length}
        mostrados={filtrados.length}
      />

      <BuscadorSerie />

      {contenido}

      <Modal
        abierto={Boolean(formulario)}
        titulo={formulario?.inicial?.id_producto ? 'Editar producto' : 'Nuevo producto'}
        onCerrar={cerrarFormulario}
        ancho="lg"
        cerrarFuera={false}
      >
        {formulario && (
          <ProductoForm
            key={formulario.clave}
            inicial={formulario.inicial}
            catalogos={catalogos}
            onCrearCatalogo={crearCatalogo}
            onCancelar={cerrarFormulario}
            onGuardado={alGuardar}
          />
        )}
      </Modal>

      <Modal abierto={Boolean(detalle)} titulo="Detalle del producto" onCerrar={cerrarDetalle} ancho="lg">
        {detalle && <ProductoDetalle producto={detalle} esAdmin={esAdmin} onEditar={editarDesdeDetalle} />}
      </Modal>

      <ConfirmModal
        abierto={Boolean(confirmacion)}
        {...textosConfirmacion}
        procesando={procesando}
        onConfirmar={confirmarAccion}
        onCancelar={cerrarConfirmacion}
      />
    </section>
  )
}