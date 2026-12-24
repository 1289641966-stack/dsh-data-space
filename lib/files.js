import path from 'node:path'

const MIME = new Map(Object.entries({
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.csv': 'text/csv',
  '.tsv': 'text/tab-separated-values',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.yaml': 'application/yaml',
  '.yml': 'application/yaml',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.cjs': 'text/javascript',
  '.ts': 'text/typescript',
  '.tsx': 'text/typescript',
  '.jsx': 'text/javascript',
  '.py': 'text/x-python',
  '.ps1': 'text/plain',
  '.tex': 'text/x-tex',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.zip': 'application/zip',
  '.gz': 'application/gzip',
  '.tgz': 'application/gzip',
  '.tar': 'application/x-tar',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.exe': 'application/vnd.microsoft.portable-executable',
}))

/** MIME type guessed from a display name; never trusted as a serving type. */
export function mimeTypeForName(name) {
  const lower = typeof name === 'string' ? name.toLowerCase() : ''
  return MIME.get(path.extname(lower)) ?? 'application/octet-stream'
}

/** Human-facing file category used by the page badge. */
export function fileCategory(name) {
  const ext = path.extname(typeof name === 'string' ? name.toLowerCase() : '').slice(1)
  if (!ext) return 'FILE'
  if (['pdf'].includes(ext)) return 'PDF'
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'DOC'
  if (['xls', 'xlsx', 'ods', 'csv', 'tsv'].includes(ext)) return 'XLS'
  if (['ppt', 'pptx', 'odp'].includes(ext)) return 'PPT'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico'].includes(ext)) return 'IMG'
  if (['zip', 'rar', '7z', 'gz', 'tgz', 'tar', 'bz2', 'xz'].includes(ext)) return 'ZIP'
  if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'ps1', 'sh', 'json', 'yaml', 'yml', 'html', 'css', 'tex', 'c', 'cpp', 'h', 'java', 'go', 'rs'].includes(ext)) return 'CODE'
  if (['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(ext)) return 'AUDIO'
  if (['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext)) return 'VIDEO'
  return ext.slice(0, 5).toUpperCase()
}

/**
 * Stable category key used for the type-grouped file list. The browser
 * receives this key and supplies its localized heading; keeping it on the
 * Host makes grouping deterministic for every locale and both UI surfaces.
 */
export function fileTypeGroup(name) {
  const ext = path.extname(typeof name === 'string' ? name.toLowerCase() : '').slice(1)
  if (!ext) return 'other'
  if (ext === 'pdf') return 'pdf'
  if (['doc', 'docx', 'docm', 'dotx', 'odt', 'rtf', 'txt', 'md', 'markdown', 'tex'].includes(ext)) return 'doc'
  if (['xls', 'xlsx', 'xlsm', 'xlsb', 'xltx', 'ods', 'csv', 'tsv'].includes(ext)) return 'sheet'
  if (['ppt', 'pptx', 'pptm', 'potx', 'odp'].includes(ext)) return 'slides'
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'tif', 'tiff', 'heic'].includes(ext)) return 'image'
  if (['zip', 'rar', '7z', 'gz', 'tgz', 'tar', 'bz2', 'xz'].includes(ext)) return 'archive'
  if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'ps1', 'sh', 'bat', 'cmd', 'json', 'yaml', 'yml', 'html', 'htm', 'css', 'scss', 'less', 'xml', 'c', 'cpp', 'h', 'hpp', 'java', 'go', 'rs', 'rb', 'php', 'sql', 'kt', 'swift', 'cs', 'lua', 'r', 'toml', 'ini'].includes(ext)) return 'code'
  if (['mp3', 'wav', 'm4a', 'ogg', 'flac', 'aac', 'wma'].includes(ext)) return 'audio'
  if (['mp4', 'mov', 'webm', 'mkv', 'avi', 'm4v', 'wmv', 'flv'].includes(ext)) return 'video'
  return 'other'
}

/** All stable type-group keys accepted by the list API's type filter. */
export const FILE_TYPE_GROUPS = Object.freeze([
  'doc', 'sheet', 'slides', 'pdf', 'image', 'code', 'archive', 'audio', 'video', 'other',
])

/** Whether child resolves inside parent (or equals it). */
export function isInside(parent, child) {
  const rel = path.relative(path.resolve(parent), path.resolve(child))
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

/** Whether a display name has an image extension. */
export function isImageName(name) {
  return mimeTypeForName(name).startsWith('image/')
}

/** Normalize and validate a user-created space name. */
export function normalizeSpaceName(value) {
  const name = typeof value === 'string' ? value.normalize('NFC').replace(/\s+/gu, ' ').trim() : ''
  if (name === '') throw new Error('INVALID_SPACE_NAME')
  if ([...name].length > 40) throw new Error('SPACE_NAME_TOO_LONG')
  if (/[\u0000-\u001f\u007f]/u.test(name)) throw new Error('INVALID_SPACE_NAME')
  return name
}

/** Normalize an uploaded file's display name without retaining any directory part. */
export function normalizeUploadName(value) {
  let name = typeof value === 'string' ? value.normalize('NFC') : ''
  name = name.replace(/[\u0000-\u001f\u007f]/gu, '').replace(/[\\/]+/gu, '_').replace(/\s+/gu, ' ').trim()
  if (name === '.' || name === '..') name = ''
  if (name === '') name = '未命名文件'
  const chars = [...name]
  if (chars.length > 180) {
    const ext = path.extname(name).slice(0, 20)
    name = chars.slice(0, 180 - ext.length).join('') + ext
  }
  return name
}

/** Safe extension used only for the managed copy's internal on-disk name. */
export function safeUploadExtension(displayName) {
  const ext = path.extname(displayName).toLowerCase()
  if (!/^\.[a-z0-9]{1,16}$/u.test(ext)) return ''
  return ext
}
