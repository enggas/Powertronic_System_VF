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
      .select(`
        id_factura,
        total_cs,
        pagos_factura(abono_total)
      `)
      .eq('cancelada', false)
      .eq('anulada', false),
    supabase.from('cliente').select('cliente_id', { count: 'exact', head: true }),
  ])

  const fallo = respuestas.find((r) => r.error)
  if (fallo) throw fallo.error

  const [hoy, facturasPorCobrar, clientes] = respuestas

  const numero = (valor) => Number(valor || 0)
  const porCobrar = (facturasPorCobrar.data ?? []).filter((f) => {
    const total = numero(f.total_cs)
    const abonos = f.pagos_factura?.reduce(
      (sum, p) => sum + numero(p.abono_total),
      0
    ) ?? 0
    return total - abonos > 0
  }).length

  return {
    totalHoy: hoy.data.reduce((suma, f) => suma + Number(f.total_cs), 0),
    facturasHoy: hoy.data.length,
    porCobrar,
    clientes: clientes.count ?? 0,
  }
}