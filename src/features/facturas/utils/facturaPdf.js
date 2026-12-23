import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatoMoneda, formatoFecha } from '../../productos/utils/formato'
import { obtenerEstadoFactura } from '../../vendedor/utils/estadoFactura'
import { normalizarArticulosFactura, calcularSaldoFactura } from './articulosFactura'

/* --------------------------------------------------------------------------
   Generación del PDF de una factura (solo lectura: no modifica registros).

   Usa los datos reales de la factura obtenidos con
   obtenerDetalleFactura(): cabecera Powertronic, número, fecha, estado,
   cliente, vendedor, sucursal, artículos vendidos con cantidades y precios,
   subtotal, IVA, total en córdobas y en dólares cuando existe tasa de
   cambio.
   -------------------------------------------------------------------------- */

const dolares = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const formatoDolar = (valor) => dolares.format(Number(valor) || 0)

const AZUL_900 = [11, 31, 58] // #0b1f3a (paleta Powertronic)
const AZUL_700 = [26, 65, 120] // #1a4178
const GRIS_500 = [107, 114, 128]
const GRIS_200 = [229, 231, 235]

const TEXTO_ESTADO = {
  anulada: 'ANULADA',
  cancelada: 'CANCELADA (PAGADA)',
  pendiente: 'PENDIENTE',
}

function sanitizarNombreArchivo(texto) {
  return String(texto || 'factura')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()
}

/**
 * Genera y descarga el PDF de la factura recibida.
 * @param {object} factura Factura con det_ventas y pagos_factura (ver obtenerDetalleFactura).
 * @returns {string} nombre del archivo generado.
 */
