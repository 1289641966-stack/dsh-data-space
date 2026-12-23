import path from 'node:path'

export const BACKFILL_INTERESTING_TYPES = new Set([
  'tool/call', 'tool/result', 'deliverables/presented', 'workspace/changes',
])

function keyOf(filePath) {
  const resolved = path.resolve(filePath)
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function textOf(message) {
  if (!Array.isArray(message?.content)) return ''
  return message.content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

function addCandidate(out, seen, rawPath, context, source, turn) {
  if (typeof rawPath !== 'string') return
  const raw = rawPath.trim()
  if (raw === '' || /[\u0000\r\n]/u.test(raw)) return
  let absolute
  if (path.isAbsolute(raw)) absolute = path.resolve(raw)
  else {
    if (typeof context.cwd !== 'string' || context.cwd.trim() === '') return
    absolute = path.resolve(context.cwd, raw)
  }
  const key = keyOf(absolute)
  const candidate = {
    path: absolute,
    ...(context.sessionId ? { sessionId: context.sessionId } : {}),
    source,
    ...(Number.isFinite(turn) ? { turn } : {}),
  }
  if (seen.has(key)) {
    const index = out.findIndex(item => keyOf(item.path) === key)
    if (index >= 0) out[index] = { ...out[index], ...candidate }
    return
  }
  seen.add(key)
  out.push(candidate)
}

function extractApplyPatchText(text, context, out, seen, turn) {
  let inSummary = false
  for (const rawLine of text.split(/\r?\n/u)) {
    const line = rawLine.replace(/\s+$/u, '')
    if (line === 'Success. Updated the following files:' || line === 'Completed:') {
      inSummary = true
      continue
    }
    if (!inSummary) continue
    const match = /^([AMD])\s+(.+)$/u.exec(line)
    if (!match) {
      inSummary = false
      continue
    }
    if (match[1] !== 'D') addCandidate(out, seen, match[2], context, 'apply_patch', turn)
  }
}

/**
 * Extract generated-file candidates from one DSH Session event. `calls` is a
 * per-Session Map(callId -> tool/call data), updated in place as call events
 * arrive or as a persisted log is replayed.
 */
export function extractEventCandidates(event, calls, context = {}) {
  const out = []
  if (!event || typeof event !== 'object') return out
  if (event.type === 'tool/call' && event.data && typeof event.data.callId === 'string') {
    calls.set(event.data.callId, event.data)
    return out
  }
  if (event.type === 'deliverables/presented') {
    const files = Array.isArray(event.data?.files) ? event.data.files : []
    const seen = new Set()
    for (const file of files) addCandidate(out, seen, file?.path, context, 'present', event.data?.turn)
    return out
  }
  if (event.type !== 'tool/result') return out
  const data = event.data
  const message = data?.message
  if (!message || typeof message !== 'object') return out
  const call = calls.get(message.toolCallId)
  const name = typeof call?.name === 'string' ? call.name : ''
  const isError = message.isError === true
  const seen = new Set()
  const turn = data.turn
  if (name === 'write' || name === 'edit' || name === 'str_replace_editor') {
    if (isError) return out
    const meta = data.meta
    if (typeof meta?.path === 'string') addCandidate(out, seen, meta.path, context, name, turn)
    for (const diff of Array.isArray(meta?.diffs) ? meta.diffs : []) {
      if (typeof diff?.path === 'string') addCandidate(out, seen, diff.path, context, name, turn)
    }
    return out
  }
  if (name === 'apply_patch') {
    const meta = data.meta
    for (const diff of Array.isArray(meta?.diffs) ? meta.diffs : []) {
      if (typeof diff?.path === 'string') addCandidate(out, seen, diff.path, context, 'apply_patch', turn)
    }
    extractApplyPatchText(textOf(message), context, out, seen, turn)
    return out
  }
  return out
}

/** Fold a persisted Session log into generated-file candidates (used for backfill). */
export function extractGeneratedCandidates(events, context = {}) {
  const calls = new Map()
  const collected = []
  const seen = new Set()
  for (const event of events) {
    for (const candidate of extractEventCandidates(event, calls, context)) {
      const key = keyOf(candidate.path)
      const previousIndex = collected.findIndex(item => keyOf(item.path) === key)
      if (previousIndex >= 0) collected[previousIndex] = { ...collected[previousIndex], ...candidate }
      else {
        seen.add(key)
        collected.push(candidate)
      }
    }
  }
  return collected
}

/** Resolve workspace-relative paths from a workspace/changes summary. */
export function candidatesFromWorkspaceSummary(summary, context = {}) {
  const out = []
  const seen = new Set()
  if (!summary || !Array.isArray(summary.files)) return out
  for (const file of summary.files) {
    addCandidate(out, seen, file?.path, { ...context, cwd: summary.cwd ?? context.cwd }, 'workspaceChanges')
  }
  return out
}

/** Whether a relative path emitted by fs.watch should be ignored. */
export function isIgnoredWatchPath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath === '') return false
  const parts = relativePath.replace(/\\/gu, '/').split('/').filter(Boolean)
  return parts.some(part => IGNORED_WATCH_DIRS.has(part))
}

const IGNORED_WATCH_DIRS = new Set([
  '.git', '.hg', '.svn', 'node_modules', '__pycache__', '.venv', '.tox', '.mypy_cache', '.pytest_cache',
])
