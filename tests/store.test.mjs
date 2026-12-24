import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { DataSpaceStore, GENERATED_SPACE_ID, StoreError } from '../lib/store.js'
import { FILE_TYPE_GROUPS, fileTypeGroup } from '../lib/files.js'

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'dsh-data-space-store-'))
}
async function writeWithMtime(file, content, mtime) {
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, content, 'utf8')
  if (mtime) await fs.utimes(file, new Date(mtime), new Date(mtime))
}

test('spaces: create, validate, rename, persist and delete', async () => {
  const dir = await tempDir()
  try {
    const stateDir = path.join(dir, 'state')
    const store = await DataSpaceStore.open({ stateDir })
    let overview = store.overview()
    assert.equal(overview.spaces.length, 1)
    assert.equal(overview.spaces[0].id, GENERATED_SPACE_ID)
    assert.equal(overview.spaces[0].readonly, true)

    const space = await store.createSpace('  研究   资料 ')
    assert.equal(space.name, '研究 资料')
    await assert.rejects(() => store.createSpace('研究 资料'), error => error instanceof StoreError && error.code === 'SPACE_NAME_EXISTS')
    await assert.rejects(() => store.createSpace(''), error => error.code === 'INVALID_SPACE_NAME')
    await assert.rejects(() => store.createSpace('x'.repeat(41)), error => error.code === 'INVALID_SPACE_NAME')
    await assert.rejects(() => store.renameSpace(GENERATED_SPACE_ID, 'other'), error => error.code === 'SPACE_SYSTEM')

    const renamed = await store.renameSpace(space.id, '毕业论文')
    assert.equal(renamed.name, '毕业论文')
    assert.equal(store.overview().spaces.find(item => item.id === space.id).name, '毕业论文')

    const uploadTemp = store.makeTempUploadPath()
    await fs.writeFile(uploadTemp, 'hello', 'utf8')
    const uploaded = await store.addUpload({ spaceId: space.id, name: 'notes.txt', tempPath: uploadTemp })
    assert.equal(uploaded.kind, 'upload')
    assert.equal(uploaded.name, 'notes.txt')
    assert.equal(store.overview().spaces.find(item => item.id === space.id).count, 1)

    const reopened = await DataSpaceStore.open({ stateDir })
    assert.equal(reopened.overview().spaces.find(item => item.id === space.id).name, '毕业论文')
    assert.equal((await reopened.listFiles({ spaceId: space.id })).total, 1)

    const removed = await reopened.deleteSpace(space.id)
    assert.equal(removed.removedFiles, 1)
    await assert.rejects(() => fs.stat(uploaded.path), error => error.code === 'ENOENT')
    assert.equal(reopened.overview().spaces.length, 1)
    await assert.rejects(() => reopened.deleteSpace(GENERATED_SPACE_ID), error => error.code === 'SPACE_SYSTEM')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('generated files: record, ignore roots, update, sort, search and paginate', async () => {
  const dir = await tempDir()
  try {
    const stateDir = path.join(dir, 'state')
    const ignored = path.join(dir, 'ignored')
    const a = path.join(dir, 'workspace', 'a.txt')
    const b = path.join(dir, 'workspace', 'b.txt')
    const hidden = path.join(ignored, 'secret.txt')
    await writeWithMtime(a, 'a', Date.UTC(2026, 0, 1))
    await writeWithMtime(b, 'bb', Date.UTC(2026, 0, 2))
    await writeWithMtime(hidden, 'nope', Date.UTC(2026, 0, 3))
    const store = await DataSpaceStore.open({ stateDir, ignoreRoots: [ignored] })

    const result = await store.trackGenerated([
      { path: a, source: 'write', sessionId: 's1' },
      { path: b, source: 'present', sessionId: 's2' },
      { path: hidden, source: 'write' },
      { path: path.join(dir, 'missing.txt'), source: 'write' },
    ])
    assert.deepEqual({ added: result.added, updated: result.updated, skipped: result.skipped }, { added: 2, updated: 0, skipped: 1 })
    let listed = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
    assert.deepEqual(listed.files.map(file => file.name), ['b.txt', 'a.txt'])
    assert.equal(listed.files[1].source, 'write')

    await writeWithMtime(a, 'aaa', Date.UTC(2026, 0, 5))
    await store.trackGenerated([{ path: a, source: 'edit', sessionId: 's1' }])
    listed = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
    assert.deepEqual(listed.files.map(file => file.name), ['a.txt', 'b.txt'])
    assert.equal(listed.files[0].source, 'edit')
    assert.equal(listed.files[0].size, 3)
    assert.equal(listed.files[0].typeGroup, 'doc')

    const dateRange = await store.listFiles({
      spaceId: GENERATED_SPACE_ID,
      from: Date.UTC(2026, 0, 2), to: Date.UTC(2026, 0, 5, 23, 59, 59),
    })
    assert.deepEqual(dateRange.files.map(file => file.name), ['a.txt', 'b.txt'])
    assert.equal(dateRange.total, 2)
    const onlyOlder = await store.listFiles({
      spaceId: GENERATED_SPACE_ID,
      from: Date.UTC(2026, 0, 2), to: Date.UTC(2026, 0, 2, 23, 59, 59),
    })
    assert.deepEqual(onlyOlder.files.map(file => file.name), ['b.txt'])
    assert.equal(onlyOlder.total, 1)
    const noWindow = await store.listFiles({
      spaceId: GENERATED_SPACE_ID,
      from: Date.UTC(2026, 0, 3), to: Date.UTC(2026, 0, 4, 23, 59, 59),
    })
    assert.equal(noWindow.total, 0)

    const searched = await store.listFiles({ spaceId: GENERATED_SPACE_ID, query: 'b.' })
    assert.equal(searched.total, 1)
    assert.equal(searched.files[0].name, 'b.txt')
    const page = await store.listFiles({ spaceId: GENERATED_SPACE_ID, limit: 1, offset: 1 })
    assert.equal(page.total, 2)
    assert.equal(page.hasMore, false)
    assert.equal(page.files[0].name, 'b.txt')

    await fs.rm(a)
    listed = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
    assert.equal(listed.files[1].name, 'a.txt')
    assert.equal(listed.files[1].exists, false)

    const recordId = listed.files[0].id
    const removed = await store.removeFile(recordId)
    assert.equal(removed.kind, 'generated')
    assert.equal(await fs.readFile(b, 'utf8'), 'bb')
    assert.equal((await store.listFiles({ spaceId: GENERATED_SPACE_ID })).total, 1)

    // A removed generated record stays removed after a restart/backfill as long
    // as the file has not been written again.
    const reopened = await DataSpaceStore.open({ stateDir })
    const repeat = await reopened.trackGenerated([{ path: b, source: 'present' }])
    assert.equal(repeat.added, 0)
    assert.equal((await reopened.listFiles({ spaceId: GENERATED_SPACE_ID })).total, 1)
    await writeWithMtime(b, 'bb rewritten', Date.UTC(2026, 0, 7))
    const returned = await reopened.trackGenerated([{ path: b, source: 'write' }])
    assert.equal(returned.added, 1)
    assert.equal((await reopened.listFiles({ spaceId: GENERATED_SPACE_ID })).total, 2)
    assert.equal(reopened.data.ignored.some(item => path.resolve(item.path) === path.resolve(b)), false)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('uploads: names stay inside managed storage; deletion removes the copy', async () => {
  const dir = await tempDir()
  try {
    const stateDir = path.join(dir, 'state')
    const store = await DataSpaceStore.open({ stateDir })
    const space = await store.createSpace('资料')
    const temp = store.makeTempUploadPath()
    await fs.writeFile(temp, 'bytes', 'utf8')
    const uploaded = await store.addUpload({ spaceId: space.id, name: '..\\..\\evil.txt', tempPath: temp })
    assert.equal(uploaded.name, '.._.._evil.txt')
    assert.equal(path.dirname(uploaded.path), path.join(stateDir, 'uploads', space.id))
    assert.ok(uploaded.path.startsWith(path.join(stateDir, 'uploads') + path.sep))
    assert.equal((await fs.stat(uploaded.path)).size, 5)

    const listing = await store.listFiles({ spaceId: space.id })
    assert.equal(listing.total, 1)
    assert.equal(listing.files[0].mimeType, 'text/plain')
    const removed = await store.removeFile(uploaded.id)
    assert.equal(removed.kind, 'upload')
    assert.equal(removed.storedFileRemoved, true)
    await assert.rejects(() => fs.stat(uploaded.path), error => error.code === 'ENOENT')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('corrupt primary data falls back to the backup copy', async () => {
  const dir = await tempDir()
  try {
    const stateDir = path.join(dir, 'state')
    const first = await DataSpaceStore.open({ stateDir })
    const space = await first.createSpace('可恢复')
    await first.createSpace('第二次保存')
    await fs.writeFile(path.join(stateDir, 'data-space.json'), '{broken', 'utf8')
    const recovered = await DataSpaceStore.open({ stateDir })
    assert.equal(recovered.recoveredFromBackup, true)
    assert.ok(recovered.overview().spaces.some(item => item.id === space.id))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('file type groups cover the browser categories', () => {
  assert.equal(fileTypeGroup('paper.pdf'), 'pdf')
  assert.equal(fileTypeGroup('notes.md'), 'doc')
  assert.equal(fileTypeGroup('report.xlsx'), 'sheet')
  assert.equal(fileTypeGroup('slides.pptx'), 'slides')
  assert.equal(fileTypeGroup('diagram.png'), 'image')
  assert.equal(fileTypeGroup('src/index.ts'), 'code')
  assert.equal(fileTypeGroup('bundle.zip'), 'archive')
  assert.equal(fileTypeGroup('voice.mp3'), 'audio')
  assert.equal(fileTypeGroup('demo.mp4'), 'video')
  assert.equal(fileTypeGroup('README'), 'other')
  assert.equal(fileTypeGroup('mystery.bin'), 'other')
})

test('file type filter combines with query, date and pagination, and keeps all type counts', async () => {
  const dir = await tempDir()
  try {
    const store = await DataSpaceStore.open({ stateDir: path.join(dir, 'state') })
    const workspace = path.join(dir, 'workspace')
    const entries = [
      ['report.docx', Date.UTC(2026, 0, 5, 10)],
      ['notes.md', Date.UTC(2026, 0, 1, 10)],
      ['data.csv', Date.UTC(2026, 0, 4, 10)],
      ['diagram.png', Date.UTC(2026, 0, 2, 10)],
      ['script.mjs', Date.UTC(2026, 0, 3, 10)],
      ['mystery.bin', Date.UTC(2026, 0, 6, 10)],
    ]
    for (const [name, mtime] of entries) await writeWithMtime(path.join(workspace, name), 'x', mtime)
    await store.trackGenerated(entries.map(([name]) => ({ path: path.join(workspace, name), source: 'write' })))

    const expectedCounts = { doc: 2, sheet: 1, slides: 0, pdf: 0, image: 1, code: 1, archive: 0, audio: 0, video: 0, other: 1 }
    const all = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
    assert.equal(all.total, entries.length)
    assert.deepEqual(Object.keys(all.typeCounts), [...FILE_TYPE_GROUPS])
    assert.deepEqual(all.typeCounts, expectedCounts)
    assert.equal('typeGroup' in all, false)

    const docs = await store.listFiles({ spaceId: GENERATED_SPACE_ID, typeGroup: 'doc' })
    assert.equal(docs.total, 2)
    assert.equal(docs.typeGroup, 'doc')
    assert.deepEqual(docs.files.map(file => file.name), ['report.docx', 'notes.md'])
    assert.ok(docs.files.every(file => file.typeGroup === 'doc'))
    assert.deepEqual(docs.typeCounts, expectedCounts)

    const firstDoc = await store.listFiles({ spaceId: GENERATED_SPACE_ID, typeGroup: 'doc', limit: 1 })
    assert.deepEqual(firstDoc.files.map(file => file.name), ['report.docx'])
    assert.equal(firstDoc.total, 2)
    assert.equal(firstDoc.hasMore, true)
    assert.deepEqual(firstDoc.typeCounts, expectedCounts)
    const secondDoc = await store.listFiles({ spaceId: GENERATED_SPACE_ID, typeGroup: 'doc', limit: 1, offset: 1 })
    assert.deepEqual(secondDoc.files.map(file => file.name), ['notes.md'])
    assert.equal(secondDoc.hasMore, false)
    assert.deepEqual(secondDoc.typeCounts, expectedCounts)

    const none = await store.listFiles({ spaceId: GENERATED_SPACE_ID, typeGroup: 'slides' })
    assert.equal(none.total, 0)
    assert.deepEqual(none.files, [])
    assert.deepEqual(none.typeCounts, expectedCounts)

    const scoped = { spaceId: GENERATED_SPACE_ID, from: Date.UTC(2026, 0, 3), to: Date.UTC(2026, 0, 5, 23, 59, 59) }
    const scopedAll = await store.listFiles(scoped)
    assert.equal(scopedAll.total, 3)
    assert.deepEqual(scopedAll.typeCounts, { doc: 1, sheet: 1, slides: 0, pdf: 0, image: 0, code: 1, archive: 0, audio: 0, video: 0, other: 0 })
    const scopedCode = await store.listFiles({ ...scoped, typeGroup: 'code' })
    assert.deepEqual(scopedCode.files.map(file => file.name), ['script.mjs'])
    assert.equal(scopedCode.total, 1)
    assert.deepEqual(scopedCode.typeCounts, scopedAll.typeCounts)
    assert.equal((await store.listFiles({ ...scoped, typeGroup: 'image' })).total, 0)

    const searched = await store.listFiles({ spaceId: GENERATED_SPACE_ID, query: 'report', typeGroup: 'doc' })
    assert.deepEqual(searched.files.map(file => file.name), ['report.docx'])
    assert.equal(searched.total, 1)
    assert.equal(searched.typeCounts.doc, 1)
    const mismatched = await store.listFiles({ spaceId: GENERATED_SPACE_ID, query: 'report', typeGroup: 'sheet' })
    assert.equal(mismatched.total, 0)
    assert.equal(mismatched.typeCounts.doc, 1)
    assert.equal(mismatched.typeCounts.sheet, 0)

    await assert.rejects(
      () => store.listFiles({ spaceId: GENERATED_SPACE_ID, typeGroup: 'not-a-type' }),
      error => error instanceof StoreError && error.code === 'INVALID_FILE_TYPE' && error.status === 400,
    )
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('large listings check the requested page and bounded rotating batches', async t => {
  const stateDir = await tempDir()
  t.after(() => fs.rm(stateDir, { recursive: true, force: true }))
  const store = await DataSpaceStore.open({ stateDir })
  store.data.files = Array.from({ length: 10000 }, (_, i) => ({
    id: String(i), kind: 'generated', name: i + '.txt', path: path.join(stateDir, i + '.txt'),
    spaceId: GENERATED_SPACE_ID, mtimeMs: i, size: i,
  }))
  let calls = 0
  store._liveStat = async f => {
    calls++
    return { exists: f.id !== '9999', size: f.size, mtimeMs: f.mtimeMs }
  }
  const result = await store.listFiles({ limit: 20 })
  assert.equal(result.files[0].id, '9998')
  assert.equal(result.total, 10000)
  assert.ok(calls <= 104)
  const next = await store.listFiles({ limit: 20, offset: 20 })
  assert.equal(next.files[0].id, '9978')
  assert.ok(calls <= 208)
})
