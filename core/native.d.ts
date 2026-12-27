import type { ComponentRef, ForwardRefExoticComponent, RefAttributes } from 'react'
import type { ColorValue, StyleProp, View, ViewStyle } from 'react-native'
export type IconRef = ComponentRef<typeof View>
export type IconProps = {
  size?: number
  color?: ColorValue
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
  accessible?: boolean
  testID?: string
  allowFontScaling?: boolean
}
export type IconComponent<P = IconProps> = ForwardRefExoticComponent<P & RefAttributes<IconRef>>
