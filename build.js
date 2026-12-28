import {cubicFallback} from './core/curves.js'
import {stageCatalog} from './core/catalog.js'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import path from 'node:path'
import native from './core/native.cjs'
import { createHash } from 'node:crypto'
import { readdirSync, unlinkSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
const cacheDir = '.icon-cache'
mkdirSync(cacheDir,{recursive:true})
const hash = data => createHash('sha256').update(data).digest('hex')
const version = hash(readFileSync('build.js','utf8') + readFileSync(existsSync('package-lock.json')?'package-lock.json':'package.json','utf8'))
function write(file,text) {
  if (!existsSync(file) || readFileSync(file,'utf8')!==text) writeFileSync(file,text)
}
import { transform } from '@svgr/core'
import { transformSync } from '@babel/core'

// Explicit color should tint painted layers like Nano Icons, without filling holes.
function tint({types:t}) {
  return {visitor:{JSXAttribute(attr) {
    const {name,value} = attr.node
    if (!['stroke','fill'].includes(name.name) || !t.isStringLiteral(value) ||
        ['none','currentColor','transparent'].includes(value.value)) return
    attr.node.value = t.jsxExpressionContainer(t.logicalExpression('??',
      t.memberExpression(t.identifier('input'),t.identifier('color')), value))
  }}}
}
const collections = Object.create(null)
const catalog = stageCatalog(process.cwd(),collections)
const req = createRequire(import.meta.url)
const nano = req.resolve('react-native-nano-icons/package.json')
function compileFont() {
  execFileSync(process.execPath,[path.resolve(path.dirname(nano),req(nano).bin)],{stdio:'inherit'})
  const map = JSON.parse(readFileSync('generated/assets.glyphmap.json'))
  const missing = [...catalog.keys()].filter(key=>!Object.hasOwn(map.i,key))
  return {map,missing}
}
let {map,missing} = compileFont()
if (missing.length) {
  const recoverable = missing.filter(key=>cubicFallback(catalog.get(key))!==catalog.get(key))
  if (recoverable.length) {
    for (const key of recoverable) write('generated/assets/'+key+'.svg',cubicFallback(catalog.get(key)))
    console.info('[icons] Retrying with cubic curves:',recoverable.join(', '))
    ;({map,missing} = compileFont())
  }
}
if (missing.length) throw Error('Nano Icons produced no glyph for: '+missing.join(', '))
const entries = []
let shapes = "import * as React from 'react'\nimport { svgProps } from '../core/web.js'\n"
for (const key of Object.keys(map.i)) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(key)) throw Error(key)
  const name = key.replace(/(^|-)(.)/g, (_, dash, c) => c.toUpperCase())
  const svg = readFileSync('generated/assets/' + key + '.svg', 'utf8')
  const cache = path.join(cacheDir,hash(JSON.stringify([version,name,svg]))+'.js')
  if (!existsSync(cache)) {
    const jsx = await transform(svg, {
      plugins: ['@svgr/plugin-jsx'], dimensions: false, expandProps: 'end',
      template: ({ componentName, jsx }, { tpl }) => tpl`
        export const ${componentName} = /*#__PURE__*/ React.forwardRef((input, ref) => {
          const props = svgProps(input,ref)
          return ${jsx}
        })
      `
    }, { componentName: name })
    const snippet = transformSync(jsx, { plugins: [tint,['@babel/plugin-transform-react-jsx',{useSpread:true}]] }).code + '\n'
    writeFileSync(cache,snippet)
  }
  shapes += readFileSync(cache,'utf8')
  entries.push([name,key])
}
write('generated/shapes.js',shapes)
const {describe,named} = req('./core/sets.cjs')
write('generated/collections.json',JSON.stringify(collections,null,2)+'\n')
native.generate('generated',entries,collections)
for (const [ns,keys] of Object.entries(collections)) {
  const {tag,items} = describe(ns,keys)
  const base = 'generated/set-'+ns
  const registry = items.map(({key,symbol})=>JSON.stringify(key)+': shapes.'+symbol)
  write(base+'.web.js',named(items,'web') + `import * as shapes from './shapes.js'
import { renderer } from '../core/web.js'
export const ${tag} = /*#__PURE__*/ renderer({${registry.join(', ')}}, 'name')
`)
  for (const env of ['native','web']) {
    write(base+'.'+env+'.d.ts',named(items,env) +
      `import type { IconComponent, IconProps } from '../core/${env}.js'
export type { IconComponent, IconProps, IconRef } from './component.${env}.js'
export type ${tag}Name = ${keys.map(k=>JSON.stringify(k)).join(' | ') || 'never'}
export declare const ${tag}: IconComponent<IconProps & {name: ${tag}Name}>
`)
  }
}
for (const file of readdirSync('generated')) {
  const ns = /^set-(.+)\.(web|native)\.(d\.ts|js)$/.exec(file)?.[1]
  if (ns && !Object.hasOwn(collections,ns)) unlinkSync(path.join('generated',file))
}
for (const mode of native.modes) {
  const api = await import('./experiments/'+mode+'.cjs')
  write('generated/'+mode+'.web.js',api.web(entries))
  for (const env of ['native','web']) {
    const types = `import type { IconComponent, IconProps } from '../core/${env}.js'
export type { IconComponent, IconProps, IconRef } from '../core/${env}.js'
` + api.types(entries)
    write('generated/'+mode+'.'+env+'.d.ts',types)
  }
}
