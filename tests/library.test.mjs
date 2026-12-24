import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {DataSpaceStore} from '../lib/store.js'
test('rollback, search, bulk, export and recovery',async t=>{
 const stateDir=await fs.mkdtemp(path.join(os.tmpdir(),'library-'))
 t.after(()=>fs.rm(stateDir,{recursive:true,force:true}))
 const s=await DataSpaceStore.open({stateDir})
 const {id:spaceId}=await s.createSpace('A'), dest=await s.createSpace('B')
 const save=s._save
 s._save=async()=>{throw Error('disk')}
 await assert.rejects(s.renameSpace(spaceId,'bad'))
 s._save=save
 assert.equal(s.overview().spaces.find(x=>x.id===spaceId).name,'A')
 const ids=[]
 for(const name of ['one.txt','two.txt']){
   const tempPath=path.join(stateDir,name)
   await fs.writeFile(tempPath,'needle')
   ids.push((await s.addUpload({spaceId,name,tempPath})).id)
 }
 const run=(op,value)=>s.library({op,value,ids,spaceId})
 for(const op of ['find','duplicates'])assert.equal((await run(op,'needle')).items.length,2)
 assert.equal((await run('preview')).preview,'needle')
 assert.ok((await run('export')).zip.startsWith('UEs'))
 await run('star');await run('tags','tag');await run('rename','test');await run('move',dest.id)
 await s.deleteSpace(spaceId)
 await s.removeFile(ids[0])
 const copy=await DataSpaceStore.open({stateDir})
 await copy.library({op:'restore',spaceId:dest.id,value:copy.data.trash[0].key})
 assert.equal((await copy.library({op:'stars',spaceId:dest.id})).items.length,2)
})
