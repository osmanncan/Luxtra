import {Check} from 'lucide-react-native';
import {Text,TouchableOpacity,View} from 'react-native';
import {useDeleteAction} from '../SwipeableRow';
import {icon,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {SUB_CATEGORIES,type Subscription,useStore} from '../../store/useStore';
import {money} from '../../utils/overview';
import {UpcomingPayment} from './UpcomingPayment';

export function SubscriptionItem({item,now,onPress,onMarkPaid}:{
  item:Subscription;now:Date;onPress:()=>void;onMarkPaid:()=>void;
}){
  const c=useThemeColors(),deleteAction=useDeleteAction();
  const lang=useStore(s=>s.language),custom=useStore(s=>s.customCategories);
  const cat=custom[item.category]??SUB_CATEGORIES[item.category]??SUB_CATEGORIES.General;
  const yearly=item.billingCycle==='yearly';
  return <View style={{flexDirection:'row',alignItems:'center',gap:space.xs,backgroundColor:c.card,
    borderWidth:1,borderColor:c.cardBorder,borderRadius:14,paddingStart:space.md,paddingEnd:6}}>
    <TouchableOpacity accessibilityRole="button" {...deleteAction} onPress={onPress}
      style={{flex:1,flexDirection:'row',alignItems:'center',paddingVertical:14,gap:space.sm}}>
      <View style={{width:38,height:38,borderRadius:12,backgroundColor:cat.colors[0]+'20',alignItems:'center',justifyContent:'center'}}>
        <Text style={{fontSize:19}}>{cat.emoji}</Text>
      </View>
      <View style={{flex:1,flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6}}>
        <View style={{flexBasis:110,flexGrow:1,gap:5}}>
          <Text style={[type.body,{fontWeight:'600',color:c.offWhite}]}>{item.name}</Text>
          <UpcomingPayment item={item} now={now}/>
        </View>
        <View style={{alignItems:'flex-end',flexGrow:1,flexShrink:1,gap:5}}>
          <Text style={[type.value,{color:c.offWhite}]}>{money(item.amount,item.currency,lang)}</Text>
          <Text style={[type.small,{color:c.muted}]}>{item.currency} · {yearly?uiText('Yearly','Yıllık'):uiText('Monthly','Aylık')}</Text>
        </View>
      </View>
    </TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" disabled={!!item.isPaid} accessibilityState={{disabled:!!item.isPaid}}
      accessibilityLabel={(item.isPaid?uiText('Paid','Ödendi'):uiText('Mark as Paid','Ödendi Olarak İşaretle'))+' · '+item.name}
      onPress={onMarkPaid} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
      <View style={{backgroundColor:c.emerald+'14',borderRadius:16,padding:6}}><Check {...icon} color={c.emerald}/></View>
    </TouchableOpacity>
  </View>;
}
