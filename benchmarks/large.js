import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fixture,pascal} from '../fixture.js'
const root=fs.mkdtempSync(path.resolve('.large-'))
const collection = process.argv[2] ?? 'lucide'
assert.ok(['lucide','tabler'].includes(collection))
const app=process.env.BENCH_APP
const used=['heart','bookmark','search','map-pin','camera','star','user','settings'].map(k=>collection+'-'+k)
const req=createRequire(import.meta.url)
const web=[]
function grid(mode) {
  const imports=fixture(used,mode).split('\n')[0]
  const tags=used.map((key,i)=>{
    const name=pascal(key)
    const tag=mode==='component'? name+'Icon': mode==='reference'? 'Icon icon={'+name+'}':'Icon icon="'+key+'"'
    return 'case '+i+':return <'+tag+' key={i} size={16} color="#045e59"/>;'
  })
  return imports+'\nexport default function Grid({count}) {return Array.from({length:count},(_,i)=>{switch(i%8){'+tags.join('')+'}})}'
}
try {
  for(const file of ['package.json','core','experiments','.nanoicons.json','metro.cjs','build.js'])
    fs.cpSync(file,path.join(root,file),{recursive:true})
  fs.writeFileSync(root+'/icons.config.json',JSON.stringify({collections:{[collection]:'@iconify-json/'+collection}}))
  const build = () => execFileSync(process.execPath,['build.js'],{cwd:root,stdio:'inherit'})
  const start=performance.now()
  build()
  const cold=performance.now()
  build()
  console.log('Compilation ms', {cold: Math.round(cold-start),warm:Math.round(performance.now()-cold)})
  const full=root+'/generated'
  const catalog=Object.keys(req(full+'/assets.glyphmap.json').i)
  assert.ok(catalog.length>2000)
  const ordered=used.concat(catalog.filter(k=>!used.includes(k)))
  for(const mode of ['component','reference','string']) {
    const dir=root+'/'+mode
    fs.mkdirSync(dir)
    fs.writeFileSync(dir+'/Grid.jsx',grid(mode))
    req(root+'/metro.cjs').withIcons({projectRoot:dir})
    const sub=dir+'/.local-icons'
    assert.deepEqual(Object.keys(req(sub+'/assets.glyphmap.json').i).sort(),[...used].sort())
    console.log(mode, 'native TTF bytes', { full:fs.statSync(full+'/assets.ttf').size, subset:fs.statSync(sub+'/assets.ttf').size })
    if(app) {
      const dest=path.resolve(app,mode)
      fs.mkdirSync(dest,{recursive:true})
      fs.copyFileSync(dir+'/Grid.jsx',dest+'/Grid.jsx')
      for(const [variant,src] of Object.entries({sub,full})) {
        fs.mkdirSync(dest+'/'+variant,{recursive:true})
        for(const file of [mode+'.native.js','glyph.js','assets.ttf','assets.glyphmap.json'])
          fs.copyFileSync(src+'/'+file,dest+'/'+variant+'/'+file)
      }
    }
    for(const count of [1,8,64]) for(const treeShaking of [false,true]) {
      const code=fixture(ordered.slice(0,count),mode)
      const output=buildSync({stdin:{contents:code,resolveDir:root,loader:'tsx'},bundle:true,treeShaking,
        write:false,jsx:'automatic',format:'esm',platform:'browser',minify:true,external:['react']}).outputFiles[0]
      const retained=(output.text.match(/createElement\("svg"/g)||[]).length
      if(treeShaking) assert.equal(retained,mode==='string'?catalog.length:count)
      web.push({mode,count,treeShaking,retained,bytes:output.contents.length,gzip:gzipSync(output.contents).length})
    }
  }
  console.table(web)
  fs.writeFileSync(collection==='lucide'?'benchmarks/web.json':'benchmarks/web-tabler.json',JSON.stringify(web,null,2)+'\n')
} finally {fs.rmSync(root,{recursive:true,force:true})}
