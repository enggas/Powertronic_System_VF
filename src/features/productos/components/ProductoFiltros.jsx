import { TIPOS_PRODUCTO } from '../utils/constantes'

export default function ProductoFiltros({ filtros, onCambiar, onLimpiar, categorias, sucursales = [], total, mostrados }) {
  const hayFiltros =
    filtros.texto || filtros.tipo || filtros.categoria || filtros.sucursal || filtros.estado !== 'activos'

  return (
    <>
      <div className="filtros">
        <div className="filtros__buscar">
          <label htmlFor="filtro-buscar" className="sr-only">
            Buscar productos
          </label>
          <input
            id="filtro-buscar"
            type="search"
            className="input"
            placeholder="Buscar por nombre, serial, marca o categoría…"
            value={filtros.texto}
            onChange={(e) => onCambiar('texto', e.target.value)}
          />
        </div>

        <select
          className="input"
          aria-label="Filtrar por tipo"
          value={filtros.tipo}
          onChange={(e) => onCambiar('tipo', e.target.value)}
        >
          <option value="">Todos los tipos</option>
          {TIPOS_PRODUCTO.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>

        <select
          className="input"
          aria-label="Filtrar por categoría"
          value={filtros.categoria}
          onChange={(e) => onCambiar('categoria', e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.nombre}
            </option>
          ))}
        </select>

        <select
          className="input"
          aria-label="Filtrar por sucursal"
          value={filtros.sucursal}
          onChange={(e) => onCambiar('sucursal', e.target.value)}
        >
          <option value="">Todas las sucursales</option>
          {sucursales.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.nombre}
            </option>
          ))}
        </select>

        <select
          className="input"
          aria-label="Filtrar por estado"
          value={filtros.estado}
          onChange={(e) => onCambiar('estado', e.target.value)}
        >
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
          <option value="todos">Todos</option>
        </select>
      </div>

      <div className="filtros__resumen">
        <span>
          Mostrando {mostrados} de {total} productos
        </span>
        {hayFiltros && (
          <button type="button" className="btn btn--texto btn--sm" onClick={onLimpiar}>
            Limpiar filtros
          </button>
        )}
      </div>
    </>
  )
}