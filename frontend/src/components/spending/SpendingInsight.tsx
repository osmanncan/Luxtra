import {useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {panel,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {SUB_CATEGORIES,useStore} from '../../store/useStore';
import {money} from '../../utils/overview';
import type {summarize} from '../../utils/spending';

export function SpendingInsight({summary}:{summary:ReturnType<typeof summarize>}){
  const {customCategories,language,currency}=useStore();
  const [expanded,setExpanded]=useState(false);
  const c=useThemeColors();
  const {categories,average}=summary;
  if(!categories.length)return null;
  return <View style={[panel(c),{gap:space.md}]}>
    <Text style={[type.heading,{color:c.offWhite}]}>{uiText('Monthly breakdown','Aylık dağılım')}</Text>
    {categories.slice(0,expanded?undefined:3).map(([name,value])=>{
      const category=customCategories[name]??SUB_CATEGORIES[name]??SUB_CATEGORIES.General;
      const share=average>0?value/average:0;
      return <View key={name} style={{gap:6}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:space.sm,flexWrap:'wrap'}}>
          <Text style={[type.button,{color:c.offWhite,flexBasis:90,flexGrow:1}]}>{category.emoji} {Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,name)?uiText(name):name}</Text>
          <Text style={[type.small,{color:c.muted}]}>{share.toLocaleString(language,{style:'percent',maximumFractionDigits:1})}</Text>
          <Text style={[type.button,{color:c.offWhite,fontVariant:['tabular-nums']}]}>{money(value,currency,language)}</Text>
        </View>
        <View style={{height:6,backgroundColor:c.cardBorder,borderRadius:4}}>
          <View style={{height:6,borderRadius:4,width:`${100*share}%`,backgroundColor:category.colors[0]}}/>
        </View>
      </View>;
    })}
    {categories.length>3 && <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} hitSlop={6} onPress={()=>setExpanded(v=>!v)}>
      <Text style={[type.button,{color:c.emerald,textAlign:'center'}]}>{expanded?uiText('Show less','Daha az göster'):uiText('Show more','Daha fazla göster')+' · '+(categories.length-3)}</Text>
    </TouchableOpacity>}
  </View>;
}
