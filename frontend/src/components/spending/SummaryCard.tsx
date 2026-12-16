import {useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Pencil,Wallet} from 'lucide-react-native';
import {useThemeColors} from '../../store/theme';
import {useStore} from '../../store/useStore';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {action,icon,panel,radius,space,type} from '../../store/design';
import {parseBudget} from '../../utils/dates';
import {money} from '../../utils/overview';
import type {summarize} from '../../utils/spending';

export function SummaryCard({summary}:{summary:ReturnType<typeof summarize>}) {
  const {language,currency,monthlyBudget:budget,setMonthlyBudget}=useStore();
  const c=useThemeColors(),t=translations[language];
  const [draft,setDraft]=useState<string|null>(null);
  const [error,setError]=useState(false);
  const format=(amount:number)=>money(amount,currency,language);
  const {average,annual,due,count}=summary;
  const ratio=budget?average/budget:0;
  const accent=ratio>1?c.red:c.emerald;
  const primary=action(c,'primary');
  const save=()=>{
    const value=parseBudget(draft??'');
    if(value===null || value<=0){setError(true);return;}
    setMonthlyBudget(value);setDraft(null);
  };
  return <View style={{gap:space.md}}>
    <LinearGradient colors={[c.emerald+'20',c.emerald+'04']} start={{x:1,y:0}} end={{x:0,y:1}}
      style={[panel(c),{borderRadius:radius.feature,padding:space.page,borderColor:c.emerald+'40',gap:space.sm}]}>
      <View style={{flexDirection:'row',alignItems:'center',gap:space.sm}}>
        <Wallet {...icon} color={c.emerald}/>
        <Text style={[type.body,{color:c.offWhite,flex:1}]}>{uiText('Due this month','Bu ay ödenecek')}</Text>
        <Text style={[type.small,{color:c.muted,flexShrink:1}]}>{uiText('Payments due: {0}','{0} ödeme bekliyor',[count])}</Text>
      </View>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[type.amount,{color:c.offWhite}]}>{format(due)}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',borderTopWidth:1,borderColor:c.cardBorder,paddingTop:space.md,marginTop:space.xs,gap:space.md}}>
        {[[uiText('Monthly average','Aylık ortalama'),format(average)],[uiText('Annual cost','Yıllık maliyet'),format(annual)]].map(([title,value])=>
          <View key={title} style={{flexGrow:1,flexBasis:124,gap:space.xs}}>
            <Text style={[type.small,{color:c.muted}]}>{title}</Text>
            <Text style={[type.value,{color:c.offWhite}]}>{value}</Text>
          </View>)}
      </View>
    </LinearGradient>
    <View style={[panel(c),{gap:space.sm,paddingVertical:space.md}]}>
      <TouchableOpacity accessibilityRole="button" onPress={()=>{setError(false);setDraft(draft===null?(budget?String(budget):''):null)}}
        style={{flexDirection:'row',gap:space.sm,minHeight:48,alignItems:'center'}}>
        <Text style={[type.button,{flex:1,color:c.offWhite}]}>{budget?t.settings.budget:t.settings.setBudget}</Text>
        {budget>0 && <Text style={[type.value,{color:accent}]}>{ratio.toLocaleString(language,{style:'percent',maximumFractionDigits:1})}</Text>}
        <Pencil size={17} color={c.emerald}/>
      </TouchableOpacity>
      {budget>0 && <>
        <View style={{height:7,borderRadius:6,backgroundColor:c.cardBorder}}>
          <View style={{height:7,borderRadius:6,backgroundColor:accent,width:`${Math.min(100,ratio*100)}%`}}/>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:space.xs}}>
          <Text style={[type.small,type.numeric,{color:c.muted}]}>{format(average)} / {format(budget)}</Text>
          <Text style={[type.small,type.numeric,{color:accent}]}>{ratio>1?t.home.overBudget+' · '+format(average-budget):format(budget-average)+' '+t.home.remaining}</Text>
        </View>
      </>}
      {draft!==null && <>
        <TextInput accessibilityLabel={t.settings.budget+' '+currency} value={draft} keyboardType="decimal-pad"
          onChangeText={v=>{setDraft(v);setError(false)}} placeholder={currency+' · '+t.settings.budgetPlaceholder}
          placeholderTextColor={c.muted} style={[type.value,{color:c.offWhite,backgroundColor:c.inputBg,borderRadius:12,padding:14}]}/>
        {error && <Text style={{color:c.red}}>{uiText('Enter a valid budget.','Geçerli bir bütçe gir.')}</Text>}
        <View style={{flexDirection:'row',alignItems:'center',gap:12,flexWrap:'wrap'}}>
          <TouchableOpacity accessibilityRole="button" style={[primary.surface,{flexGrow:1}]} onPress={save}>
            <Text style={[type.button,{color:primary.ink}]}>{t.common.save}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center'}} onPress={()=>setDraft(null)}><Text style={{color:c.muted}}>{t.common.cancel}</Text></TouchableOpacity>
          {budget>0 && <TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center'}} onPress={()=>{setMonthlyBudget(0);setDraft(null)}}>
            <Text style={{color:c.red}}>{uiText('Remove budget','Bütçeyi kaldır')}</Text>
          </TouchableOpacity>}
        </View>
      </>}
    </View>
  </View>;
}
