import {LinearGradient} from 'expo-linear-gradient';
import {ArrowUpRight,CalendarDays} from 'lucide-react-native';
import {StyleSheet,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {icon,radius,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {useStore} from '../../store/useStore';
import {money,type Overview} from '../../utils/overview';

export function WeekCard({data,empty,onPress}:{data:Overview;empty:boolean;onPress:()=>void}) {
  const c=useThemeColors();
  const lang=useStore(s=>s.language);
  const currency=useStore(s=>s.currency);
  const {width,fontScale}=useWindowDimensions();
  const {week,total,count}=data;
  const peak=Math.max(...week.map(d=>d.amount));
  const first=week.find(d=>d.count);
  const rtl=lang==='ar';
  const compact=width/fontScale<340;
  const label=uiText('Next 7 days','Önümüzdeki 7 gün');
  const amount=money(total,currency,lang);
  const available=Math.min(width-80,636);
  const amountSize=Math.max(18,Math.min(type.amount.fontSize,available/(Math.max(1,amount.length)*0.56*fontScale)));
  const summary=count?uiText('Payments due: {0}','{0} ödeme bekliyor',[count]):
    uiText('No payments due in the next 7 days','Önümüzdeki 7 gün ödeme yok');
  const detail=first ? uiText('Next payment','İlk vade')+' · '+first.date.toLocaleDateString(lang,{day:'numeric',month:'short'}) : '';
  const accessible=[label,amount,summary,...week.filter(d=>d.count).map(d=>
    d.date.toLocaleDateString(lang,{weekday:'long',day:'numeric',month:'long'})+' '+money(d.amount,currency,lang))].join(', ');
  const body=<LinearGradient colors={[c.emerald+'1C',c.emerald+'03']} start={{x:1,y:0}} end={{x:0,y:1}}
      style={{padding:compact?space.lg:space.page}}>
    <View pointerEvents="none" style={[s.art,{transform:[{scaleX:rtl?-1:1}]}]}>
      <Svg width={172} height={116} viewBox="0 0 172 116">
        {Array.from({length:14},(_,i)=><Path key={i} d={'M '+(8+i*6)+' -12 C 32 77 136 '+(4+i*3)+' 182 '+(56+i*5)}
          stroke={c.emerald} strokeWidth={1.1} opacity={0.19} fill="none"/>)}
      </Svg>
    </View>
    {empty ? <View style={{gap:space.md}}>
      <CalendarDays size={30} color={c.emerald} strokeWidth={icon.strokeWidth}/>
      <Text style={[type.title,{color:c.offWhite}]}>{uiText('Start your plan','İlk kaydını oluştur')}</Text>
      <Text style={[type.body,{color:c.muted,lineHeight:22}]}>{uiText('Add a subscription or task to see your next seven days.','Abonelik veya görev ekle, önündeki yedi günü burada gör.')}</Text>
    </View> : <>
      <View style={s.heading}>
        <Text style={[type.body,{flex:1,color:c.offWhite}]}>{label}</Text>
        <ArrowUpRight {...icon} color={c.emerald} style={{transform:[{scaleX:rtl?-1:1}]}}/>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.46}
        style={[type.amount,{fontSize:amountSize,color:c.offWhite,marginVertical:space.xs}]}>{amount}</Text>
      <View style={[s.heading,{flexWrap:'wrap'}]}>
        <Text style={[type.small,{color:c.muted}]}>{summary}</Text>
        {!!detail && <Text style={[type.small,{color:c.muted}]}>{detail}</Text>}
      </View>
      <View style={s.chart}>
        {week.map(({date,amount:dayAmount},index)=>
          <View key={date.getTime()} style={s.column}>
            <View style={s.track}>
              <View style={{width:'64%',maxWidth:32,height:dayAmount ? Math.max(5,48*dayAmount/peak) : 3,
                borderRadius:6,backgroundColor:dayAmount?c.emerald:c.dim+'55'}}/>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[type.small,{color:index?c.muted:c.emerald}]}>
              {date.toLocaleDateString(lang,{weekday:compact?'narrow':'short'})}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[type.button,{color:index?c.offWhite:c.emerald}]}>
              {date.toLocaleDateString(lang,{day:'numeric'})}
            </Text>
          </View>)}
      </View>
    </>}
  </LinearGradient>;
  const card=[s.frame,{backgroundColor:c.card,borderColor:c.emerald+'40'}];
  return empty ? <View style={card}>{body}</View> :
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessible} onPress={onPress} activeOpacity={0.84} style={card}>{body}</TouchableOpacity>;
}

const s=StyleSheet.create({
  frame:{borderRadius:radius.feature,borderWidth:1,overflow:'hidden'},
  art:{position:'absolute',top:0,end:0},
  heading:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:space.xs},
  chart:{flexDirection:'row',marginTop:space.lg},
  column:{flex:1,alignItems:'center',gap:3},
  track:{height:48,marginBottom:space.xs,width:'100%',alignItems:'center',justifyContent:'flex-end'},
});
