import fs from 'node:fs/promises'
import {resources} from './resources.js'
import {setImmediate as pause} from 'node:timers/promises'

// The index is ephemeral so removed or externally managed documents never
// leave a second persistent copy. Oversized collections fall back to scanning.
export class Search {
  entries=new Map()
  bytes=0
  reset(){
    this.db?.close()
    this.db=null
    this.entries.clear()
    this.bytes=0
  }
  async find(files,query,read,offset){
    const q=String(query).toLowerCase(),matched=new Set()
    let reused=0,skipped=0
    const memory=resources().memory()
    if(memory.high)this.reset()
    if(!this.db&&!memory.high&&!this.unsupported){
      try{
        const {DatabaseSync}=await import('node:sqlite')
        this.db=new DatabaseSync(':memory:')
        this.db.exec("CREATE VIRTUAL TABLE docs USING fts5(body,tokenize='trigram case_sensitive 1')")
      }catch{this.reset();this.unsupported=true}
    }
    const db=this.db
    const cap=Math.min(32,Math.floor(memory.mb/32))*1048576
    const remove=db?.prepare('DELETE FROM docs WHERE rowid=?')
    const add=db?.prepare('INSERT INTO docs(body) VALUES (?)')
    const forget=id=>{
      const row=this.entries.get(id)
      if(row){remove.run(row.key);this.entries.delete(id);this.bytes-=row.size}
    }
    const live=new Set(files.map(f=>f.id))
    for(const id of this.entries.keys())if(!live.has(id))forget(id)
    for(let i=0;i<files.length;i++){
      if(i%64===0)await pause()
      const f=files[i]
      if([f.name,f.tags].join(' ').toLowerCase().includes(q))matched.add(f.id)
      let stat
      try{stat=await fs.stat(f.path)}catch{forget(f.id);skipped++;continue}
      const signature=JSON.stringify([f.name,f.path,stat.ino,stat.size,stat.mtimeMs,stat.ctimeMs])
      if(this.entries.get(f.id)?.signature===signature){reused++;continue}
      forget(f.id)
      const text=await read(f)
      if(text==null){skipped++;continue}
      const body=text.toLowerCase(),size=Buffer.byteLength(body)
      if(db&&size+this.bytes<=cap&&!body.includes('\0')&&!resources().memory().high){
        this.entries.set(f.id,{signature,size,key:add.run(body).lastInsertRowid})
        this.bytes+=size
      }else if(body.includes(q))matched.add(f.id)
    }
    if(db){
      const trigram=[...q].length>=3&&q.length<=256&&!q.includes('\0')
      const rows=db.prepare('SELECT rowid FROM docs WHERE '+(trigram?'docs MATCH ?':'instr(body,?)>0')).all(trigram?'"'+q.replaceAll('"','""')+'"':q)
      const keys=new Set(rows.map(r=>r.rowid))
      for(const [id,row] of this.entries)if(keys.has(row.key))matched.add(id)
    }
    const start=Number.isSafeInteger(offset)&&offset>0?offset:0
    const items=files.filter(f=>matched.has(f.id)).slice(start,start+100)
    return {items,total:matched.size,offset:start,reused,note:'匹配 '+matched.size+' 项，复用索引 '+reused+' 项，未读取正文 '+skipped+' 项'}
  }
}
