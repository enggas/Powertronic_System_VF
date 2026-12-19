import ProductoCard from './ProductoCard'

export default function ProductosGrid({
  productos,
  esAdmin,
  cargandoId,
  onVer,
  onEditar,
  onCambiarEstado,
  onEliminar,
}) {
  return (
    <div className="productos-grid">
      {productos.map((p) => (
        <ProductoCard
          key={p.id_producto}
          producto={p}
          esAdmin={esAdmin}
          cargando={cargandoId === p.id_producto}
          onVer={onVer}
          onEditar={onEditar}
          onCambiarEstado={onCambiarEstado}
          onEliminar={onEliminar}
        />
      ))}
    </div>
  )
}
