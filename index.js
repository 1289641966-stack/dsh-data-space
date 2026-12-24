import { registerEnvironment } from './lib/environment.js'
/**
 * Data space — Host half.
 *
 * Keeps a durable index of DSH-generated files and user-uploaded materials.
 * Generated paths come from successful file tools, explicit present events,
 * live workspace-change summaries and a turn-scoped workspace watcher; past
 * sessions are backfilled from the session log. The browser half renders the
 * sidebar page and the composer picker.
 */
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { API_PREFIX, createApiHandler } from './lib/http.js'
import { makeRevealer } from './lib/reveal.js'
import { DataSpaceStore } from './lib/store.js'
import {
  BACKFILL_INTERESTING_TYPES, candidatesFromWorkspaceSummary, extractEventCandidates, extractGeneratedCandidates,
} from './lib/tracker.js'
import { WorkspaceWatcher } from './lib/watcher.js'
import { trackNativeUninstall, removeOwnedPath } from './lib/uninstall.js'

const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_MAX_UPLOAD = 256 * 1024 * 1024
const DEFAULT_MAX_BACKFILL = 500

export const inject = ['webServer']

function positiveInteger(value, fallback, max = Number.MAX_SAFE_INTEGER) {
  const number = Number(value)
  if (!Number.isFinite(number) || number <= 0) return fallback
  return Math.min(max, Math.max(1, Math.trunc(number)))
}

function resolveSettings(config = {}) {
  const dshHome = process.env.DSH_HOME && process.env.DSH_HOME.trim() !== ''
    ? path.resolve(process.env.DSH_HOME.trim())
    : path.join(os.homedir(), '.dsh')
  const configuredDir = typeof config.stateDir === 'string' ? config.stateDir.trim() : ''
  const stateDir = configuredDir === '' ? path.join(dshHome, 'data-space') : path.resolve(PLUGIN_DIR, configuredDir)
  const maxUploadBytes = positiveInteger(config.maxUploadBytes, DEFAULT_MAX_UPLOAD, 2 * 1024 * 1024 * 1024)
  const maxBackfillSessions = positiveInteger(config.maxBackfillSessions, DEFAULT_MAX_BACKFILL, 10000)
  const ignoredInternalDirs = ['profiles', 'sessions', 'storages', 'attachments', 'cache', 'llm-deepseek']
    .map(name => path.join(dshHome, name))
  return {
    dshHome, stateDir, maxUploadBytes, maxBackfillSessions,
    backfill: config.backfill !== false,
    watchWorkspace: config.watchWorkspace !== false,
    ignoreRoots: [stateDir, ...ignoredInternalDirs],
  }
}

function sessionIdOf(session) { return session?.id ?? session?.header?.id }
function sessionCwd(ctx, session) {
  try {
    const workingDirectory = ctx.get('workingDirectory')
    const directory = workingDirectory?.get?.(session)
    if (typeof directory === 'string' && directory !== '') return directory
  } catch { /* fall through to header */ }
  return session?.header?.cwd ?? session?.cwd
}

function sessionHasOpenTurn(events) {
  let open = false
  for (const event of events) {
    if (event.type === 'turn/start') open = true
    else if (event.type === 'turn/end') open = false
  }
  return open
}

function callsFromEvents(events) {
  const calls = new Map()
  for (const event of events) {
    if (event.type === 'tool/call' && event.data && typeof event.data.callId === 'string') {
      calls.set(event.data.callId, event.data)
    }
  }
  return calls
}

