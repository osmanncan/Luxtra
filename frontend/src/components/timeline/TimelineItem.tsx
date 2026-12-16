import {useEffect,useRef} from 'react';
import {Animated,ActivityIndicator,Text,TouchableOpacity,View} from 'react-native';
import {CalendarCheck,Check,CheckCircle2,CreditCard,Repeat2} from 'lucide-react-native';
import {useDeleteAction} from '../SwipeableRow';
import {useReduceMotion} from '../../hooks/useReduceMotion';
import {useThemeColors} from '../../store/theme';
import {useStore} from '../../store/useStore';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {icon,space,type} from '../../store/design';
import {civilDate,daysUntil} from '../../utils/dates';
import {money} from '../../utils/overview';
import type {AgendaItem} from '../../utils/agenda';

export type Feedback={item:AgendaItem;pending:boolean;next?:string};

function Receipt({feedback}:{feedback:Feedback}){
  const c=useThemeColors(),lang=useStore(s=>s.language);
  const reduced=useReduceMotion();
  const opacity=useRef(new Animated.Value(reduced?1:0)).current;
  useEffect(()=>{
    if(reduced){opacity.setValue(1);return;}
    const animation=Animated.timing(opacity,{toValue:1,duration:180,useNativeDriver:true});
    animation.start();
    return ()=>animation.stop();
  },[reduced,opacity]);
  const message=feedback.item.kind==='task'?uiText('Completed','Tamamlandı'):uiText('Payment recorded','Ödeme kaydedildi');
  return <Animated.View accessible accessibilityLiveRegion="polite" style={{opacity,flexDirection:'row',gap:12,
    padding:16,marginBottom:8,alignItems:'center',borderRadius:14,backgroundColor:c.emerald+'18'}}>
    <CheckCircle2 {...icon} color={c.emerald}/>
    <View style={{flex:1,gap:4}}>
      <Text style={[type.button,{color:c.offWhite}]}>{feedback.item.title} · {message}</Text>
      {!!feedback.next&&<Text style={[type.small,{color:c.emerald}]}>{uiText('Next date','Sonraki tarih')} · {civilDate(feedback.next).toLocaleDateString(lang,{day:'numeric',month:'long',year:'numeric'})}</Text>}
    </View>
  </Animated.View>;
}

export function TimelineItem({item,onPress,onComplete,feedback,historyTime}:{
  item:AgendaItem;onPress?:()=>void;onComplete?:()=>void;feedback?:Feedback;historyTime?:string;
}){
  const deletion=useDeleteAction();
  const c=useThemeColors(),lang=useStore(s=>s.language);
  const t=translations[lang].timeline;
  if(feedback&&!feedback.pending)return <Receipt feedback={feedback}/>;
  const payment=item.kind==='payment';
  const Glyph=payment?CreditCard:CalendarCheck;
  const accent=payment?c.emerald:c.blue;
  const overdue=!item.done&&!item.forecast&&daysUntil(item.date)<0;
  const due=civilDate(item.date).toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric'});
  const dateLabel=overdue?translations[lang].home.overdue+' · '+due:due;
  const kind=payment?t.payment:uiText('Task','Görev');
  const done=payment?uiText('Paid','Ödendi'):uiText('Completed','Tamamlandı');
  const caption=historyTime?done+' · '+historyTime:kind;
  const amount=payment && item.currency && item.amount!==undefined?money(item.amount,item.currency,lang):null;
  const content=<>
    <View style={{backgroundColor:accent+'18',borderRadius:13,width:40,height:40,justifyContent:'center',alignItems:'center'}}>
      <Glyph {...icon} color={accent}/>
    </View>
    <View style={{flex:1,gap:5}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'wrap'}}>
        <Text style={[type.small,{color:accent}]}>{caption}</Text>
        {item.done&&!historyTime&&<Text style={[type.small,{color:c.muted}]}>✓ {done}</Text>}
        {item.forecast&&<Text style={[type.small,{color:c.amber}]}>· {uiText('Forecast','Tahmin')}</Text>}
      </View>
      <Text style={[type.value,{color:c.offWhite}]}>{item.title}</Text>
      <View style={{flexDirection:'row',alignItems:'center',gap:5,flexWrap:'wrap'}}>
        <Text style={[type.small,type.numeric,{color:overdue?c.red:c.muted}]}>{historyTime?uiText('Due date','Vade tarihi')+' · ':''}{dateLabel}</Text>
        {!!item.recurringMonths&&<><Repeat2 size={13} color={c.muted}/><Text style={[type.small,{color:c.muted}]}>{t.repeatsEvery.replace('{months}',String(item.recurringMonths))}</Text></>}
      </View>
    </View>
    {!!amount&&<Text style={[type.value,{color:c.offWhite,maxWidth:'42%',textAlign:'right'}]}>{amount}</Text>}
  </>;
  const row={flex:1,flexDirection:'row',alignItems:'center',gap:space.sm,paddingVertical:space.md} as const;
  return <View style={{flexDirection:'row',alignItems:'center',paddingStart:space.md,paddingEnd:onComplete?6:12,
    borderRadius:14,backgroundColor:c.card,borderColor:c.cardBorder,borderWidth:1}}>
    {onPress?<TouchableOpacity accessibilityRole="button" {...deletion} accessibilityLabel={[kind,item.title,dateLabel,amount,item.forecast?uiText('Forecast','Tahmin'):'',item.done?done:'',item.recurringMonths?t.repeatsEvery.replace('{months}',String(item.recurringMonths)):''].filter(Boolean).join(', ')} style={row} onPress={onPress} disabled={feedback?.pending}>{content}</TouchableOpacity>:
      <View style={row} accessible>{content}</View>}
    {!!onComplete&&<TouchableOpacity accessibilityRole="button" disabled={feedback?.pending}
      accessibilityLabel={(payment?uiText('Mark as Paid','Ödendi Olarak İşaretle'):uiText('Complete task','Görevi tamamla'))+' · '+item.title}
      onPress={onComplete} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
      {feedback?.pending?<ActivityIndicator color={accent}/>:<View style={{borderRadius:16,padding:6,backgroundColor:accent+'18'}}><Check {...icon} color={accent}/></View>}
    </TouchableOpacity>}
  </View>;
}
