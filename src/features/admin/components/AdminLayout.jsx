import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import AdminSideBar from './AdminSideBar'
import AdminTopBar from './AdminTopBar'
import './../admin.css'

export default function AdminLayout({ perfil }) {
  const [menuAbierto, setMenuAbierto] = useState(false)

  // Cierra el menú móvil con la tecla Escape
  useEffect(() => {
    if (!menuAbierto) return undefined
    const alTeclear = (e) => e.key === 'Escape' && setMenuAbierto(false)
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [menuAbierto])

  return (
    <div className="admin">
      <AdminSideBar abierto={menuAbierto} onNavegar={() => setMenuAbierto(false)} />

      {menuAbierto && (
        <div className="admin__fondo" onClick={() => setMenuAbierto(false)} aria-hidden="true" />
      )}

      <div className="admin__contenido">
        <AdminTopBar perfil={perfil} onAbrirMenu={() => setMenuAbierto(true)} />
        <main className="admin__main">
          <Outlet context={{ perfil }} />
        </main>
      </div>
    </div>
  )
}