export async function apply(ctx, config = {}) {
  const settings = resolveSettings(config)
  const cleanupOnUninstall = trackNativeUninstall(ctx, '@local/dsh-data-space')
  const store = await DataSpaceStore.open({
    stateDir: settings.stateDir,
    ignoreRoots: settings.ignoreRoots,
  })
  const logger = ctx.logger ?? null
  const backfillState = {
    running: settings.backfill, processed: 0, total: 0, found: 0, failed: 0,
    startedAt: Date.now(), finishedAt: null, error: null,
  }
  const callsBySession = new Map()
  const seeding = new Map()
  let disposed = false

  const watcher = new WorkspaceWatcher({
    store, ignoreRoots: settings.ignoreRoots, logger,
  })

  async function applyCandidates(candidates) {
    if (!candidates || candidates.length === 0) return
    try {
      await store.trackGenerated(candidates)
    } catch (error) {
      logger?.warn?.(`data-space: could not record generated files: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  async function seedFromHistory(session) {
    const id = sessionIdOf(session)
    if (typeof id !== 'string') return
    const existing = seeding.get(id)
    if (existing) return existing
    const task = (async () => {
      const query = ctx.get('sessionQuery')
      if (!query) return
      let snapshot
      try { snapshot = await query.readSession(id) } catch { return }
      if (!snapshot || !Array.isArray(snapshot.events)) return
      const cwd = sessionCwd(ctx, session) ?? snapshot.session?.cwd
      const context = { sessionId: id, cwd }
      let calls = callsBySession.get(id)
      if (!calls) { calls = new Map(); callsBySession.set(id, calls) }
      for (const [callId, call] of callsFromEvents(snapshot.events)) calls.set(callId, call)
      const candidates = extractGeneratedCandidates(snapshot.events, context)
      await applyCandidates(candidates)
      if (settings.watchWorkspace && sessionHasOpenTurn(snapshot.events) && typeof cwd === 'string') {
        watcher.start(id, cwd)
      }
    })()
    seeding.set(id, task)
    try { await task } finally { seeding.delete(id) }
  }

  // Called only when a tool result arrives whose call was issued before this
  // plugin instance was loaded (or while a seed was still in flight).
  function ensureSeedForUnknownCall(session) {
    const id = sessionIdOf(session)
    if (typeof id !== 'string') return
    if (seeding.has(id)) return
    void seedFromHistory(session).catch(() => {})
  }

  function onSessionEvent(session, event) {
    if (disposed || !event || typeof event.type !== 'string') return
    const id = sessionIdOf(session)
    if (typeof id !== 'string') return
    if (event.type === 'turn/start') {
      callsBySession.set(id, new Map())
      const cwd = sessionCwd(ctx, session)
      if (settings.watchWorkspace && typeof cwd === 'string') watcher.start(id, cwd)
      return
    }
    if (event.type === 'turn/end') {
      watcher.finish(id)
      return
    }
    if (event.type === 'workspace-root/change') {
      const cwd = event.data?.cwd
      if (settings.watchWorkspace && typeof cwd === 'string') watcher.start(id, cwd)
      return
    }
    const context = { sessionId: id, cwd: sessionCwd(ctx, session) }
    if (event.type === 'workspace/changes') {
      try {
        const summary = ctx.get('workspaceChanges')?.summary?.(id, event.seq)
        if (summary) void applyCandidates(candidatesFromWorkspaceSummary(summary, context))
      } catch (error) {
        logger?.warn?.(`data-space: workspace summary unavailable: ${error instanceof Error ? error.message : String(error)}`)
      }
      return
    }
    let calls = callsBySession.get(id)
    if (!calls) { calls = new Map(); callsBySession.set(id, calls) }
    if (event.type === 'tool/result') {
      const callId = event.data?.message?.toolCallId
      if (typeof callId === 'string' && !calls.has(callId)) {
        // The call might predate the bundle activation in this process.
        ensureSeedForUnknownCall(session)
      }
    }
    const candidates = extractEventCandidates(event, calls, context)
    if (candidates.length > 0) void applyCandidates(candidates)
  }

  async function runBackfill() {
    const query = ctx.get('sessionQuery')
    if (!query) {
      backfillState.running = false
      backfillState.error = 'SESSION_QUERY_UNAVAILABLE'
      backfillState.finishedAt = Date.now()
      return
    }
    try {
      let records = await query.listSessions()
      records = Array.isArray(records) ? [...records] : []
      records.sort((a, b) => (b.header?.createdAt ?? 0) - (a.header?.createdAt ?? 0))
      if (records.length > settings.maxBackfillSessions) records = records.slice(0, settings.maxBackfillSessions)
      backfillState.total = records.length
      for (const record of records) {
        if (disposed) return
        const id = record.header?.id ?? record.header?.sessionId
        if (typeof id !== 'string') { backfillState.processed += 1; continue }
        try {
          const summaries = await query.listEvents(id)
          const hasRelevant = Array.isArray(summaries) && summaries.some(event =>
            BACKFILL_INTERESTING_TYPES.has(event.type) || event.type === 'turn/start' || event.type === 'turn/end')
          if (hasRelevant) {
            const snapshot = await query.readSession(id)
            const cwd = snapshot.session?.cwd ?? record.header?.cwd
            const candidates = extractGeneratedCandidates(snapshot.events ?? [], { sessionId: id, cwd })
            if (candidates.length > 0) {
              try {
                const result = await store.trackGenerated(candidates)
                backfillState.found += result.added
              } catch (error) {
                backfillState.failed += 1
                logger?.warn?.(`data-space: backfill failed for ${id}: ${error instanceof Error ? error.message : String(error)}`)
              }
            }
            const live = ctx.get('sessions')?.get?.(id)
            if (live) {
              const calls = callsBySession.get(id) ?? new Map()
              for (const [callId, call] of callsFromEvents(snapshot.events ?? [])) calls.set(callId, call)
              callsBySession.set(id, calls)
              if (settings.watchWorkspace && sessionHasOpenTurn(snapshot.events ?? []) && typeof cwd === 'string') {
                watcher.start(id, cwd)
              }
            }
          }
        } catch (error) {
          backfillState.failed += 1
          logger?.warn?.(`data-space: could not backfill session ${id}: ${error instanceof Error ? error.message : String(error)}`)
        }
        backfillState.processed += 1
        if (backfillState.processed % 8 === 0) await new Promise(resolve => setImmediate(resolve))
      }
    } catch (error) {
      backfillState.error = 'BACKFILL_FAILED'
      logger?.warn?.(`data-space: session backfill failed: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      backfillState.running = false
      backfillState.finishedAt = Date.now()
    }
  }

  let revealFile
  if (typeof config.reveal === 'function') revealFile = config.reveal
  else revealFile = makeRevealer()

  const api = createApiHandler({
    store,
    maxUploadBytes: settings.maxUploadBytes,
    revealFile,
    getBackfill: () => ({ ...backfillState }),
    logger,
  })

  registerEnvironment(ctx,undefined,()=>({index:store.stateFile,uploads:store.uploadsDir,trash:path.join(store.stateDir,'trash')}))
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    auth: 'required',
    handler: api,
  }), 'data-space: authenticated HTTP API')

  ctx.on('session/event', onSessionEvent)

  ctx.on('session/disposed', (session) => {
    const id = sessionIdOf(session)
    if (typeof id !== 'string') return
    callsBySession.delete(id)
    watcher.stopNow(id)
  })

  ctx.effect(() => async () => {
    disposed = true
    await watcher.dispose()
    await store.flushPending()
    if (cleanupOnUninstall()) await removeOwnedPath(settings.stateDir)
  }, 'data-space: watcher cleanup and native uninstall data removal')

  if (settings.backfill) void runBackfill()
}
