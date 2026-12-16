import {BookOpen,CalendarCheck,Clapperboard,Cloud,CreditCard,Gamepad2,HeartPulse,Lightbulb,Music2,Plane,Repeat2,ShieldCheck,ShoppingBag,Utensils} from 'lucide-react-native';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {icon,radius,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {translations} from '../../store/translations';
import {useStore} from '../../store/useStore';
import {civilDate} from '../../utils/dates';
import {money,type Entry} from '../../utils/overview';

const symbols:Record<string,typeof CreditCard>={
  Entertainment:Clapperboard, Music:Music2, Health:HeartPulse, Cloud, Food:Utensils,
  Education:BookOpen, Gaming:Gamepad2, Shopping:ShoppingBag, Travel:Plane,
  Utilities:Lightbulb, Insurance:ShieldCheck,
};
// Local monograms avoid third-party logo requests containing financial data.
const services:Record<string,[string,string,string]>={
  netflix:['N','#FF5967','#C01329'],spotify:['S','#39D679','#007640'],
  youtube:['YT','#FF6464','#B51928'],icloud:['iC','#7ABFFF','#1760A8'],
  'disney+':['D+','#91A9FF','#3344A9'], 'apple music':['♫','#FF8094','#BB234C'],
  'prime video':['P','#56BBFF','#006AA0'], 'google one':['G','#8AB4FF','#2859B0'],
};
export function UpcomingItem({item,onPress}:{item:Entry;onPress:()=>void}) {
  const c=useThemeColors();
  const language=useStore(s=>s.language);
  const custom=useStore(s=>s.customCategories);
  const t=translations[language];
  const payment=item.kind==='payment';
  const category=payment ? custom[item.category] : undefined;
  const Symbol=payment ? (Object.prototype.hasOwnProperty.call(symbols,item.category)?symbols[item.category]:CreditCard) : CalendarCheck;
  const key=item.title.trim().toLowerCase();
  const brand=payment && !category && Object.prototype.hasOwnProperty.call(services,key)?services[key]:null;
  const accent=brand ? brand[c.statusBarStyle==='light-content'?1:2] : payment?category?.colors?.[0]??c.emerald:c.blue;
  const date=civilDate(item.date).toLocaleDateString(language,{day:'numeric',month:'short'});
  const relative=item.days===0?t.home.today:item.days===1?t.home.tomorrow:t.home.inDays.replace('{days}',String(item.days));
  const amount=payment?money(item.amount,item.currency,language):'';
  return <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onPress}
    accessibilityLabel={[payment?t.timeline.payment:t.timeline.responsibility,item.title,date,relative,amount].join(', ')}
    style={s.row}>
    <View style={[s.symbol,{backgroundColor:accent+'18'}]}>
      {brand?<Text style={[type.heading,{color:accent,fontWeight:'800'}]}>{brand[0]}</Text>:category?.emoji?<Text style={{fontSize:21}}>{category.emoji}</Text>:<Symbol {...icon} color={accent}/>}
    </View>
    <View style={s.content}>
      <View style={{flexGrow:1,flexBasis:112,gap:space.xs}}>
        <Text style={[type.body,{color:c.offWhite,fontWeight:'600'}]}>{item.title}</Text>
        <Text style={[type.small,{color:item.days===0?c.emerald:c.muted}]}>{relative} · {date}</Text>
      </View>
      {payment ? <Text style={[type.value,{color:c.offWhite,flexShrink:1}]}>{amount}</Text> :
        item.recurring ? <Repeat2 size={16} color={c.muted}/> : null}
    </View>
  </TouchableOpacity>;
}
const s=StyleSheet.create({
  row:{flexDirection:'row',gap:space.md,alignItems:'center',paddingVertical:space.md},
  symbol:{width:44,height:44,borderRadius:radius.control,alignItems:'center',justifyContent:'center'},
  content:{flex:1,flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:space.xs},
});
