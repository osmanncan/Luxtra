import {Search,SlidersHorizontal} from 'lucide-react-native';
import {useState} from 'react';
import {Text,TextInput,View,TouchableOpacity,StyleSheet} from 'react-native';
import {useRouter} from 'expo-router';
import {useThemeColors} from '../../store/theme';
import {icon,panel,space,type} from '../../store/design';
import {SUB_CATEGORIES,useStore} from '../../store/useStore';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {initialFilters,amountRange,type Filters} from '../../utils/spending';
import {useStatusLabels} from './UpcomingPayment';

export function SubscriptionFilters({value,change,query,search,ready,advanced}:{
  value:Filters;change:(f:Filters)=>void;query:string;search:(q:string)=>void;ready:boolean;advanced:boolean;
}){
  const c=useThemeColors(),router=useRouter();
  const [open,setOpen]=useState(false);
  const {subscriptions,currency,language}=useStore();
  const t=translations[language],labels=useStatusLabels();
  const active=!!(value.min||value.max||value.category!==null||value.status!=='all'||value.date!=='all');
  const control={backgroundColor:c.card,borderColor:c.cardBorder,borderWidth:1,borderRadius:14,minHeight:48};
  function options<K extends 'category'|'status'|'date'>(field:K,entries:[Filters[K],string][]){
    return <View style={s.wrap}>{entries.map(([id,title])=>{
      const selected=value[field]===id;
      return <TouchableOpacity key={String(id)} accessibilityRole="button" accessibilityState={{selected}}
        onPress={()=>change({...value,[field]:selected?initialFilters[field]:id})}
        style={{backgroundColor:selected?c.emerald+'1C':c.inputBg,borderRadius:12,justifyContent:'center',paddingHorizontal:12,minHeight:48}}>
        <Text style={[type.small,{color:selected?c.emerald:c.offWhite}]}>{title}</Text>
      </TouchableOpacity>;
    })}</View>;
  }
  return <View style={{gap:space.sm}}>
    <View style={{flexDirection:'row',gap:space.sm}}>
      <View style={[control,{flex:1,flexDirection:'row',gap:8,paddingHorizontal:12,alignItems:'center'}]}>
        <Search {...icon} color={c.muted}/>
        <TextInput style={[type.body,{flex:1,color:c.offWhite}]} placeholderTextColor={c.muted} value={query}
          accessibilityLabel={t.spending.searchPlaceholder} placeholder={t.spending.searchPlaceholder} onChangeText={search} clearButtonMode="while-editing"/>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Filters','Filtreler')} accessibilityState={{expanded:open}}
        style={[control,{alignItems:'center',justifyContent:'center',width:48,borderColor:active||open?c.emerald:c.cardBorder}]}
        onPress={()=>setOpen(v=>!v)}><SlidersHorizontal {...icon} color={active||open?c.emerald:c.offWhite}/></TouchableOpacity>
    </View>
    {open&&<View style={[panel(c),{gap:10}]}>
      <Text style={[type.button,{color:c.offWhite}]}>{uiText('Payment status','Ödeme durumu')}</Text>
      {options('status',[['all',uiText('All','Tümü')],['overdue',labels.overdue],['today',labels.today],['soon',labels.soon],['later',labels.later],['paid',uiText('Paid this month','Bu ay ödendi')]])}
      <Text style={[type.button,{color:c.offWhite}]}>{uiText('Due date','Vade tarihi')}</Text>
      {options('date',[['all',uiText('All','Tümü')],['week',uiText('Next 7 days','Önümüzdeki 7 gün')],['month',t.timeline.thisMonth]])}
      {advanced?<><Text style={[type.button,{color:c.offWhite}]}>{t.editSubscription.categoryLabel}</Text>
        {options('category',[[null,uiText('All','Tümü')],...Array.from(new Set(subscriptions.map(s=>s.category)),v=>[v,Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,v)?uiText(v):v] as [string,string])])}
        {ready&&<>
          <Text style={[type.button,{color:c.offWhite}]}>{uiText('Amount','Tutar')} · {currency}</Text>
          <View style={s.wrap}>{(['min','max'] as const).map(key=>{
            const title=key==='min'?uiText('Minimum','En az'):uiText('Maximum','En çok');
            return <TextInput key={key} keyboardType="decimal-pad" style={[control,{color:c.offWhite,flex:1,padding:10}]}
              value={value[key]} accessibilityLabel={title} placeholder={title} placeholderTextColor={c.muted}
              onChangeText={text=>change({...value,[key]:text})}/>;
          })}</View>
          {!amountRange(value)&&<Text style={{color:c.red}}>{uiText('Invalid range','Geçerli bir tutar aralığı gir.')}</Text>}
        </>}
      </>:<TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/modal')} style={{paddingVertical:10}}>
        <Text style={[type.button,{color:c.emerald}]}>{uiText('Filters','Filtreler')} · {t.editSubscription.categoryLabel} + {uiText('Amount','Tutar')} · Pro</Text>
      </TouchableOpacity>}
    </View>}
    {(active||!!query)&&<TouchableOpacity accessibilityRole="button" onPress={()=>{change(initialFilters);search('')}} style={{paddingVertical:8}}>
      <Text style={[type.button,{color:c.emerald}]}>{uiText('Clear filters','Filtreleri temizle')}</Text>
    </TouchableOpacity>}
  </View>;
}
const s=StyleSheet.create({wrap:{flexDirection:'row',gap:8,flexWrap:'wrap'}});
