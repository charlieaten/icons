import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const root = fs.mkdtempSync(path.resolve('.visual-'))
const test = path.resolve('tests/visual')
const cases = JSON.parse(fs.readFileSync(test+'/cases.json'))
const size = 3
const grid = new PNG({width:128*size,height:64*cases.length*size})
grid.data.fill(255)
try {
  for (const file of ['package.json','.nanoicons.json','icons.config.json','core','experiments','build.js','assets'])
    fs.cpSync(file,root+'/'+file,{recursive:true})
  fs.cpSync(test+'/art',root+'/assets',{recursive:true})
  execFileSync(process.execPath,['build.js'],{cwd:root,stdio:'inherit'})
  const src = root+'/generated/'
  if (process.env.VISUAL_APP) {
    const dest = path.resolve(process.env.VISUAL_APP,'parity')
    fs.mkdirSync(dest,{recursive:true})
    for (const name of fs.readdirSync(src).filter(n=>n.endsWith('.native.js')||['assets.ttf','assets.glyphmap.json','glyph.js'].includes(n)))
      fs.copyFileSync(src+name,dest+'/'+name)
    fs.copyFileSync(test+'/cases.json',dest+'/cases.json')
    fs.copyFileSync(test+'/App.jsx',path.resolve(dest,'../visual.jsx'))
  }
  const modes = ['component','string']
  for (const [col,mode] of modes.entries()) {
    const api = await import(src+mode+'.web.js')
    for (const [row,[name,width,color]] of cases.entries()) {
      const icon = api[name+'Icon'] ?? api.Icon
      const svg = renderToStaticMarkup(createElement(icon,{size:width,color,icon:api[name] ?? name.toLowerCase()}))
      const png = PNG.sync.read(new Resvg(svg,{fitTo:{mode:'zoom',value:size},background:'white'}).render().asPng())
      assert.equal(png.width,width*size)
      const inset = (64-width)*size/2
      PNG.bitblt(png,grid,0,0,png.width,png.height,col*64*size+inset,row*64*size+inset)
    }
  }
} finally { fs.rmSync(root,{recursive:true,force:true}) }
// Historical screenshots contain a middle column. Compare only the outer two.
function readBaseline(file) {
  const image = PNG.sync.read(fs.readFileSync(file))
  if (image.width === grid.width) return image
  assert.equal(image.width,192*size)
  const pair = new PNG({width:grid.width,height:grid.height})
  for (const col of [0,1]) PNG.bitblt(image,pair,col*128*size,0,64*size,grid.height,col*64*size,0)
  return pair
}
const baseline = test+'/web.png'
if (process.argv.includes('--update')) fs.writeFileSync(baseline,PNG.sync.write(grid))
assert.ok(grid.data.equals(readBaseline(baseline).data),'web grid changed')

const ios = test+'/ios.png'
if (process.env.IOS_SCREENSHOT) {
  const full = PNG.sync.read(fs.readFileSync(process.env.IOS_SCREENSHOT))
  const crop = new PNG({width:grid.width,height:grid.height})
  PNG.bitblt(full,crop,16*size,120*size,crop.width,crop.height,0,0)
  if (process.argv.includes('--update')) fs.writeFileSync(ios,PNG.sync.write(crop))
  compare(crop)
} else compare(readBaseline(ios))

function compare(actual) {
  const cell = 64*size
  const errors = []
  for (const [r,[name]] of cases.entries()) for(let c=0;c<2;c++){
    let difference=0, ink=0
    for(let y=r*cell;y<(r+1)*cell;y++) for(let x=c*cell;x<(c+1)*cell;x++){
      const start=4*(y*grid.width+x)
      for(let k=start;k<start+3;k++){
        difference+=Math.abs(grid.data[k]-actual.data[k])
        ink+=255-grid.data[k]
      }
    }
    assert.ok(ink>0)
    const error=difference/ink
    console.log(name,c,error.toFixed(3))
    if(error>0.06) errors.push({name,c,error})
  }
  assert.deepEqual(errors,[])
}
