import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AdminSideBar from './AdminSideBar'
import AdminTopBar from './AdminTopBar'
import './AdminLayout.css'

export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  return (
    <div className="layout">
      <AdminSideBar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
      <div className="layout__principal">
        <AdminTopBar onAbrirMenu={() => setMenuAbierto(true)} />
        <main className="layout__contenido">
          <Outlet />
        </main>
      </div>
    </div>
  )
}