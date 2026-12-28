import { createElement, forwardRef } from 'react'

export function svgProps({size = 24, color = 'currentColor', className,
  accessibilityLabel, testID}, ref) {
  const visible = Boolean(accessibilityLabel)
  return {
    width: size, height: size, color, className, ref,
    role: visible ? 'img' : undefined,
    'aria-label': visible ? accessibilityLabel : undefined,
    'aria-hidden': visible ? undefined : true,
    'data-testid': testID
  }
}

export function renderer(registry, prop = 'icon') {
  return forwardRef(function Icon({[prop]: icon, ...props}, ref) {
    return createElement(registry ? registry[icon] : icon, {...props,ref})
  })
}
