const fs = require('node:fs')
const path = require('node:path')
const modes = ['component','reference','string']
const sources = new Map(modes.map(mode => ['@local/icons/'+mode, mode]))
sources.set('@local/icons','component')
sources.set('@local/icons/lucide','lucide')

function lucideExports(entries,env) {
  const names = entries.filter(([,key]) => key.startsWith('lucide-'))
    .map(([name]) => '  '+name+'Icon as '+name.slice('Lucide'.length))
  return names.length ? "export {\n"+names.join(',\n')+"\n} from './component."+env+".js'\n" : 'export {}\n'
}

function generate(dir, entries) {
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
  const lucide = entries.filter(([,key]) => key.startsWith('lucide-'))
  write('lucide.native.js', lucideExports(entries,'native') + (lucide.length
    ? "import { bindIcon } from './glyph.js'\nexport const Lucide = /*#__PURE__*/ bindIcon(undefined, 'lucide-')\n"
    : 'export const Lucide = () => null\n'))
  for (const mode of modes) {
    const adapter = require('../experiments/'+mode+'.cjs')
    write(mode+'.native.js',entries.length
      ? "import { bindIcon } from './glyph.js'\n" + adapter.native(entries)
      : 'export {}\n')
  }
}
module.exports = { generate, modes, sources, lucideExports }
