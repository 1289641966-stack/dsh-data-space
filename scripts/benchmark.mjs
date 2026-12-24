import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { DataSpaceStore, GENERATED_SPACE_ID } from '../lib/store.js'
import { measure } from './measure.mjs'
const root = mkdtempSync(join(tmpdir(), 'dsh-bench-'))
try {
  const store = await DataSpaceStore.open({ stateDir: join(root, 'state') })
  for (let i = 0; i < 10000; i++) {
    const name = String(i) + '.txt'
    const path = join(root, name)
    writeFileSync(path, 'x')
    store.data.files.push({ id: String(i), name, path, mtimeMs: statSync(path).mtimeMs,
      spaceId: GENERATED_SPACE_ID, kind: 'generated', size: 1 })
  }
  const expected = [...store.data.files].sort((a,b) => b.mtimeMs - a.mtimeMs || a.name.localeCompare(b.name)).slice(0,20).map(f => f.id)
  const original = store._liveStat.bind(store)
  let checks = 0
  store._liveStat = file => { checks++; return original(file) }
  await measure('first-page', async () => {
    checks = 0
    const result = await store.listFiles({ limit: 20 })
    assert.equal(result.total, 10000)
    assert.deepEqual(result.files.map(f => f.id), expected)
    assert.ok(checks >= 20 && checks <= 84, 'unexpected stat count ' + checks)
    return { files: result.total, pageSize: 20, checks }
  })
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 3 })
}
