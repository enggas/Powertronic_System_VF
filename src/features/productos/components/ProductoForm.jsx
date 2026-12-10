import Campo from './Campo'
import SelectConCrear from './SelectConCrear'
import ImagenCampo from './ImagenCampo'
import MonitorFields from './MonitorFields'
import ComponentesEditor from './ComponentesEditor'
import { useProductoForm } from '../hooks/useProductoForm'
import { AVISO_CAMBIO_TIPO, TIPOS_PRODUCTO } from '../utils/constantes'
import { claseInput } from '../utils/estilos'
import { formatoMoneda } from '../utils/formato'

export default function ProductoForm({ inicial, catalogos, onCrearCatalogo, onCancelar, onGuardado }) {
  const {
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
  } = useProductoForm({ inicial, onGuardado })

  const p = form.producto
  const esEdicion = Boolean(form.id_producto)
  const tipoOriginal = esEdicion ? inicial?.tipo : null
  const aviso = tipoOriginal && tipoOriginal !== form.tipo ? AVISO_CAMBIO_TIPO[tipoOriginal] : null
  const hayPrecios = p.precio_compra !== '' && p.precio_venta !== ''
  const ganancia = (Number(p.precio_venta) || 0) - (Number(p.precio_compra) || 0)
  const sinSucursales = catalogos.sucursales.length === 0
  const cambiar = (campo) => (e) => setProducto(campo, e.target.value)

  return (
    <form className="form-producto" onSubmit={guardar} noValidate>
      {/* Tipo */}
      <fieldset className="seccion" disabled={guardando}>
        <legend>Tipo de producto</legend>
        <div className="selector-tipo">
          {TIPOS_PRODUCTO.map((t) => (
            <label key={t.valor} className={`opcion-tipo ${form.tipo === t.valor ? 'opcion-tipo--activa' : ''}`}>
              <input
                type="radio"
                name="tipo-producto"
                value={t.valor}
                checked={form.tipo === t.valor}
                onChange={() => setTipo(t.valor)}
              />
              <strong>{t.etiqueta}</strong>
              <span>{t.descripcion}</span>
            </label>
          ))}
        </div>
        {aviso && <p className="alerta alerta--aviso seccion__alerta">{aviso}</p>}
      </fieldset>

      {/* Datos generales */}
      <fieldset className="seccion" disabled={guardando}>
        <legend>Datos generales</legend>
        <div className="grid grid--2">
          <Campo id="prod-nombre" etiqueta="Nombre del producto" requerido error={errores.nombre_prod} className="col-completa">
            <input
              id="prod-nombre"
              className={claseInput(errores.nombre_prod)}
              value={p.nombre_prod}
              onChange={cambiar('nombre_prod')}
              placeholder='Ej. Monitor Samsung 24" Full HD'
              maxLength={150}
              aria-invalid={Boolean(errores.nombre_prod)}
              autoFocus={!esEdicion}
            />
          </Campo>

          <SelectConCrear
            id="prod-categoria"
            etiqueta="Categoría"
            textoNuevo="Nombre de la nueva categoría"
            valor={p.id_categoria}
            opciones={catalogos.categorias}
            onCambiar={(v) => setProducto('id_categoria', v)}
            onCrear={(nombre) => onCrearCatalogo('categorias', nombre)}
          />

          <SelectConCrear
            id="prod-marca"
            etiqueta="Marca"
            textoNuevo="Nombre de la nueva marca"
            valor={p.id_marca}
            opciones={catalogos.marcas}
            onCambiar={(v) => setProducto('id_marca', v)}
            onCrear={(nombre) => onCrearCatalogo('marcas', nombre)}
          />

          <SelectConCrear
            id="prod-color"
            etiqueta="Color"
            textoNuevo="Nombre del nuevo color"
            valor={p.id_color}
            opciones={catalogos.colores}
            onCambiar={(v) => setProducto('id_color', v)}
            onCrear={(nombre) => onCrearCatalogo('colores', nombre)}
          />

          <Campo
            id="prod-sucursal"
            etiqueta="Sucursal"
            requerido
            error={errores.id_sucursal}
            ayuda={sinSucursales ? 'No hay sucursales activas. Registre una primero.' : undefined}
          >
            <select
              id="prod-sucursal"
              className={claseInput(errores.id_sucursal)}
              value={p.id_sucursal}
              onChange={cambiar('id_sucursal')}
              aria-invalid={Boolean(errores.id_sucursal)}
            >
              <option value="">Seleccione…</option>
              {catalogos.sucursales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </Campo>

          <Campo id="prod-serial" etiqueta="Código serial">
            <input
              id="prod-serial"
              className="input"
              value={p.codigo_serial}
              onChange={cambiar('codigo_serial')}
              maxLength={100}
            />
          </Campo>

          <Campo id="prod-factor" etiqueta="Factor de forma" ayuda="Ej. ATX, Micro-ATX, Mini torre">
            <input
              id="prod-factor"
              className="input"
              value={p.factor_forma}
              onChange={cambiar('factor_forma')}
              maxLength={60}
            />
          </Campo>

          <Campo id="prod-obs" etiqueta="Observaciones" className="col-completa">
            <textarea
              id="prod-obs"
              className="input"
              value={p.observaciones}
              onChange={cambiar('observaciones')}
              maxLength={500}
              rows={2}
            />
          </Campo>
        </div>
      </fieldset>

      {/* Precio e inventario */}
      <fieldset className="seccion" disabled={guardando}>
        <legend>Precio e inventario</legend>
        <div className="grid grid--3">
          <Campo id="prod-compra" etiqueta="Precio de compra (C$)" error={errores.precio_compra}>
            <input
              id="prod-compra"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              className={claseInput(errores.precio_compra)}
              value={p.precio_compra}
              onChange={cambiar('precio_compra')}
              placeholder="0.00"
              aria-invalid={Boolean(errores.precio_compra)}
            />
          </Campo>

          <Campo id="prod-venta" etiqueta="Precio de venta (C$)" requerido error={errores.precio_venta}>
            <input
              id="prod-venta"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              className={claseInput(errores.precio_venta)}
              value={p.precio_venta}
              onChange={cambiar('precio_venta')}
              placeholder="0.00"
              aria-invalid={Boolean(errores.precio_venta)}
            />
          </Campo>

          <Campo
            id="prod-stock"
            etiqueta={form.tipo === 'prearmado' ? 'Equipos disponibles' : 'Stock (unidades)'}
            error={errores.stock}
          >
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              className={claseInput(errores.stock)}
              value={p.stock}
              onChange={cambiar('stock')}
              aria-invalid={Boolean(errores.stock)}
            />
          </Campo>
        </div>

        {hayPrecios && (
          <p className={`margen ${ganancia >= 0 ? 'margen--positivo' : 'margen--negativo'}`} aria-live="polite">
            {ganancia >= 0
              ? `Ganancia por unidad: ${formatoMoneda(ganancia)}`
              : `Atención: el precio de venta es menor que el de compra (${formatoMoneda(ganancia)}).`}
          </p>
        )}
      </fieldset>

      {/* Imagen */}
      <fieldset className="seccion" disabled={guardando}>
        <legend>Imagen</legend>
        <ImagenCampo
          preview={preview}
          onSeleccionar={seleccionarImagen}
          onQuitar={quitarImagen}
          deshabilitado={guardando}
        />
      </fieldset>

      {/* Secciones según tipo */}
      {form.tipo === 'monitor' && (
        <MonitorFields
          monitor={form.monitor}
          errores={errores}
          deshabilitado={guardando}
          onCambiar={setMonitor}
          onTogglePuerto={togglePuerto}
        />
      )}

      {form.tipo === 'prearmado' && (
        <ComponentesEditor
          prearmado={form.prearmado}
          catalogos={catalogos}
          errores={errores}
          deshabilitado={guardando}
          onCambiarPre={setPrearmado}
          onAgregar={agregarComponente}
          onActualizar={actualizarComponente}
          onActualizarSpec={actualizarSpec}
          onQuitar={quitarComponente}
        />
      )}

      {/* Estado (solo edición) */}
      {esEdicion && (
        <fieldset className="seccion" disabled={guardando}>
          <legend>Estado</legend>
          <label className="interruptor">
            <input
              type="checkbox"
              checked={p.estado}
              onChange={(e) => setProducto('estado', e.target.checked)}
            />
            <span>
              <strong>Producto activo</strong>
              <small className="campo__ayuda interruptor__ayuda">
                Los productos inactivos no aparecen para la venta.
              </small>
            </span>
          </label>
        </fieldset>
      )}

      <div className="form-pie">
        <button type="button" className="btn btn--secundario" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear producto'}
        </button>
      </div>
    </form>
  )
}