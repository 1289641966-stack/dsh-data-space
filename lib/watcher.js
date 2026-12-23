import { watch as fsWatch } from 'node:fs'
import path from 'node:path'
import { isInside } from './files.js'
import { isIgnoredWatchPath } from './tracker.js'

/**
 * Turn-scoped workspace watcher. While an ordinary DSH turn runs, native
 * recursive watch events under the Session working directory are collected
 * and reported to the store as generated files. Shell scripts and plugin
 * tools that write files anywhere below the workspace are covered too.
 */
export class WorkspaceWatcher {
  constructor({ store, watch = fsWatch, debounceMs = 450, finishDelayMs = 350, ignoreRoots = [], logger = null }) {
    this.store = store
    this.watch = watch
    this.debounceMs = debounceMs
    this.finishDelayMs = finishDelayMs
    this.ignoreRoots = ignoreRoots.map(root => path.resolve(root))
    this.logger = logger
    this.sessions = new Map()
    this.disposed = false
  }

  _ignored(filePath) {
    return this.ignoreRoots.some(root => isInside(root, filePath))
  }

  start(sessionId, cwd) {
    if (this.disposed || typeof sessionId !== 'string' || typeof cwd !== 'string' || cwd.trim() === '') return
    const root = path.resolve(cwd)
    const existing = this.sessions.get(sessionId)
    if (existing) {
      if (existing.cwd === root) {
        if (existing.finishTimer) {
          clearTimeout(existing.finishTimer)
          existing.finishTimer = null
          existing.resolveFinish?.()
          existing.resolveFinish = null
        }
        return
      }
      this.stopNow(sessionId)
    }
    const entry = {
      sessionId, cwd: root, watcher: null, dirty: new Set(), timer: null,
      finishTimer: null, resolveFinish: null,
    }
    try {
      entry.watcher = this.watch(root, { recursive: true, persistent: false }, (_eventType, filename) => {
        if (this.sessions.get(sessionId) !== entry) return
        if (filename === null || filename === undefined || filename === '') return
        let relative = typeof filename === 'string' ? filename : String(filename)
        if (isIgnoredWatchPath(relative)) return
        const absolute = path.isAbsolute(relative) ? path.resolve(relative) : path.resolve(root, relative)
        if (!isInside(root, absolute) || this._ignored(absolute)) return
        entry.dirty.add(absolute)
        this._schedule(entry)
      })
      entry.watcher.on?.('error', () => {
        // A vanished/renamed directory or a transient watcher failure should
        // never surface as an uncaught error; the next turn recreates it.
        this.stopNow(sessionId)
      })
    } catch (error) {
      entry.watcher = null
      this.logger?.warn?.(`data-space: cannot watch workspace for ${sessionId}: ${error instanceof Error ? error.message : String(error)}`)
    }
    this.sessions.set(sessionId, entry)
  }

  _schedule(entry) {
    if (entry.timer) return
    entry.timer = setTimeout(() => {
      entry.timer = null
      void this.flush(entry)
    }, this.debounceMs)
    entry.timer.unref?.()
  }

  async flush(entry) {
    if (!entry) return
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = null }
    if (entry.dirty.size === 0) return
    const paths = [...entry.dirty]
    entry.dirty.clear()
    try {
      await this.store.trackGenerated(paths.map(filePath => ({
        path: filePath, source: 'workspace', sessionId: entry.sessionId,
      })))
    } catch (error) {
      this.logger?.warn?.(`data-space: cannot index a workspace change: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /** Let pending filesystem events settle after turn/end, then close the watcher. */
  finish(sessionId) {
    const entry = this.sessions.get(sessionId)
    if (!entry || entry.finishTimer) return
    entry.finishTimer = setTimeout(async () => {
      entry.finishTimer = null
      await this.flush(entry)
      if (this.sessions.get(sessionId) === entry) {
        this._close(entry)
        this.sessions.delete(sessionId)
      }
      const resolve = entry.resolveFinish
      entry.resolveFinish = null
      resolve?.()
    }, this.finishDelayMs)
    entry.finishTimer.unref?.()
  }

  _close(entry) {
    if (entry.timer) { clearTimeout(entry.timer); entry.timer = null }
    if (entry.finishTimer) { clearTimeout(entry.finishTimer); entry.finishTimer = null }
    try { entry.watcher?.close() } catch { /* already closed */ }
    entry.watcher = null
  }

  stopNow(sessionId) {
    const entry = this.sessions.get(sessionId)
    if (!entry) return
    this._close(entry)
    this.sessions.delete(sessionId)
    const resolve = entry.resolveFinish
    entry.resolveFinish = null
    resolve?.()
  }

  async dispose() {
    if (this.disposed) return
    this.disposed = true
    const entries = [...this.sessions.values()]
    this.sessions.clear()
    for (const entry of entries) {
      this._close(entry)
      try { await this.flush(entry) } catch { /* best effort on unload */ }
      const resolve = entry.resolveFinish
      entry.resolveFinish = null
      resolve?.()
    }
  }
}
