const config = require('expo/metro-config').getDefaultConfig(__dirname)
config.resolver.resolveRequest = (ctx,name,platform) => name.startsWith('@local/icons/')
 ? {type:'sourceFile',filePath:require('path').resolve(__dirname,process.env.ICONS,name.split('/').pop()+'.native.js')}
 : ctx.resolveRequest(ctx,name,platform)
module.exports=config
