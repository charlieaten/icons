const pascal = value => value.replace(/(^|-)(.)/g, (_,dash,c)=>c.toUpperCase())

function describe(namespace, keys) {
  const tag = pascal(namespace)
  const reserved = new Set([tag,tag+'Name','IconComponent','IconProps','IconRef'])
  const names = keys.map(key=>pascal(key))
  const taken = new Set([...reserved,...names])
  const items = keys.map((key,i)=>{
    let name = names[i]
    if (/^[0-9]/.test(name) || reserved.has(name)) {
      name = 'Icon'+name
      while (taken.has(name)) name += 'Icon'
      taken.add(name)
    }
    const id = namespace+'-'+key
    return {key,id,name,symbol:pascal(id)}
  })
  return {tag,items}
}

function named(items,env) {
  const names = items.map(({symbol,name})=>'  '+symbol+'Icon as '+name)
  return names.length ? "export {\n"+names.join(',\n')+"\n} from './component."+env+".js'\n" : ''
}
module.exports = {describe,named,pascal}
