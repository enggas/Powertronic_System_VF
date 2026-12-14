import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icono from '../../admin/components/Icono'
import { useSesion } from '../../auth/hooks/useSession'
import { ROLES } from '../../auth/utils/rolesConfig'
import { mensajeError } from '../../productos/utils/errores'
import { formatoMoneda } from '../../productos/utils/formato'
import { obtenerResumen } from '../services/resumenService'
import '../vendedor.css'

export default function VendedorInicioPage() {
  const { perfil, rol, cargando } = useSesion()
  const [resumen, setResumen] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!perfil) return
    let activo = true
    obtenerResumen(perfil.id_perfil)
      .then((datos) => activo && setResumen(datos))
      .catch((e) => activo && setError(mensajeError(e, 'No se pudo cargar el resumen.')))
    return () => {
      activo = false
    }
  }, [perfil, version])

  // Si aún no se cargó la sesión/perfil, mostrar estado de carga
  if (cargando || !perfil || !rol) {
    return (
      <div className="cargando cargando--pantalla">
        <span className="spinner" aria-hidden="true" />
        Cargando panel de ventas…
      </div>
    )
  }

  const reintentar = () => {
    setError('')
    setVersion((v) => v + 1)
  }

  const valor = (campo) => (resumen ? resumen[campo] : error ? '—' : '…')
  const tarjetas = [
    { titulo: 'Mis ventas de hoy', valor: resumen ? formatoMoneda(resumen.totalHoy) : valor('totalHoy') },
    { titulo: 'Mis facturas de hoy', valor: valor('facturasHoy') },
    { titulo: 'Facturas por cobrar', valor: valor('porCobrar') },
    { titulo: 'Clientes registrados', valor: valor('clientes') },
  ]
  const menu = ROLES[rol]?.menu ?? []
  const accesos = menu.filter((m) => m.icono !== 'inicio' && m.icono !== 'venta')

  return (
    <section>
      <div className="pagina-cabecera">
        <div>
          <h1>Hola, {perfil.nombre}</h1>
          <p>Este es el resumen de hoy.</p>
        </div>
        <Link to="/vendedor/nueva-venta" className="btn btn--primario">
          <Icono nombre="venta" /> Nueva venta
        </Link>
      </div>

      {error && (
        <div className="alerta alerta--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secundario btn--sm" onClick={reintentar}>
            Reintentar
          </button>
        </div>
      )}

      <div className="vend-resumen">
        {tarjetas.map((t) => (
          <article key={t.titulo} className="tarjeta vend-dato">
            <p>{t.titulo}</p>
            <strong>{t.valor}</strong>
          </article>
        ))}
      </div>

      <h2 className="vend-subtitulo">Accesos rápidos</h2>
      <div className="vend-accesos">
        {accesos.map((a) => (
          <Link key={a.to} to={a.to} className="tarjeta vend-acceso">
            <Icono nombre={a.icono} tamano={28} />
            {a.etiqueta}
          </Link>
        ))}
      </div>
    </section>
  )
}