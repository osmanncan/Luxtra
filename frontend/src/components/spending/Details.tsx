import {useEffect,useState} from 'react';
import {ActivityIndicator,Text,TouchableOpacity,View} from 'react-native';
import {Bell,CalendarDays,Check,Repeat,Tag} from 'lucide-react-native';
import {historyPage,type Entry} from '../../services/tracking';
import {requireSupabaseClient} from '../../services/supabase';
import {action,icon,panel,space,type} from '../../store/design';
import {useThemeColors} from '../../store/theme';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {SUB_CATEGORIES,type Subscription,useStore} from '../../store/useStore';
import {civilDate} from '../../utils/dates';
import {money} from '../../utils/overview';
import {dueStatus} from '../../utils/spending';
import {useStatusLabels} from './UpcomingPayment';

function PaymentHistory({owner,id}:{owner:string;id:string}){
  const c=useThemeColors(),lang=useStore(s=>s.language);
  const [rows,setRows]=useState<Entry[]>([]);
  const [visible,setVisible]=useState(3);
  const [cursor,setCursor]=useState<Entry>();
  const [more,setMore]=useState(false);
  const [busy,setBusy]=useState(true),[error,setError]=useState(false),[attempt,retry]=useState(0);
  useEffect(()=>{
    let active=true;
    async function load(){
      setBusy(true);setError(false);
      try{
        const page=await historyPage(requireSupabaseClient(),owner,cursor,undefined,id);
        if(!active || useStore.getState().ownerId!==owner)return;
        setRows(previous=>cursor?[...previous,...page]:page);
        setMore(page.length===50);
      }catch{if(active)setError(true)}
      finally{if(active)setBusy(false)}
    }
    void load();
    return ()=>{active=false};
  },[owner,id,cursor,attempt]);
  return <View style={[panel(c),{gap:space.md}]}>
    <Text style={[type.heading,{color:c.offWhite}]}>{uiText('Payment history','Ödeme geçmişi')}</Text>
    {rows.slice(0,visible).map(row=><View key={row.id} style={{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:space.sm,borderTopWidth:1,borderColor:c.cardBorder,paddingTop:12}}>
      <Check {...icon} color={c.emerald}/>
      <View style={{flexGrow:1,gap:4}}>
        <Text style={[type.button,{color:c.offWhite}]}>{uiText('Paid','Ödendi')} · {new Date(row.completed_at).toLocaleDateString(lang)}</Text>
        <Text style={[type.small,{color:c.muted}]}>{uiText('Due date','Vade tarihi')} · {civilDate(row.due_date).toLocaleDateString(lang)}</Text>
      </View>
      <Text style={[type.value,{color:c.offWhite}]}>{row.amount!==null&&row.currency?money(row.amount,row.currency,lang):'—'}</Text>
    </View>)}
    {busy?<ActivityIndicator color={c.emerald}/>:error?
      <TouchableOpacity accessibilityRole="button" onPress={()=>retry(n=>n+1)}><Text style={{color:c.red}}>{uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.')}</Text></TouchableOpacity>:
      !rows.length?<Text style={{color:c.muted}}>{uiText('No history yet.','Henüz geçmiş kaydı yok.')}</Text>:
      (visible<rows.length||more)&&<TouchableOpacity accessibilityRole="button" onPress={()=>{
        const next=visible+10;
        if(next>rows.length&&more)setCursor(rows[rows.length-1]);
        setVisible(next);
      }}><Text style={[type.button,{color:c.emerald}]}>{uiText('Show more','Daha fazla göster')}</Text></TouchableOpacity>}
  </View>;
}

export function Details({item,pay}:{item:Subscription;pay:()=>void}){
  const {ownerId,language,customCategories,notificationTime,notificationsEnabled}=useStore();
  const c=useThemeColors(),labels=useStatusLabels(),t=translations[language];
  const category=customCategories[item.category]??SUB_CATEGORIES[item.category]??SUB_CATEGORIES.General;
  const status=dueStatus(item,new Date());
  const tint=status==='overdue'?c.red:status==='today'?c.amber:c.emerald;
  const reminder=item.reminderDate?civilDate(item.reminderDate).toLocaleDateString(language):
    item.reminderMonths?uiText('{0} month(s) before','{0} ay önce',[item.reminderMonths]):
    uiText('{0} day(s) before','{0} gün önce',[item.reminderDays??1]);
  const primary=action(c,'primary');
  const fields=[
    {Icon:CalendarDays,label:uiText('Next payment date','Sonraki ödeme tarihi'),value:civilDate(item.nextBillingDate).toLocaleDateString(language,{day:'numeric',month:'long',year:'numeric'})},
    {Icon:Repeat,label:uiText('Billing cycle','Ödeme dönemi'),value:item.billingCycle==='monthly'?uiText('Monthly','Aylık'):uiText('Yearly','Yıllık')},
    {Icon:Bell,label:uiText('Reminders','Hatırlatıcılar'),value:reminder+' · '+notificationTime+(notificationsEnabled===false?' · '+uiText('Notifications off','Bildirimler kapalı'):'')},
    {Icon:Tag,label:t.editSubscription.categoryLabel,value:Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,item.category)?uiText(item.category):item.category}
  ];
  return <View style={{gap:space.md}}>
    <View style={[panel(c),{gap:10,alignItems:'center',paddingVertical:22}]}>
      <Text style={{fontSize:30}}>{category.emoji}</Text>
      <Text style={[type.heading,{color:c.offWhite,textAlign:'center'}]}>{item.name}</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[type.amount,{color:c.offWhite}]}>{money(item.amount,item.currency,language)}</Text>
      <Text style={[type.button,{color:tint}]}>{item.currency} · {labels[status]}</Text>
      {!!item.paidDate&&<Text style={[type.small,{color:c.muted}]}>{uiText('Last payment','Son ödeme')} · {new Date(item.paidDate).toLocaleDateString(language)}</Text>}
    </View>
    {!item.isPaid&&<TouchableOpacity accessibilityRole="button" style={primary.surface} onPress={pay}>
      <Check {...icon} color={primary.ink}/><Text style={[type.button,{color:primary.ink,flexShrink:1}]}>{uiText('Mark as Paid','Ödendi Olarak İşaretle')}</Text>
    </TouchableOpacity>}
    <View style={[panel(c),{gap:space.lg}]}>
      {fields.map(({Icon,label,value})=><View key={label} style={{flexDirection:'row',alignItems:'center',gap:12}}>
        <Icon {...icon} color={c.emerald}/>
        <View style={{flex:1,gap:4}}>
          <Text style={[type.small,{color:c.muted}]}>{label}</Text>
          <Text style={[type.body,{color:c.offWhite}]}>{value}</Text>
        </View>
      </View>)}
      {!!item.description&&<Text style={[type.body,{color:c.muted}]}>{item.description}</Text>}
    </View>
    {!!ownerId&&<PaymentHistory key={[ownerId,item.id,item.paidDate].join(':')} owner={ownerId} id={item.id}/>}
  </View>;
}
