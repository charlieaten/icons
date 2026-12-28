import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import { renderToStaticMarkup } from 'react-dom/server'
import { icons } from '@local/icons/vite'

const plugin = icons()
const source = `
import { Lucide as L } from '@local/icons/lucide'
export const sample = (ok: boolean) => <>
  <L name="cake-slice" className="accent" size={16} color="red"/>
  <L name={ok ? 'mail' : 'download'} accessibilityLabel="Action"></L>
</>
function nested(L) {return <L name="other"/>}
`
const result = plugin.transform(source, 'sample.tsx')
assert.ok(result.map.mappings)
assert.match(result.code, /<L name="other"/)
for (const value of ['name={key}', '{...props}', 'name="mail" {...props}']) {
  assert.equal(plugin.transform("import {Lucide} from '@local/icons/lucide'; const el=<Lucide "+value+"/>",'dynamic.jsx'),undefined)
}
function compile(contents) {
  const bundle = buildSync({stdin:{contents,loader:'tsx',resolveDir:process.cwd()},
    jsx:'automatic',external:['react'],format:'cjs',platform:'browser',bundle:true,write:false,minify:true})
  const js = bundle.outputFiles[0].text
  const mod = {}
  new Function('module','require',js)(mod,createRequire(import.meta.url))
  return {js, ...mod.exports}
}
const original = compile(source)
const subset = compile(result.code)
assert.ok(original.js.includes('shield-user'))
assert.ok(!subset.js.includes('shield-user'))
for (const ok of [true,false]) {
  assert.equal(renderToStaticMarkup(subset.sample(ok)),renderToStaticMarkup(original.sample(ok)))
}

const generic = "import {Icon} from '@local/icons/string';export const sample=()=> <Icon icon='lucide-mail'/>"
const optimized = compile(plugin.transform(generic,'generic.jsx').code)
assert.equal(renderToStaticMarkup(optimized.sample()),renderToStaticMarkup(compile(generic).sample()))
assert.ok(!optimized.js.includes('shield-user'))
