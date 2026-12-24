import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Search} from '../lib/search.js'
test('search updates, evicts deleted files, handles literal punctuation, CJK and pages',async t=>{
 const root=await fs.mkdtemp(join(tmpdir(),'search-'))
 const index=new Search()
 t.after(()=>{index.reset();return fs.rm(root,{recursive:true,force:true})})
 const files=Array.from({length:105},(_,i)=>({id:String(i),name:i+'.txt',path:join(root,String(i))}))
 for(const f of files)await fs.writeFile(f.path,'测试文本 "OR"')
 const find=(q,start)=>index.find(files,q,f=>fs.readFile(f.path,'utf8'),start)
 assert.equal((await find('测试文')).total,105)
 const page=await find('测试',100)
 assert.equal(page.items.length,5)
 if(index.db)assert.equal(page.reused,105)
 await fs.writeFile(files[0].path,'changed')
 await fs.unlink(files[1].path)
 assert.equal((await find('"OR"')).total,103)
 assert.equal((await find('changed')).total,1)
 assert.equal((await find('测')).total,103)
})
test('compilation only uses current space and preserves original contents',async t=>{
 const {DataSpaceStore}=await import('../lib/store.js')
 const root=await fs.mkdtemp(join(tmpdir(),'compile-'))
 t.after(()=>fs.rm(root,{recursive:true,force:true}))
 const store=await DataSpaceStore.open({stateDir:root})
 for(const name of ['a','b','other']){
   const path=join(root,name+'.txt')
   await fs.writeFile(path,name)
   store.data.files.push({id:name,name:name+'.txt',path,spaceId:name==='other'?'second':'first'})
 }
 const compile=ids=>store.library({op:'compile',ids,spaceId:'first'})
 assert.equal((await compile(['a','b'])).compiled,'## a.txt\n\na\n\n---\n\n## b.txt\n\nb')
 await assert.rejects(compile(['other']))
 await assert.rejects(compile([]))
 assert.equal(await fs.readFile(join(root,'a.txt'),'utf8'),'a')
})
