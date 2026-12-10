const FILES_PREFIX = '/api/files/'

// Clave de almacenamiento de un enlace servido por la app, o null si apunta a otro sitio.
export const storageKeyFromUrl = (url: string) => (url.startsWith(FILES_PREFIX) ? url.slice(FILES_PREFIX.length) : null)

// Un adjunto se acepta si vive en la carpeta privada de su registro o es un enlace https externo.
// Así nadie guarda un enlace javascript: que luego se abre desde el panel del administrador.
export const isAllowedAttachmentUrl = (url: string, ownFolder: string, options: { allowDataUrl?: boolean } = {}) => {
  if (/^https:\/\/[^\s]+$/i.test(url)) return true
  if (url.startsWith(`${FILES_PREFIX}private/${ownFolder}/`) && !url.includes('..')) return true
  // Comprobantes antiguos guardados como data URL antes de existir el almacenamiento.
  if (options.allowDataUrl && /^data:(image\/(png|jpeg|webp)|application\/pdf);base64,/.test(url)) return true
  return false
}