export function generarPdfFactura(factura) {
  if (!factura) throw new Error('No hay factura para generar el PDF.')

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const margen = 14
  const anchoUtil = 210 - margen * 2
  let y = 0

  // ==================== Cabecera ====================
  doc.setFillColor(...AZUL_900)
  doc.rect(0, 0, 210, 34, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('POWERTRONIC', margen, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text('Tecnología, ventas y servicio técnico', margen, 21)
  doc.text('Nicaragua', margen, 26)

  const estado = obtenerEstadoFactura(factura)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('FACTURA DE VENTA', 210 - margen, 13, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text(`N°: ${factura.num_factura || factura.id_factura}`, 210 - margen, 20, { align: 'right' })
  doc.text(`Fecha: ${formatoFecha(factura.fecha_creacion)}`, 210 - margen, 26, { align: 'right' })

  y = 42

  // ==================== Estado ====================
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(...AZUL_700)
  doc.text(`Estado: ${TEXTO_ESTADO[estado.clave] ?? estado.texto}`, margen, y)
  if (estado.clave === 'anulada' && factura.motivo_anulacion) {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...GRIS_500)
    const motivo = doc.splitTextToSize(`Motivo de anulación: ${factura.motivo_anulacion}`, anchoUtil - 40)
    doc.text(motivo, margen + 62, y)
    y += Math.max(0, (motivo.length - 1) * 4)
  }
  y += 6

  // ==================== Cliente / Vendedor / Sucursal ====================
  const cliente = factura.cliente
  const vendedor = factura.perfiles
  const sucursal = factura.sucursal
  const nombreCliente = [cliente?.nombres, cliente?.apellidos].filter(Boolean).join(' ') || 'Cliente general'
  const datosCliente = [cliente?.empresa, cliente?.telefono, cliente?.direccion].filter(Boolean).join(' · ')
  const nombreVendedor = [vendedor?.nombre, vendedor?.apellidos].filter(Boolean).join(' ') || '—'

  const bloques = [
    { titulo: 'CLIENTE', lineas: [nombreCliente, datosCliente].filter(Boolean) },
    { titulo: 'VENDEDOR', lineas: [nombreVendedor] },
    {
      titulo: 'SUCURSAL / PAGO',
      lineas: [sucursal?.nombre_sucursal, factura.tipo_pagos?.nombre].filter(Boolean),
    },
  ]

  const anchoBloque = anchoUtil / 3
  bloques.forEach((bloque, indice) => {
    const x = margen + indice * anchoBloque
    doc.setFillColor(242, 246, 251) // azul-50
    doc.setDrawColor(...GRIS_200)
    doc.roundedRect(x, y, anchoBloque - 4, 24, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(...AZUL_700)
    doc.text(bloque.titulo, x + 4, y + 6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(31, 41, 51)
    let yy = y + 11
    bloque.lineas.slice(0, 3).forEach((linea) => {
      const texto = doc.splitTextToSize(String(linea), anchoBloque - 12)
      doc.text(texto[0], x + 4, yy)
      yy += 4.5
    })
  })
  y += 32

  // ==================== Artículos ====================
  const articulos = normalizarArticulosFactura(factura)
  const filas = articulos.map((articulo) => {
    const descripcion = [articulo.nombre, articulo.detalle].filter(Boolean).join(' · ')
    const serial = articulo.serial ? `Serial: ${articulo.serial}` : ''
    return [
      String(articulo.cantidad),
      descripcion + (serial ? `\n${serial}` : ''),
      formatoMoneda(articulo.precioUnitario),
      formatoMoneda(articulo.totalCs),
    ]
  })

  autoTable(doc, {
    startY: y,
    head: [['Cant.', 'Descripción', 'P. unitario', 'Subtotal']],
    body: filas.length
      ? filas
      : [['—', 'Sin artículos registrados en la factura', '—', '—']],
    theme: 'striped',
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5, textColor: [31, 41, 51] },
    headStyles: { fillColor: AZUL_900, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [242, 246, 251] },
    columnStyles: {
      0: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 32, halign: 'right' },
    },
    margin: { left: margen, right: margen },
  })

  y = doc.lastAutoTable.finalY + 8

  // ==================== Totales ====================
  const { abonados, saldo } = calcularSaldoFactura(factura)
  const tasa = Number(factura.tasa_cambio) || 0

  const cajas = [
    { etiqueta: 'Subtotal', valor: formatoMoneda(factura.subtotal_cs) },
    { etiqueta: 'IVA (15%)', valor: formatoMoneda(factura.iva) },
    { etiqueta: 'Total', valor: formatoMoneda(factura.total_cs), destacado: true },
  ]
  if (tasa > 0) {
    cajas.push({ etiqueta: `Total US$ (tasa ${tasa})`, valor: formatoDolar(factura.total_d) })
  }

  const anchoCaja = 42
  const xInicio = 210 - margen - cajas.length * (anchoCaja + 4) + 4
  cajas.forEach((caja, indice) => {
    const x = xInicio + indice * (anchoCaja + 4)
    if (caja.destacado) {
      doc.setFillColor(...AZUL_900)
      doc.setTextColor(255, 255, 255)
    } else {
      doc.setFillColor(242, 246, 251)
      doc.setTextColor(31, 41, 51)
    }
    doc.roundedRect(x, y, anchoCaja, 18, 2, 2, 'F')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.text(caja.etiqueta, x + anchoCaja / 2, y + 6, { align: 'center' })
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.text(caja.valor, x + anchoCaja / 2, y + 13, { align: 'center' })
  })
  y += 26

  // ==================== Pagos ====================
  if (abonados > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...GRIS_500)
    doc.text(
      `Abonos registrados: ${formatoMoneda(abonados)} · Saldo pendiente: ${formatoMoneda(saldo)}`,
      margen,
      y,
    )
    y += 8
  }

  // ==================== Pie ====================
  doc.setDrawColor(...GRIS_200)
  doc.line(margen, 282, 210 - margen, 282)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...GRIS_500)
  doc.text(
    'Powertronic · Este documento es un comprobante de la venta registrada en el sistema.',
    105,
    287,
    { align: 'center' },
  )

  const nombreArchivo = `factura-${sanitizarNombreArchivo(factura.num_factura || factura.id_factura)}.pdf`
  doc.save(nombreArchivo)
  return nombreArchivo
}
