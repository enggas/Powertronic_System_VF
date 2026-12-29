export function obtenerIniciales(perfil) {
  const partes = [perfil?.nombre, perfil?.apellidos]
    .filter(Boolean)
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!partes.length) return 'A'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}
