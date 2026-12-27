import { createElement, forwardRef } from 'react'

export function svgProps({size = 24, color = 'currentColor', style, className,
  accessibilityLabel, accessible, testID}, ref) {
  const visible = accessible ?? Boolean(accessibilityLabel)
  return {
    width: size, height: size, color, style, className, ref,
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
