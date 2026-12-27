const path = require('node:path')
const fs = require('node:fs')

function source(file) {
  return /\.[cm]?[jt]sx?$/.test(file) && !/\.(web|test|spec|stories|d)\./.test(path.basename(file))
}
function ignored(name) {
  return name.startsWith('.') || /^(node_modules|android|ios|dist|build|coverage|__tests__|__mocks__)$/.test(name)
}
function* files(dir) {
  if (fs.statSync(dir).isFile()) {
    if (source(dir)) yield dir
    return
  }
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (!entry.isSymbolicLink() && !ignored(entry.name)) yield* files(path.join(dir,entry.name))
  }
}

// Metro 0.83 and 0.88 expose different change payloads.
function changed({eventsQueue, changes, rootDir}) {
  if (eventsQueue) return eventsQueue.map(e => e.filePath)
  return ['addedFiles','modifiedFiles','removedFiles'].flatMap(field =>
    Array.from(changes?.[field] ?? [], ([name])=>path.resolve(rootDir,name)))
}
function inside(file, roots) {
  return source(file) && roots.some(root => {
    const relative = path.relative(root,file)
    return relative === '' || !relative.split(path.sep).some(ignored)
  })
}
module.exports = {files,changed,inside}
