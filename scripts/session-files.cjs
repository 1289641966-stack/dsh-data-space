const fs = require('node:fs');
const zlib = require('node:zlib');
const file = process.argv[2];
if (!file) throw new Error('usage');
let text = fs.readFileSync(file);
try { text = zlib.zstdDecompressSync(text).toString('utf8'); } catch {}
const lines = text.toString('utf8').split(/\r?\n/).filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean);
const calls = new Map();
const names = {};
for (const e of lines) {
  if (e.type === 'tool/call') { calls.set(e.data.callId, e); names[e.data.name] = (names[e.data.name]||0)+1; }
}
console.log('TOOLS', names);
for (const e of lines) {
  if (e.type === 'tool/call' && /write|edit|patch|present|fs|file|office|excel|doc|ppt|bash|pwsh|bash|edit|str_replace/i.test(e.data.name)) {
    console.log('\nCALL', e.seq, e.time, e.data.name, e.data.callId, e.data.arguments.slice(0, 700));
  }
  if (e.type === 'tool/result') {
    const c = calls.get(e.data.message.toolCallId);
    if (!c) continue;
    if (/write|edit|patch|present|str_replace/i.test(c.data.name)) {
      console.log('RESULT', e.seq, e.time, c.data.name, 'isError=', e.data.message.isError, 'keys=', Object.keys(e.data), 'dataKeys=', Object.keys(e.data || {}));
      const msg = e.data.message;
      console.log(' MSGKEYS', Object.keys(msg), 'META', JSON.stringify(msg.meta), 'id', msg.id);
      console.log(' CONTENT', JSON.stringify(msg.content).slice(0, 1000));
      if (e.data.meta) console.log(' DATA_META', JSON.stringify(e.data.meta));
      if (e.meta) console.log(' ROOTMETA', JSON.stringify(e.meta));
    }
  }
  if (e.type === 'deliverables/presented' || e.type === 'workspace/changes') console.log('EVENT', e.type, e.seq, e.time, JSON.stringify(e.data).slice(0,900), 'meta', JSON.stringify(e.meta));
}
