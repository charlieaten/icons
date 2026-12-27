import { registerRootComponent } from 'expo'
import { View, Text, UIManager } from 'react-native'
import { File, Paths } from 'expo-file-system'
import React,{useState,useLayoutEffect,useEffect} from 'react'
import Grid from './MODE/Grid'
const times=[]
let t,commit,baseline
function App(){
 const [round,set]=useState(-1)
 const [done,finish]=useState(false)
 function mount(n){t=performance.now();set(n)}
 useEffect(()=>{setTimeout(()=>{baseline=Date.now();mount(0)},1000)},[])
 useLayoutEffect(()=>{if(round>=0)commit=performance.now()-t},[round])
 function layout(){
   const elapsed=performance.now()-t
   if(round<0 || times.length!==round)return
   times.push({commit,layout:elapsed,at:Date.now()})
   setTimeout(()=>{
     if(round<10)mount(round+1)
     else{
       const data={variant:"VARIANT",times,baseline,end:Date.now(),hermes:!!global.HermesInternal,native:UIManager.hasViewManagerConfig('NanoIconView')}
       new File(Paths.document,'result.json').write(JSON.stringify(data))
       finish(true)
     }
   },round===10?450:130)
 }
 return <View style={{flex:1,alignItems:'center',paddingTop:108,backgroundColor:'#edf5f3'}}>
 <Text style={{fontSize:23,fontWeight:'600',marginBottom:26}}>IconLab · {done?'Complete':round+1}</Text>
 <View key={round} onLayout={layout} style={{width:320,flexDirection:'row',flexWrap:'wrap'}}>
 <Grid count={round===-1?8:400}/>
 </View></View>
}
registerRootComponent(App)
