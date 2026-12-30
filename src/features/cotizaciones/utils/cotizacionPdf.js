import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatoFecha, formatoMoneda, formatoDolar } from '../../productos/utils/formato'
import { equivalenteDolar, nombreCliente, nombreVendedor, TIPOS_ARTICULO } from './cotizacion'

/* --------------------------------------------------------------------------
   PDF descargable de cotización.
   Distribución basada en el documento de referencia, adaptada a la identidad
   visual de Powertronic (azul oscuro, blanco y gris). Solo lectura.
   -------------------------------------------------------------------------- */

const AZUL_900 = [11, 31, 58] // #0b1f3a
const AZUL_700 = [26, 65, 120] // #1a4178
const AZUL_50 = [242, 246, 251] // #f2f6fb
const GRIS_500 = [107, 114, 128]
const GRIS_200 = [229, 231, 235]

const sanitizar = (texto) =>
  String(texto || 'cotizacion')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()

const par = (etiqueta, valor) => `${etiqueta}: ${valor || '—'}`

/**
 * Genera y descarga el PDF de la cotización recibida.
 * @param {object} cotizacion Cabecera + det_cotizacion + cliente + perfiles + sucursal.
 * @returns {string} Nombre del archivo generado.
 */
export function generarPdfCotizacion(cotizacion) {
  if (!cotizacion) throw new Error('No hay cotización para generar el PDF.')

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const margen = 14
  const anchoUtil = 210 - margen * 2
  const tasa = Number(cotizacion.tasa_cambio) || 36.8

  // ==================== Cabecera ====================
  doc.setFillColor(...AZUL_900)
  doc.rect(0, 0, 210, 32, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(21)
  doc.text('powertronic', margen, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text('Ventas, servicio técnico y soluciones informáticas', margen, 21)
  doc.text('Nicaragua', margen, 26)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('COTIZACIÓN', 210 - margen, 13, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`N°: ${cotizacion.num_cotizacion || cotizacion.id_cotizacion}`, 210 - margen, 20, {
    align: 'right',
  })
  doc.text(`Fecha: ${formatoFecha(cotizacion.fecha_creacion)}`, 210 - margen, 25, { align: 'right' })

  let y = 39

  // ==================== Cliente / Datos del vendedor ====================
  const cliente = cotizacion.cliente ?? {}
  const vendedor = cotizacion.perfiles ?? {}
  const sucursal = cotizacion.sucursal ?? {}

  const bloques = [
    {
      titulo: 'CLIENTE',
      lineas: [
        par('Nombre', nombreCliente(cliente)),
        par('Dirección', cliente.direccion),
        par('Teléfono', cliente.telefono),
        par('Empresa', cliente.empresa),
        par('Email', cotizacion.cliente_email),
      ],
    },
    {
      titulo: 'DATOS DEL VENDEDOR',
      lineas: [
        par('Fecha', formatoFecha(cotizacion.fecha_creacion)),
        par('Vendedor', nombreVendedor(vendedor)),
        par('Plaza', sucursal.nombre_sucursal),
        par('Celular', cotizacion.vendedor_celular || vendedor.telefono),
        par('CE', cotizacion.vendedor_correo),
      ],
    },
  ]

  const anchoBloque = (anchoUtil - 4) / 2
  bloques.forEach((bloque, indice) => {
    const x = margen + indice * (anchoBloque + 4)
    doc.setFillColor(...AZUL_50)
    doc.setDrawColor(...GRIS_200)
    doc.roundedRect(x, y, anchoBloque, 36, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...AZUL_700)
    doc.text(bloque.titulo, x + 4, y + 6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(31, 41, 51)
    bloque.lineas.forEach((linea, fila) => {
      const cortado = doc.splitTextToSize(linea, anchoBloque - 8)
      doc.text(cortado, x + 4, y + 12 + fila * 4.8)
    })
  })

  // ==================== Artículos ====================
  const filas = (cotizacion.det_cotizacion ?? []).map((item) => {
    const precioCs = Number(item.precio_unitario_cs) || 0
    const totalCs = Number(item.total_cs) || 0
    const descripcion = [
      item.descripcion,
      item.serial ? `Serial: ${item.serial}` : '',
      TIPOS_ARTICULO[item.tipo] ?? '',
    ]
      .filter(Boolean)
      .join('\n')

    return [
      String(item.cantidad),
      descripcion,
      `${formatoMoneda(precioCs)}\n${formatoDolar(equivalenteDolar(precioCs, tasa))}`,
      `${formatoMoneda(totalCs)}\n${formatoDolar(equivalenteDolar(totalCs, tasa))}`,
    ]
  })

  autoTable(doc, {
    startY: y + 42,
    margin: { left: margen, right: margen },
    head: [['Cantidad', 'Descripción', 'Precio unitario', 'Total']],
    body: filas.length
      ? filas
      : [['—', 'Sin artículos registrados', '—', '—']],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.4,
      lineColor: GRIS_200,
      lineWidth: 0.2,
      textColor: [31, 41, 51],
      valign: 'top',
    },
    headStyles: {
      fillColor: AZUL_700,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: { fillColor: AZUL_50 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 17 },
      1: { cellWidth: 93 },
      2: { halign: 'right', cellWidth: 36 },
      3: { halign: 'right', cellWidth: 36 },
    },
  })

  y = doc.lastAutoTable.finalY + 6

  // ==================== Totales ====================
  const anchoTotales = 82
  const xTotales = 210 - margen - anchoTotales
  const filasTotales = [
    ['Subtotal', formatoMoneda(cotizacion.subtotal_cs), formatoDolar(equivalenteDolar(cotizacion.subtotal_cs, tasa))],
    ['Envío', formatoMoneda(cotizacion.envio_cs), formatoDolar(equivalenteDolar(cotizacion.envio_cs, tasa))],
    ['Descuento', `- ${formatoMoneda(cotizacion.descuento_cs)}`, `- ${formatoDolar(equivalenteDolar(cotizacion.descuento_cs, tasa))}`],
    ['IVA (15 %)', formatoMoneda(cotizacion.iva), formatoDolar(equivalenteDolar(cotizacion.iva, tasa))],
  ]

  doc.setFontSize(8.5)
  filasTotales.forEach(([etiqueta, cs, usd], indice) => {
    const filaY = y + indice * 9
    doc.setDrawColor(...GRIS_200)
    doc.rect(xTotales, filaY, anchoTotales, 9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...AZUL_900)
    doc.text(etiqueta, xTotales + 3, filaY + 4)
    doc.setFont('helvetica', 'normal')
    doc.text(cs, xTotales + anchoTotales - 3, filaY + 4, { align: 'right' })
    doc.setTextColor(...GRIS_500)
    doc.setFontSize(7.2)
    doc.text(usd, xTotales + anchoTotales - 3, filaY + 7.6, { align: 'right' })
    doc.setFontSize(8.5)
  })

  const totalY = y + filasTotales.length * 9
  doc.setFillColor(...AZUL_900)
  doc.rect(xTotales, totalY, anchoTotales, 8, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(255, 255, 255)
  doc.text('TOTAL', xTotales + 3, totalY + 5.5)
  doc.text(formatoMoneda(cotizacion.total_cs), xTotales + anchoTotales - 3, totalY + 5.5, {
    align: 'right',
  })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...AZUL_700)
  doc.text(`T/C: C$ ${tasa.toFixed(2)}`, xTotales, totalY + 13)
  doc.text(
    `Equivalente total: ${formatoDolar(cotizacion.total_d)}`,
    xTotales + anchoTotales,
    totalY + 13,
    { align: 'right' },
  )

  y = totalY + 18

  // ==================== Pie: datos de la sucursal y vigencia ====================
  if (y > 245) {
    doc.addPage()
    y = 20
  }

  doc.setFillColor(...AZUL_50)
  doc.setDrawColor(...AZUL_700)
  doc.roundedRect(margen, y, anchoUtil, 26, 2, 2, 'FD')
  doc.setTextColor(...AZUL_900)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(sucursal.nombre_sucursal || 'Powertronic', 210 / 2, y + 7, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  if (sucursal.direccion) doc.text(sucursal.direccion, 210 / 2, y + 12.5, { align: 'center' })
  if (sucursal.telefono) doc.text(`Teléfonos: ${sucursal.telefono}`, 210 / 2, y + 17.5, { align: 'center' })
  doc.setFontSize(7.5)
  doc.setTextColor(...GRIS_500)
  doc.text(
    'Esta cotización es válida solamente por quince días a partir de su fecha de emisión.',
    210 / 2,
    y + 23,
    { align: 'center' },
  )

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...AZUL_700)
  doc.text('Powertronic que Piensa en Usted', 210 / 2, y + 34, { align: 'center' })

  const archivo = `cotizacion-${sanitizar(cotizacion.num_cotizacion || cotizacion.id_cotizacion)}.pdf`
  doc.save(archivo)
  return archivo
}
