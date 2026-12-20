import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Platform,ScrollView,StatusBar,Text,TouchableOpacity,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import {Check,ChevronDown,ChevronUp,Crown,RefreshCw,Settings,X} from 'lucide-react-native';
import type {PurchasesPackage} from 'react-native-purchases';
import {availablePlans,yearlySavings} from '../src/utils/plans';
import {action,icon,panel,type} from '../src/store/design';
import {uiText} from '../src/store/uiText';
import {FREE_LIMITS} from '../src/store/proFeatures';
import {useThemeColors} from '../src/store/theme';
import {useStore} from '../src/store/useStore';

const line={flexDirection:'row',alignItems:'center',gap:10} as const;
const expoGo=Constants.executionEnvironment==='storeClient';

function Benefits({active}:{active:boolean}){
  const c=useThemeColors();
  const [expanded,toggle]=useState(active);
  const Arrow=expanded?ChevronUp:ChevronDown;
  const features=[
    uiText('Unlimited subscriptions','Sınırsız abonelik takibi'),
    uiText('Unlimited responsibilities','Sınırsız sorumluluk takibi'),
    uiText('Unlimited AI Assistant','Sınırsız AI Asistanı'),
    uiText('Recurring tasks','Tekrarlayan görevler'),
    uiText('Advanced Filter & Calendar','Gelişmiş filtreler ve takvim'),
    uiText('Export Data (CSV/PDF)','Veri dışa aktarma (CSV/PDF)'),
  ];
  return <View style={[panel(c),{gap:10,paddingVertical:10}]}>
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>toggle(!expanded)} style={[line,{minHeight:44}]}>
      <Text style={[type.value,{color:c.offWhite,flex:1}]}>{active?uiText('Active Features','Aktif Özellikler'):uiText('Compare plans','Planları karşılaştır')}</Text>
      <Arrow {...icon} color={c.muted}/>
    </TouchableOpacity>
    {expanded&&<View style={{gap:12,paddingBottom:8}}>
      {!active&&<>
        <Text style={[type.button,{color:c.offWhite}]}>{uiText('Free','Ücretsiz')}</Text>
        <Text style={[type.body,{color:c.muted}]}>{uiText('Track up to {0} subscriptions and {1} responsibilities.','{0} abonelik ve {1} sorumluluk takip edebilirsin.',[FREE_LIMITS.maxSubscriptions,FREE_LIMITS.maxResponsibilities])}</Text>
        <Text style={[type.small,{color:c.muted}]}>{uiText('AI Insights (3/month)','AI Analiz (Ayda 3 Soru)')} · {uiText('Reminders','Hatırlatıcılar')} · {uiText('Activity history','İşlem geçmişi')}</Text>
        <View style={{height:1,backgroundColor:c.cardBorder}}/>
        <Text style={[type.button,{color:c.emerald}]}>Luxtra Pro</Text>
      </>}
      {features.map(label=><View key={label} style={line}>
        <Check size={18} color={c.emerald}/><Text style={[type.body,{color:c.offWhite,flex:1}]}>{label}</Text>
      </View>)}
    </View>}
  </View>;
}

export default function PaywallScreen(){
  const owner=useStore(s=>s.ownerId);
  return <Membership key={owner}/>;
}

