import {Text,View} from 'react-native';
import {type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {type Subscription,useStore} from '../../store/useStore';
import {civilDate} from '../../utils/dates';
import {dueStatus,paidThisMonth} from '../../utils/spending';

export function useStatusLabels(){
  const home=translations[useStore(s=>s.language)].home;
  return {today:home.today,overdue:home.overdue,soon:uiText('Due soon','Yaklaşıyor'),
    later:uiText('Upcoming','İleri tarihli'),paid:uiText('Paid','Ödendi')};
}

export function UpcomingPayment({item,now}:{item:Subscription;now:Date}){
  const c=useThemeColors(),labels=useStatusLabels(),lang=useStore(s=>s.language);
  const status=dueStatus(item,now);
  const color={overdue:c.red,today:c.amber,soon:c.emerald,paid:c.emerald,later:c.muted}[status];
  return <View style={{gap:4}}>
    <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:5}}>
      <Text style={[type.small,{color}]}>{labels[status]}</Text>
      <Text style={[type.small,{color:c.muted}]}>{civilDate(item.nextBillingDate).toLocaleDateString(lang,{day:'numeric',month:'short'})}</Text>
    </View>
    {!item.isPaid && paidThisMonth(item,now) && <Text style={[type.small,{color:c.emerald}]}>{uiText('Paid this month','Bu ay ödendi')}</Text>}
  </View>;
}
