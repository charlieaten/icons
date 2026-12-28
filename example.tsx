import { HeartIcon } from '@local/icons'
import { Icon as ByName } from '@local/icons/string'

export function Examples() {
  const props = { size: 24, color: 'red', accessibilityLabel: 'Favorite' }
  return <>
    <HeartIcon {...props} />
    <ByName icon="heart" {...props} />
  </>
}
