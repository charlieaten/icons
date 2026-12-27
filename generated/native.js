import { createElement } from 'react'
import { createNanoIconSet } from 'react-native-nano-icons'
import glyphMap from './assets.glyphmap.json'
const Glyph = createNanoIconSet(glyphMap, require('./assets.ttf'))
export const Bookmark = ({size = 24, color}) => createElement(Glyph, {name: 'bookmark', size, color})
export const Heart = ({size = 24, color}) => createElement(Glyph, {name: 'heart', size, color})
