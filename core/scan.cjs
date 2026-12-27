const {sources} = require('./native.cjs')
exports.scan = (ast, file, icons) => {
  const byKey = new Map([...icons].map(([name,key]) => [key,name]))
  const used = new Set()
  let dynamic = false
  function fallback(prefix) {
    if (!prefix) dynamic = true
    else for (const [key,name] of byKey) if (key.startsWith(prefix)) used.add(name)
  }
  function collect(value,prefix) {
    if (value?.type === 'ConditionalExpression') {
      collect(value.consequent,prefix)
      collect(value.alternate,prefix)
    } else if (value?.type === 'StringLiteral') {
      if (!byKey.has(prefix + value.value)) throw Error(file + ': unknown icon ' + value.value)
      used.add(byKey.get(prefix + value.value))
    } else fallback(prefix)
  }
  function named(node,mode) {
    for (const spec of node.specifiers) {
      if (spec.importKind === 'type' || spec.exportKind === 'type') continue
      if (!['ImportSpecifier','ExportSpecifier'].includes(spec.type)) throw Error(file + ': use named imports')
      const name = (spec.imported ?? spec.local).name
      if (mode === 'lucide') {
        if (name === 'Lucide') {
          if (spec.type === 'ExportSpecifier') fallback('lucide-')
        } else used.add('Lucide' + name)
        continue
      }
      if (mode === 'reference' && name === 'Icon') continue
      if (mode === 'component' && !name.endsWith('Icon')) throw Error(file + ': unknown icon ' + name)
      used.add(mode === 'component' ? name.slice(0,-4) : name)
    }
  }
  require('@babel/traverse').default(ast, {
    ExportNamedDeclaration(p) {
      const mode = sources.get(p.node.source?.value)
      if (!mode || p.node.exportKind === 'type') return
      if (mode === 'string') dynamic = true
      else named(p.node,mode)
    },
    ExportAllDeclaration(p) {
      const mode = sources.get(p.node.source.value)
      if (mode === 'string') dynamic = true
      else if (mode) throw Error(file + ': use named exports')
    },
    ImportDeclaration(p) {
      const mode = sources.get(p.node.source.value)
      if (!mode || p.node.importKind === 'type') return
      if (mode !== 'string') named(p.node,mode)
      if (mode !== 'string' && mode !== 'lucide') return
      const prefix = mode === 'lucide' ? 'lucide-' : ''
      const prop = prefix ? 'name' : 'icon'
      for (const spec of p.node.specifiers) {
        if (spec.importKind === 'type') continue
        if (prefix && spec.imported?.name !== 'Lucide') continue
        if (!prefix && spec.imported?.name !== 'Icon') throw Error(file + ': import { Icon }')
        for (const ref of p.scope.getBinding(spec.local.name).referencePaths) {
          const parent = ref.parentPath
          if (parent.isJSXClosingElement()) continue
          if (!parent.isJSXOpeningElement() || ref.key !== 'name') {
            fallback(prefix)
            continue
          }
          const attr = parent.node.attributes.findLast(a => a.type === 'JSXSpreadAttribute' || a.name.name === prop)
          collect(attr?.value?.expression ?? attr?.value,prefix)
        }
      }
    }
  })
  return dynamic ? icons.keys() : used
}
