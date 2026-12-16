import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {action,panel,type} from '../src/store/design';
import {TimelineItem} from '../src/components/timeline/TimelineItem';
import {historyDays} from '../src/utils/agenda';
import {parseDateInput} from '../src/utils/dates';
import {historyPage, type Entry} from '../src/services/tracking';
import { uiText } from '../src/store/uiText';
import { useEffect, useState, useRef } from 'react';
import { View, Alert, SectionList,ActivityIndicator,RefreshControl, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { requireSupabaseClient } from '../src/services/supabase';
import { useThemeColors } from '../src/store/theme';
import { useStore } from '../src/store/useStore';
export default function History() {
 const ownerId = useStore(s => s.ownerId);
 return ownerId ? <AccountHistory key={ownerId} ownerId={ownerId}/> : null;
}
function AccountHistory({ownerId}: {ownerId:string}) {
 const c=useThemeColors(),router=useRouter(),language=useStore(s=>s.language);
 const {tasks,toggleTask,deleteTask}=useStore();
 const [rows,setRows]=useState<Entry[]>([]),[error,setError]=useState(false),[busy,setBusy]=useState(false),[more,setMore]=useState(true);
 const [expanded,expand]=useState(false);
 const [resetting,setResetting]=useState(false);
 const lock=useRef(false);
 const safe=useSafeAreaInsets();
 const finished=tasks.filter(t=>t.isCompleted);
 const load=async(reset=false)=>{
   if(lock.current)return;
   lock.current=true;
   setResetting(reset);setBusy(true);setError(false);
   try{
     const page=await historyPage(requireSupabaseClient(),ownerId,reset?undefined:rows[rows.length-1]);
     if(useStore.getState().ownerId===ownerId){
       setRows(reset?page:[...rows,...page]);setMore(page.length===50);
     }
   }catch{setError(true);}finally{setBusy(false);lock.current=false;}
 };
 useEffect(()=>{void load(true);},[ownerId]);
 const remove=(task:typeof tasks[number])=>Alert.alert(task.title,uiText('Delete','Sil'),[
   {text:uiText('Cancel','İptal'),style:'cancel'},
   {text:uiText('Delete','Sil'),style:'destructive',onPress:()=>{
     if(useStore.getState().ownerId===ownerId)void deleteTask(task.id);
   }},
 ]);
 return <SectionList style={{flex:1,backgroundColor:c.base}} sections={historyDays(rows)} keyExtractor={row=>row.id}
   stickySectionHeadersEnabled={false}
   contentContainerStyle={{alignSelf:'center',width:'100%',maxWidth:680,paddingHorizontal:20,paddingTop:safe.top+4,paddingBottom:safe.bottom+40}}
   refreshControl={<RefreshControl refreshing={busy&&resetting&&!!rows.length} onRefresh={()=>load(true)} tintColor={c.emerald}/>}
   ListHeaderComponent={<View style={{gap:12}}>
     <TouchableOpacity accessibilityRole="button" style={{paddingVertical:12,alignSelf:'flex-start'}} onPress={()=>router.back()}>
       <Text style={[type.button,{color:c.emerald}]}>‹ {uiText('Back','Geri')}</Text>
     </TouchableOpacity>
     <Text style={[type.title,{color:c.offWhite}]}>{uiText('Activity history','İşlem geçmişi')}</Text>
     {!!finished.length&&<View style={[panel(c),{paddingVertical:4}]}>
       <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>expand(!expanded)}
         style={{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
         <Text style={[type.button,{color:c.offWhite,flex:1}]}>{uiText('Completed tasks','Tamamlanan görevler')} · {finished.length}</Text>
         <Text style={[type.value,{color:c.emerald}]}>{expanded?'−':'+'}</Text>
       </TouchableOpacity>
       {expanded&&finished.map(task=><View key={task.id} style={{borderTopWidth:1,borderColor:c.cardBorder,paddingTop:12}}>
         <Text style={[type.value,{color:c.offWhite}]}>{task.title}</Text>
         <View style={{flexDirection:'row',flexWrap:'wrap',gap:20}}>
           <TouchableOpacity accessibilityRole="button" style={{paddingVertical:14}} onPress={()=>toggleTask(task.id,task.dueDate,true)}>
             <Text style={[type.button,{color:c.emerald}]}>{uiText('Reopen','Yeniden aç')}</Text>
           </TouchableOpacity>
           <TouchableOpacity accessibilityRole="button" style={{paddingVertical:14}} onPress={()=>remove(task)}>
             <Text style={[type.button,{color:c.red}]}>{uiText('Delete','Sil')}</Text>
           </TouchableOpacity>
         </View>
       </View>)}
     </View>}
   </View>}
   renderSectionHeader={({section})=><View style={{flexDirection:'row',gap:10,alignItems:'center',marginTop:22,marginBottom:12}}>
     <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite,flexShrink:1}]}>{parseDateInput(section.key).toLocaleDateString(language,{day:'numeric',month:'long',year:'numeric'})}</Text>
     <Text style={[type.small,{color:c.muted}]}>{section.data.length}</Text>
     <View style={{flex:1,height:1,backgroundColor:c.cardBorder}}/>
   </View>}
   renderItem={({item})=><View style={{marginBottom:8}}><TimelineItem
     item={{id:item.id,kind:item.kind,title:item.title,date:item.due_date,done:true,amount:item.amount??undefined,currency:item.currency??undefined}}
     historyTime={new Date(item.completed_at).toLocaleTimeString(language,{hour:'2-digit',minute:'2-digit'})}/></View>}
   ListFooterComponent={<View style={{paddingTop:20}}>
     {busy?<ActivityIndicator color={c.emerald}/>:error||more?
       <TouchableOpacity accessibilityRole="button" style={action(c,'secondary').surface} onPress={()=>load(error&&resetting)}>
         <Text style={[type.button,{color:error?c.red:c.emerald}]}>{error?uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.'):uiText('Load more','Daha fazla')}</Text>
       </TouchableOpacity>:!rows.length?<Text style={[type.body,{color:c.muted}]}>{uiText('No history yet.','Henüz geçmiş kaydı yok.')}</Text>:null}
   </View>}/>;
}
