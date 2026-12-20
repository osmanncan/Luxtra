import {ownAvatar,PHOTO_URL_SECONDS} from '../../src/services/avatar';
import {useToday} from '../../src/hooks/useToday';
import {useShallow} from 'zustand/react/shallow';
import {useRouter} from 'expo-router';
import * as StoreReview from 'expo-store-review';
import {ArrowRight,CalendarDays,ChevronRight,CircleAlert,Crown,Flame,ListPlus,Plus,Sparkles,Trophy} from 'lucide-react-native';
import {useMemo,useEffect,useRef,useState} from 'react';
import {Animated,AppState,Image,RefreshControl,ScrollView,StatusBar,StyleSheet,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AdBanner} from '../../src/components/AdBanner';
import CurrencyUnavailable from '../../src/components/CurrencyUnavailable';
import {SpendingCard} from '../../src/components/home/SpendingCard';
import {UpcomingItem} from '../../src/components/home/UpcomingItem';
import {WeekCard} from '../../src/components/home/WeekCard';
import {useReduceMotion} from '../../src/hooks/useReduceMotion';
import {useValuedSubscriptions} from '../../src/hooks/useValuedSubscriptions';
import {getSupabaseClient} from '../../src/services/supabase';
import {action,icon,space,type} from '../../src/store/design';
import {FREE_LIMITS} from '../../src/store/proFeatures';
import {useThemeColors} from '../../src/store/theme';
import {translations} from '../../src/store/translations';
import {uiText} from '../../src/store/uiText';
import {type Subscription,type Task,useStore} from '../../src/store/useStore';
import {dayKey,monthlyPaymentScore} from '../../src/utils/dates';
import {overview,money} from '../../src/utils/overview';



function useProfilePhoto(owner?:string,path?:string){
  const [photo,setPhoto]=useState<{path:string;url:string}>();
  useEffect(()=>{
    const client=getSupabaseClient();
    if(!owner || !client || !ownAvatar(owner,path)) return;
    let active=true;
    const load=async()=>{
      try {
        const {data}=await client.storage.from('avatars').createSignedUrl(path,PHOTO_URL_SECONDS);
        if(active) setPhoto(data?.signedUrl?{path,url:data.signedUrl}:undefined);
      } catch { if(active) setPhoto(undefined); }
    };
    let timer:ReturnType<typeof setTimeout>|undefined;
    let refreshAt=0;
    const schedule=()=>{
      clearTimeout(timer);
      if(AppState.currentState!=='active')return;
      const now=Date.now();
      if(now>=refreshAt){
        refreshAt=now+(PHOTO_URL_SECONDS-60)*1000;
        void load();
      }
      timer=setTimeout(schedule,refreshAt-now);
    };
    const listener=AppState.addEventListener('change',schedule);
    schedule();
    return ()=>{active=false;clearTimeout(timer);listener.remove()};
  },[owner,path]);
  return owner && ownAvatar(owner,path) && photo?.path===path ? photo.url : null;
}

