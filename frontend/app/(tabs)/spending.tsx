import {useToday} from '../../src/hooks/useToday';
import {useShallow} from 'zustand/react/shallow';
import {useRouter} from 'expo-router';
import {Plus} from 'lucide-react-native';
import {useMemo,useEffect,useRef,useState} from 'react';
import {Alert,FlatList,RefreshControl,StatusBar,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {SafeConfettiCannon} from '../../src/components/ConfettiUtils';
import CurrencyUnavailable from '../../src/components/CurrencyUnavailable';
import {SubscriptionFilters} from '../../src/components/spending/Filters';
import {SpendingInsight} from '../../src/components/spending/SpendingInsight';
import {SubscriptionItem} from '../../src/components/spending/SubscriptionItem';
import {SummaryCard} from '../../src/components/spending/SummaryCard';
import SwipeableRow from '../../src/components/SwipeableRow';
import {useValuedSubscriptions} from '../../src/hooks/useValuedSubscriptions';
import {action,icon,space,type} from '../../src/store/design';
import {FREE_LIMITS,isFeatureLocked,PRO_FEATURES} from '../../src/store/proFeatures';
import {useThemeColors} from '../../src/store/theme';
import {translations} from '../../src/store/translations';
import {uiText} from '../../src/store/uiText';
import {SUB_CATEGORIES,type Subscription,useStore} from '../../src/store/useStore';
import {filterSubscriptions,initialFilters,summarize} from '../../src/utils/spending';

export default function SpendingScreen(){
  const owner=useStore(s=>s.ownerId);
  return <Spending key={owner}/>;
}

function Spending(){
  const router=useRouter(),c=useThemeColors(),insets=useSafeAreaInsets();
  const {width,fontScale}=useWindowDimensions();
  const {subscriptions,language,currency,removeSubscription,markSubscriptionPaid,user,syncData}=useStore(useShallow(state=>({
    subscriptions:state.subscriptions,
    language:state.language,
    currency:state.currency,
    removeSubscription:state.removeSubscription,
    markSubscriptionPaid:state.markSubscriptionPaid,
    user:state.user,
    syncData:state.syncData,
  })));
  const t=translations[language].spending;
  const valued=useValuedSubscriptions(subscriptions,currency);
  const advanced=!isFeatureLocked(PRO_FEATURES.advancedFiltering,!!user?.isPro);
  const [filters,change]=useState(initialFilters);
  const [query,search]=useState('');
  const now=useToday();
  const [refreshing,setRefreshing]=useState(false);
  const confetti=useRef<import('react-native-confetti-cannon').default>(null);
  useEffect(()=>{change(old=>({...old,min:'',max:''}));},[currency]);
  const effective=useMemo(()=>advanced?filters:{...initialFilters,status:filters.status,date:filters.date},[advanced,filters]);
  const visible=useMemo(()=>filterSubscriptions(subscriptions,valued.ready?valued.subscriptions:null,effective,query,language,now,name=>Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,name)?uiText(name):name),[subscriptions,valued.ready,valued.subscriptions,effective,query,language,now]);
  const summary=useMemo(()=>valued.ready?summarize(valued.subscriptions,now):null,[valued.ready,valued.subscriptions,now]);
  const refresh=async()=>{
    setRefreshing(true);
    try {await syncData();} finally {setRefreshing(false);}
  };
  const remove=(item:Subscription)=>Alert.alert(uiText('Delete Subscription','Aboneliği Sil'),
    uiText('Are you sure you want to delete {0}?','{0} aboneliğini silmek istediğinden emin misin?',[item.name]),[
      {text:uiText('Cancel','İptal'),style:'cancel'},
      {text:uiText('Delete','Sil'),style:'destructive',onPress:()=>{if(user?.id&&useStore.getState().ownerId===user.id)void removeSubscription(item.id)}}
    ]);
  const pay=async(item:Subscription)=>{
    if(!await markSubscriptionPaid(item.id,item.nextBillingDate))return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    confetti.current?.start();
  };
  const add=()=>router.push('/add-subscription');
  const primary=action(c,'primary');
  const pad=Math.max(insets.left,insets.right,width<360?12:space.page,(width-680)/2);
  return <View style={{flex:1,backgroundColor:c.base,paddingTop:insets.top+12}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{flexDirection:'row',paddingHorizontal:pad,alignItems:'center',marginBottom:16,gap:12}}>
      <View style={{flex:1,gap:4}}>
        <Text style={[type.small,{color:c.muted}]}>{t.recurringSpending}</Text>
        <Text style={[type.title,{color:c.offWhite}]}>{t.yourSubscriptions}</Text>
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.addSubscription} onPress={add} style={primary.surface}>
        <Plus {...icon} color={primary.ink}/>
      </TouchableOpacity>
    </View>
    <FlatList data={visible} keyExtractor={item=>item.id} showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.emerald} colors={[c.emerald]}/>}
      contentContainerStyle={{paddingHorizontal:pad,paddingBottom:insets.bottom+110+Math.max(0,fontScale-1)*32}}
      ListHeaderComponent={<View style={{gap:space.md,marginBottom:12}}>
        {summary?<><SummaryCard key={currency} summary={summary}/><SpendingInsight summary={summary}/></>:
          <CurrencyUnavailable error={valued.error} retry={valued.retry}/>}
        {subscriptions.length>0 && <>
          <SubscriptionFilters value={effective} change={change} query={query} search={search} ready={valued.ready} advanced={advanced}/>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:6}}>
            <Text style={[type.heading,{color:c.offWhite}]}>{t.allSubscriptions} · {visible.length}</Text>
            <Text style={[type.small,{color:c.muted}]}>← {uiText('Swipe left to delete','Silmek için sola kaydır')}</Text>
          </View>
        </>}
      </View>}
      renderItem={({item})=><SwipeableRow label={item.name} onDelete={()=>remove(item)} deleteColor={c.red} backgroundColor={c.base}>
        <SubscriptionItem item={item} now={now} onPress={()=>router.push(`/subscription/${item.id}`)} onMarkPaid={()=>void pay(item)}/>
      </SwipeableRow>}
      ListEmptyComponent={<View style={{gap:12,paddingVertical:16}}>
        <Text style={[type.body,{color:c.muted}]}>{subscriptions.length?uiText('No matching subscriptions','Eşleşen abonelik yok'):t.noSubscriptions}</Text>
        {!subscriptions.length&&<TouchableOpacity accessibilityRole="button" style={primary.surface} onPress={add}>
          <Text style={[type.button,{color:primary.ink}]}>{t.addSubscription}</Text>
        </TouchableOpacity>}
      </View>}
      ListFooterComponent={!user?.isPro&&user?.proStatus==='verified'?<TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/modal')}
        style={{paddingVertical:14,flexDirection:'row',gap:8,justifyContent:'space-between',flexWrap:'wrap'}}>
        <Text style={[type.small,{color:c.muted}]}>{uiText('{0}/{1} subscriptions used','{0}/{1} abonelik kullanıldı',[subscriptions.length,FREE_LIMITS.maxSubscriptions])}</Text>
        <Text style={[type.button,{color:c.emerald}]}>{uiText('Go Unlimited →','Sınırsız yap →')}</Text>
      </TouchableOpacity>:undefined}/>
    <SafeConfettiCannon ref={confetti} count={50} origin={{x:-10,y:0}} autoStart={false} fadeOut colors={[c.emerald,c.amber,c.blue,c.purple]}/>
  </View>;
}
