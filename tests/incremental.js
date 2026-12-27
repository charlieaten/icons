import {EventEmitter} from 'node:events'
import {withIcons} from '@local/icons/metro'
import {fixture} from '../fixture.js'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'icons-')))
const file = path.join(root,'App.tsx')
const other = path.join(root,'Other.tsx')
const font = path.join(root,'.local-icons/assets.ttf')
const names = () => Object.keys(JSON.parse(fs.readFileSync(path.join(root,'.local-icons/assets.glyphmap.json'))).i).sort()
const watcher = new EventEmitter()
const server = {getBundler:()=>({getBundler:()=>({getWatcher:()=>watcher})})}
function edit(filePath,code) {
  if(code===null) fs.unlinkSync(filePath)
  else fs.writeFileSync(filePath,code)
  watcher.emit('change',{eventsQueue:[{filePath}]})
}
const env = process.env.NODE_ENV
try {
  process.env.NODE_ENV = 'development'
  fs.writeFileSync(file,fixture(['heart'],'component'))
  const cfg = withIcons({projectRoot:root})
  cfg.server.enhanceMiddleware(()=>{},server)
  assert.deepEqual(names(),['heart'])
  const stamp = fs.statSync(font).mtimeMs
  edit(file,fixture(['heart'],'reference'))
  edit(path.join(root,'foo.web.tsx'),fixture(['bookmark'],'component'))
  assert.equal(fs.statSync(font).mtimeMs,stamp)
  edit(other,fixture(['bookmark'],'string'))
  assert.deepEqual(names(),['bookmark','heart'])
  fs.writeFileSync(file,'export default 1')
  watcher.emit('change',{rootDir:root,changes:{modifiedFiles:new Map([['App.tsx',{}]])}})
  assert.deepEqual(names(),['bookmark'])
  edit(other,null)
  assert.ok(!fs.existsSync(font))
  edit(file,fixture(['heart'],'reference'))
  assert.deepEqual(names(),['heart'])
  process.env.NODE_ENV='production'
  withIcons({projectRoot:root}).server.enhanceMiddleware(()=>{},server)
  assert.equal(watcher.listenerCount('change'),1)
} finally {
  watcher.emit('close')
  if (env===undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV=env
  fs.rmSync(root,{recursive:true,force:true})
}
