exports.native = entries => entries.map(([name,key]) =>
  `export const ${name}Icon = /*#__PURE__*/ bindIcon('${key}')\n`).join('')
exports.web = entries => `export { ${entries.map(([name]) => name+' as '+name+'Icon').join(', ')} } from './shapes.js'\n`
exports.types = entries => entries.map(([name]) =>
  `export declare const ${name}Icon: IconComponent\n`).join('')
