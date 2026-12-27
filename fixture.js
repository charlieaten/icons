export const pascal = key => key.replace(/(^|-)(.)/g, (_,dash,c) => c.toUpperCase())
export function fixture(keys,mode) {
  const names = keys.map(pascal)
  const imports = mode === 'component' ? names.map(n => n+'Icon') : mode === 'reference' ? ['Icon',...names] : ['Icon']
  const tags = names.map((n,i) => {
    const tag = mode === 'component' ? n+'Icon' : mode === 'reference' ? 'Icon icon={'+n+'}' : 'Icon icon="'+keys[i]+'"'
    return '<'+tag+' size={24} color="red" />'
  })
  return "import {"+imports.join(',')+"} from '@local/icons/"+mode+"'\nexport const App = () => <>"+tags.join('')+"</>"
}