export default function OverviewScreen() {
  const router=useRouter();
  const {subscriptions:rawSubscriptions,tasks,user,language,currency,monthlyBudget,streakCount,unlockAchievement,achievements,syncData}=useStore(useShallow(state=>({
    subscriptions:state.subscriptions,
    tasks:state.tasks,
    user:state.user,
    language:state.language,
    currency:state.currency,
    monthlyBudget:state.monthlyBudget,
    streakCount:state.streakCount,
    unlockAchievement:state.unlockAchievement,
    achievements:state.achievements,
    syncData:state.syncData,
  })));
  const valued=useValuedSubscriptions(rawSubscriptions,currency);
  const subscriptions=valued.subscriptions;
  const isPro=user?.isPro??false;
  const now=useToday(true);
  const data=useMemo(()=>overview(subscriptions,tasks,now),[subscriptions,tasks,now]);
  const totalMonthly=data.average;
  const empty=!rawSubscriptions.length && !tasks.length;
  const c=useThemeColors();
  const t=translations[language];
  const insets=useSafeAreaInsets();
  const {width,fontScale}=useWindowDimensions();
  const photo=useProfilePhoto(user?.id,user?.avatar);
  const reduced=useReduceMotion();
  const fade=useRef(new Animated.Value(reduced?1:0)).current;
  useEffect(()=>{
    if(reduced){fade.setValue(1);return;}
    const entry=Animated.timing(fade,{toValue:1,duration:200,useNativeDriver:true});
    entry.start();
    return ()=>entry.stop();
  },[fade,reduced]);
  const [refreshing,setRefreshing]=useState(false);
  const onRefresh=async()=>{
    setRefreshing(true);
    try{await syncData();} finally{setRefreshing(false);}
  };
  useEffect(()=>{
    if (streakCount >= 3 && !achievements.includes('streak_3')) unlockAchievement('streak_3');
    if (streakCount >= 7 && !achievements.includes('streak_7')) {
      unlockAchievement('streak_7');

      setTimeout(async () => {
        try {
          if (await StoreReview.hasAction()) {
            await StoreReview.requestReview();
          }
        } catch (e) { console.warn('Home action failed'); }
      }, 2000);
    }
    if (streakCount >= 30 && !achievements.includes('streak_30')) unlockAchievement('streak_30');
    if (streakCount >= 90 && !achievements.includes('streak_90')) unlockAchievement('streak_90');
    if (streakCount >= 365 && !achievements.includes('streak_365')) unlockAchievement('streak_365');
    if (isPro && !achievements.includes('pro_user')) unlockAchievement('pro_user');
    if (subscriptions.length > 0 && !achievements.includes('first_sub')) unlockAchievement('first_sub');
    if (tasks.length > 0 && !achievements.includes('first_task')) unlockAchievement('first_task');
    if (subscriptions.length >= 5 && !achievements.includes('subs_5')) unlockAchievement('subs_5');
    if (monthlyBudget > 0 && !achievements.includes('budgeter')) unlockAchievement('budgeter');
  }, [streakCount, isPro, subscriptions.length, tasks, achievements, monthlyBudget]);

  const month = dayKey(now).slice(0, 7);
  const [payments, setPayments] = useState<{source: Subscription[], month: string, paid: number} | null>(null);
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !user?.id) return;
    let active = true;
    const start = new Date(month + '-01T00:00:00');
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    client.from('tracking_history').select('id', {count:'exact', head:true}).eq('user_id', user.id).eq('kind', 'payment')
      .gte('due_date', start.toISOString()).lt('due_date', end.toISOString())
      .then(({count,error}) => {
        if (active && !error && count !== null) setPayments({source: rawSubscriptions, month, paid: count});
      });
    return () => { active = false; };
  }, [user?.id, month, rawSubscriptions]);
  const scoreReady = payments?.source === rawSubscriptions && payments.month === month && (valued.ready || !monthlyBudget);
  const paymentScore = monthlyPaymentScore(rawSubscriptions.map(s => s.nextBillingDate), payments?.paid ?? 0, month);
  const completedTasks = tasks.filter((t: Task) => t.isCompleted).length;
  const taskScore = tasks.length > 0 ? (completedTasks / tasks.length) * 40 : 0;
  const budgetScore = valued.ready && monthlyBudget > 0 ? (totalMonthly <= monthlyBudget ? 10 : Math.max(0, 10 - ((totalMonthly - monthlyBudget) / monthlyBudget) * 10)) : 0;
  const streakScore = Math.min(10, streakCount * 2);
  const lifeScore = Math.round(paymentScore + taskScore + budgetScore + streakScore);


  const greeting=now.getHours()<12?t.greeting.morning:now.getHours()<18?t.greeting.afternoon:t.greeting.evening;
  const name=user?.name.trim().split(/\s+/)[0] || 'Luxtra';
  const rtl=language==='ar';
  const direction={transform:[{scaleX:rtl?-1:1}]};
  const primary=action(c,'primary'),secondary=action(c,'secondary'),warning=action(c,'danger');
  const actions=[
    {route:'/add-subscription',Icon:Plus,label:uiText('Sub','Abonelik'),full:t.spending.addSubscription,style:primary},
    {route:'/add-responsibility',Icon:ListPlus,label:uiText('Task','Görev'),full:t.timeline.addResponsibility,style:secondary},
    {route:'/ai-insights',Icon:Sparkles,label:uiText('AI analysis','AI analizi'),full:t.ai.title,style:secondary},
  ] as const;
  const vertical=empty || width/fontScale<330;
  const goTimeline=()=>router.push('/timeline');
  const goCalendar=()=>router.push('/calendar');

  return <View style={{flex:1,backgroundColor:c.base}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <ScrollView showsVerticalScrollIndicator={false}
      contentContainerStyle={{paddingTop:insets.top+space.lg,paddingBottom:insets.bottom+112+Math.max(0,fontScale-1)*32,
        paddingHorizontal:Math.max(insets.left,insets.right,width<360?space.md:space.page)}}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.emerald} colors={[c.emerald]} progressBackgroundColor={c.card}/>}>
      <Animated.View style={[s.page,{opacity:fade}]}>
        <View style={s.row}>
          <View style={{flex:1,gap:space.xs}}>
            <Text style={[type.small,{color:c.muted}]}>{now.toLocaleDateString(language,{weekday:'long',day:'numeric',month:'long'})}</Text>
            <Text style={[type.title,{color:c.offWhite}]}>{greeting}, {name}</Text>
          </View>
          {isPro && <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText("Payment and task calendar", "Ödeme ve görev takvimi")}
            style={s.touch} onPress={goCalendar}>
            <CalendarDays color={c.offWhite} {...icon} size={22}/>
          </TouchableOpacity>}
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.settings.editProfile}
            style={[s.touch,s.avatar,{backgroundColor:c.emerald+'1F',borderColor:c.emerald+'55'}]} onPress={()=>router.push('/edit-profile')}>
            {photo?<Image source={{uri:photo}} style={StyleSheet.absoluteFill}/>:
              <Text style={[type.heading,{color:c.emerald}]}>{Array.from(name)[0]?.toLocaleUpperCase(language)}</Text>}
          </TouchableOpacity>
        </View>

        {valued.ready ? <WeekCard data={data} empty={empty} onPress={goTimeline}/> :
          <CurrencyUnavailable error={valued.error} retry={valued.retry}/>}
        {!!data.overdue.length && <TouchableOpacity accessibilityRole="button" onPress={goTimeline} style={warning.surface}>
          <CircleAlert {...icon} color={warning.ink}/>
          <Text style={[type.button,{color:warning.ink,flex:1}]}>{uiText('Overdue items: {0}','{0} gecikmiş kayıt',[data.overdue.length])} · {data.overdue[0].title}</Text>
          <ChevronRight {...icon} color={warning.ink} style={direction}/>
        </TouchableOpacity>}
        <View style={{flexDirection:vertical?'column':'row',gap:space.sm}}>
          {actions.map(({route,Icon,label,full,style})=>
            <TouchableOpacity key={route} accessibilityRole="button" accessibilityLabel={full}
              activeOpacity={0.78} onPress={()=>router.push(route)}
              style={[style.surface,!vertical && {flex:1,paddingHorizontal:space.xs,gap:space.xs}]}>
              <Icon {...icon} color={style.ink}/>
              <Text style={[type.button,{color:style.ink,flexShrink:1,textAlign:'center'}]}>{vertical?full:label}</Text>
            </TouchableOpacity>)}
        </View>

        {!empty && <>
          {valued.ready && <SpendingCard average={totalMonthly} onPress={()=>router.push('/spending')} onBudget={()=>router.push('/settings')}/>}
          <View>
            <View style={[s.row,{justifyContent:'space-between',flexWrap:'wrap'}]}>
              <Text style={[type.heading,{color:c.offWhite}]}>{t.home.comingUp}</Text>
              <TouchableOpacity accessibilityRole="button" style={[s.row,s.link]} onPress={goTimeline}>
                <Text style={[type.button,{color:c.emerald}]}>{t.home.seeAll}</Text>
                <ArrowRight size={16} color={c.emerald} style={direction}/>
              </TouchableOpacity>
            </View>
            {data.upcoming.map((item,i)=><View key={item.kind+item.id} style={{borderTopWidth:i?StyleSheet.hairlineWidth:0,borderColor:c.cardBorder}}>
              <UpcomingItem item={item} onPress={()=>item.kind==='payment'?router.push(`/subscription/${item.id}`):
                router.push({pathname:'/add-responsibility',params:{id:item.id}})}/>
            </View>)}
            {!data.upcoming.length && <Text style={[type.body,{color:c.muted,paddingVertical:space.lg}]}>{uiText('No upcoming items in the next 30 days','Önümüzdeki 30 gün için kayıt yok')}</Text>}
          </View>

          {valued.ready && data.largest && <TouchableOpacity accessibilityRole="button" style={[s.row,s.link]} onPress={()=>router.push('/ai-insights')}>
            <Sparkles {...icon} color={c.emerald}/>
            <View style={{flex:1,gap:4}}>
              <Text style={[type.small,{color:c.muted}]}>{uiText('Biggest Expense','En Büyük Harcama')} · {uiText('Monthly average','Aylık ortalama')}</Text>
              <Text style={[type.body,{color:c.offWhite}]}>{data.largest.name} · {money(data.largest.value,currency,language)}</Text>
            </View>
            <ChevronRight {...icon} color={c.muted} style={direction}/>
          </TouchableOpacity>}
          <TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/achievements')}
            style={[s.row,s.link,{flexWrap:'wrap',borderTopWidth:1,borderColor:c.cardBorder,paddingTop:space.md}]}>
            <View style={s.row}><Trophy size={17} color={c.emerald}/>
              <Text style={[type.small,{color:c.muted}]}>{uiText('Luxtra Score','Luxtra Skoru')} · {scoreReady?lifeScore:'—'}</Text></View>
            <View style={s.row}><Flame size={17} color={c.amber}/>
              <Text style={[type.small,{color:c.muted}]}>{streakCount} {uiText('Day Streak','Günlük Seri')}</Text></View>
          </TouchableOpacity>
        </>}
        {!empty && !isPro && user?.proStatus==='verified' &&
          <TouchableOpacity accessibilityRole="button" style={[s.row,s.link]} onPress={()=>router.push('/modal')}>
            <Crown {...icon} color={c.emerald}/>
            <View style={{flex:1,gap:4}}>
              <Text style={[type.button,{color:c.offWhite}]}>{uiText('Upgrade to Pro',"Pro'ya Yükselt")}</Text>
              <Text style={[type.small,{color:c.muted}]}>{uiText('Remove {0} sub · {1} task limits','{0} abonelik · {1} sorumluluk limiti kaldır',[FREE_LIMITS.maxSubscriptions,FREE_LIMITS.maxResponsibilities])}</Text>
            </View>
            <ChevronRight {...icon} color={c.muted} style={direction}/>
          </TouchableOpacity>}
        {!empty && <AdBanner key={user?.id}/>}
      </Animated.View>
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({
  page:{alignSelf:'center',width:'100%',maxWidth:680,gap:space.lg},
  row:{flexDirection:'row',alignItems:'center',gap:space.sm},
  touch:{height:44,width:44,alignItems:'center',justifyContent:'center'},
  avatar:{borderRadius:22,borderWidth:1,overflow:'hidden'},
  link:{minHeight:44,justifyContent:'space-between'},
});
