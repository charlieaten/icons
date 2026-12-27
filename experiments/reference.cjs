exports.native = entries => 'export const Icon = bindIcon()\n' + entries.map(([name,key]) =>
  `export const ${name} = '${key}'\n`).join('')
exports.web = () => `export * from './shapes.js'
import { renderer } from '../core/web.js'
export const Icon = renderer()
`
exports.types = entries => `
declare const brand: unique symbol
export type IconDefinition = { readonly [brand]: true }
export declare const Icon: IconComponent<IconProps & {icon: IconDefinition}>
` + entries.map(([name]) => `export declare const ${name}: IconDefinition\n`).join('')
