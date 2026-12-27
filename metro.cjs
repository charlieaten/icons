const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { parse } = require('@babel/parser')
const pkg = require('./package.json').name
const catalog = require('./generated/assets.glyphmap.json').i
const icons = new Map(Object.keys(catalog).map(key => [
  key.replace(/(^|-)(.)/g, (_, dash, c) => c.toUpperCase()), key
]))

function scan(file, used) {
  if (fs.statSync(file).isDirectory()) {
    for (const entry of fs.readdirSync(file, {withFileTypes:true})) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.') ||
          /^(node_modules|android|ios|dist|build|coverage|__tests__|__mocks__)$/.test(entry.name)) continue
      scan(path.join(file, entry.name), used)
    }
    return
  }
  if (!/\.[cm]?[jt]sx?$/.test(file) || /\.(web|test|spec|stories|d)\./.test(path.basename(file))) return
  const code = fs.readFileSync(file, 'utf8')
  if (!code.includes(pkg)) return
  const plugins = ['decorators-legacy', /\.[cm]?tsx?$/.test(file) ? 'typescript' : 'flow']
  if (!/\.[cm]?ts$/.test(file)) plugins.push('jsx')
  let ast
  try {
    ast = parse(code, {sourceType:'unambiguous', plugins})
  } catch (e) {
    throw new Error(file + ': ' + e.message)
  }
  for (const node of ast.program.body) {
    if (node.source?.value !== pkg || node.importKind === 'type' || node.exportKind === 'type') continue
    if (node.type === 'ExportAllDeclaration') throw Error(file + ': use named icon exports')
    for (const spec of node.specifiers) {
      if (spec.importKind === 'type' || spec.exportKind === 'type') continue
      if (!['ImportSpecifier','ExportSpecifier'].includes(spec.type)) throw Error(file + ': use named icon imports')
      const name = (spec.imported ?? spec.local).name
      if (!icons.has(name)) throw Error(file + ': unknown icon ' + name)
      used.add(name)
    }
  }
}

function subset(root, sources) {
  const used = new Set()
  for (const src of sources) scan(path.resolve(root, src), used)
  const names = [...used].sort()
  const out = path.join(root, '.local-icons')
  const input = path.join(out, 'assets')
  const marker = path.join(out, '.generated-by-local-icons')
  if (fs.existsSync(out) && !fs.existsSync(marker) && fs.readdirSync(out).length) {
    throw Error('Refusing to overwrite existing directory ' + out)
  }
  fs.mkdirSync(input, {recursive:true})
  if (!fs.existsSync(marker)) fs.writeFileSync(marker, '')
  const keys = new Set(names.map(name => icons.get(name)))
  for (const key of icons.values()) {
    const dest = path.join(input, key + '.svg')
    if (!keys.has(key)) {
      if (fs.existsSync(dest)) fs.unlinkSync(dest)
      continue
    }
    const svg = fs.readFileSync(path.join(__dirname, 'assets', key + '.svg'))
    if (!fs.existsSync(dest) || !svg.equals(fs.readFileSync(dest))) fs.writeFileSync(dest, svg)
  }
  const entry = path.join(out, 'native.js')
  if (!names.length) {
    fs.writeFileSync(entry, 'export {}\n')
    for (const file of ['assets.ttf','assets.glyphmap.json']) fs.rmSync(path.join(out,file), {force:true})
    return entry
  }
  const config = path.join(out, '.nanoicons.json')
  fs.writeFileSync(config, JSON.stringify({iconSets:[{inputDir:'./assets',outputDir:'.',linking:'dynamic'}]}))
  const nano = require.resolve('react-native-nano-icons/package.json')
  const cli = path.resolve(path.dirname(nano), require(nano).bin)
  execFileSync(process.execPath, [cli, '--path', config], {cwd:root, stdio:'inherit'})
  const map = JSON.parse(fs.readFileSync(path.join(out,'assets.glyphmap.json')))
  if (Object.keys(map.i).length !== keys.size || [...keys].some(k => !map.i[k])) throw Error('Incorrect font subset')
  fs.writeFileSync(entry, require('./renderer.cjs')(names.map(name => [name, icons.get(name)])))
  return entry
}

exports.withIcons = (config, {sources = ['.']} = {}) => {
  const entry = subset(config.projectRoot || process.cwd(), sources)
  const previous = config.resolver?.resolveRequest
  return {...config, resolver:{...config.resolver, resolveRequest(context, name, platform) {
    if (name === pkg && ['ios','android'].includes(platform)) return {type:'sourceFile', filePath:entry}
    return (previous || context.resolveRequest)(context, name, platform)
  }}}
}
