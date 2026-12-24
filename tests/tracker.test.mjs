import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {
  candidatesFromWorkspaceSummary, extractEventCandidates, extractGeneratedCandidates, isIgnoredWatchPath,
} from '../lib/tracker.js'

const cwd = path.resolve('work')
const abs = name => path.join(cwd, name)

test('file tools, patches and present events yield generated paths', () => {
  const events = [
    { type: 'tool/call', data: { callId: 'w', name: 'write', arguments: '{"file_path":"a.txt"}' } },
    { type: 'tool/result', data: { turn: 1, message: { toolCallId: 'w', isError: false, content: [] }, meta: { path: abs('a.txt'), operation: 'create' } } },
    { type: 'tool/call', data: { callId: 'r', name: 'read', arguments: '{"file_path":"read-only.txt"}' } },
    { type: 'tool/result', data: { turn: 1, message: { toolCallId: 'r', isError: false, content: [] }, meta: { path: abs('read-only.txt') } } },
    { type: 'tool/call', data: { callId: 'e', name: 'edit', arguments: '{}' } },
    { type: 'tool/result', data: { turn: 1, message: { toolCallId: 'e', isError: true, content: [] }, meta: { path: abs('failed.txt') } } },
    { type: 'tool/call', data: { callId: 'p', name: 'apply_patch', arguments: '{}' } },
    {
      type: 'tool/result', data: {
        turn: 2,
        message: {
          toolCallId: 'p', isError: false,
          content: [{ type: 'text', text: 'Success. Updated the following files:\nA new.txt\nM nested\\changed.txt\nD gone.txt' }],
        },
        meta: { diffs: [], stopped: false },
      },
    },
    { type: 'deliverables/presented', data: { turn: 2, files: [{ path: abs('new.txt'), description: 'done' }, { path: 'deliveries/report.pdf' }] } },
  ]
  const found = extractGeneratedCandidates(events, { sessionId: 's1', cwd })
  assert.deepEqual(found.map(item => item.path), [abs('a.txt'), abs('new.txt'), abs('nested\\changed.txt'), abs('deliveries/report.pdf')])
  assert.equal(found.find(item => item.path === abs('a.txt')).source, 'write')
  assert.equal(found.find(item => item.path === abs('deliveries/report.pdf')).source, 'present')
  assert.ok(found.every(item => item.sessionId === 's1'))
})

test('live event extraction updates the call map and reads explicit meta diffs', () => {
  const calls = new Map()
  assert.deepEqual(extractEventCandidates({ type: 'tool/call', data: { callId: 'e', name: 'edit' } }, calls, { sessionId: 's', cwd }), [])
  const found = extractEventCandidates({
    type: 'tool/result', data: {
      turn: 4,
      message: { toolCallId: 'e', isError: false, content: [] },
      meta: { path: abs('one.txt'), diffs: [{ path: abs('one.txt') }, { path: abs('two.txt') }] },
    },
  }, calls, { sessionId: 's', cwd })
  assert.deepEqual(found.map(item => item.path), [abs('one.txt'), abs('two.txt')])
  assert.equal(found[0].source, 'edit')
  assert.equal(found[0].turn, 4)
})

test('apply_patch completed section records partial adds and skips deletions', () => {
  const calls = new Map([['p', { callId: 'p', name: 'apply_patch' }]])
  const found = extractEventCandidates({
    type: 'tool/result', data: {
      turn: 1, message: {
        toolCallId: 'p', isError: false,
        content: [{ type: 'text', text: 'Patch stopped after 1 of 3 operations.\nCompleted:\nA kept.txt\nD removed.txt\nFailed:\n- operation 2 (update missing.txt, patch line 5): missing' }],
      },
      meta: { diffs: [], stopped: true },
    },
  }, calls, { sessionId: 's', cwd })
  assert.deepEqual(found.map(item => item.path), [abs('kept.txt')])
})

test('workspace summary candidates resolve against the recorded cwd and ignore internal watch paths', () => {
  const found = candidatesFromWorkspaceSummary({
    cwd, files: [{ path: 'src\\main.ts' }, { path: path.resolve('outside', 'out.bin') }],
  }, { sessionId: 's' })
  assert.deepEqual(found.map(item => item.path), [abs('src\\main.ts'), path.resolve('outside', 'out.bin')])
  assert.equal(found[0].source, 'workspaceChanges')
  assert.equal(isIgnoredWatchPath('node_modules/pkg/index.js'), true)
  assert.equal(isIgnoredWatchPath(path.join('src', 'node_modules', 'a.js')), true)
  assert.equal(isIgnoredWatchPath('src/result.txt'), false)
})
