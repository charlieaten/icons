import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

if (process.execArgv.includes('--conditions=react-native')) {
  assert.match(import.meta.resolve('@local/icons'), /native\.js$/)
  const map = JSON.parse(readFileSync('generated/assets.glyphmap.json'))
  assert.ok(map.i.heart && map.i.bookmark)
  assert.equal(readFileSync('generated/assets.ttf').readUInt32BE(), 65536)
} else {
  const { Heart, Bookmark } = await import('@local/icons')
  for (const icon of [Heart, Bookmark]) {
    const html = renderToStaticMarkup(createElement(icon, {size:20,color:'red'}))
    for (const part of ['<svg','<path','width="20"','color="red"']) assert.ok(html.includes(part),html)
  }
}
