import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import {
  listarFacturasAdmin,
  listarReparaciones,
  listarProductosAdmin,
  listarSucursales,
} from '../services/adminService'
import { formatoMoneda } from '../../productos/utils/formato'
import { mensajeError } from '../../productos/utils/errores'
import StatCard from '../components/StatCard'
import { MENU_ADMIN } from '../utils/menuAdmin'
import '../admin.css'

export default function AdminDashboardPage() {
  const { perfil } = useSesion()
  const toast = useToast()
  const [sucursales, setSucursales] = useState([])
  const [sucursalSeleccionada, setSucursalSeleccionada] = useState('')

  // Indicadores
  const [indicadores, setIndicadores] = useState({
    ventasHoy: 0,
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

      const ventasHoy = facturas
        .filter((f) => !f.anulada && !f.cancelada && new Date(f.fecha_creacion) >= hoy)
        .reduce((sum, f) => sum + Number(f.total_cs || 0), 0)

      const facturasPendientes = facturas.filter(
        (f) => !f.anulada && !f.cancelada,
      ).length

      const reparacionesCurso = reparaciones.filter(
        (r) => r.estado !== 'entregado' && r.estado !== 'cancelado',
      ).length

      const productosRegistrados = productos.filter((p) => p.estado).length

      setIndicadores({
        ventasHoy,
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
            mensaje: `Pendiente de cobro - ${formatoMoneda(f.total_cs)}`,
            ruta: `/admin/facturas`,
          })
        })

      // Reparaciones no entregadas (últimas 3)
      reparaciones
        .filter((r) => r.estado !== 'entregado' && r.estado !== 'cancelado')
        .slice(0, 3)
        .forEach((r) => {
          alertas.push({
            tipo: 'reparacion',
            titulo: `Orden #${r.id_reparacion}`,
            mensaje: `Estado: ${r.estado}`,
            ruta: `/admin/reparaciones`,
          })
        })

      // Productos con stock bajo (últimas 3)
      productos
        .filter((p) => p.stock <= 3 && p.estado)
        .slice(0, 3)
        .forEach((p) => {
          alertas.push({
            tipo: 'stock',
            titulo: p.nombre_prod,
            mensaje: `Stock bajo: ${p.stock} unidad(es)`,
            ruta: `/productos`,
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

  if (cargando) {
    return (
      <section className="inicio">
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando panel principal…
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="inicio">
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
    <section className="inicio">
      {/* --- Encabezado Principal --- */}
      <header className="dashboard__cabecera">
        <div>
          <h1 className="modulo__titulo">Hola, {perfil?.nombre}</h1>
          <p className="modulo__descripcion">
            Panel de administración de Powertronic
          </p>
          {/* Fecha actual */}
          <p className="dashboard__fecha">
            {new Date().toLocaleDateString('es-ES', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
        <button type="button" className="btn btn--secundario btn--sm" onClick={recargar}>
          Actualizar
        </button>
      </header>

      <div className="filtro-sucursal">
        <label className="visualmente-oculto" htmlFor="filtro-sucursal">
          Filtrar por sucursal
        </label>
        <select
          id="filtro-sucursal"
          className="input"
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
      </div>

      {/* --- Tarjetas de Indicadores Generales --- */}
      <section aria-label="Indicadores generales" className="dashboard__stats">
        <StatCard
          icono="📦"
          titulo="Productos registrados"
          valor={indicadores.productosRegistrados}
          detalle="Total de productos activos"
        />
        <StatCard
          icono="🧾"
          titulo="Ventas de hoy"
          valor={formatoMoneda(indicadores.ventasHoy)}
          detalle="Facturas emitidas"
        />
        <StatCard
          icono="⏳"
          titulo="Facturas pendientes"
          valor={indicadores.facturasPendientes}
          detalle="Por cobrar"
        />
        <StatCard
          icono="🛠️"
          titulo="Reparaciones en curso"
          valor={indicadores.reparacionesCurso}
          detalle="Sin entregar"
        />
        <StatCard
          icono="📦"
          titulo="Stock bajo"
          valor={indicadores.stockBajo}
          detalle="Productos a reponer"
        />
      </section>

      {/* --- Resumen de Actividad --- */}
      {alertas.length > 0 && (
        <section aria-label="Actividad reciente" className="dashboard__actividad">
          <h2 className="dashboard__actividad__titulo">Actividad reciente</h2>
          <div className="dashboard__actividad__lista">
            {alertas.map((alerta, i) => (
              <div key={i} className="alerta alerta--aviso" role="alert">
                <strong>{alerta.titulo}</strong>
                <span>{alerta.mensaje}</span>
                <Link to={alerta.ruta} className="btn btn--texto btn--sm">
                  Ver
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="modulo__nota">
        Los datos se actualizan desde Supabase. Seleccione una sucursal para filtrar las estadísticas.
      </p>

      {/* --- Accesos Rápidos --- */}
      <section aria-label="Accesos rápidos" className="dashboard__accesos">
        <h2 className="dashboard__accesos__titulo">Accesos rápidos</h2>
        {MENU_ADMIN.map((grupo) => {
          if (grupo.grupo === 'Inicio') return null
          return (
            <section key={grupo.grupo} className="dashboard__accesos__grupo">
              <h3 className="dashboard__accesos__grupo__titulo">{grupo.grupo}</h3>
              <div className="dashboard__accesos__lista">
                {grupo.items.map((item) => (
                  <Link
                    key={item.id}
                    to={item.ruta}
                    className="acceso"
                  >
                    <span className="acceso__icono" aria-hidden="true">
                      {item.icono}
                    </span>
                    <span>
                      <strong className="acceso__nombre">{item.nombre}</strong>
                      <span className="acceso__texto">{item.descripcion}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </section>
    </section>
  )
}