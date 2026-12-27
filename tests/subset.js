import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {withIcons} from '@local/icons/metro'
import {fixture} from '../fixture.js'
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'))
const output = file => path.join(root,'.local-icons',file)
function check(code, expected) {
  fs.writeFileSync(path.join(root,'App.tsx'),code)
  const {resolver} = withIcons({projectRoot:root,resolver:{resolveRequest:()=> 'web'}})
  const resolve = platform => resolver.resolveRequest({}, '@local/icons',platform)
  assert.equal(resolve('web'),'web')
  for (const os of ['ios','android']) assert.equal(resolve(os).filePath,output('component.native.js'))
  if (!expected.length) return assert.ok(!fs.existsSync(output('assets.ttf')))
  const map = JSON.parse(fs.readFileSync(output('assets.glyphmap.json')))
  assert.deepEqual(Object.keys(map.i).sort(),expected)
  const font = fs.readFileSync(output('assets.ttf'))
  assert.equal(font.readUInt32BE(),65536)
  return font
}
try {
  check(`import {Lucide as L} from '@local/icons/lucide'; const x = <L name="cake-slice" />`, ['lucide-cake-slice'])
  check(`import {Lucide} from '@local/icons/lucide'; const x = <Lucide name={value} />`,
    Object.keys(JSON.parse(fs.readFileSync('generated/assets.glyphmap.json')).i).filter(k=>k.startsWith('lucide-')).sort())
  check("import { BadgeCheck, Earth as World } from '@local/icons/lucide'", ['lucide-badge-check','lucide-earth'])
  assert.match(fs.readFileSync(output('lucide.native.js'),'utf8'), /LucideEarthIcon as Earth/)
  check("export { Download } from '@local/icons/lucide'", ['lucide-download'])
  check("import {HeartIcon as Favorite} from '@local/icons'",['heart'])
  for (const mode of ['component','reference','string']) {
    for (const suffix of ['web','test','stories']) fs.writeFileSync(path.join(root,'Demo.'+suffix+'.tsx'),fixture(['bookmark'],mode))
    const example = fixture(['heart'],mode)
    check(example,['heart'])
    check(fixture(['bookmark','heart'],mode),['bookmark','heart'])
    check(fixture(['bookmark'],mode),['bookmark'])
    if (mode === 'string') {
      check(example.replace('"heart"', '{name}'),Object.keys(JSON.parse(fs.readFileSync('generated/assets.glyphmap.json')).i).sort())
      check(example.replace('{Icon}','{Icon as I}').replace('<Icon','<I'),['heart'])
    } else {
      const name = mode === 'component' ? 'HeartIcon' : 'Heart'
      check("export {"+name+" as Like} from '@local/icons/"+mode+"'",['heart'])
      check(example.replaceAll(name,'Like').replace('Like',name+' as Like'),['heart'])
    }
    check('// no icons',[])
    assert.throws(()=>check(fixture(['missing'],mode),[]), /unknown icon/)
  }
  check("import {HeartIcon} from '@local/icons/component'; import {Icon} from '@local/icons/string'; const tag=<Icon icon='bookmark'/>",['bookmark','heart'])
} finally {
  fs.rmSync(root,{recursive:true,force:true})
}
