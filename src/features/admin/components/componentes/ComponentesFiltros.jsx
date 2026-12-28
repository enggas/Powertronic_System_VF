import { TIPOS_COMPONENTE } from '../../../unidades/utils/componentes'

export default function ComponentesFiltros({ filtros, onCambiar, sucursales, total, mostrados }) {
  return (
    <div className="filtros-inventario">
      <input
        type="search"
        className="input"
        placeholder="Buscar por nombre o serial"
        aria-label="Buscar componente"
        value={filtros.texto}
        onChange={(e) => onCambiar('texto', e.target.value)}
      />
      <select
        className="input"
        aria-label="Filtrar por tipo"
        value={filtros.tipo}
        onChange={(e) => onCambiar('tipo', e.target.value)}
      >
        <option value="">Todos los tipos</option>
        {TIPOS_COMPONENTE.map((t) => (
          <option key={t.valor} value={t.valor}>{t.etiqueta}</option>
        ))}
      </select>
      <select
        className="input"
        aria-label="Filtrar por estado"
        value={filtros.estado}
        onChange={(e) => onCambiar('estado', e.target.value)}
      >
        <option value="">Todos los estados</option>
        <option value="activo">Activos</option>
        <option value="inactivo">Inactivos</option>
        <option value="vendido">Vendidos</option>
      </select>
      <select
        className="input"
        aria-label="Filtrar por sucursal"
        value={filtros.sucursal}
        onChange={(e) => onCambiar('sucursal', e.target.value)}
      >
        <option value="">Todas las sucursales</option>
        {sucursales.map((s) => (
          <option key={s.id_sucursal} value={s.id_sucursal}>{s.nombre_sucursal}</option>
        ))}
      </select>
      <span className="filtros-unidades__resumen">
        Mostrando {mostrados} de {total}
      </span>
    </div>
  )
}
