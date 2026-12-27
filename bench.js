import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { gzipSync } from 'node:zlib'
import { buildSync } from 'esbuild'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'

const dir = fs.mkdtempSync(path.resolve('.bench-'))
const at = name => path.join(dir,name)
const bytes = file => fs.statSync(at(file)).size
const run = script => execFileSync(process.execPath,[path.resolve(script)],{cwd:dir})
const results = []
try {
  for (const file of ['package.json','build.js','metro.cjs','.nanoicons.json']) {
    if (fs.existsSync(file)) fs.copyFileSync(file,at(file))
  }
  for (const folder of ['core','experiments']) fs.cpSync(folder,at(folder),{recursive:true})
  fs.cpSync('assets',at('assets'),{recursive:true})
  fs.writeFileSync(at('icons.config.json'), JSON.stringify({collections:{default:'./assets'}}))
  const lucide = 'node_modules/lucide-static/icons'
  const extra = fs.readdirSync(lucide).sort().filter(f => /^[a-z]+(-[a-z]+)*\.svg$/.test(f) && !fs.existsSync(at('assets/'+f))).slice(0,62)
  for (const file of extra) fs.copyFileSync(path.join(lucide,file),at('assets/'+file))
  const req = createRequire(import.meta.url)
  run(at('build.js'))
  const {withIcons} = req(at('metro.cjs'))
  const catalog = Object.keys(req(at('generated/assets.glyphmap.json')).i)
  assert.equal(catalog.length,64)
  const ordered = ['heart','bookmark',...catalog.filter(k=>!['heart','bookmark'].includes(k))]
  fs.mkdirSync(at('app'))
  for (const mode of ['component','reference','string']) for (const count of [1,8,64]) {
    const keys = ordered.slice(0,count)
    const code = fixture(keys,mode)
    fs.writeFileSync(at('app/App.tsx'),code)
    const bundle = buildSync({stdin:{contents:code,resolveDir:dir,loader:'tsx'},bundle:true,
      write:false,jsx:'automatic',format:'esm',platform:'browser',minify:true,external:['react']}).outputFiles[0]
    const retained = (bundle.text.match(/createElement\("svg"/g)||[]).length
    assert.equal(retained,mode === 'string' ? 64 : count)
    const {resolver} = withIcons({projectRoot:at('app')})
    const entry = resolver.resolveRequest({},'@local/icons/'+mode,'ios').filePath
    const base = 'app/.local-icons/'
    const map = JSON.parse(fs.readFileSync(at(base+'assets.glyphmap.json')))
    assert.deepEqual(Object.keys(map.i).sort(),keys.sort())
    const native = buildSync({stdin:{contents:code,resolveDir:dir,loader:'tsx'},bundle:true,
      alias:{['@local/icons/'+mode]:entry},write:false,jsx:'automatic',format:'esm',minify:true,
      external:['react','react-native-nano-icons','*.ttf']}).outputFiles[0]
    results.push({mode,used:count,svg:retained,web:bundle.contents.length,gzip:gzipSync(bundle.contents).length,
      nativeJS:native.contents.length,ttf:bytes(base+'assets.ttf'),fullTTF:bytes('generated/assets.ttf')})
  }
  console.table(results)
  fs.writeFileSync('results.json',JSON.stringify({results},null,2)+'\n')
} finally {
  fs.rmSync(dir,{recursive:true,force:true})
}
