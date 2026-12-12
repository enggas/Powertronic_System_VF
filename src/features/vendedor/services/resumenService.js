import { supabase } from '../../../config/supabaseClient'

export async function obtenerResumen(idPerfil) {
  const inicioDia = new Date()
  inicioDia.setHours(0, 0, 0, 0)

  const respuestas = await Promise.all([
    supabase
      .from('factura')
      .select('total_cs')
      .eq('id_vendedor', idPerfil)
      .eq('anulada', false)
      .gte('fecha_creacion', inicioDia.toISOString()),
    supabase
      .from('factura')
      .select('id_factura', { count: 'exact', head: true })
      .eq('cancelada', false)
      .eq('anulada', false),
    supabase.from('cliente').select('cliente_id', { count: 'exact', head: true }),
  ])

  const fallo = respuestas.find((r) => r.error)
  if (fallo) throw fallo.error

  const [hoy, porCobrar, clientes] = respuestas
  return {
    totalHoy: hoy.data.reduce((suma, f) => suma + Number(f.total_cs), 0),
    facturasHoy: hoy.data.length,
    porCobrar: porCobrar.count ?? 0,
    clientes: clientes.count ?? 0,
  }
}