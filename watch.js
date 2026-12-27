import { watch, readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import path from 'node:path'
let active = false, pending = false, timer
const dirs = new Map()
function schedule() {
  clearTimeout(timer)
  timer = setTimeout(build,80)
}
function build() {
  if (active) {pending=true;return}
  try {
    const collections = JSON.parse(readFileSync('icons.config.json','utf8')).collections
    const paths = new Set(Object.values(collections)
      .map(item=>typeof item==='string'?item:item.source)
      .filter(source=>!source.startsWith('@iconify-json/')).map(dir=>path.resolve(dir)))
    for (const dir of paths) if (!dirs.has(dir)) {
      dirs.set(dir,watch(dir,(_,file)=>{if(!file || file.endsWith('.svg'))schedule()}))
    }
    for (const [dir,listener] of dirs) if (!paths.has(dir)) {
      listener.close()
      dirs.delete(dir)
    }
  } catch (e) { console.error('[icons]',e.message);return }
  active=true
  const proc=spawn(process.execPath,['build.js'],{stdio:'inherit'})
  proc.once('exit',code=>{
    active=false
    if (code) console.error('[icons] Build failed. Watching for fixes.')
    if (pending) {pending=false;schedule()}
  })
}
watch('.',(_,file)=>{if(file==='icons.config.json')schedule()})
build()
