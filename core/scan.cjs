const {sources,sets} = require('./native.cjs')
const {describe} = require('./sets.cjs')
const groups = new Map(Object.entries(sets).map(([ns,keys])=>{
  const {tag,items} = describe(ns,keys)
  return ['set-'+ns,{tag, byName:new Map(items.map(i=>[i.name,i.symbol])), byKey:new Map(items.map(i=>[i.key,i.symbol]))}]
}))
exports.scan = (ast, file, icons) => {
  const byKey = new Map([...icons].map(([name,key]) => [key,name]))
  const used = new Set()
  let dynamic = false
  function fallback(group) {
    if (!group) dynamic = true
    else for (const name of group.byName.values()) used.add(name)
  }
  function collect(value,group) {
    if (value?.type === 'ConditionalExpression') {
      collect(value.consequent,group)
      collect(value.alternate,group)
    } else if (value?.type === 'StringLiteral') {
      const symbol = (group?.byKey ?? byKey).get(value.value)
      if (!symbol) throw Error(file + ': unknown icon ' + value.value)
      used.add(symbol)
    } else fallback(group)
  }
  function named(node,mode) {
    for (const spec of node.specifiers) {
      if (spec.importKind === 'type' || spec.exportKind === 'type') continue
      if (!['ImportSpecifier','ExportSpecifier'].includes(spec.type)) throw Error(file + ': use named imports')
      const name = (spec.imported ?? spec.local).name
      const group = groups.get(mode)
      if (group) {
        if (name === group.tag) {
          if (spec.type === 'ExportSpecifier') fallback(group)
        } else {
          if (!group.byName.has(name)) throw Error(file + ': unknown icon ' + name)
          used.add(group.byName.get(name))
        }
        continue
      }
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
      const group = groups.get(mode)
      if (mode !== 'string' && !group) return
      const prop = group ? 'name' : 'icon'
      for (const spec of p.node.specifiers) {
        if (spec.importKind === 'type') continue
        if (group && spec.imported?.name !== group.tag) continue
        if (!group && spec.imported?.name !== 'Icon') throw Error(file + ': import { Icon }')
        for (const ref of p.scope.getBinding(spec.local.name).referencePaths) {
          const parent = ref.parentPath
          if (parent.isJSXClosingElement()) continue
          if (!parent.isJSXOpeningElement() || ref.key !== 'name') {
            fallback(group)
            continue
          }
          const attr = parent.node.attributes.findLast(a => a.type === 'JSXSpreadAttribute' || a.name.name === prop)
          collect(attr?.value?.expression ?? attr?.value,group)
        }
      }
    }
  })
  return dynamic ? icons.keys() : used
}
