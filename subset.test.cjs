const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {withIcons} = require('@local/icons/metro')
const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'icons-'))
const output = file => path.join(root, '.local-icons', file)
const write = (file, code) => fs.writeFileSync(path.join(root,file), code)
function verify(code, expected) {
  write('App.tsx', code)
  const config = withIcons({projectRoot:root, resolver:{resolveRequest:()=> 'fallback'}})
  const resolve = platform => config.resolver.resolveRequest({}, '@local/icons', platform)
  assert.equal(resolve('web'), 'fallback')
  for (const os of ['ios','android']) assert.equal(resolve(os).filePath, output('native.js'))
  const source = fs.readFileSync(output('native.js'),'utf8')
  for (const key of ['heart','bookmark']) assert.equal(source.includes("name: '"+key+"'"), expected.includes(key))
  if (!expected.length) return assert.ok(!fs.existsSync(output('assets.ttf')))
  const map = JSON.parse(fs.readFileSync(output('assets.glyphmap.json')))
  assert.deepEqual(Object.keys(map.i).sort(),expected)
  const font = fs.readFileSync(output('assets.ttf'))
  assert.equal(font.readUInt32BE(),65536)
  return font
}
try {
  for (const suffix of ['web','test','stories']) write('Demo.'+suffix+'.tsx',"import { Bookmark } from '@local/icons'")
  write('types.ts',"import type { IconProps } from '@local/icons'")
  const heart = "import {Heart as Like} from '@local/icons'; const app = <Like/>"
  const one = verify(heart,['heart'])
  const both = verify(heart+"; export {Bookmark as Save} from '@local/icons'",['bookmark','heart'])
  assert.notDeepEqual(one,both)
  verify("import { Bookmark } from '@local/icons'",['bookmark'])
  verify("// import { Heart } from '@local/icons'",[])
  assert.throws(()=>verify("import {Missing} from '@local/icons'",[]), /unknown icon/)
} finally {
  fs.rmSync(root,{recursive:true,force:true})
}
