import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createElement, createRef, forwardRef } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'

global.window = new JSDOM('<main></main>').window
global.document = window.document
const el = document.querySelector('main')
const root = createRoot(el)
const req = createRequire(import.meta.url)
let received
function native(mode) {
  const result = buildSync({stdin:{contents:"export * from '@local/icons/"+mode+"'",resolveDir:process.cwd()},
    platform:'neutral',conditions:['react-native'],bundle:true,write:false,format:'cjs',
    external:['react','react-native-nano-icons','*.ttf']})
  const mod = {}
  function load(id) {
    if (id.endsWith('.ttf')) return 1
    if (id !== 'react-native-nano-icons') return req(id)
    return {createNanoIconSet: () => forwardRef((props,ref)=>{
      received = props
      return createElement('div',{ref})
    })}
  }
  new Function('module','require',result.outputFiles[0].text)(mod,load)
  return mod.exports
}
assert.equal((await import('@local/icons')).HeartIcon,(await import('@local/icons/component')).HeartIcon)
for (const mode of ['component','string','reference']) {
  for (const web of [true,false]) {
    const api = web ? await import('@local/icons/'+mode) : native(mode)
    const ref = createRef()
    const props = {size:18,color:'red',style:{opacity:0.5},testID:'like',
      accessibilityLabel:'Favorite',accessible:true,allowFontScaling:false}
    const selector = mode==='component' ? {} : {icon:mode==='string'?'heart':api.Heart}
    const icon = extra => createElement(api.HeartIcon ?? api.Icon,{...selector,...extra})
    flushSync(()=>root.render(icon({...props,ref,...(web?{className:'accent'}:{})})))
    assert.equal(ref.current,el.firstChild)
    if (web) {
      const svg = el.querySelector('svg')
      assert.ok(svg.querySelector('path'))
      assert.equal(svg.style.opacity,'0.5')
      for (const [key,value] of Object.entries({width:'18',height:'18',color:'red',class:'accent',
        role:'img','aria-label':'Favorite','data-testid':'like'})) assert.equal(svg.getAttribute(key),value)
      assert.doesNotMatch(svg.outerHTML,/allowfontscaling|accessibilitylabel/i)
      assert.match(renderToStaticMarkup(icon({})),/aria-hidden="true"/)
      assert.doesNotMatch(renderToStaticMarkup(icon({...props,accessible:false})),/aria-label/)
    } else assert.deepEqual(received,{frame:'square',name:'heart',...props})
    flushSync(()=>root.render(null))
    assert.equal(ref.current,null)
  }
}
root.unmount()
