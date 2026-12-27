const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { parse } = require('@babel/parser')
const native = require('./core/native.cjs')
const pkg = require('./package.json').name
const {files,changed,inside} = require('./core/changes.cjs')
const generated = path.join(__dirname,'generated')

function readIcons() {
  const catalog = JSON.parse(fs.readFileSync(path.join(generated,'assets.glyphmap.json'))).i
  return new Map(Object.keys(catalog).map(key => [
    key.replace(/(^|-)(.)/g, (_, dash, c) => c.toUpperCase()), key
  ]))
}

function scan(file, icons) {
  const code = fs.readFileSync(file, 'utf8')
  if (!code.includes(pkg)) return []
  const plugins = ['decorators-legacy', /\.[cm]?tsx?$/.test(file) ? 'typescript' : 'flow']
  if (!/\.[cm]?ts$/.test(file)) plugins.push('jsx')
  let ast
  try {
    ast = parse(code, {sourceType:'unambiguous', plugins})
  } catch (e) {
    throw new Error(file + ': ' + e.message)
  }
  const names = [...require('./core/scan.cjs').scan(ast, file, icons)]
  for (const name of names) {
    if (!icons.has(name)) throw Error(file + ': unknown icon ' + name)
  }
  return names
}

function compile(root, names, icons) {
  const out = path.join(root, '.local-icons')
  const input = path.join(out, 'assets')
  const marker = path.join(out, '.generated-by-local-icons')
  if (fs.existsSync(out) && !fs.existsSync(marker) && fs.readdirSync(out).length) {
    throw Error('Refusing to overwrite existing directory ' + out)
  }
  fs.mkdirSync(input, {recursive:true})
  if (!fs.existsSync(marker)) fs.writeFileSync(marker, '')
  const keys = new Set(names.map(name => icons.get(name)))
  for (const file of fs.readdirSync(input)) {
    if (file.endsWith('.svg') && !keys.has(file.slice(0,-4))) fs.unlinkSync(path.join(input,file))
  }
  for (const key of keys) {
    const dest = path.join(input, key + '.svg')
    const svg = fs.readFileSync(path.join(__dirname, 'generated/assets', key + '.svg'))
    if (!fs.existsSync(dest) || !svg.equals(fs.readFileSync(dest))) fs.writeFileSync(dest, svg)
  }

  if (!names.length) {
    native.generate(out, [])
    for (const file of ['assets.ttf','assets.glyphmap.json']) fs.rmSync(path.join(out,file), {force:true})
    return out
  }
  const config = path.join(out, '.nanoicons.json')
  fs.writeFileSync(config, JSON.stringify({iconSets:[{inputDir:'./assets',outputDir:'.',linking:'dynamic'}]}))
  const nano = require.resolve('react-native-nano-icons/package.json')
  const cli = path.resolve(path.dirname(nano), require(nano).bin)
  execFileSync(process.execPath, [cli, '--path', config], {cwd:root, stdio:'inherit'})
  const map = JSON.parse(fs.readFileSync(path.join(out,'assets.glyphmap.json')))
  if (Object.keys(map.i).length !== keys.size || [...keys].some(k => !map.i[k])) throw Error('Incorrect font subset')
  native.generate(out, names.map(name => [name, icons.get(name)]))
  return out
}

function indexSources(root, roots) {
  let icons, index, signature
  function refresh(paths) {
    const catalog = paths ? icons : readIcons()
    const pending = paths ? new Map(index) : new Map()
    const targets = paths ?? roots.flatMap(dir => Array.from(files(dir)))
    for (const file of new Set(targets)) {
      if (!fs.existsSync(file)) pending.delete(file)
      else {
        const names = scan(file,catalog)
        if (names.length) pending.set(file,names)
        else pending.delete(file)
      }
    }
    const used = [...new Set([...pending.values()].flat())].sort()
    const next = JSON.stringify(used)
    if (!paths || next !== signature) compile(root,used,catalog)
    index = pending
    icons = catalog
    signature = next
  }
  refresh()
  return refresh
}

exports.withIcons = (config, {sources = ['.'], watch = true} = {}) => {
  const root = path.resolve(config.projectRoot || process.cwd())
  const roots = sources.map(src=>path.resolve(root,src))
  const entry = path.join(root,'.local-icons')
  const refresh = indexSources(root,roots)
  const previous = config.resolver?.resolveRequest
  function enhanceMiddleware(middleware,server) {
    const enhanced = config.server?.enhanceMiddleware?.(middleware,server) ?? middleware
    if (!watch || process.env.NODE_ENV === 'production') return enhanced
    const watcher = server.getBundler().getBundler().getWatcher()
    const dirty = new Set()
    function rebuild(reset=false) {
      try {
        refresh(reset ? undefined : dirty)
        dirty.clear()
      } catch (error) {
        // Keep last working outputs and retry transient editor errors on the next save.
        console.error('[icons]',error.message)
      }
    }
    function update(delta) {
      const edits = changed(delta).filter(file=>inside(file,roots))
      if (!edits.length) return
      for (const file of edits) dirty.add(file)
      rebuild()
    }
    watcher.on('change',update)
    let timer
    const catalog = fs.watch(generated,{persistent:false},(_,name)=>{
      if (name !== 'assets.glyphmap.json') return
      clearTimeout(timer)
      timer = setTimeout(()=>rebuild(true),80)
    })
    watcher.once('close',()=>{
      clearTimeout(timer)
      catalog.close()
      watcher.off('change',update)
    })
    return enhanced
  }
  return {...config,server:{...config.server,enhanceMiddleware},
    resolver:{...config.resolver, resolveRequest(context,name,platform) {
      const mode = native.sources.get(name)
      if (mode && ['ios','android'].includes(platform))
        return {type:'sourceFile',filePath:path.join(entry,mode+'.native.js')}
      return (previous || context.resolveRequest)(context,name,platform)
    }}
  }
}
