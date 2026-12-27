import render from './renderer.cjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { transform } from '@svgr/core'
import { transformSync } from '@babel/core'

const map = JSON.parse(readFileSync('generated/assets.glyphmap.json'))
const entries = []
let web = "import * as React from 'react'\n"
let types = `import type { ComponentType } from 'react'
export type IconProps = { size?: number; color?: string }
`
for (const key of Object.keys(map.i)) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(key)) throw Error(key)
  const name = key.replace(/(^|-)(.)/g, (_, dash, c) => c.toUpperCase())
  const svg = readFileSync('assets/' + key + '.svg', 'utf8')
  const jsx = await transform(svg, {
    plugins: ['@svgr/plugin-jsx'],
    dimensions: false,
    expandProps: false,
    svgProps: { width: '{size}', height: '{size}', color: '{color}', 'aria-hidden': 'true' },
    template: ({ componentName, jsx }, { tpl }) => tpl`
      export const ${componentName} = ({size = 24, color = 'currentColor'}) => ${jsx}
    `
  }, { componentName: name })
  web += transformSync(jsx, { plugins: ['@babel/plugin-transform-react-jsx'] }).code + '\n'
  entries.push([name,key])
  types += `export declare const ${name}: ComponentType<IconProps>\n`
}
for (const [file, source] of Object.entries({'native.js':render(entries),'web.js':web,'index.d.ts':types})) {
  writeFileSync('generated/' + file, source)
}
