import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSesion } from '../hooks/useSession'
import { useLogin } from '../hooks/useLogin'

export default function LoginPage() {
  const { session, cargando: cargandoSesion } = useSesion()
  const location = useLocation()
  const { email, setEmail, password, setPassword, error, cargando, enviar } = useLogin()
  const [verPassword, setVerPassword] = useState(false)

  // No se redirige hasta terminar de restaurar sesión y perfil.
  if (session) {
    if (cargandoSesion) {
      return (
        <div className="cargando cargando--pantalla">
          <span className="spinner" aria-hidden="true" />
          Restaurando sesión…
        </div>
      )
    }
    return <Navigate to={location.state?.desde ?? '/'} replace />
  }

  return (
    <div className="pantalla-centro">
      <form className="tarjeta login" onSubmit={enviar} noValidate>
        <h1>Powertronic</h1>
        <p className="login__sub">Ingrese con su cuenta para continuar.</p>

        {error && (
          <div className="alerta alerta--error" role="alert">
            {error}
          </div>
        )}

        <div className="campo">
          <label htmlFor="login-email" className="campo__etiqueta">
            Correo electrónico
          </label>
          <input
            id="login-email"
            type="email"
            className="input"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={cargando}
            autoFocus
          />
        </div>

        <div className="campo">
          <label htmlFor="login-password" className="campo__etiqueta">
            Contraseña
          </label>
          <div className="campo-password">
            <input
              id="login-password"
              type={verPassword ? 'text' : 'password'}
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={cargando}
            />
            <button
              type="button"
              className="btn btn--texto btn--sm"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {verPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn--primario btn--bloque" disabled={cargando}>
          {cargando ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  )
}