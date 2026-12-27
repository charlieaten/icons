exports.native = () => 'export const Icon = bindIcon()\n'
exports.web = entries => `import * as shapes from './shapes.js'
import { renderer } from '../core/web.js'
export const Icon = renderer({${entries.map(([name,key]) => JSON.stringify(key)+': shapes.'+name).join(', ')}})
`
exports.types = entries => `
export type IconName = ${entries.map(([,key]) => JSON.stringify(key)).join(' | ')}
export declare const Icon: IconComponent<IconProps & {icon: IconName}>
`
