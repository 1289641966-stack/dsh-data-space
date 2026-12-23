const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const file = process.argv[2];
if (!file) throw new Error('usage: session-scan.cjs <session.v4.jsonl.zstd> [filter]');
const raw = fs.readFileSync(file);
let text;
try { text = zlib.zstdDecompressSync(raw).toString('utf8'); } catch { text = raw.toString('utf8'); }
const lines = text.split(/\r?\n/).filter(Boolean);
const filter = (process.argv[3] || '').toLowerCase();
const counts = {};
const events = [];
for (const line of lines) {
  let obj; try { obj = JSON.parse(line); } catch { continue; }
  const e = obj.event || obj;
  const t = e.type || obj.type || '(no type)';
  counts[t] = (counts[t] || 0) + 1;
  events.push(obj);
}
console.log('lines', lines.length, 'counts', counts);
const interesting = ['workspace/changes', 'deliverables/presented', 'tool/result', 'tool/call', 'workspace-root/change', 'turn/end'];
let shown = 0;
for (const obj of events) {
  const e = obj.event || obj;
  const t = e.type || obj.type || '';
  if (filter) {
    if (!JSON.stringify(obj).toLowerCase().includes(filter)) continue;
  } else if (!interesting.includes(t) && t !== 'session/header' && t !== 'session') continue;
  if (shown >= 14) break;
  shown++;
  console.log('\n###', t, 'keys', Object.keys(obj), 'eventKeys', e === obj ? '' : Object.keys(e));
  let s = JSON.stringify(obj, null, 2);
  if (s.length > 5500) s = s.slice(0, 5500) + '\n...[truncated]';
  console.log(s);
  if (shown === 1) console.log('---');
}
