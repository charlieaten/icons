import {createRef} from 'react'
import {HeartIcon,type IconRef} from '@local/icons'
import {Icon as Named} from '@local/icons/string'
const ref = createRef<IconRef>()
const props = {ref,size:16,accessibilityLabel:'Favorite',testID:'like'}
;<HeartIcon {...props}/>
;<Named icon="heart" {...props}/>
// @ts-expect-error unknown glyph
;<Named icon="missing"/>
import {PlatformColor,View} from 'react-native'
;<HeartIcon ref={createRef<React.ComponentRef<typeof View>>()} color={PlatformColor('label')}/>
// @ts-expect-error className is web only
;<HeartIcon className="accent"/>
import { Lucide } from '@local/icons/lucide'
;<Lucide name="cake-slice" {...props}/>
// @ts-expect-error style belongs on the container
;<Lucide name="cake-slice" style={{opacity:0.5}}/>
// @ts-expect-error accessibility is inferred from the label
;<Lucide name="cake-slice" accessible/>
;<Lucide name="cake-slice" allowFontScaling={false}/>
