const fs = require('node:fs')
const path = require('node:path')
const modes = ['component','string']
const sources = new Map(modes.map(mode => ['@local/icons/'+mode, mode]))
sources.set('@local/icons','component')
const {describe,named} = require('./sets.cjs')
const manifest = path.join(__dirname,'../generated/collections.json')
const sets = fs.existsSync(manifest) ? require(manifest) : {}
for (const ns of Object.keys(sets)) sources.set('@local/icons/'+ns, 'set-'+ns)

function generate(dir, entries, collections = sets) {
  function write(file,source) {
    const dest = path.join(dir,file)
    if (!fs.existsSync(dest) || fs.readFileSync(dest,'utf8') !== source) fs.writeFileSync(dest,source)
  }
  write('glyph.js',entries.length ? `import { createElement, forwardRef } from 'react'
import { createNanoIconSet } from 'react-native-nano-icons'
import glyphMap from './assets.glyphmap.json'
const Glyph = createNanoIconSet(glyphMap, require('./assets.ttf'))

export function bindIcon(name, prefix) {
  return forwardRef(function NativeIcon({
    icon, name: shortName, size = 24, allowFontScaling = false, color, accessibilityLabel, testID
  }, ref) {
    return createElement(Glyph, {
      frame: 'square', name: name ?? (prefix ? prefix + shortName : icon),
      size, allowFontScaling, color, accessible: Boolean(accessibilityLabel), accessibilityLabel, testID, ref
    })
  })
}
` : 'export {}\n')
  const used = new Set(entries.map(([,key])=>key))
  for (const [ns,keys] of Object.entries(collections)) {
    const {tag,items} = describe(ns,keys)
    const selected = items.filter(item=>used.has(item.id))
    write('set-'+ns+'.native.js', named(selected,'native') + (selected.length
      ? `import { bindIcon } from './glyph.js'\nexport const ${tag} = /*#__PURE__*/ bindIcon(undefined, '${ns}-')\n`
      : `export const ${tag} = () => null\n`))
  }
  for (const mode of modes) {
    const adapter = require('../experiments/'+mode+'.cjs')
    write(mode+'.native.js',entries.length
      ? "import { bindIcon } from './glyph.js'\n" + adapter.native(entries)
      : 'export {}\n')
  }
}
module.exports = { generate, modes, sources, sets }
