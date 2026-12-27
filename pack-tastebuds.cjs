const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const pkg=require('./package.json')
const dest=path.resolve(process.argv[2])
fs.mkdirSync(dest,{recursive:true})
const stage=fs.mkdtempSync(path.resolve('.pack-'))
try {
 for(const item of ['core','generated','experiments','metro.cjs'])fs.cpSync(item,path.join(stage,item),{recursive:true})
 fs.copyFileSync('node_modules/lucide-static/LICENSE',path.join(stage,'LUCIDE-LICENSE.txt'))
 fs.writeFileSync(path.join(stage,'package.json'),JSON.stringify({
  name:pkg.name,version:pkg.version,type:pkg.type,exports:pkg.exports,
  dependencies:{'@babel/parser':pkg.dependencies['@babel/parser'],'@babel/traverse':pkg.dependencies['@babel/traverse']},
  peerDependencies:{...pkg.peerDependencies,'react-native-nano-icons':pkg.dependencies['react-native-nano-icons']}
 },null,2))
 execFileSync('npm',['pack','--quiet','--pack-destination',dest],{cwd:stage,stdio:'inherit'})
}finally{fs.rmSync(stage,{recursive:true,force:true})}