function Membership(){
  const {user,ownerId,upgradeToPro,restorePurchases,cancelPro,refreshProStatus}=useStore();
  const safe=useSafeAreaInsets(),router=useRouter(),c=useThemeColors();
  const active=!!user?.isPro&&user.proStatus==='verified';
  const free=user?.proStatus==='verified'&&!user.isPro;
  const verified=user?.proStatus==='verified';
  const [packages,setPackages]=useState<PurchasesPackage[]>([]);
  const [choice,choose]=useState(0);
  const [attempt,retry]=useState(0);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  const [work,setWork]=useState('');
  const lock=useRef(false);
  useEffect(()=>{
    if(active||!verified||expoGo)return;
    let current=true;
    setLoading(true);setFailed(false);setPackages([]);choose(0);
    void (async()=>{
      try{
        const {PurchaseService}=await import('../src/services/purchaseService');
        const plans=availablePlans(await PurchaseService.getPackages());
        if(current)setPackages(plans);
      }catch{if(current)setFailed(true);}
      finally{if(current)setLoading(false);}
    })();
    return ()=>{current=false};
  },[attempt,active,verified,ownerId]);

  const selected=packages[choice];
  const discount=yearlySavings(packages);
  const busy=!!work;
  const run=async(kind:'buy'|'restore'|'manage'|'check')=>{
    if(lock.current||useStore.getState().ownerId!==ownerId)return;
    lock.current=true;setWork(kind);
    try{
      if(kind==='manage'){await cancelPro();return;}
      if(kind==='check'){await refreshProStatus();return;}
      if(expoGo||!ownerId)return;
      if(kind==='buy'&&(!selected||!verified||active||loading))return;
      const ok=kind==='buy'?await upgradeToPro(selected):await restorePurchases();
      const state=useStore.getState();
      if(state.ownerId!==ownerId)return;
      if(state.user?.proStatus!=='verified')return;
      if(!ok){
        if(kind==='restore')Alert.alert(uiText('Info','Bilgi'),uiText('No active subscription found.','Aktif bir abonelik bulunamadı.'));
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(uiText('Success','Başarılı'),kind==='buy'?uiText('Pro membership activated!','Pro üyeliğiniz aktif edildi!'):uiText('Purchases restored! Pro activated.','Satın alımlar geri yüklendi! Pro aktif.'));
    }catch{
      if(useStore.getState().ownerId!==ownerId)return;
      Alert.alert(uiText('Error','Hata'),kind==='manage'?uiText('Could not open subscription management.','Abonelik yönetimi açılamadı.'):
        kind==='restore'?uiText('Restore failed.','Geri yükleme başarısız oldu.'):
        kind==='check'?uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.'):
        uiText('An error occurred during purchase. Please try again.','Satın alma işlemi sırasında bir hata oluştu. Lütfen tekrar deneyin.'));
    }finally{lock.current=false;setWork('');}
  };
  const primary=action(c,'primary'),secondary=action(c,'secondary');
  const manage=active?primary:secondary;
  const retryButton=(onPress:()=>void)=><TouchableOpacity accessibilityRole="button" disabled={busy} onPress={onPress} style={secondary.surface}>
    {work==='check'?<ActivityIndicator color={c.emerald}/>:<RefreshCw size={17} color={c.emerald}/>}
    <Text style={[type.button,{color:c.emerald}]}>{uiText('Retry','Tekrar dene')}</Text>
  </TouchableOpacity>;

  return <View style={{flex:1,backgroundColor:c.base,paddingTop:safe.top+6}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <ScrollView contentContainerStyle={{alignSelf:'center',width:'100%',maxWidth:680,paddingHorizontal:20,gap:16,paddingBottom:safe.bottom+36}}>
      <View style={line}>
        <Crown size={26} color={c.emerald}/>
        <Text accessibilityRole="header" style={[type.title,{color:c.offWhite,flex:1}]}>Luxtra Pro</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Cancel','İptal')} onPress={()=>router.back()} style={{padding:12}}>
          <X {...icon} color={c.muted}/>
        </TouchableOpacity>
      </View>
      {active?<View style={[panel(c),{gap:8}]}>
        <View style={line}><Check {...icon} color={c.emerald}/><Text style={[type.heading,{color:c.emerald}]}>{uiText('Pro Member','Pro Üye')}</Text></View>
        <Text style={[type.body,{color:c.muted}]}>{uiText('All features unlocked. Enjoy unlimited access!','Tüm özellikler aktif. Sınırsız erişiminin tadını çıkar!')}</Text>
      </View>:<>
        <Text style={[type.body,{color:c.muted,lineHeight:22}]}>{uiText('Unlimited Tracking','Sınırsız Takip')} · {uiText('Unlimited AI Assistant','Sınırsız AI Asistanı')} · {uiText('Advanced Filter & Calendar','Gelişmiş filtreler ve takvim')}</Text>
        {!verified?<View style={[panel(c),{gap:12}]}>
          <Text style={[type.body,{color:c.muted}]}>{user?.proStatus==='pending'?uiText('Checking membership','Üyelik kontrol ediliyor'):uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.')}</Text>
          {retryButton(()=>run('check'))}
        </View>:expoGo?<View style={panel(c)}>
          <Text style={[type.body,{color:c.muted}]}>{uiText('Store purchases are unavailable in Expo Go.','Expo Go’da mağaza fiyatları ve satın alma işlemleri kullanılamıyor.')}</Text>
        </View>:loading?<View style={line}>
          <ActivityIndicator color={c.emerald}/><Text style={[type.body,{color:c.muted}]}>{uiText('Loading prices...','Fiyatlar yükleniyor...')}</Text>
        </View>:!selected?<View style={[panel(c),{gap:12}]}>
          <Text style={[type.body,{color:c.muted}]}>{failed?uiText('Prices are currently unavailable. Please check your internet connection.','Fiyatlar şu anda alınamıyor. Lütfen internet bağlantınızı kontrol edin.'):uiText('No plans available','Kullanılabilir plan yok')}</Text>
          {retryButton(()=>retry(n=>n+1))}
        </View>:<>
          <Text style={[type.button,{color:c.muted}]}>{uiText('CHOOSE YOUR PLAN','PLAN SEÇ')}</Text>
          {packages.map((pkg,index)=>{
            const monthly=pkg.packageType==='MONTHLY',chosen=index===choice;
            return <TouchableOpacity key={pkg.packageType} accessibilityRole="radio" accessibilityState={{checked:chosen,disabled:busy}}
              disabled={busy} onPress={()=>choose(index)}
              style={[panel(c),line,{borderColor:chosen?c.emerald:c.cardBorder,backgroundColor:chosen?c.emerald+'10':c.card}]}>
              <View style={{width:22,height:22,borderWidth:1,borderRadius:11,borderColor:chosen?c.emerald:c.muted,alignItems:'center',justifyContent:'center'}}>
                {chosen&&<View style={{width:12,height:12,borderRadius:6,backgroundColor:c.emerald}}/>}
              </View>
              <View style={[line,{flex:1,flexWrap:'wrap',justifyContent:'space-between'}]}>
                <View style={{gap:5,flexShrink:1}}>
                  <Text style={[type.value,{color:c.offWhite}]}>{monthly?uiText('Monthly','Aylık'):uiText('Yearly','Yıllık')}</Text>
                  <Text style={[type.small,{color:c.muted}]}>{monthly?uiText('Renews every month','Her ay yenilenir'):uiText('Renews every year','Her yıl yenilenir')}</Text>
                </View>
                <View style={{gap:4,flexShrink:1}}>
                  <Text style={[type.heading,type.numeric,{color:c.offWhite}]}>{pkg.product.priceString}</Text>
                  {!monthly&&!!discount&&<Text style={[type.small,{color:c.emerald}]}>{uiText('Save {0}%','%{0} tasarruf',[discount])}</Text>}
                </View>
              </View>
            </TouchableOpacity>;
          })}
          <Text style={[type.small,{color:c.muted,lineHeight:20}]}>{uiText('Selected plan: {0} / {1}. Subscription renews automatically. Manage it in {2} settings. Any trial or discount terms appear in the purchase confirmation.','Seçtiğin plan {0} / {1} tutarında otomatik yenilenir. Aboneliğini {2} ayarlarından yönetebilirsin. Varsa deneme ve indirim koşulları satın alma onayında gösterilir.',[selected.product.priceString,selected.packageType==='MONTHLY'?uiText('mo','ay'):uiText('yr','yıl'),Platform.OS==='ios'?'App Store':'Google Play'])}</Text>
          <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>run('buy')} style={primary.surface}>
            {work==='buy'&&<ActivityIndicator color={primary.ink}/>}
            <Text style={[type.button,{color:primary.ink,flexShrink:1}]}>{uiText('Continue with selected plan','Seçili planla devam et')}</Text>
          </TouchableOpacity>
        </>}
      </>}
      {!active&&!expoGo&&<TouchableOpacity accessibilityRole="button" onPress={()=>run('restore')} disabled={busy} style={secondary.surface}>
        {work==='restore'?<ActivityIndicator color={c.emerald}/>:<RefreshCw size={17} color={c.emerald}/>}
        <Text style={[type.button,{color:c.offWhite,flexShrink:1}]}>{uiText('Restore Purchases','Satın Alımları Geri Yükle')}</Text>
      </TouchableOpacity>}
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>run('manage')} style={manage.surface}>
        {work==='manage'?<ActivityIndicator color={manage.ink}/>:<Settings size={18} color={manage.ink}/>}
        <Text style={[type.button,{color:manage.ink,flexShrink:1}]}>{uiText('Manage Subscription','Aboneliği Yönet')}</Text>
      </TouchableOpacity>
      <Benefits key={String(active)} active={active}/>
      {free&&<TouchableOpacity accessibilityRole="button" onPress={()=>router.back()} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}>
        <Text style={[type.button,{color:c.muted}]}>{uiText('Continue for free','Ücretsiz devam et')}</Text>
      </TouchableOpacity>}
    </ScrollView>
  </View>;
}
