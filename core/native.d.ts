import type { ComponentRef, ForwardRefExoticComponent, RefAttributes } from 'react'
import type { ColorValue, View } from 'react-native'
export type IconRef = ComponentRef<typeof View>
export type IconProps = {
  size?: number
  allowFontScaling?: boolean
  color?: ColorValue
  accessibilityLabel?: string
  testID?: string
}
export type IconComponent<P = IconProps> = ForwardRefExoticComponent<P & RefAttributes<IconRef>>
