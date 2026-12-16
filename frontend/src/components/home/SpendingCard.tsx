import {ChevronRight,Wallet} from 'lucide-react-native';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {icon,panel,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {useStore} from '../../store/useStore';
import {money} from '../../utils/overview';

export function SpendingCard({average,onPress,onBudget}:{average:number;onPress:()=>void;onBudget:()=>void}) {
  const c=useThemeColors();
  const {monthlyBudget:limit,language,currency}=useStore();
  const t=translations[language].home;
  const ratio=limit>0 ? average/limit : 0;
  const over=ratio>1;
  const accent=over?c.red:c.emerald;
  const format=(n:number)=>money(n,currency,language);
  return <View style={[panel(c),{gap:space.md}]}>
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onPress} style={s.row}>
      <Wallet {...icon} color={c.emerald}/>
      <Text style={[type.button,{color:c.muted,flexGrow:1}]}>{uiText('Monthly average','Aylık ortalama')}</Text>
      <Text style={[type.value,{color:c.offWhite}]}>{format(average)}</Text>
      <ChevronRight size={16} color={c.muted} style={{transform:[{scaleX:language==='ar'?-1:1}]}}/>
    </TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onBudget} style={{gap:space.sm,minHeight:44,justifyContent:'center'}}>
      {limit>0 ? <>
        <View style={[s.row,{justifyContent:'space-between'}]}>
          <Text style={[type.small,type.numeric,{color:c.muted}]}>{t.budget} · {format(limit)}</Text>
          <Text style={[type.button,type.numeric,{color:accent}]}>{ratio.toLocaleString(language,{style:'percent',maximumFractionDigits:1})}</Text>
        </View>
        <View style={[s.bar,{backgroundColor:c.cardBorder}]}>
          <View style={[s.bar,{backgroundColor:accent,width:Math.min(ratio*100,100)+'%' as `${number}%`}]}/>
        </View>
        <Text style={[type.small,type.numeric,{color:over?c.red:c.muted}]}>
          {over?t.overBudget+' · '+format(average-limit):format(limit-average)+' '+t.remaining}
        </Text>
      </> : <Text style={[type.button,{color:c.emerald}]}>{uiText('Set budget','Bütçe belirle')}</Text>}
    </TouchableOpacity>
  </View>;
}
const s=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:space.sm,minHeight:44},
  bar:{height:7,borderRadius:6},
});
