import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../hooks/useToast'
import { useSesion } from '../../auth/hooks/useSession'
import { formatoMoneda } from '../../productos/utils/formato'
import '../admin.css'

const KEYS = {
  nombreNegocio: 'powertronic_nombre_negocio',
  iva: 'powertronic_iva',
  tasaCambio: 'powertronic_tasa_cambio',
}

const VALORES_POR_DEFECTO = {
  nombreNegocio: 'Powertronic',
  iva: '15',
  tasaCambio: '36.80',
}

export default function AdminConfiguracionPage() {
  const toast = useToast()
  useSesion()
  const [config, setConfig] = useState({
    nombreNegocio: VALORES_POR_DEFECTO.nombreNegocio,
    iva: VALORES_POR_DEFECTO.iva,
    tasaCambio: VALORES_POR_DEFECTO.tasaCambio,
  })
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [guardado, setGuardado] = useState(false)

  const cargarConfig = useCallback(() => {
    try {
      const nombre = localStorage.getItem(KEYS.nombreNegocio) || VALORES_POR_DEFECTO.nombreNegocio
      const iva = localStorage.getItem(KEYS.iva) || VALORES_POR_DEFECTO.iva
      const tasa = localStorage.getItem(KEYS.tasaCambio) || VALORES_POR_DEFECTO.tasaCambio
      setConfig({ nombreNegocio: nombre, iva, tasaCambio: tasa })
    } catch {
      toast.error('No se pudieron leer los valores guardados. Se usarán valores predeterminados.')
    } finally {
      setCargando(false)
    }
  }, [toast])

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarConfig()
    }, 0)
    return () => clearTimeout(timer)
  }, [cargarConfig])

  const validar = () => {
    if (!config.nombreNegocio.trim()) return 'El nombre del negocio es obligatorio.'
    const ivaNum = Number(config.iva)
    if (!Number.isFinite(ivaNum) || ivaNum < 0 || ivaNum > 100) return 'El IVA debe ser un porcentaje entre 0 y 100.'
    const tasaNum = Number(config.tasaCambio)
    if (!Number.isFinite(tasaNum) || tasaNum <= 0) return 'La tasa de cambio debe ser mayor a 0.'
    return null
  }

  const guardarConfiguracion = async () => {
    const errorValidacion = validar()
    if (errorValidacion) {
      toast.error(errorValidacion)
      return
    }

    setGuardando(true)
    setGuardado(false)
    try {
      localStorage.setItem(KEYS.nombreNegocio, config.nombreNegocio.trim())
      localStorage.setItem(KEYS.iva, config.iva)
      localStorage.setItem(KEYS.tasaCambio, config.tasaCambio)
      setGuardado(true)
      toast.exito('Configuración guardada correctamente.')
      setTimeout(() => setGuardado(false), 3000)
    } catch {
      toast.error('No se pudo guardar la configuración en el navegador.')
    } finally {
      setGuardando(false)
    }
  }

  const restablecerValores = () => {
    setConfig({
      nombreNegocio: VALORES_POR_DEFECTO.nombreNegocio,
      iva: VALORES_POR_DEFECTO.iva,
      tasaCambio: VALORES_POR_DEFECTO.tasaCambio,
    })
  }

  return (
    <section className="modulo">
      <header className="modulo__encabezado">
        <div>
          <p className="modulo__grupo">Configuración</p>
          <h1 className="modulo__titulo">Configuración del negocio</h1>
          <p className="modulo__descripcion">
            Parámetros globales de Powertronic. Los valores se guardan en este navegador.
          </p>
        </div>
      </header>

      {cargando && (
        <div className="cargando">
          <span className="spinner" aria-hidden="true" />
          Cargando configuración…
        </div>
      )}

      {!cargando && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div className="campo">
              <label className="campo__etiqueta">
                Nombre del negocio <span className="campo__requerido">*</span>
              </label>
              <input
                className="input"
                type="text"
                value={config.nombreNegocio}
                onChange={(e) => {
                  setConfig({ ...config, nombreNegocio: e.target.value })
                  setGuardado(false)
                }}
                required
                placeholder="Ej. Powertronic"
              />
              <p className="campo__ayuda">
                Nombre que aparecerá en el encabezado del sistema y en documentos.
              </p>
            </div>

            <div className="campo">
              <label className="campo__etiqueta">
                IVA (%) <span className="campo__requerido">*</span>
              </label>
              <input
                className="input"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={config.iva}
                onChange={(e) => {
                  setConfig({ ...config, iva: e.target.value })
                  setGuardado(false)
                }}
                required
                placeholder="15"
              />
              <p className="campo__ayuda">
                Porcentaje de impuesto al valor agregado aplicado a las facturas.
              </p>
            </div>

            <div className="campo col-completa">
              <label className="campo__etiqueta">
                Tasa de cambio (C$ / US$) <span className="campo__requerido">*</span>
              </label>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                value={config.tasaCambio}
                onChange={(e) => {
                  setConfig({ ...config, tasaCambio: e.target.value })
                  setGuardado(false)
                }}
                required
                placeholder="36.80"
              />
              <p className="campo__ayuda">
                Tipo de cambio utilizado para convertir montos entre córdobas y dólares.
              </p>
            </div>
          </div>

          <div className="campo" style={{ marginTop: '1rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', color: 'var(--gris-700)' }}>
              <span>Valores actuales</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '0.75rem' }}>
              <div>
                <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Nombre del negocio</p>
                <p style={{ fontWeight: '600' }}>{config.nombreNegocio}</p>
              </div>
              <div>
                <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>IVA</p>
                <p style={{ fontWeight: '600' }}>{config.iva}%</p>
              </div>
              <div>
                <p style={{ fontSize: '0.875rem', color: 'var(--gris-500)', marginBottom: '0.25rem' }}>Tasa de cambio</p>
                <p style={{ fontWeight: '600' }}>{formatoMoneda(Number(config.tasaCambio))}</p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              className="btn btn--secundario"
              onClick={restablecerValores}
              disabled={guardando}
            >
              Restablecer valores
            </button>
            <button
              type="button"
              className="btn btn--primario"
              onClick={guardarConfiguracion}
              disabled={guardando}
            >
              {guardando ? 'Guardando…' : 'Guardar configuración'}
            </button>
          </div>

          {guardado && (
            <div className="alerta" style={{ background: 'var(--exito-bg)', color: 'var(--exito)', marginTop: '1rem' }} role="status">
              <span>✓ Configuración guardada correctamente.</span>
            </div>
          )}
        </>
      )}
    </section>
  )
}