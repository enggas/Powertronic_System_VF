import { supabase } from '../../../config/supabaseClient'

const formatoMoneda = (valor) => Number(valor || 0)

/**
 * Lista todos los abonos realizados a una factura específica
 * ordenados de más reciente a más antiguo.
 */
export async function listarAbonosFactura(idFactura) {
  const { data, error } = await supabase
    .from('pagos_factura')
    .select('id_pago, id_factura, abono_total, fecha_creacion')
    .eq('id_factura', idFactura)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error
  return data ?? []
}

/**
 * Calcula el saldo pendiente de una factura:
 * total - suma de todos los abonos registrados.
 */
export async function calcularSaldoFactura(idFactura) {
  const { data: factura, error } = await supabase
    .from('factura')
    .select('id_factura, num_factura, total_cs, cancelada, anulada')
    .eq('id_factura', idFactura)
    .single()

  if (error) throw error

  if (factura.cancelada || factura.anulada) {
    return {
      id_factura: factura.id_factura,
      num_factura: factura.num_factura,
      total: 0,
      abonados: 0,
      saldo: 0,
      cancelada: factura.cancelada,
      anulada: factura.anulada,
      puedeAbonar: false,
    }
  }

  const { data: abonos, error: errorAbonos } = await supabase
    .from('pagos_factura')
    .select('abono_total')
    .eq('id_factura', idFactura)

  if (errorAbonos) throw errorAbonos

  const total = formatoMoneda(factura.total_cs)
  const abonados = abonos?.reduce(
    (sum, a) => sum + formatoMoneda(a.abono_total),
    0
  ) ?? 0
  const saldo = total - abonados

  return {
    id_factura: factura.id_factura,
    num_factura: factura.num_factura,
    total,
    abonados,
    saldo,
    cancelada: false,
    anulada: false,
    puedeAbonar: saldo > 0,
  }
}

/**
 * Registra un abono a una factura.
 * Valida que el monto sea mayor a 0 y que no exceda el saldo pendiente.
 */
export async function crearAbono(idFactura, monto) {
  const montoNumerico = Number(monto)

  if (!montoNumerico || montoNumerico <= 0) {
    throw new Error('El monto del abono debe ser mayor a 0.')
  }

  const saldo = await calcularSaldoFactura(idFactura)

  if (!saldo.puedeAbonar) {
    throw new Error('Esta factura no tiene saldo pendiente o está anulada.')
  }

  if (montoNumerico > saldo.saldo) {
    throw new Error(
      `El monto del abono (${formatoMoneda(montoNumerico)}) excede el saldo pendiente (${formatoMoneda(saldo.saldo)}).`
    )
  }

  const { data, error } = await supabase
    .from('pagos_factura')
    .insert([
      {
        id_factura: idFactura,
        abono_total: montoNumerico,
        fecha_creacion: new Date().toISOString(),
      },
    ])
    .select()
    .single()

  if (error) throw error

  return data
}

/**
 * Obtiene el historial completo de abonos de una factura con el saldo actualizado.
 */
export async function obtenerHistorialAbonos(idFactura) {
  const [saldo, abonos] = await Promise.all([
    calcularSaldoFactura(idFactura),
    listarAbonosFactura(idFactura),
  ])

  return {
    factura: saldo,
    abonos: abonos ?? [],
  }
}
