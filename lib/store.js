import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  FILE_TYPE_GROUPS, fileTypeGroup, isInside, mimeTypeForName, normalizeSpaceName, normalizeUploadName, safeUploadExtension,
} from './files.js'

export const GENERATED_SPACE_ID = 'generated'
export const GENERATED_DEFAULT_NAME = 'DSH 生成'

/** An explicit, code-bearing operational failure surfaced by HTTP or the Host. */
export class StoreError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'StoreError'
    this.code = code
    this.status = status
  }
}

function nowMs() { return Date.now() }
function fail(code, message, status) { throw new StoreError(code, message, status) }
function keyOf(filePath) {
  const resolved = path.resolve(filePath)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}
function isFiniteNumber(n) { return typeof n === 'number' && Number.isFinite(n) }

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  async function worker() {
    while (true) {
      const index = next++
      if (index >= items.length) return
      out[index] = await fn(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))
  return out
}

/**
 * Durable index and managed upload storage for data spaces. The store owns no
 * DSH runtime objects, so its behaviour can be tested with a temporary folder.
 */
export class DataSpaceStore {
  constructor({ stateDir, now = nowMs, ignoreRoots = [] }) {
    if (typeof stateDir !== 'string' || stateDir.trim() === '') throw new TypeError('stateDir is required')
    this.stateDir = path.resolve(stateDir)
    this.stateFile = path.join(this.stateDir, 'data-space.json')
    this.backupFile = `${this.stateFile}.bak`
    this.uploadsDir = path.join(this.stateDir, 'uploads')
    this.tmpDir = path.join(this.stateDir, '.tmp')
    this.now = now
    this.ignoreRoots = ignoreRoots.filter(root => typeof root === 'string' && root.trim() !== '').map(root => path.resolve(root))
    this.data = { version: 1, spaces: [], files: [] }
    this._queue = Promise.resolve()
    this._generatedIndex = new Map()
    this._ignored = new Map()
    this.recoveredFromBackup = false
  }

  static async open(options) {
    const store = new DataSpaceStore(options)
    await store.init()
    return store
  }

