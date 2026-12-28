import {parse} from '@babel/parser'
import traverseModule from '@babel/traverse'
import MagicString from 'magic-string'
import {createRequire} from 'node:module'
import sets from './core/sets.cjs'

const traverse = traverseModule.default ?? traverseModule
const require = createRequire(import.meta.url)
const groups = new Map()
for (const [ns,keys] of Object.entries(require('./generated/collections.json'))) {
  const {tag,items} = sets.describe(ns,keys)
  groups.set('@local/icons/'+ns, {tag,prop:'name',names:new Map(items.map(i=>[i.key,i.symbol+'Icon']))})
}
const keys = Object.keys(require('./generated/assets.glyphmap.json').i)
groups.set('@local/icons/string', {tag:'Icon',prop:'icon',names:new Map(keys.map(key=>[key,sets.pascal(key)+'Icon']))})

function choices(node, names) {
  if (node?.type === 'StringLiteral' && names.has(node.value)) return [node.value]
  if (node?.type !== 'ConditionalExpression') return
  const yes = choices(node.consequent,names)
  const no = choices(node.alternate,names)
  if (yes && no) return [...yes,...no]
}

export function icons() {
  return {
    name: 'local-icons:collections',
    enforce: 'pre',
    transform(code,id) {
      const file = id.split('?')[0]
      if (!/\.[cm]?[jt]sx?$/.test(file) || !code.includes('@local/icons/')) return
      const ast = parse(code,{sourceType:'module',plugins:['jsx','decorators-legacy',
        /\.[cm]?tsx?$/.test(file) ? 'typescript' : 'flow']})
      const out = new MagicString(code)
      const imports = new Map()
      const subsets = new Map()
      const unique = base => {
        let alias = '_Local'+base
        while (code.includes(alias)) alias += '_'
        return alias
      }
      const react = unique('React')
      traverse(ast,{
        JSXOpeningElement(path) {
          const {name,attributes} = path.node
          if (name.type !== 'JSXIdentifier') return
          const binding = path.scope.getBinding(name.name)?.path
          if (!binding?.isImportSpecifier()) return
          const group = groups.get(binding.parent.source.value)
          if (!group || binding.node.imported.name !== group.tag) return
          if (attributes.some(a=>a.type==='JSXSpreadAttribute')) return
          const attrs = attributes.filter(a=>a.name.name===group.prop)
          if (attrs.length !== 1) return
          const attr = attrs[0]
          const values = choices(attr.value?.expression ?? attr.value,group.names)
          if (!values) return
          const tags = values.map(value=>{
            const symbol = group.names.get(value)
            imports.set(symbol,unique(symbol))
            return imports.get(symbol)
          })
          let tag = tags[0]
          if (values.length===1) {
            out.remove(attr.start,attr.end)
          } else {
            // Keep the original expression and evaluate it exactly once at render time.
            const pairs = [...new Set(values.map((v,i)=>JSON.stringify(v)+':'+tags[i]))]
            const body = '({'+pairs.join(',')+'})[props.'+group.prop+']'
            if (!subsets.has(body)) subsets.set(body,unique('Choice'+subsets.size))
            tag = subsets.get(body)
          }
          out.overwrite(name.start,name.end,tag)
          const close = path.parent.closingElement?.name
          if (close) out.overwrite(close.start,close.end,tag)
        }
      })
      if (!imports.size) return
      const names = [...imports].map(([key,value])=>key+' as '+value)
      let header = "import { "+names.join(', ')+" } from '@local/icons/component'\n"
      if (subsets.size) header += "import * as "+react+" from 'react'\n"
      for (const [body,tag] of subsets) {
        header += 'const '+tag+' = /*#__PURE__*/ '+react+'.forwardRef((props,ref)=>'+react+'.createElement('+body+',{...props,ref}))\n'
      }
      out.appendLeft(ast.program.body[0].start,header)
      return {code:out.toString(),map:out.generateMap({hires:true,source:id})}
    }
  }
}
