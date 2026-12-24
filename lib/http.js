import { createReadStream } from 'node:fs'
import fs from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { StoreError } from './store.js'

export const API_PREFIX = '/api/data-space'
const MAX_JSON_BYTES = 64 * 1024

export class RequestError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'RequestError'
    this.code = code
    this.status = status
  }
}

function sendJson(response, status, payload, extraHeaders = {}) {
  if (response.headersSent) return
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  })
  response.end(body)
}

function sendMethodNotAllowed(response, allow) {
  sendJson(response, 405, {
    ok: false,
    error: { code: 'METHOD_NOT_ALLOWED', message: '不支持的请求方法。' },
  }, { allow })
}

function errorStatus(error) {
  if (typeof error?.status === 'number') return error.status
  return 500
}

function errorPayload(error) {
  if (error instanceof StoreError || error instanceof RequestError) {
    return { code: error.code || 'ERROR', message: error.message || '操作失败。' }
  }
  return { code: 'INTERNAL_ERROR', message: '处理请求时发生内部错误。' }
}

async function readJsonBody(request) {
  const declared = Number(request.headers['content-length'] || 0)
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
    request.resume()
    throw new RequestError(413, 'REQUEST_TOO_LARGE', '请求内容过大。')
  }
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_JSON_BYTES) throw new RequestError(413, 'REQUEST_TOO_LARGE', '请求内容过大。')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  let body
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch {
    throw new RequestError(400, 'INVALID_JSON', '请求内容必须是有效的 JSON。')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(400, 'INVALID_JSON', '请求内容必须是一个 JSON 对象。')
  }
  return body
}

function humanBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function requireId(body, key = 'id') {
  if (typeof body[key] !== 'string' || body[key].trim() === '') {
    throw new RequestError(400, 'INVALID_REQUEST', '缺少有效的标识。')
  }
  return body[key]
}

