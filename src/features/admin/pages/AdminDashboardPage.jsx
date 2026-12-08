import { Link, useOutletContext } from 'react-router-dom'
import StatCard from '../components/StatCard'
import { MENU_ADMIN } from '../utils/menuAdmin'

export default function AdminDashboardPage() {
  const { perfil } = useOutletContext()

  return (
    <div className="inicio">
      <header>
        <h1 className="modulo__titulo">Hola, {perfil.nombre}</h1>
        <p className="modulo__descripcion">
          Elige un módulo del menú o entra desde los accesos de abajo.
        </p>
      </header>

      <section aria-label="Resumen" className="stats">
        <StatCard icono="🧾" titulo="Ventas de hoy" valor="C$ 11,350" detalle="2 facturas" />
        <StatCard icono="⏳" titulo="Facturas pendientes" valor="1" detalle="Por cobrar" />
        <StatCard icono="🛠️" titulo="Reparaciones en curso" valor="2" detalle="1 en diagnóstico" />
        <StatCard icono="📦" titulo="Stock bajo" valor="3" detalle="Productos a reponer" />
      </section>
      <p className="modulo__nota">Resumen con datos de ejemplo.</p>

      {MENU_ADMIN.map((grupo) => (
        <section key={grupo.grupo} className="accesos">
          <h2 className="accesos__titulo">{grupo.grupo}</h2>
          <div className="accesos__lista">
            {grupo.items.map((item) => (
              <Link key={item.id} to={`/admin/${item.id}`} className="acceso">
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
      ))}
    </div>
  )
}