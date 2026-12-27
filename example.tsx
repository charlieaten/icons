import { HeartIcon } from '@local/icons'
import { Icon as ByName } from '@local/icons/string'
import { Icon as ByReference, Heart } from '@local/icons/reference'

export function Examples() {
  const props = { size: 24, color: 'red', accessibilityLabel: 'Favorite' }
  return <>
    <HeartIcon {...props} />
    <ByName icon="heart" {...props} />
    <ByReference icon={Heart} {...props} />
  </>
}