function contentDisposition(name) {
  const fallback = name.replace(/[^\x20-\x7e]/gu, '_').replace(/["\\]/gu, '_').slice(0, 120) || 'download'
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

async function serveFile(request, response, url, store) {
  const id = url.searchParams.get('id')
  if (!id) throw new RequestError(400, 'INVALID_REQUEST', '缺少文件标识。')
  const file = store.requireFile(id)
  let stat
  try { stat = await fs.stat(file.path) } catch { throw new StoreError('FILE_MISSING', '文件已不在原位置，可能已被移动或删除。', 404) }
  if (!stat.isFile()) throw new StoreError('FILE_MISSING', '文件已不在原位置，可能已被移动或删除。', 404)
  response.writeHead(200, {
    'content-type': 'application/octet-stream',
    'content-length': stat.size,
    'content-disposition': contentDisposition(file.name),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "sandbox; default-src 'none'",
  })
  try {
    await pipeline(createReadStream(file.path), response)
  } catch (error) {
    if (!response.destroyed) response.destroy()
    if (error?.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw error
  }
}

async function receiveUpload(request, store, spaceId, name, maxUploadBytes) {
  const space = store.overview().spaces.find(candidate => candidate.id === spaceId)
  if (!space) throw new StoreError('SPACE_NOT_FOUND', '找不到这个空间，它可能已被删除。', 404)
  if (space.readonly) throw new StoreError('SPACE_SYSTEM', '「DSH 生成」是系统空间，不能上传资料。', 400)
  const declared = Number(request.headers['content-length'] || 0)
  if (Number.isFinite(declared) && declared > maxUploadBytes) {
    request.resume()
    throw new RequestError(413, 'FILE_TOO_LARGE', `文件超过 ${humanBytes(maxUploadBytes)} 的单文件上限。`)
  }
  const tempPath = store.makeTempUploadPath()
  let handle
  let size = 0
  let overflow = false
  try {
    handle = await fs.open(tempPath, 'wx')
    for await (const chunk of request) {
      if (overflow) continue
      size += chunk.length
      if (size > maxUploadBytes) {
        overflow = true
        continue
      }
      await handle.write(chunk)
    }
    await handle.close()
    handle = undefined
    if (overflow) {
      await fs.rm(tempPath, { force: true }).catch(() => {})
      throw new RequestError(413, 'FILE_TOO_LARGE', `文件超过 ${humanBytes(maxUploadBytes)} 的单文件上限。`)
    }
    return await store.addUpload({ spaceId, name, tempPath })
  } catch (error) {
    if (handle) await handle.close().catch(() => {})
    await fs.rm(tempPath, { force: true }).catch(() => {})
    throw error
  }
}

/**
 * Build the authenticated HTTP handler mounted at /api/data-space by the Host
 * plugin. `getBackfill` supplies the current backfill progress snapshot.
 */
export function createApiHandler({
  store, maxUploadBytes = 256 * 1024 * 1024, revealFile = async () => false, getBackfill = () => null, logger = null,
}) {
  return async function handleDataSpaceRequest(request, response) {
    try {
      const url = new URL(request.url || '/', 'http://localhost')
      if (url.pathname !== API_PREFIX && !url.pathname.startsWith(`${API_PREFIX}/`)) {
        sendJson(response, 404, { ok: false, error: { code: 'NOT_FOUND', message: '找不到请求的资料空间接口。' } })
        return
      }
      const subpath = url.pathname.slice(API_PREFIX.length) || '/'
      if (subpath === '/overview' || subpath === '/state') {
        if (request.method !== 'GET') return sendMethodNotAllowed(response, 'GET')
        sendJson(response, 200, {
          ok: true,
          overview: {
            ...store.overview(),
            maxUploadBytes,
            backfill: getBackfill(),
          },
        })
        return
      }
      if(subpath==='/library'&&request.method==='POST')return sendJson(response,200,{ok:true,...await store.library(await readJsonBody(request))})
      if (subpath === '/files') {
        if (request.method !== 'GET') return sendMethodNotAllowed(response, 'GET')
        const fromRaw = url.searchParams.get('from')
        const toRaw = url.searchParams.get('to')
        const from = fromRaw === null || fromRaw === '' ? undefined : Number(fromRaw)
        const to = toRaw === null || toRaw === '' ? undefined : Number(toRaw)
        if ((from !== undefined && !Number.isFinite(from)) || (to !== undefined && !Number.isFinite(to))) {
          throw new RequestError(400, 'INVALID_DATE_RANGE', '日期筛选参数无效。')
        }
        if (from !== undefined && to !== undefined && from > to) {
          throw new RequestError(400, 'INVALID_DATE_RANGE', '开始日期不能晚于结束日期。')
        }
        const result = await store.listFiles({
          spaceId: url.searchParams.get('spaceId') || 'generated',
          query: url.searchParams.get('q') || '',
          offset: url.searchParams.get('offset') || 0,
          limit: url.searchParams.get('limit') || 100,
          ...(from !== undefined ? { from } : {}),
          ...(to !== undefined ? { to } : {}),
          ...(url.searchParams.get('typeGroup') ? { typeGroup: url.searchParams.get('typeGroup') } : {}),
        })
        sendJson(response, 200, { ok: true, ...result })
        return
      }
      if (subpath === '/file') {
        if (request.method !== 'GET') return sendMethodNotAllowed(response, 'GET')
        await serveFile(request, response, url, store)
        return
      }
      if (subpath === '/upload') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const file = await receiveUpload(
          request, store, url.searchParams.get('spaceId') || '', url.searchParams.get('name') || '', maxUploadBytes,
        )
        sendJson(response, 200, { ok: true, file })
        return
      }
      if (subpath === '/spaces/create') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const body = await readJsonBody(request)
        const space = await store.createSpace(body.name)
        sendJson(response, 200, { ok: true, space })
        return
      }
      if (subpath === '/spaces/rename') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const body = await readJsonBody(request)
        const space = await store.renameSpace(requireId(body), body.name)
        sendJson(response, 200, { ok: true, space })
        return
      }
      if (subpath === '/spaces/delete') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const body = await readJsonBody(request)
        const result = await store.deleteSpace(requireId(body))
        sendJson(response, 200, { ok: true, ...result })
        return
      }
      if (subpath === '/files/remove') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const body = await readJsonBody(request)
        const result = await store.removeFile(requireId(body))
        sendJson(response, 200, { ok: true, ...result })
        return
      }
      if (subpath === '/files/reveal') {
        if (request.method !== 'POST') return sendMethodNotAllowed(response, 'POST')
        const body = await readJsonBody(request)
        const file = store.requireFile(requireId(body))
        let stat
        try { stat = await fs.stat(file.path) } catch { throw new StoreError('FILE_MISSING', '文件已不在原位置，无法在文件夹中显示。', 404) }
        if (!stat.isFile()) throw new StoreError('FILE_MISSING', '文件已不在原位置，无法在文件夹中显示。', 404)
        const revealed = await revealFile(file.path)
        if (!revealed) throw new RequestError(501, 'REVEAL_UNAVAILABLE', '当前环境无法打开文件管理器，请复制路径手动定位。')
        sendJson(response, 200, { ok: true, revealed: true })
        return
      }
      sendJson(response, 404, { ok: false, error: { code: 'NOT_FOUND', message: '找不到请求的资料空间接口。' } })
    } catch (error) {
      if (response.headersSent) {
        if (!response.writableEnded) response.end()
        return
      }
      if (error instanceof StoreError || error instanceof RequestError) {
        sendJson(response, errorStatus(error), { ok: false, error: errorPayload(error) })
        return
      }
      logger?.warn?.(`data-space: HTTP request failed: ${error instanceof Error ? error.stack || error.message : String(error)}`)
      sendJson(response, 500, { ok: false, error: errorPayload(error) })
    }
  }
}
