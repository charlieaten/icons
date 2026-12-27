import { createElement, forwardRef } from 'react'
import { createNanoIconSet } from 'react-native-nano-icons'
import glyphMap from './assets.glyphmap.json'
const Glyph = createNanoIconSet(glyphMap, require('./assets.ttf'))

export function bindIcon(name, prefix) {
  return forwardRef(function NativeIcon({icon, name: shortName, size = 24, className, ...props}, ref) {
    return createElement(Glyph, {...props, frame: 'square', name: name ?? (prefix ? prefix + shortName : icon), size, ref})
  })
}
