import { useContext } from 'react'
import { SesionContext } from '../context/SesionContextValue'

export function useSesion() {
  const ctx = useContext(SesionContext)
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>')
  return ctx
}