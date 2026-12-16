import {useToday} from '../../src/hooks/useToday';
import {useShallow} from 'zustand/react/shallow';
import {useMemo,useEffect,useRef,useState} from 'react';
import {Alert,RefreshControl,SectionList,StatusBar,Text,TextInput,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {CalendarDays,History,Plus,Search} from 'lucide-react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import SwipeableRow from '../../src/components/SwipeableRow';
import {TimelineItem,type Feedback} from '../../src/components/timeline/TimelineItem';
import {useStore} from '../../src/store/useStore';
import {useThemeColors} from '../../src/store/theme';
import {FREE_LIMITS} from '../../src/store/proFeatures';
import {translations} from '../../src/store/translations';
import {uiText} from '../../src/store/uiText';
import {action,icon,space,type} from '../../src/store/design';
import {activeItems,groupTimeline,matches,type AgendaItem} from '../../src/utils/agenda';
import {money} from '../../src/utils/overview';
import {civilDate} from '../../src/utils/dates';

const keyOf=(item:AgendaItem)=>item.kind+':'+item.id;

export default function TimelineScreen(){
  const owner=useStore(s=>s.ownerId);
  return <Agenda key={owner}/>;
}

function Agenda(){
  const router=useRouter(),c=useThemeColors(),insets=useSafeAreaInsets();
  const {tasks,subscriptions,language,deleteTask,removeSubscription,toggleTask,markSubscriptionPaid,user,syncData,ownerId}=useStore(useShallow(state=>({
    tasks:state.tasks,
    subscriptions:state.subscriptions,
    language:state.language,
    deleteTask:state.deleteTask,
    removeSubscription:state.removeSubscription,
    toggleTask:state.toggleTask,
    markSubscriptionPaid:state.markSubscriptionPaid,
    user:state.user,
    syncData:state.syncData,
    ownerId:state.ownerId,
  })));
  const t=translations[language];
  const {width,fontScale}=useWindowDimensions();
  const [query,search]=useState('');
  const now=useToday();
  const [refreshing,setRefreshing]=useState(false);
  const [updates,setUpdates]=useState<Record<string,Feedback>>({});
  const timers=useRef(new Map<string,ReturnType<typeof setTimeout>>()).current;
  const pending=useRef(new Set<string>()).current;
  useEffect(()=>()=>{timers.forEach(handle=>clearTimeout(handle));pending.clear()},[timers,pending]);
  const active=useMemo(()=>activeItems(subscriptions,tasks),[subscriptions,tasks]);
  // Keep the old row in its date section until the server-confirmed receipt fades.
  const visible=useMemo(()=>active.filter(item=>!updates[keyOf(item)]).concat(Object.values(updates).map(u=>u.item))
    .filter(item=>matches(item,query,language)),[active,updates,query,language]);
  const sections=useMemo(()=>groupTimeline(visible,now),[visible,now]);
  const colors={overdue:c.red,today:c.amber,tomorrow:c.emerald,thisWeek:c.blue,thisMonth:c.purple,later:c.muted};
  const remove=(item:AgendaItem)=>Alert.alert(uiText('Delete','Sil'),
    uiText('Delete "{0}"?','"{0}" silinsin mi?',[item.title]),[
      {text:t.common.cancel,style:'cancel'},
      {text:uiText('Delete','Sil'),style:'destructive',onPress:()=>{
        if(ownerId!==useStore.getState().ownerId)return;
        if(item.kind==='payment')void removeSubscription(item.id);else void deleteTask(item.id);
      }},
    ]);
  const complete=async(item:AgendaItem)=>{
    const key=keyOf(item);
    if(pending.has(key)||ownerId!==useStore.getState().ownerId)return;
    pending.add(key);
    setUpdates(prev=>({...prev,[key]:{item,pending:true}}));
    const clear=()=>{
      pending.delete(key);timers.delete(key);
      setUpdates(prev=>{const result={...prev};delete result[key];return result});
    };
    const ok=await (item.kind==='task'?toggleTask(item.id,item.date):markSubscriptionPaid(item.id,item.date));
    const latest=useStore.getState();
    if(!pending.has(key))return;
    if(!ok||latest.ownerId!==ownerId){clear();return;}
    const next=item.kind==='payment'?latest.subscriptions.find(s=>s.id===item.id)?.nextBillingDate:
      latest.tasks.find(t=>t.id===item.id&&!t.isCompleted)?.dueDate;
    setUpdates(prev=>({...prev,[key]:{item,pending:false,next}}));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    timers.set(key,setTimeout(clear,3600));
  };
  const confirm=(item:AgendaItem)=>{
    if(item.kind==='task'){void complete(item);return;}
    Alert.alert(uiText('Mark {0} as paid?','{0} ödendi olarak işaretlensin mi?',[item.title]),
      money(item.amount!,item.currency!,language)+' · '+civilDate(item.date).toLocaleDateString(language),[
        {text:t.common.cancel,style:'cancel'},
        {text:uiText('Mark as Paid','Ödendi Olarak İşaretle'),onPress:()=>void complete(item)},
      ]);
  };
  const add=()=>router.push('/add-responsibility');
  const primary=action(c,'primary'),secondary=action(c,'secondary');
  const pad=Math.max(insets.left,insets.right,width<360?12:20,(width-680)/2);
  return <View style={{flex:1,backgroundColor:c.base,paddingTop:insets.top+12,paddingHorizontal:pad}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{flexDirection:'row',alignItems:'center',gap:12,marginBottom:16}}>
      <View style={{flex:1,gap:4}}>
        <Text style={[type.small,{color:c.muted}]}>{uiText('Open items: {0}','{0} açık kayıt',[active.length])}</Text>
        <Text style={[type.title,{color:c.offWhite}]}>{t.tabs.timeline}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.timeline.addResponsibility} style={primary.surface} onPress={add}><Plus {...icon} color={primary.ink}/></TouchableOpacity>
    </View>
    <SectionList sections={sections} keyExtractor={keyOf} stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
      contentContainerStyle={{paddingBottom:insets.bottom+105+Math.max(0,fontScale-1)*32}}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async()=>{
        setRefreshing(true);try{await syncData()}finally{setRefreshing(false)}
      }} tintColor={c.emerald} colors={[c.emerald]}/>}
      ListHeaderComponent={<View style={{gap:12}}>
        <View style={{flexDirection:'row',gap:8}}>
          <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/calendar')} style={[secondary.surface,{flex:1}]}>
            <CalendarDays {...icon} color={c.emerald}/><Text style={[type.button,{color:c.offWhite,flexShrink:1}]}>{uiText('Calendar','Takvim')}{user?.isPro?'':' · Pro'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/history')} style={[secondary.surface,{flex:1}]}>
            <History {...icon} color={c.emerald}/><Text style={[type.button,{color:c.offWhite,flexShrink:1}]}>{uiText('History','Geçmiş')}</Text>
          </TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',alignItems:'center',gap:8,backgroundColor:c.inputBg,paddingHorizontal:12,borderRadius:14}}>
          <Search {...icon} color={c.muted}/>
          <TextInput accessibilityLabel={t.timeline.searchPlaceholder} placeholder={t.timeline.searchPlaceholder} placeholderTextColor={c.muted}
            style={[type.body,{flex:1,color:c.offWhite,minHeight:46}]} value={query} onChangeText={search} clearButtonMode="while-editing"/>
        </View>
      </View>}
      renderSectionHeader={({section})=><View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:space.page,marginBottom:10}}>
        <View style={{width:4,height:18,borderRadius:3,backgroundColor:colors[section.key]}}/>
        <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite,flexShrink:1}]}>{section.key==='overdue'?t.home.overdue:t.timeline[section.key]}</Text>
        <Text style={[type.button,{color:c.muted}]}>{section.data.length}</Text>
        <View style={{flex:1,height:1,backgroundColor:c.cardBorder}}/>
      </View>}
      renderItem={({item})=>{
        const feedback=updates[keyOf(item)];
        const row=<TimelineItem item={item} feedback={feedback} onComplete={()=>confirm(item)}
          onPress={()=>item.kind==='payment'?router.push(`/subscription/${item.id}`):router.push({pathname:'/add-responsibility',params:{id:item.id}})}/>;
        return feedback?row:<SwipeableRow label={item.title} onDelete={()=>remove(item)} deleteColor={c.red} backgroundColor={c.base}>{row}</SwipeableRow>;
      }}
      ListEmptyComponent={<View style={{gap:12,paddingVertical:24}}>
        <Text style={[type.body,{color:c.muted}]}>{query.trim()?uiText('No records match this filter.','Bu filtrede kayıt yok.'):t.timeline.nothingOnSchedule}</Text>
        <TouchableOpacity accessibilityRole="button" style={primary.surface} onPress={add}><Text style={[type.button,{color:primary.ink}]}>{t.timeline.addResponsibility}</Text></TouchableOpacity>
      </View>}
      ListFooterComponent={<View style={{gap:8}}>
        {!!visible.length&&<Text style={[type.small,{color:c.muted,textAlign:'center'}]}>← {uiText('Swipe left to delete','Silmek için sola kaydır')}</Text>}
        {!user?.isPro&&user?.proStatus==='verified'&&<TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/modal')} style={{paddingVertical:12,gap:5}}>
          <Text style={[type.small,{color:c.muted}]}>{uiText('{0}/{1} responsibilities used','{0}/{1} sorumluluk kullanıldı',[tasks.filter(t=>!t.isCompleted).length,FREE_LIMITS.maxResponsibilities])}</Text>
          <Text style={[type.button,{color:c.emerald}]}>{uiText('Go Unlimited →','Sınırsız yap →')}</Text>
        </TouchableOpacity>}
      </View>}/>
  </View>;
}
