import { parse } from '@babel/parser'
import traverseModule from '@babel/traverse'
import MagicString from 'magic-string'
import { createRequire } from 'node:module'

const traverse = traverseModule.default ?? traverseModule
const catalog = createRequire(import.meta.url)('./generated/assets.glyphmap.json').i

// Only specialize expressions whose complete set of results is known.
function choices(node) {
  if (node?.type === 'StringLiteral' && Object.hasOwn(catalog, 'lucide-' + node.value)) return [node]
  if (node?.type !== 'ConditionalExpression') return
  const yes = choices(node.consequent)
  const no = choices(node.alternate)
  if (yes && no) return [...yes, ...no]
}

export function icons() {
  return {
    name: 'local-icons:lucide',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0]
      if (!/\.[cm]?[jt]sx?$/.test(file) || !code.includes('@local/icons/lucide')) return
      const ast = parse(code, { sourceType: 'module', plugins: ['jsx', 'decorators-legacy',
        /\.[cm]?tsx?$/.test(file) ? 'typescript' : 'flow'] })
      const out = new MagicString(code)
      const imports = new Map()
      function local(name) {
        if (!imports.has(name)) {
          let alias = '_Local' + name
          while (code.includes(alias)) alias += '_'
          imports.set(name, alias)
        }
        return imports.get(name)
      }
      traverse(ast, {
        JSXOpeningElement(path) {
          const {name, attributes} = path.node
          if (name.type !== 'JSXIdentifier') return
          const binding = path.scope.getBinding(name.name)?.path
          if (!binding?.isImportSpecifier() || binding.node.imported.name !== 'Lucide' ||
              binding.parent.source.value !== '@local/icons/lucide') return
          if (attributes.some(a => a.type === 'JSXSpreadAttribute' || a.name.name === 'icon')) return
          const attrs = attributes.filter(a => a.name.name === 'name')
          if (attrs.length !== 1) return
          const attr = attrs[0]
          const values = choices(attr.value?.expression ?? attr.value)
          if (!values) return
          const tag = local('Icon')
          out.overwrite(name.start, name.end, tag)
          const close = path.parent.closingElement?.name
          if (close) out.overwrite(close.start, close.end, tag)
          out.overwrite(attr.name.start, attr.name.end, 'icon')
          for (const value of values) {
            const shape = local('Lucide' + value.value.replace(/(^|-)(.)/g, (_, dash, c) => c.toUpperCase()))
            out.overwrite(value.start, value.end, attr.value === value ? '{' + shape + '}' : shape)
          }
        }
      })
      if (!imports.size) return
      const names = [...imports].map(([key,value]) => key + ' as ' + value)
      out.append("\nimport { " + names.join(', ') + " } from '@local/icons/reference'\n")
      return { code: out.toString(), map: out.generateMap({hires:true, source:id}) }
    }
  }
}
