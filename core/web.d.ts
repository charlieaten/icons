import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from 'react'
export type IconRef = SVGSVGElement
export type IconProps = {
  size?: number
  color?: string
  style?: CSSProperties
  className?: string
  accessibilityLabel?: string
  accessible?: boolean
  testID?: string
  allowFontScaling?: boolean
}
export type IconComponent<P = IconProps> = ForwardRefExoticComponent<P & RefAttributes<IconRef>>
