const fs=require('node:fs'); const s=fs.readFileSync(process.env.SCAN_FILE,'utf8').split(/\r?\n/); s.forEach((l,i)=>{if(/\.icon|icon\)|Icon|section/.test(l)){console.log((i+1)+': '+l.slice(0,300))}})
