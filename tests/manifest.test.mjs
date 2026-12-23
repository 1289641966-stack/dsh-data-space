import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('manifest exports install-time metadata and resources', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@local/dsh-data-space')
  assert.equal(pkg.engines.dsh, '^0.3.0-rc.4')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.ok(fs.existsSync(path.join(root, pkg.dsh.bundle.patch)))
  for (const locale of ['zh', 'en']) {
    const dict = JSON.parse(fs.readFileSync(path.join(root, 'locale', `${locale}.json`), 'utf8'))
    assert.equal(typeof dict.meta.title, 'string')
    assert.ok(dict.meta.title.length >= 2)
    assert.ok(dict.meta.description.length >= 80)
    assert.equal(dict.meta.detail, undefined)
  }
  assert.match(pkg.exports['./client'], /^\.\//)
  assert.match(pkg.exports['./icon'], /^\.\//)
  assert.ok(pkg.files.includes('client.js') && pkg.files.includes('index.js') && pkg.files.includes('cordis.patch.yml'))
})

test('original icon is a valid, self-contained 36px SVG', () => {
  const raw = fs.readFileSync(path.join(root, 'icon.svg'))
  assert.ok(raw.length < 256 * 1024)
  const svg = raw.toString('utf8')
  assert.match(svg, /^<svg\b[^>]*\bwidth="36"[^>]*\bheight="36"[^>]*\bviewBox="0 0 36 36"/)
  assert.doesNotMatch(svg, /<(script|style|foreignObject|image|text)\b|\bon[a-z]+\s*=/i)
  assert.match(svg, /<path\b[^>]*fill=/)
})

test('client bundle loads through the DSH module loader shape and has matching dictionaries', () => {
  const source = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  assert.doesNotThrow(() => new vm.Script(source, { filename: 'client.js' }))
  let loaded
  const window = { __ModuleLoader__: { load(definition) { loaded = definition } } }
  vm.runInNewContext(source, { window })
  assert.equal(loaded.id, '@local/dsh-data-space')
  assert.equal(typeof loaded.factory, 'function')
  const fakeReact = {
    createElement: () => null, useEffect() {}, useRef: () => ({}), useReducer: value => [value, () => {}],
    useState: value => [typeof value === 'function' ? value() : value, () => {}], Fragment: 'fragment',
  }
  const client = loaded.factory(name => {
    if (name === 'react') return fakeReact
    throw new Error(`unexpected client import: ${name}`)
  })
  assert.deepEqual([...client.inject], ['slots', 'locale'])
  assert.equal(typeof client.apply, 'function')
  const zhBlock = source.slice(source.indexOf('zh: {', source.indexOf('const STRINGS')), source.indexOf('      en: {', source.indexOf('const STRINGS')))
  const enBlock = source.slice(source.indexOf('en: {', source.indexOf('const STRINGS')), source.indexOf('    }\n\n    const CSS'))
  const keys = block => [...block.matchAll(/^\s{8}([A-Za-z0-9_]+):/gm)].map(match => match[1])
  assert.deepEqual(keys(zhBlock).sort(), keys(enBlock).sort())
  const allKeys = new Set(keys(zhBlock))
  const literalUses = [...source.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)].map(match => match[1])
  assert.deepEqual([...new Set(literalUses)].filter(key => !allKeys.has(key)), [])
})