  async init() {
    await fs.mkdir(this.stateDir, { recursive: true })
    await fs.mkdir(this.uploadsDir, { recursive: true })
    await fs.mkdir(this.tmpDir, { recursive: true })
    let loaded
    let needsWrite = false
    try {
      loaded = JSON.parse(await fs.readFile(this.stateFile, 'utf8'))
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        needsWrite = true
      } else {
        try {
          loaded = JSON.parse(await fs.readFile(this.backupFile, 'utf8'))
          this.recoveredFromBackup = true
          needsWrite = true
        } catch {
          throw new StoreError('STORE_UNREADABLE', '无法读取资料空间数据文件，原文件未被覆盖。', 500)
        }
      }
    }
    this._ingest(loaded)
    this._reindexGenerated()
    if (needsWrite) await this._save()
  }

  /** Wait for all already scheduled state changes to finish writing. */
  async flushPending() {
    await this._queue
  }

  _ingest(input) {
    const spaces = Array.isArray(input?.spaces) ? input.spaces : []
    const files = Array.isArray(input?.files) ? input.files : []
    const ignoredEntries = Array.isArray(input?.ignored) ? input.ignored : []
    const seenSpaces = new Set()
    const cleanSpaces = []
    for (const candidate of spaces) {
      if (!candidate || typeof candidate !== 'object') continue
      if (typeof candidate.id !== 'string' || candidate.id === '' || seenSpaces.has(candidate.id)) continue
      if (candidate.kind === 'generated') continue
      const name = typeof candidate.name === 'string' && candidate.name.trim() !== '' ? candidate.name.trim() : '未命名空间'
      cleanSpaces.push({
        id: candidate.id,
        kind: 'user',
        name,
        createdAt: isFiniteNumber(candidate.createdAt) ? candidate.createdAt : this.now(),
      })
      seenSpaces.add(candidate.id)
    }
    this.data = {
      version: 1,
      spaces: [
        { id: GENERATED_SPACE_ID, kind: 'generated', name: GENERATED_DEFAULT_NAME, createdAt: 0 },
        ...cleanSpaces,
      ],
      files: [],
      ignored: ignoredEntries
        .filter(item => item && typeof item === 'object' && typeof item.path === 'string' && path.isAbsolute(item.path) && isFiniteNumber(item.mtimeMs))
        .map(item => ({
          path: path.resolve(item.path),
          mtimeMs: item.mtimeMs,
          ignoredAt: isFiniteNumber(item.ignoredAt) ? item.ignoredAt : this.now(),
        })),
    }
    const knownSpaces = new Set(this.data.spaces.map(space => space.id))
    const seenIds = new Set()
    for (const candidate of files) {
      if (!candidate || typeof candidate !== 'object') continue
      if (typeof candidate.id !== 'string' || candidate.id === '' || seenIds.has(candidate.id)) continue
      if (typeof candidate.path !== 'string' || !path.isAbsolute(candidate.path)) continue
      const kind = candidate.kind === 'generated' ? 'generated' : 'upload'
      const spaceId = kind === 'generated' ? GENERATED_SPACE_ID : candidate.spaceId
      if (!knownSpaces.has(spaceId)) continue
      const file = {
        id: candidate.id,
        spaceId,
        kind,
        name: typeof candidate.name === 'string' && candidate.name.trim() !== '' ? candidate.name : path.basename(candidate.path),
        path: path.resolve(candidate.path),
        size: isFiniteNumber(candidate.size) && candidate.size >= 0 ? candidate.size : 0,
        mtimeMs: isFiniteNumber(candidate.mtimeMs) ? candidate.mtimeMs : 0,
        addedAt: isFiniteNumber(candidate.addedAt) ? candidate.addedAt : this.now(),
        updatedAt: isFiniteNumber(candidate.updatedAt) ? candidate.updatedAt : this.now(),
        ...(kind === 'generated' && typeof candidate.source === 'string' ? { source: candidate.source } : {}),
        ...(kind === 'generated' && typeof candidate.sessionId === 'string' ? { sessionId: candidate.sessionId } : {}),
        ...(kind === 'generated' && isFiniteNumber(candidate.turn) ? { turn: candidate.turn } : {}),
      }
      this.data.files.push(file)
      seenIds.add(file.id)
    }
  }

  _reindexGenerated() {
    const index = new Map()
    for (const file of this.data.files) {
      if (file.spaceId !== GENERATED_SPACE_ID) continue
      index.set(keyOf(file.path), file)
    }
    this._generatedIndex = index
    const ignored = new Map()
    for (const item of this.data.ignored ?? []) ignored.set(keyOf(item.path), item)
    this._ignored = ignored
  }

  _orderedSpaces() {
    return [...this.data.spaces].sort((a, b) => {
      if (a.kind === 'generated' && b.kind !== 'generated') return -1
      if (b.kind === 'generated' && a.kind !== 'generated') return 1
      return a.createdAt - b.createdAt
    })
  }

  _spaceStats(spaceId) {
    let count = 0
    let latestMtime = null
    for (const file of this.data.files) {
      if (file.spaceId !== spaceId) continue
      count += 1
      if (latestMtime === null || file.mtimeMs > latestMtime) latestMtime = file.mtimeMs
    }
    return { count, latestMtime }
  }

  _publicSpace(space) {
    const { count, latestMtime } = this._spaceStats(space.id)
    return {
      id: space.id,
      kind: space.kind,
      name: space.name,
      createdAt: space.createdAt,
      count,
      latestMtime,
      readonly: space.kind === 'generated',
    }
  }

  overview() {
    const spaces = this._orderedSpaces().map(space => this._publicSpace(space))
    return {
      spaces,
      totalFiles: this.data.files.length,
      generatedCount: spaces.find(space => space.id === GENERATED_SPACE_ID)?.count ?? 0,
    }
  }

  _userSpace(id) {
    const space = this.data.spaces.find(candidate => candidate.id === id)
    if (!space) fail('SPACE_NOT_FOUND', '找不到这个空间，它可能已被删除。', 404)
    if (space.kind === 'generated') fail('SPACE_SYSTEM', '「DSH 生成」是系统空间，不能修改或上传资料。', 400)
    return space
  }

  _nameTaken(name, exceptId) {
    const lower = name.toLocaleLowerCase()
    return this.data.spaces.some(space => space.id !== exceptId && space.name.toLocaleLowerCase() === lower)
  }

  _mutate(task) {
    const run = this._queue.then(task, task)
    this._queue = run.then(() => undefined, () => undefined)
    return run
  }

  _checkName(raw) {
    try { return normalizeSpaceName(raw) } catch (error) {
      if (error?.message === 'SPACE_NAME_TOO_LONG') fail('INVALID_SPACE_NAME', '空间名称不能超过 40 个字符。', 400)
      fail('INVALID_SPACE_NAME', '请输入空间名称。', 400)
    }
  }

  async _save() {
    const tmp = path.join(this.stateDir, `.data-space.${process.pid}.${randomUUID()}.tmp`)
    await fs.writeFile(tmp, JSON.stringify(this.data, null, 2), 'utf8')
    try {
      try { await fs.copyFile(this.stateFile, this.backupFile) } catch (error) { if (error?.code !== 'ENOENT') { /* best-effort backup */ } }
      await fs.rename(tmp, this.stateFile)
    } catch (error) {
      await fs.rm(tmp, { force: true }).catch(() => {})
      throw error
    }
  }

  createSpace(rawName) {
    return this._mutate(async () => {
      const name = this._checkName(rawName)
      if (this._nameTaken(name)) fail('SPACE_NAME_EXISTS', '已经有同名的空间了，请换一个名称。', 409)
      const space = { id: `space_${randomUUID()}`, kind: 'user', name, createdAt: this.now() }
      this.data.spaces.push(space)
      await this._save()
      return this._publicSpace(space)
    })
  }

  renameSpace(id, rawName) {
    return this._mutate(async () => {
      const space = this._userSpace(id)
      const name = this._checkName(rawName)
      if (this._nameTaken(name, id)) fail('SPACE_NAME_EXISTS', '已经有同名的空间了，请换一个名称。', 409)
      space.name = name
      await this._save()
      return this._publicSpace(space)
    })
  }

  deleteSpace(id) {
    return this._mutate(async () => {
      const space = this._userSpace(id)
      const removed = this.data.files.filter(file => file.spaceId === id)
      this.data.spaces = this.data.spaces.filter(candidate => candidate.id !== id)
      this.data.files = this.data.files.filter(file => file.spaceId !== id)
      await this._save()
      let storedFilesRemoved = 0
      for (const file of removed) {
        if (await this._unlinkManagedUpload(file)) storedFilesRemoved += 1
      }
      await fs.rm(path.join(this.uploadsDir, id), { recursive: true, force: true }).catch(() => {})
      return { space: this._publicSpace(space), removedFiles: removed.length, storedFilesRemoved }
    })
  }

  _toClientFile(file, live) {
    return {
      id: file.id,
      spaceId: file.spaceId,
      kind: file.kind,
      name: file.name,
      path: file.path,
      mtimeMs: live?.mtimeMs ?? file.mtimeMs,
      size: live?.size ?? file.size,
      addedAt: file.addedAt,
      updatedAt: file.updatedAt,
      exists: live?.exists ?? true,
      mimeType: mimeTypeForName(file.name),
      typeGroup: fileTypeGroup(file.name),
      ...(file.kind === 'generated' ? { source: file.source ?? '' } : {}),
      ...(file.kind === 'generated' && file.sessionId ? { sessionId: file.sessionId } : {}),
      ...(file.kind === 'generated' && isFiniteNumber(file.turn) ? { turn: file.turn } : {}),
    }
  }

  async _liveStat(file) {
    try {
      const stat = await fs.stat(file.path)
      if (!stat.isFile()) return { exists: false, mtimeMs: file.mtimeMs, size: file.size }
      return { exists: true, mtimeMs: stat.mtimeMs, size: stat.size }
    } catch {
      return { exists: false, mtimeMs: file.mtimeMs, size: file.size }
    }
  }

  _matchesQuery(file, query) {
    const needle = query.trim().toLocaleLowerCase()
    if (needle === '') return true
    return [file.name, file.path, file.source ?? '', file.sessionId ?? '']
      .some(value => value.toLocaleLowerCase().includes(needle))
  }

  async listFiles({ spaceId = GENERATED_SPACE_ID, query = '', offset = 0, limit = 100, from, to, typeGroup } = {}) {
    await this._queue.catch(() => {})
    const space = this.data.spaces.find(candidate => candidate.id === spaceId)
    if (!space) fail('SPACE_NOT_FOUND', '找不到这个空间，它可能已被删除。', 404)
    if (typeGroup !== undefined && typeGroup !== null && typeGroup !== '') {
      if (typeof typeGroup !== 'string' || !FILE_TYPE_GROUPS.includes(typeGroup)) {
        fail('INVALID_FILE_TYPE', '文件类型筛选参数无效。', 400)
      }
    }
    const filterType = typeof typeGroup === 'string' && typeGroup !== '' ? typeGroup : null
    const cleanQuery = typeof query === 'string' ? query : ''
    const candidates = this.data.files.filter(file => file.spaceId === spaceId && this._matchesQuery(file, cleanQuery))
    const safeLimit = Math.min(500, Math.max(1, Number.isFinite(Number(limit)) ? Math.trunc(Number(limit)) : 100))
    const safeOffset = Math.max(0, Number.isFinite(Number(offset)) ? Math.trunc(Number(offset)) : 0)
    const live = await mapLimit(candidates, 24, async (file) => {
      const stat = await this._liveStat(file)
      if (stat.exists && (stat.mtimeMs !== file.mtimeMs || stat.size !== file.size)) {
        file.mtimeMs = stat.mtimeMs
        file.size = stat.size
      }
      return { file, stat }
    })
    const fromMs = Number.isFinite(Number(from)) && from !== null && from !== undefined && from !== '' ? Number(from) : null
    const toMs = Number.isFinite(Number(to)) && to !== null && to !== undefined && to !== '' ? Number(to) : null
    const scoped = fromMs === null && toMs === null
      ? live
      : live.filter(({ stat }) => (fromMs === null || stat.mtimeMs >= fromMs) && (toMs === null || stat.mtimeMs <= toMs))
    // Type counts describe the scope before applying the type filter itself,
    // so the other categories stay available while one type is selected.
    const typeCounts = Object.fromEntries(FILE_TYPE_GROUPS.map(group => [group, 0]))
    for (const { file } of scoped) typeCounts[fileTypeGroup(file.name)] += 1
    const visible = filterType === null ? scoped : scoped.filter(({ file }) => fileTypeGroup(file.name) === filterType)
    visible.sort((a, b) => {
      const left = a.stat.exists ? 1 : 0
      const right = b.stat.exists ? 1 : 0
      if (left !== right) return right - left
      if (b.stat.mtimeMs !== a.stat.mtimeMs) return b.stat.mtimeMs - a.stat.mtimeMs
      const nameOrder = a.file.name.toLocaleLowerCase().localeCompare(b.file.name.toLocaleLowerCase())
      if (nameOrder !== 0) return nameOrder
      return a.file.id.localeCompare(b.file.id)
    })
    return {
      files: visible.slice(safeOffset, safeOffset + safeLimit).map(({ file, stat }) => this._toClientFile(file, stat)),
      total: visible.length,
      offset: safeOffset,
      limit: safeLimit,
      hasMore: safeOffset + safeLimit < visible.length,
      ...(fromMs !== null ? { from: fromMs } : {}),
      ...(toMs !== null ? { to: toMs } : {}),
      ...(filterType !== null ? { typeGroup: filterType } : {}),
      typeCounts,
    }
  }

  getFile(id) {
    return this.data.files.find(file => file.id === id)
  }

  requireFile(id) {
    const file = this.getFile(id)
    if (!file) fail('FILE_NOT_FOUND', '找不到这个文件记录，它可能已被移除。', 404)
    return file
  }

  makeTempUploadPath() {
    return path.join(this.tmpDir, `${randomUUID()}.part`)
  }

  _isIgnoredGenerated(filePath) {
    return this.ignoreRoots.some(root => isInside(root, filePath))
  }

  /**
   * Record paths reported by DSH file tools, present events, workspace change
   * summaries or the turn-scoped workspace watcher. Missing/non-file paths and
   * files below configured ignore roots are ignored.
   */
  trackGenerated(candidates) {
    const input = Array.isArray(candidates) ? candidates : [candidates]
    return this._mutate(async () => {
      const wanted = new Map()
      for (const candidate of input) {
        const filePath = typeof candidate === 'string' ? candidate : candidate?.path
        if (typeof filePath !== 'string' || filePath.trim() === '' || !path.isAbsolute(filePath)) continue
        const absolute = path.resolve(filePath)
        if (this._isIgnoredGenerated(absolute)) continue
        const key = keyOf(absolute)
        const previous = wanted.get(key)
        wanted.set(key, {
          ...(previous || {}),
          ...(typeof candidate === 'object' && candidate !== null ? candidate : {}),
          path: absolute,
        })
      }
      let added = 0
      let updated = 0
      let skipped = 0
      let dirty = false
      for (const [key, candidate] of wanted) {
        let stat
        try { stat = await fs.stat(candidate.path) } catch { skipped += 1; continue }
        if (!stat.isFile()) { skipped += 1; continue }
        const tombstone = this._ignored.get(key)
        if (tombstone && stat.mtimeMs <= tombstone.mtimeMs + 0.001) {
          // A user-removed record stays removed across backfills and restarts
          // until the file itself is written again (a newer modification time).
          skipped += 1
          continue
        }
        if (tombstone) {
          this._ignored.delete(key)
          this.data.ignored = this.data.ignored.filter(item => keyOf(item.path) !== key)
          dirty = true
        }
        let record = this._generatedIndex.get(key)
        const timestamp = this.now()
        const source = typeof candidate.source === 'string' && candidate.source !== '' ? candidate.source : 'dsh'
        if (record === undefined) {
          record = {
            id: `file_${randomUUID()}`,
            spaceId: GENERATED_SPACE_ID,
            kind: 'generated',
            name: path.basename(candidate.path),
            path: candidate.path,
            size: stat.size,
            mtimeMs: stat.mtimeMs,
            addedAt: timestamp,
            updatedAt: timestamp,
            source,
            ...(typeof candidate.sessionId === 'string' && candidate.sessionId !== '' ? { sessionId: candidate.sessionId } : {}),
            ...(isFiniteNumber(candidate.turn) ? { turn: candidate.turn } : {}),
          }
          this.data.files.push(record)
          this._generatedIndex.set(key, record)
          added += 1
          dirty = true
          continue
        }
        let changed = false
        const nextFields = {
          name: path.basename(candidate.path),
          path: candidate.path,
          size: stat.size,
          mtimeMs: stat.mtimeMs,
          source,
          ...(typeof candidate.sessionId === 'string' && candidate.sessionId !== '' ? { sessionId: candidate.sessionId } : {}),
          ...(isFiniteNumber(candidate.turn) ? { turn: candidate.turn } : {}),
        }
        for (const [field, value] of Object.entries(nextFields)) {
          if (record[field] !== value) { record[field] = value; changed = true }
        }
        if (changed) {
          record.updatedAt = timestamp
          updated += 1
          dirty = true
        }
      }
      if (dirty) await this._save()
      return { added, updated, skipped }
    })
  }

  async addUpload({ spaceId, name, tempPath }) {
    return this._mutate(async () => {
      const space = this._userSpace(spaceId)
      const cleanName = normalizeUploadName(name)
      let before
      try { before = await fs.stat(tempPath) } catch { fail('UPLOAD_MISSING', '没有收到要上传的文件内容。', 400) }
      if (!before.isFile()) fail('UPLOAD_MISSING', '没有收到要上传的文件内容。', 400)
      const id = `file_${randomUUID()}`
      const directory = path.join(this.uploadsDir, space.id)
      await fs.mkdir(directory, { recursive: true })
      const destination = path.join(directory, `${id}${safeUploadExtension(cleanName)}`)
      await fs.rename(tempPath, destination)
      let stored
      try { stored = await fs.stat(destination) } catch { await fs.rm(destination, { force: true }).catch(() => {}); throw new StoreError('STORE_WRITE_FAILED', '无法保存上传的文件。', 500) }
      const record = {
        id,
        spaceId: space.id,
        kind: 'upload',
        name: cleanName,
        path: destination,
        size: stored.size,
        mtimeMs: stored.mtimeMs,
        addedAt: this.now(),
        updatedAt: this.now(),
      }
      this.data.files.push(record)
      try { await this._save() } catch (error) {
        this.data.files = this.data.files.filter(file => file.id !== id)
        await fs.rm(destination, { force: true }).catch(() => {})
        throw error
      }
      return this._toClientFile(record, { exists: true, mtimeMs: stored.mtimeMs, size: stored.size })
    })
  }

  async _unlinkManagedUpload(file) {
    if (file.kind !== 'upload') return false
    if (!isInside(this.uploadsDir, file.path)) return false
    try { await fs.rm(file.path, { force: true }); return true } catch { return false }
  }

  async removeFile(id) {
    return this._mutate(async () => {
      const index = this.data.files.findIndex(file => file.id === id)
      if (index < 0) fail('FILE_NOT_FOUND', '找不到这个文件记录，它可能已被移除。', 404)
      const [file] = this.data.files.splice(index, 1)
      if (file.spaceId === GENERATED_SPACE_ID) {
        const key = keyOf(file.path)
        const live = await this._liveStat(file)
        const tombstone = {
          path: file.path,
          mtimeMs: live.exists ? live.mtimeMs : file.mtimeMs,
          ignoredAt: this.now(),
        }
        this._generatedIndex.delete(key)
        this.data.ignored = this.data.ignored.filter(item => keyOf(item.path) !== key)
        this.data.ignored.push(tombstone)
        this._ignored.set(key, tombstone)
      }
      await this._save()
      const storedFileRemoved = await this._unlinkManagedUpload(file)
      return { id: file.id, spaceId: file.spaceId, kind: file.kind, storedFileRemoved }
    })
  }
}
