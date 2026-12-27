import {createRef} from 'react'
import {HeartIcon,type IconRef} from '@local/icons'
import {Icon as Named} from '@local/icons/string'
import {Icon,Heart} from '@local/icons/reference'
const ref = createRef<IconRef>()
const props = {ref,size:16,accessibilityLabel:'Favorite',accessible:true,testID:'like',allowFontScaling:false}
;<HeartIcon {...props}/>
;<Named icon="heart" {...props}/>
;<Icon icon={Heart} {...props}/>
// @ts-expect-error unknown glyph
;<Named icon="missing"/>
// @ts-expect-error reference requires a definition
;<Icon icon="heart"/>
;<HeartIcon className="accent" style={{display:'inline-block'}} ref={createRef<SVGSVGElement>()}/>
