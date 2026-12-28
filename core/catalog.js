import {cubicFallback} from './curves.js'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {getIconData, iconToHTML, iconToSVG} from '@iconify/utils'

export function readCatalog(root, sets = {}) {
  const file = path.join(root,'icons.config.json')
  const {collections} = JSON.parse(fs.readFileSync(file,'utf8'))
  if (!collections || Array.isArray(collections) || typeof collections !== 'object')
    throw Error('icons.config.json requires a collections object')
  const require = createRequire(file)
  const result = new Map()
  const symbols = new Map()
  for (const [namespace, value] of Object.entries(collections)) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(namespace)) throw Error('Invalid collection: '+namespace)
    if (['component','string','metro','vite'].includes(namespace)) throw Error('Reserved collection: '+namespace)
    const {source,include} = typeof value === 'string' ? {source:value} : value
    if (typeof source !== 'string' || (include !== undefined && !Array.isArray(include)))
      throw Error('Expected a source and optional include array for '+namespace)
    const iconify = /^@iconify-json\/[a-z0-9-]+$/.test(source)
    const dir = path.resolve(root,source)
    const data = iconify ? JSON.parse(fs.readFileSync(require.resolve(source+'/icons.json'),'utf8')) : null
    const keys = include ?? (data ? Object.keys(data.icons).filter(key=>!data.icons[key].hidden) :
      fs.readdirSync(dir).filter(name=>name.endsWith('.svg')).map(name=>name.slice(0,-4)))
    if (namespace !== 'default') sets[namespace] = keys.slice().sort()
    for (const key of keys.slice().sort()) {
      if (typeof key !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key))
        throw Error('Invalid icon in '+namespace+': '+key)
      const id = namespace === 'default' ? key : namespace+'-'+key
      const symbol = id.replace(/(^|-)(.)/g,(_,dash,c)=>c.toUpperCase())
      if (!/^[A-Z]/.test(symbol) || ['Icon','React','IconComponent','IconProps','IconRef'].includes(symbol))
        throw Error('Use a named collection to namespace '+id)
      if (symbols.has(symbol)) throw Error('Icon symbol collision: '+symbols.get(symbol)+' and '+id)
      symbols.set(symbol,id)
      if (data) {
        const icon = getIconData(data,key)
        if (!icon) throw Error('Unknown icon '+source+'/'+key)
        const {body,attributes} = iconToSVG(icon)
        result.set(id,iconToHTML(body,attributes))
      } else result.set(id,fs.readFileSync(path.join(dir,key+'.svg'),'utf8'))
    }
  }
  if (!result.size) throw Error('No SVGs selected in icons.config.json')
  return result
}

export function stageCatalog(root, sets) {
  const catalog = readCatalog(root, sets)
  const dir = path.join(root,'generated/assets')
  fs.mkdirSync(dir,{recursive:true})
  for (const [key,svg] of catalog) {
    const file = path.join(dir,key+'.svg')
    const existing = fs.existsSync(file) ? fs.readFileSync(file,'utf8') : undefined
    if (existing !== svg && (existing === undefined || existing !== cubicFallback(svg)))
      fs.writeFileSync(file,svg)
  }
  for (const name of fs.readdirSync(dir)) {
    if (name.endsWith('.svg') && !catalog.has(name.slice(0,-4))) fs.unlinkSync(path.join(dir,name))
  }
  return catalog
}
