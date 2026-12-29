import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AdminSideBar from './AdminSideBar'
import AdminTopBar from './AdminTopBar'
import './AdminLayout.css'

export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [menuColapsado, setMenuColapsado] = useState(false)

  return (
    <div className="admin-layout">
      <AdminSideBar
        abierto={menuAbierto}
        colapsado={menuColapsado}
        onCerrar={() => setMenuAbierto(false)}
        onToggleColapsar={() => setMenuColapsado((valor) => !valor)}
      />
      <div className="admin-layout__principal">
        <AdminTopBar onAbrirMenu={() => setMenuAbierto(true)} />
        <main className="admin-layout__contenido">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
