const fs = require('node:fs');
const path = require('node:path');
const mode = process.argv[2] || 'list-packages';
const arg = process.argv[3] || '';
const root = path.join(process.env.DSH_INSTALL_DIR, '..');
const nm = path.join(root, 'node_modules', '@deepseek-ai');

function listPackages() {
  console.log('ANCHOR', root);
  const pkg = JSON.parse(fs.readFileSync(path.join(process.env.DSH_INSTALL_DIR, 'package.json'), 'utf8'));
  console.log('RUNNING PACKAGE', pkg.name, pkg.version);
  for (const p of [path.join(process.env.DSH_INSTALL_DIR, '..'), path.join(root, 'node_modules'), nm]) {
    try { console.log('DIR', p, fs.readdirSync(p).slice(0, 300)); } catch (e) { console.log('ERR', p, e.message); }
  }
}

function scanFiles(dir, predicate, out, limit) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    if (out.length >= limit) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist' && false) continue;
      scanFiles(full, predicate, out, limit);
    } else if (predicate(full, entry.name)) out.push(full);
  }
}

const queries = {
  'list-packages': listPackages,
  'list-dir': () => console.log(fs.readdirSync(arg).join('\n')),
  'read': () => console.log(fs.readFileSync(arg, 'utf8')),
  'tree': () => {
    const files = [];
    scanFiles(arg, (full) => !/\.(?:map|d\.ts)$/.test(full), files, 400);
    console.log(files.map(f => f.slice(arg.length + 1)).join('\n'));
  },
  'search': () => {
    const needle = arg.toLowerCase();
    const out = [];
    scanFiles(root, (full, name) => /\.(?:js|mjs|cjs|ts|tsx|json|md)$/.test(name) && fs.statSync(full).size < 3 * 1024 * 1024 && fs.readFileSync(full, 'utf8').toLowerCase().includes(needle), out, 80);
    console.log(out.join('\n'));
  },
  'grep': () => {
    const [needleRaw, scope = path.join(root, 'node_modules', '@deepseek-ai')] = arg.split('||');
    const needle = needleRaw.toLowerCase();
    const out = [];
    scanFiles(scope, (full, name) => {
      if (!/\.(?:js|mjs|cjs|ts|tsx|json|md)$/.test(name) || fs.statSync(full).size >= 2 * 1024 * 1024) return false;
      const s = fs.readFileSync(full, 'utf8').toLowerCase();
      return s.includes(needle);
    }, out, 80);
    console.log(out.join('\n'));
  },
  'find-file': () => {
    const needle = arg.toLowerCase();
    const out = [];
    scanFiles(path.join(root, 'node_modules', '@deepseek-ai'), (full) => full.toLowerCase().includes(needle), out, 80);
    console.log(out.join('\n'));
  },
};
if (!queries[mode]) throw new Error('Unknown mode ' + mode);
queries[mode]();
