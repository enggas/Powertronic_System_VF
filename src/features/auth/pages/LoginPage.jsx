import { useState } from 'react'
import AuthShell from '../components/AuthShell'
import AuthField from '../components/AuthField'
import PasswordToggle from '../components/PasswordToggle'
import { useLogin } from '../hooks/useLogin'

export default function LoginPage() {
  const { correo, setCorreo, clave, setClave, error, cargando, enviar } = useLogin()
  const [verClave, setVerClave] = useState(false)

  return (
    <AuthShell titulo="Iniciar sesión" subtitulo="Ingresa con tu correo y contraseña.">
      <form className="form" onSubmit={enviar} noValidate>
        <AuthField
          id="correo"
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="usuario@correo.com"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          disabled={cargando}
          autoFocus
        />

        <AuthField
          id="clave"
          label="Contraseña"
          type={verClave ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Tu contraseña"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          disabled={cargando}
          accion={<PasswordToggle visible={verClave} onClick={() => setVerClave((v) => !v)} />}
        />

        {error && (
          <p className="alert alert--error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary" disabled={cargando}>
          {cargando ? 'Verificando…' : 'Entrar'}
        </button>
      </form>
    </AuthShell>
  )
}