import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createApiHandler } from '../lib/http.js'
import { DataSpaceStore } from '../lib/store.js'

test('HTTP API: spaces, upload, list, download, reveal, remove and error codes', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-data-space-http-'))
  const store = await DataSpaceStore.open({ stateDir: path.join(dir, 'state') })
  const handler = createApiHandler({
    store, maxUploadBytes: 32, revealFile: async () => true,
    getBackfill: () => ({ running: false, processed: 1, total: 1, found: 2, failed: 0 }),
    logger: null,
  })
  const server = http.createServer((request, response) => { void handler(request, response) })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const base = `http://127.0.0.1:${port}/api/data-space`
  const json = async (route, init) => {
    const response = await fetch(base + route, init)
    const payload = await response.json()
    return { status: response.status, payload, headers: response.headers }
  }
  try {
    let result = await json('/overview')
    assert.equal(result.status, 200)
    assert.equal(result.payload.overview.spaces.length, 1)
    assert.equal(result.payload.overview.backfill.total, 1)
    assert.equal(result.payload.overview.maxUploadBytes, 32)

    result = await json('/spaces/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: '参考资料' }) })
    assert.equal(result.status, 200)
    const spaceId = result.payload.space.id
    assert.equal(result.payload.space.kind, 'user')

    const upload = await json('/upload?' + new URLSearchParams({ spaceId, name: '../报告 2026.txt' }), { method: 'POST', body: Buffer.from('hello world') })
    assert.equal(upload.status, 200)
    const uploaded = upload.payload.file
    assert.equal(uploaded.name, '.._报告 2026.txt')
    assert.equal(uploaded.kind, 'upload')
    assert.ok(uploaded.path.startsWith(path.join(dir, 'state', 'uploads', spaceId) + path.sep))

    const list = await json('/files?' + new URLSearchParams({ spaceId }))
    assert.equal(list.status, 200)
    assert.equal(list.payload.total, 1)
    assert.equal(list.payload.files[0].mimeType, 'text/plain')
    assert.equal(list.payload.files[0].typeGroup, 'doc')
    assert.equal(list.payload.files[0].exists, true)
    assert.equal(list.payload.typeCounts.doc, 1)
    assert.equal(list.payload.typeCounts.image, 0)

    const onlyDocs = await json('/files?' + new URLSearchParams({ spaceId, typeGroup: 'doc' }))
    assert.equal(onlyDocs.status, 200)
    assert.equal(onlyDocs.payload.total, 1)
    assert.equal(onlyDocs.payload.typeGroup, 'doc')
    assert.equal(onlyDocs.payload.files[0].name, uploaded.name)
    assert.equal(onlyDocs.payload.typeCounts.doc, 1)
    const onlyImages = await json('/files?' + new URLSearchParams({ spaceId, typeGroup: 'image' }))
    assert.equal(onlyImages.status, 200)
    assert.equal(onlyImages.payload.total, 0)
    assert.equal(onlyImages.payload.typeCounts.doc, 1)
    assert.equal(onlyImages.payload.typeCounts.image, 0)
    const badType = await json('/files?' + new URLSearchParams({ spaceId, typeGroup: 'unknown' }))
    assert.equal(badType.status, 400)
    assert.equal(badType.payload.error.code, 'INVALID_FILE_TYPE')

    const future = Date.now() + 86400000
    const dateFiltered = await json('/files?' + new URLSearchParams({ spaceId, from: String(future), to: String(future + 1000) }))
    assert.equal(dateFiltered.status, 200)
    assert.equal(dateFiltered.payload.total, 0)
    assert.equal(dateFiltered.payload.typeCounts.doc, 0)
    const filteredNone = await json('/files?' + new URLSearchParams({ spaceId, typeGroup: 'doc', from: String(future), to: String(future + 1000) }))
    assert.equal(filteredNone.status, 200)
    assert.equal(filteredNone.payload.total, 0)
    const invalidDate = await json('/files?' + new URLSearchParams({ spaceId, from: '20', to: '10' }))
    assert.equal(invalidDate.status, 400)
    assert.equal(invalidDate.payload.error.code, 'INVALID_DATE_RANGE')

    const raw = await fetch(base + '/file?id=' + encodeURIComponent(uploaded.id))
    assert.equal(raw.status, 200)
    assert.equal(raw.headers.get('content-type'), 'application/octet-stream')
    assert.match(raw.headers.get('content-disposition'), /^attachment;/)
    assert.equal(await raw.text(), 'hello world')

    result = await json('/files/reveal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: uploaded.id }) })
    assert.equal(result.status, 200)
    assert.equal(result.payload.revealed, true)

    result = await json('/upload?spaceId=generated&name=x.txt', { method: 'POST', body: Buffer.from('x') })
    assert.equal(result.status, 400)
    assert.equal(result.payload.error.code, 'SPACE_SYSTEM')

    result = await json('/upload?' + new URLSearchParams({ spaceId, name: 'too-big.bin' }), { method: 'POST', body: Buffer.alloc(40, 1) })
    assert.equal(result.status, 413)
    assert.equal(result.payload.error.code, 'FILE_TOO_LARGE')
    assert.equal((await json('/files?' + new URLSearchParams({ spaceId }))).payload.total, 1)

    result = await json('/overview', { method: 'DELETE' })
    assert.equal(result.status, 405)
    assert.equal(result.headers.get('allow'), 'GET')

    result = await json('/files?' + new URLSearchParams({ spaceId: 'nope' }))
    assert.equal(result.status, 404)
    assert.equal(result.payload.error.code, 'SPACE_NOT_FOUND')

    result = await json('/spaces/rename', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: spaceId, name: '毕业资料' }) })
    assert.equal(result.payload.space.name, '毕业资料')

    result = await json('/files/remove', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: uploaded.id }) })
    assert.equal(result.status, 200)
    assert.equal(result.payload.storedFileRemoved, true)
    await assert.rejects(() => fs.stat(uploaded.path), error => error.code === 'ENOENT')

    result = await json('/spaces/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: spaceId }) })
    assert.equal(result.status, 200)
    assert.equal(result.payload.removedFiles, 0)

    result = await json('/overview')
    assert.equal(result.payload.overview.spaces.length, 1)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await fs.rm(dir, { recursive: true, force: true })
  }
})
