import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import {
  ESTADOS_REPARACION,
  listarFacturasAdmin,
  listarReparaciones,
  listarProductosAdmin,
  listarSucursales,
} from '../services/adminService'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import StatCard from '../components/StatCard'
import IconoAdmin from '../components/AdminIconos'
import { SECCIONES_SISTEMA } from '../utils/menuAdmin'
import '../admin.css'
import './AdminDashboard.css'

const ICONO_ESTADO = {
  exito: 'check',
  aviso: 'reloj',
  error: 'alerta',
  azul: 'check',
  neutro: 'check',
}

export default function AdminDashboardPage() {
  const { perfil } = useSesion()
  const toast = useToast()
  const [sucursales, setSucursales] = useState([])
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')

  // Indicadores
  const [indicadores, setIndicadores] = useState({
    ventasHoy: 0,
    facturasHoy: 0,
    facturasPendientes: 0,
    reparacionesCurso: 0,
    stockBajo: 0,
    productosRegistrados: 0,
  })
  const [alertas, setAlertas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarSucursales = useCallback(async () => {
    try {
      const data = await listarSucursales()
      setSucursales(data)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar las sucursales.'))
    }
  }, [toast])

  // Helper: cuenta productos con stock bajo
  const productoStockBajo = (productos) =>
    productos.filter((p) => p.stock <= 3 && p.estado).length

  const cargarIndicadores = useCallback(async () => {
    try {
      const [facturas, reparaciones, productos] = await Promise.all([
        listarFacturasAdmin({ idSucursal: sucursalSeleccionada || undefined }),
        listarReparaciones({ idSucursal: sucursalSeleccionada || undefined }),
        listarProductosAdmin({ idSucursal: sucursalSeleccionada || undefined }),
      ])

      const hoy = new Date()
      hoy.setHours(0, 0, 0, 0)

      const facturasActivas = facturas.filter((f) => !f.anulada && !f.cancelada)
      const facturasHoy = facturasActivas.filter(
        (f) => new Date(f.fecha_creacion) >= hoy,
      )

      const ventasHoy = facturasHoy.reduce(
        (sum, f) => sum + Number(f.total_cs || 0),
        0,
      )

      const facturasPendientes = facturasActivas.length

      const reparacionesCurso = reparaciones.filter(
        (r) => r.estado !== 'entregado' && r.estado !== 'cancelado',
      ).length

      const productosRegistrados = productos.filter((p) => p.estado).length

      setIndicadores({
        ventasHoy,
        facturasHoy: facturasHoy.length,
        facturasPendientes,
        reparacionesCurso,
        stockBajo: productoStockBajo(productos),
        productosRegistrados,
      })
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar los indicadores.'))
    }
  }, [sucursalSeleccionada, toast])

  const cargarAlertas = useCallback(async () => {
    try {
      const [facturas, reparaciones, productos] = await Promise.all([
        listarFacturasAdmin({ idSucursal: sucursalSeleccionada || undefined }),
        listarReparaciones({ idSucursal: sucursalSeleccionada || undefined }),
        listarProductosAdmin({ idSucursal: sucursalSeleccionada || undefined }),
      ])

      const alertas = []

      // Facturas con saldo pendiente (últimas 3 no anuladas/canceladas)
      facturas
        .filter((f) => !f.anulada && !f.cancelada)
        .slice(0, 3)
        .forEach((f) => {
          alertas.push({
            tipo: 'factura',
            titulo: `Factura ${f.num_factura}`,
            mensaje: `Pendiente de cobro · ${formatoMoneda(f.total_cs)}`,
            estadoTexto: 'Pendiente',
            tono: 'aviso',
            ruta: '/admin/facturas',
          })
        })

      // Reparaciones no entregadas (últimas 3)
      reparaciones
        .filter((r) => r.estado !== 'entregado' && r.estado !== 'cancelado')
        .slice(0, 3)
        .forEach((r) => {
          const estadoNombre = ESTADOS_REPARACION[r.estado] ?? r.estado
          const detalle =
            r.datos_equipo ||
            (r.num_factura ? `Factura ${r.num_factura}` : 'Orden de reparación')
          const tono =
            r.estado === 'completado' || r.estado === 'entregado'
              ? 'exito'
              : r.estado === 'en_proceso' || r.estado === 'diagnostico'
                ? 'azul'
                : 'neutro'

          alertas.push({
            tipo: 'reparacion',
            titulo: `Orden #${r.id_reparacion}`,
            mensaje: detalle,
            estadoTexto: `Estado: ${estadoNombre}`,
            tono,
            ruta: '/admin/reparaciones',
          })
        })

      // Productos con stock bajo (últimos 3)
      productos
        .filter((p) => p.stock <= 3 && p.estado)
        .slice(0, 3)
        .forEach((p) => {
          alertas.push({
            tipo: 'stock',
            titulo: p.nombre_prod,
            mensaje: `Stock bajo: ${p.stock} unidad(es)`,
            estadoTexto: 'Stock bajo',
            tono: 'aviso',
            ruta: '/productos',
          })
        })

      setAlertas(alertas)
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar las alertas.'))
    }
  }, [sucursalSeleccionada, toast])

  const recargar = useCallback(() => {
    setError('')
    setCargando(true)
    Promise.all([
      cargarSucursales(),
      cargarIndicadores(),
      cargarAlertas(),
    ])
      .finally(() => setCargando(false))
      .catch((err) => setError(mensajeError(err, 'No se pudieron cargar los indicadores.')))
  }, [cargarSucursales, cargarIndicadores, cargarAlertas])

  useEffect(() => {
    const timer = setTimeout(() => {
      recargar()
    }, 0)
    return () => clearTimeout(timer)
  }, [sucursalSeleccionada, recargar])

  const nombreAdmin = perfil?.nombre?.trim() || 'Administrador'
  const fechaActual = new Date().toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  if (cargando) {
    return (
      <section className="admin-dashboard">
        <div className="admin-dashboard__estado">
          <span className="spinner" aria-hidden="true" />
          Cargando panel principal…
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="admin-dashboard">
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
            Reintentar
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="admin-dashboard">
      {/* --- Encabezado Principal --- */}
      <header className="admin-dash__cabecera">
        <div className="admin-dash__saludo">
          <h1>Hola, {nombreAdmin}</h1>
          <p className="admin-dash__descripcion">
            Panel de administración de Powertronic
            <span className="admin-dash__separador" aria-hidden="true">
              ·
            </span>
            <span className="admin-dash__fecha">{fechaActual}</span>
          </p>
        </div>

        <div className="admin-dash__acciones">
          <div className="admin-dash__select-wrap">
            <label className="visualmente-oculto" htmlFor="filtro-sucursal">
              Filtrar por sucursal
            </label>
            <select
              id="filtro-sucursal"
              className="admin-dash__select"
              value={sucursalSeleccionada}
              onChange={(e) => setSucursalSeleccionada(e.target.value)}
            >
              <option value="">Todas las sucursales</option>
              {sucursales.map((s) => (
                <option key={s.id_sucursal} value={s.id_sucursal}>
                  {s.nombre_sucursal}
                </option>
              ))}
            </select>
            <IconoAdmin
              nombre="chevron-abajo"
              tamano={16}
              className="admin-dash__select-icono"
            />
          </div>

          <button
            type="button"
            className="btn btn--secundario admin-dash__actualizar"
            onClick={recargar}
          >
            <IconoAdmin nombre="actualizar" tamano={16} />
            Actualizar
          </button>
        </div>
      </header>

      {/* --- Tarjetas de Indicadores Generales --- */}
      <section aria-label="Indicadores generales" className="admin-kpis">
        <StatCard
          icono={<IconoAdmin nombre="productos" tamano={17} />}
          titulo="Productos registrados"
          valor={indicadores.productosRegistrados}
          detalle="Total de productos activos"
        />
        <StatCard
          icono={<IconoAdmin nombre="ventas" tamano={17} />}
          titulo="Ventas de hoy"
          valor={formatoMoneda(indicadores.ventasHoy)}
          detalle={`${indicadores.facturasHoy} ${
            indicadores.facturasHoy === 1 ? 'factura emitida' : 'facturas emitidas'
          }`}
        />
        <StatCard
          icono={<IconoAdmin nombre="reloj" tamano={17} />}
          titulo="Facturas pendientes"
          valor={indicadores.facturasPendientes}
          detalle="Facturas por cobrar"
        />
        <StatCard
          icono={<IconoAdmin nombre="reparaciones" tamano={17} />}
          titulo="Reparaciones en curso"
          valor={indicadores.reparacionesCurso}
          detalle="Reparaciones sin entregar"
        />
        <StatCard
          icono={<IconoAdmin nombre="alerta" tamano={17} />}
          titulo="Stock bajo"
          valor={indicadores.stockBajo}
          detalle="Productos a reponer"
          tono={indicadores.stockBajo > 0 ? 'alerta' : ''}
        />
      </section>

      {/* --- Actividad Reciente --- */}
      <section aria-labelledby="actividad-titulo" className="admin-actividad">
        <h2 id="actividad-titulo" className="admin-seccion__titulo">
          Actividad reciente
        </h2>

        {alertas.length > 0 ? (
          <div className="admin-actividad__contenedor">
            <ul className="admin-actividad__lista">
              {alertas.map((alerta, i) => {
                const icono =
                  alerta.tipo === 'reparacion'
                    ? 'reparaciones'
                    : alerta.tipo === 'stock'
                      ? 'alerta'
                      : 'facturas'

                return (
                  <li
                    key={`${alerta.tipo}-${alerta.titulo}-${i}`}
                    className="admin-actividad__fila"
                  >
                    <span
                      className={`admin-actividad__icono admin-actividad__icono--${alerta.tipo}`}
                      aria-hidden="true"
                    >
                      <IconoAdmin nombre={icono} tamano={18} />
                    </span>

                    <div className="admin-actividad__info">
                      <strong>{alerta.titulo}</strong>
                      <span>{alerta.mensaje}</span>
                    </div>

                    <span className={`admin-badge admin-badge--${alerta.tono}`}>
                      <IconoAdmin
                        nombre={ICONO_ESTADO[alerta.tono] ?? 'check'}
                        tamano={13}
                      />
                      {alerta.estadoTexto}
                    </span>

                    <Link
                      to={alerta.ruta}
                      className="btn btn--secundario btn--sm admin-actividad__detalle"
                    >
                      Ver detalles
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <div className="admin-actividad__vacio">
            No hay actividad reciente para mostrar.
          </div>
        )}
      </section>

      {/* --- Secciones del Sistema --- */}
      <section aria-labelledby="secciones-titulo" className="admin-sistema">
        <h2 id="secciones-titulo" className="admin-seccion__titulo">
          Secciones del sistema
        </h2>

        <div className="admin-sistema__grid">
          {SECCIONES_SISTEMA.map((seccion) => (
            <article key={seccion.id} className="seccion-card">
              <div className="seccion-card__cabecera">
                <span
                  className={`seccion-card__icono seccion-card__icono--${seccion.id}`}
                  aria-hidden="true"
                >
                  <IconoAdmin nombre={seccion.icono} tamano={20} />
                </span>
                <h3 className="seccion-card__titulo">{seccion.nombre}</h3>
              </div>

              <div className="seccion-card__etiquetas">
                {seccion.modulos.map((modulo) =>
                  modulo.ruta ? (
                    <Link
                      key={modulo.nombre}
                      to={modulo.ruta}
                      className="seccion-card__etiqueta seccion-card__etiqueta--enlace"
                    >
                      {modulo.nombre}
                    </Link>
                  ) : (
                    <span key={modulo.nombre} className="seccion-card__etiqueta">
                      {modulo.nombre}
                    </span>
                  ),
                )}
              </div>

              <p className="seccion-card__descripcion">{seccion.descripcion}</p>

              <Link to={seccion.ruta} className="seccion-card__pie">
                <span>Explorar / Ir a sección</span>
                <IconoAdmin nombre="chevron-derecha" tamano={16} />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </section>
  )
}
