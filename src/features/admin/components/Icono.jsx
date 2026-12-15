const TRAZOS = {
  inicio: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  venta: 'M3 4h2l2.5 11h11L21 7H6M9 20h.01M17 20h.01',
  caja: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  chip: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  clientes: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 4a4 4 0 010 7M18 15a7 7 0 014 6',
  factura: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
  abono: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6 9v.01M18 15v.01',
  orden: 'M16 4.168a4 4 0 011.416.577m2.583 1.028a4 4 0 01-1.416 1.577m0 0a4 4 0 01-5.583 1.577M8 4l-4 4m0 0l-4 4m4-4m4 4l4 4m4-4m-4 4v3m0 0l4 4m4-4m-4-4V4',
  diagnostico: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  entrega: 'M7 7h10v10a2 2 0 01-2 2H9a2 2 0 01-2-2V9zM7 11V7a2 2 0 012-2h6a2 2 0 012 2v4M9 9h6v6H9z',
  repuesto: 'M19 11H5m14 0a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
}

export default function Icono({ nombre, tamano = 20 }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}