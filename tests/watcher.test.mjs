import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { DataSpaceStore, GENERATED_SPACE_ID } from '../lib/store.js'
import { WorkspaceWatcher } from '../lib/watcher.js'

const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

test('WorkspaceWatcher records files created during a turn and stops on finish', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-data-space-watch-'))
  const workspace = path.join(dir, 'workspace')
  await fs.mkdir(path.join(workspace, 'nested'), { recursive: true })
  const store = await DataSpaceStore.open({ stateDir: path.join(dir, 'state') })
  const watcher = new WorkspaceWatcher({ store, debounceMs: 60, finishDelayMs: 60 })
  try {
    watcher.start('session-1', workspace)
    await delay(180)
    const first = path.join(workspace, 'nested', 'generated.txt')
    await fs.writeFile(first, 'first', 'utf8')
    let found = null
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const listing = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
      found = listing.files.find(file => file.name === 'generated.txt')
      if (found) break
      await delay(100)
    }
    assert.ok(found, 'watcher should index a newly written workspace file')
    assert.equal(found.path, first)
    assert.equal(found.source, 'workspace')

    watcher.finish('session-1')
    await delay(250)
    const afterFinish = path.join(workspace, 'after.txt')
    await fs.writeFile(afterFinish, 'after finish', 'utf8')
    await delay(250)
    const listing = await store.listFiles({ spaceId: GENERATED_SPACE_ID })
    assert.equal(listing.files.some(file => file.name === 'after.txt'), false)
  } finally {
    await watcher.dispose()
    await fs.rm(dir, { recursive: true, force: true })
  }
})
