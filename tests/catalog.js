import {Resvg} from '@resvg/resvg-js'
import {readCatalog} from '../core/catalog.js'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import assert from 'node:assert/strict'

const dir=fs.mkdtempSync(path.resolve('.catalog-'))
const write=collections=>fs.writeFileSync(dir+'/icons.config.json',JSON.stringify({collections}))
try {
  for (const file of ['core','experiments','assets','package.json','build.js','metro.cjs','.nanoicons.json'])
    fs.cpSync(file,dir+'/'+file,{recursive:true})
  const source='@iconify-json/lucide'
  write({lucide:source})
  assert.ok(readCatalog(dir).size>2000)
  write({lucide:{source,include:['not-real-xxxx']}})
  assert.throws(()=>readCatalog(dir),/Unknown icon/)
  write({default:'./assets',lucide:{source,include:['heart','menu']}})
  execFileSync(process.execPath,['build.js'],{cwd:dir,stdio:'inherit'})
  const req=createRequire(import.meta.url)
  const map=req(dir+'/generated/assets.glyphmap.json')
  assert.deepEqual(Object.keys(map.i).sort(),['bookmark','heart','lucide-heart','lucide-menu'])
  const component=await import(dir+'/generated/component.web.js')
  const reference=await import(dir+'/generated/reference.web.js')
  const named=await import(dir+'/generated/string.web.js')
  const markup=renderToStaticMarkup(createElement(component.LucideHeartIcon))
  assert.match(markup,/stroke="currentColor"/)
  assert.equal(markup,renderToStaticMarkup(createElement(named.Icon,{icon:'lucide-heart'})))
  assert.equal(markup,renderToStaticMarkup(createElement(reference.Icon,{icon:reference.LucideHeart})))
  fs.mkdirSync(dir+'/app')
  fs.writeFileSync(dir+'/app/App.tsx',"import {LucideHeartIcon} from '@local/icons/component'")
  req(dir+'/metro.cjs').withIcons({projectRoot:dir+'/app'})
  assert.deepEqual(Object.keys(req(dir+'/app/.local-icons/assets.glyphmap.json').i),['lucide-heart'])
  write({default:'./assets',tabler:{source:'@iconify-json/tabler',include:['logic-or']}})
  const original = readCatalog(dir).get('tabler-logic-or')
  execFileSync(process.execPath,['build.js'],{cwd:dir,stdio:'inherit'})
  const normalized = fs.readFileSync(dir+'/generated/assets/tabler-logic-or.svg','utf8')
  const pixels = svg => new Resvg(svg,{fitTo:{mode:'width',value:192}}).render().pixels
  const before=pixels(original), after=pixels(normalized)
  const diff=before.reduce((sum,value,i)=>sum+Math.abs(value-after[i]),0)
  assert.ok(diff < 0.005*before.length*255,'Curve fallback changed visible geometry')
  const tablerMap=JSON.parse(fs.readFileSync(dir+'/generated/assets.glyphmap.json'))
  assert.ok(tablerMap.i['tabler-logic-or'])
  write({default:'./assets'})
  execFileSync(process.execPath,['build.js'],{cwd:dir,stdio:'inherit'})
  assert.ok(!fs.existsSync(dir+'/generated/assets/lucide-heart.svg'))
} finally {fs.rmSync(dir,{recursive:true,force:true})}
