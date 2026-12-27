module.exports = function render(entries) {
  let native = `import { createElement } from 'react'
import { createNanoIconSet } from 'react-native-nano-icons'
import glyphMap from './assets.glyphmap.json'
const Glyph = createNanoIconSet(glyphMap, require('./assets.ttf'))
`
  for (const [name, key] of entries) {
    native += `export const ${name} = ({size = 24, color}) => createElement(Glyph, {name: '${key}', size, color})\n`
  }
  return native
}
