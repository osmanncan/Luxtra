import {useToday} from '../src/hooks/useToday';
import {useShallow} from 'zustand/react/shallow';
import {useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,FlatList,Text,TextInput,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import {ChevronLeft,ChevronRight,Search} from 'lucide-react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {uiText} from '../src/store/uiText';
import {translations} from '../src/store/translations';
import {historyRows,type Entry} from '../src/services/tracking';
import {requireSupabaseClient} from '../src/services/supabase';
import {useStore} from '../src/store/useStore';
import {useThemeColors} from '../src/store/theme';
import {action,icon,panel,type} from '../src/store/design';
import {dayKey,parseDateInput} from '../src/utils/dates';
import {agendaSummary,calendarItems,matches,type Kind,type AgendaItem} from '../src/utils/agenda';
import {money} from '../src/utils/overview';
import {TimelineItem} from '../src/components/timeline/TimelineItem';

export default function CalendarScreen(){
  const {user,ownerId}=useStore(useShallow(state=>({
    user:state.user,
    ownerId:state.ownerId,
  })));
  const c=useThemeColors(),router=useRouter(),safe=useSafeAreaInsets();
  if(user?.isPro&&ownerId)return <Calendar key={ownerId} owner={ownerId}/>;
  return <View style={{flex:1,backgroundColor:c.base,padding:20,paddingTop:safe.top+20,gap:20}}>
    <Text style={[type.heading,{color:c.offWhite}]}>{uiText('Calendar and advanced filters are included in Pro.', 'Takvim ve gelişmiş filtreler Pro planında.')}</Text>
    <TouchableOpacity accessibilityRole="button" style={action(c,'primary').surface} onPress={()=>router.replace('/modal')}>
      <Text style={[type.button,{color:action(c,'primary').ink}]}>{uiText('View plans','Planları gör')}</Text>
    </TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" style={action(c,'secondary').surface} onPress={()=>router.back()}>
      <Text style={[type.button,{color:c.offWhite}]}>{uiText('Back','Geri')}</Text>
    </TouchableOpacity>
  </View>;
}

function Calendar({owner}:{owner:string}){
  const {subscriptions,tasks,language}=useStore(useShallow(state=>({
    subscriptions:state.subscriptions,
    tasks:state.tasks,
    language:state.language,
  }))),c=useThemeColors(),router=useRouter();
  const safe=useSafeAreaInsets(),{width,fontScale}=useWindowDimensions();
  const [month,setMonth]=useState(()=>new Date(new Date().getFullYear(),new Date().getMonth(),1));
  const [selected,setSelected]=useState<string|null>(dayKey());
  const [kind,setKind]=useState<Kind>('all');
  const [completed,setCompleted]=useState(false),[query,setQuery]=useState('');
  const [past,setPast]=useState<Entry[]>([]);
  const [failed,setFailed]=useState(false),[busy,setBusy]=useState(false);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    let active=true;
    setPast([]);setFailed(false);setBusy(completed);
    if(completed) {
      void (async()=>{
        try{
          const rows=await historyRows(requireSupabaseClient(),owner,month);
          if(active)setPast(rows);
        }catch{if(active)setFailed(true);}
        finally{if(active)setBusy(false);}
      })();
    }
    return ()=>{active=false};
  },[owner,month,completed,attempt,subscriptions,tasks]);
  const events=useMemo(()=>calendarItems(month,subscriptions,tasks,completed?past:[])
    .filter(item=>matches(item,query,language,kind)),[month,subscriptions,tasks,completed,past,query,language,kind]);
  const today=dayKey(useToday());
  const byDay=useMemo(()=>{
    const days:Record<string,AgendaItem[]>={};
    for(const item of events)(days[dayKey(item.date)]??=[]).push(item);
    return days;
  },[events]);
  const visible=selected?byDay[selected]??[]:events;
  const summary=useMemo(()=>agendaSummary(visible),[visible]);
  const y=month.getFullYear(),m=month.getMonth(),days=new Date(y,m+1,0).getDate(),offset=(month.getDay()+6)%7;
  const title=month.toLocaleDateString(language,{month:'long',year:'numeric'});
  const labels={all:uiText('All','Tümü'),payment:uiText('Payments','Ödemeler'),task:uiText('Tasks','Görevler')};
  const colors={all:c.offWhite,payment:c.emerald,task:c.blue};
  const ink=action(c,'primary').ink;
  const move=(delta:number)=>{setMonth(new Date(y,m+delta,1));setSelected(null)};
  const line={flexDirection:'row',alignItems:'center',justifyContent:'space-between'} as const;
  const hint=uiText('Search name or category','İsim veya kategori ara');
  return <FlatList data={visible} keyExtractor={item=>item.kind+item.id+!!item.done} style={{flex:1,backgroundColor:c.base}} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{alignSelf:'center',width:'100%',maxWidth:680,paddingHorizontal:width<360?12:20,paddingTop:safe.top+4,paddingBottom:safe.bottom+40,gap:10}}
    ListHeaderComponent={<View style={{gap:10}}>
    <View style={line}>
      <TouchableOpacity accessibilityRole="button" style={{paddingVertical:12}} onPress={()=>router.back()}>
        <Text style={[type.button,{color:c.emerald}]}>‹ {uiText('Back','Geri')}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={{paddingVertical:12}} onPress={()=>{const d=new Date();setMonth(new Date(d.getFullYear(),d.getMonth(),1));setSelected(dayKey(d))}}>
        <Text style={[type.button,{color:c.emerald}]}>{translations[language].home.today}</Text>
      </TouchableOpacity>
    </View>
    <Text style={[type.title,{color:c.offWhite}]}>{uiText('Payment and task calendar','Ödeme ve görev takvimi')}</Text>
    <View style={[line,{gap:8,backgroundColor:c.inputBg,paddingHorizontal:12,borderRadius:14}]}>
      <Search {...icon} color={c.muted}/>
      <TextInput accessibilityLabel={hint} placeholder={hint} placeholderTextColor={c.muted} clearButtonMode="while-editing"
        style={[type.body,{flex:1,minHeight:46,color:c.offWhite}]} value={query} onChangeText={setQuery}/>
    </View>
    <View style={[line,{flexWrap:'wrap',gap:4}]}>
      {(['all','payment','task'] as const).map(k=><TouchableOpacity key={k} accessibilityRole="button"
        accessibilityState={{selected:kind===k}} onPress={()=>setKind(k)}
        style={[line,{gap:6,justifyContent:'center',minHeight:44,paddingHorizontal:10,flexGrow:1,borderRadius:14,backgroundColor:kind===k?c.inputBg:'transparent'}]}>
        {k!=='all'&&<View style={{width:8,height:8,borderRadius:k==='task'?2:4,backgroundColor:colors[k]}}/>}
        <Text style={[type.button,{color:kind===k?c.offWhite:c.muted}]}>{labels[k]}</Text>
      </TouchableOpacity>)}
    </View>
    <View style={[panel(c),{padding:8}]}>
      <View style={line}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Previous month','Önceki ay')} style={{padding:12}} onPress={()=>move(-1)}><ChevronLeft {...icon} color={c.offWhite}/></TouchableOpacity>
        <Text style={[type.heading,{color:c.offWhite,flexShrink:1}]}>{title}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Next month','Sonraki ay')} style={{padding:12}} onPress={()=>move(1)}><ChevronRight {...icon} color={c.offWhite}/></TouchableOpacity>
      </View>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>
        {Array.from({length:7},(_,i)=><Text key={'h'+i} style={[type.small,{width:'14.28%',textAlign:'center',color:c.muted,paddingVertical:8}]}>{new Date(2026,9,12+i).toLocaleDateString(language,{weekday:width/fontScale<380?'narrow':'short'})}</Text>)}
        {Array.from({length:offset+days},(_,i)=>{
          const day=i-offset+1;
          if(day<1)return <View key={i} style={{width:'14.28%'}}/>;
          const date=new Date(y,m,day),key=dayKey(date),chosen=selected===key;
          const markers=(['payment','task'] as const).filter(k=>byDay[key]?.some(e=>e.kind===k));
          return <TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:chosen}}
            accessibilityLabel={[date.toLocaleDateString(language),...markers.map(k=>labels[k])].join(', ')}
            onPress={()=>setSelected(chosen?null:key)}
            style={{width:'14.28%',minHeight:46,paddingVertical:5,justifyContent:'center',alignItems:'center',gap:4,borderRadius:13,
              borderWidth:1,borderColor:key===today?c.emerald:'transparent',backgroundColor:chosen?c.emerald:'transparent'}}>
            <Text style={[type.body,{color:chosen?ink:c.offWhite}]}>{day}</Text>
            <View style={{height:5,flexDirection:'row',gap:4}}>
              {markers.map(k=><View key={k} style={{height:5,width:5,borderRadius:k==='payment'?3:1,backgroundColor:chosen?ink:colors[k]}}/>)}
            </View>
          </TouchableOpacity>;
        })}
      </View>
    </View>
    <View style={[line,{flexWrap:'wrap'}]}>
      <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:completed}} onPress={()=>setCompleted(!completed)} style={{paddingVertical:12}}>
        <Text style={[type.small,{color:c.offWhite}]}>{completed?'☑':'☐'} {uiText('Show completed','Tamamlananları göster')}</Text>
      </TouchableOpacity>
      {selected&&<TouchableOpacity accessibilityRole="button" style={{paddingVertical:12}} onPress={()=>setSelected(null)}>
        <Text style={[type.small,{color:c.emerald}]}>{uiText('Show entire month','Ayın tamamını göster')}</Text>
      </TouchableOpacity>}
    </View>
    {busy&&<ActivityIndicator color={c.emerald}/>}
    {failed&&completed&&<TouchableOpacity accessibilityRole="button" onPress={()=>retry(n=>n+1)}>
      <Text style={{color:c.red}}>{uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.')}</Text>
    </TouchableOpacity>}
    <View style={{gap:6,marginBottom:4}}>
      <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite}]}>{selected?parseDateInput(selected).toLocaleDateString(language,{day:'numeric',month:'long',weekday:'long'}):title}</Text>
      {!!summary.totals.length&&<Text style={[type.small,{color:c.muted}]}>{uiText('Outstanding','Ödenecek')}</Text>}
      {summary.totals.map(([code,value])=><Text key={code} style={[type.title,type.numeric,{color:c.emerald}]}>{money(value,code,language)}{summary.totals.length>1?' '+code:''}</Text>)}
      {!!visible.length&&<Text style={[type.small,{color:c.muted}]}>{[labels.payment+' '+summary.payments,labels.task+' '+summary.tasks,summary.done?uiText('Completed','Tamamlandı')+' '+summary.done:''].filter(Boolean).join('  ·  ')}</Text>}
      {!!summary.forecasts&&<Text style={[type.small,{color:c.amber}]}>{uiText('Includes forecasts','Tahminler dahil')}</Text>}
    </View>
    {!visible.length&&!busy&&!failed&&<Text style={[type.body,{color:c.muted}]}>{uiText('No records match this filter.','Bu filtrede kayıt yok.')}</Text>}
    </View>}
    renderItem={({item})=><TimelineItem item={item}
      onPress={()=>item.done?router.push('/history'):item.kind==='payment'?router.push(`/subscription/${item.id}`):router.push({pathname:'/add-responsibility',params:{id:item.id}})}/>}
  />;
}
