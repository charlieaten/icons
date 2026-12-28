import type { ForwardRefExoticComponent, RefAttributes } from 'react'
export type IconRef = SVGSVGElement
export type IconProps = {
  size?: number
  /** Accepted in shared JSX. Only native renderers scale with system text. */
  allowFontScaling?: boolean
  color?: string
  className?: string
  accessibilityLabel?: string
  testID?: string
}
export type IconComponent<P = IconProps> = ForwardRefExoticComponent<P & RefAttributes<IconRef>>
