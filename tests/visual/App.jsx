import {registerRootComponent} from 'expo'
import {Text,View} from 'react-native'
import * as component from './parity/component.native.js'
import * as reference from './parity/reference.native.js'
import * as named from './parity/string.native.js'
import cases from './parity/cases.json'
function App() {
  return <View style={{flex:1,backgroundColor:'white',paddingTop:120,paddingLeft:16}}>
    {cases.map(([name,size,color],i)=>{
      const Shape = component[name+'Icon']
      const props = {size,color,allowFontScaling:false}
      return <View key={i} style={{flexDirection:'row',alignItems:'center'}}>
        {[<Shape {...props}/>,<reference.Icon icon={reference[name]} {...props}/>,
          <named.Icon icon={name.toLowerCase()} {...props}/>].map((icon,j)=>
            <View key={j} style={{width:64,height:64,alignItems:'center',justifyContent:'center'}}>{icon}</View>)}
        <Text style={{color:'#234',fontSize:14}}>{name} · {size}</Text>
      </View>
    })}
  </View>
}
registerRootComponent(App)
