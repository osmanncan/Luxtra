import {useToday,watchDate} from '../src/hooks/useToday';
import {type ComponentRef,useCallback,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Keyboard,KeyboardAvoidingView,Platform,ScrollView,StatusBar,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useFocusEffect,useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ArrowLeft,ChevronDown,ChevronUp,Shield,Send,Sparkles} from 'lucide-react-native';
import {useValuedSubscriptions} from '../src/hooks/useValuedSubscriptions';
import CurrencyUnavailable from '../src/components/CurrencyUnavailable';
import {getAIInsight,insightBasis,refreshAIQuota} from '../src/services/aiService';
import {useThemeColors} from '../src/store/theme';
import {translations} from '../src/store/translations';
import {SUB_CATEGORIES,useStore} from '../src/store/useStore';
import {uiText} from '../src/store/uiText';
import {money} from '../src/utils/overview';
import {action,icon,panel,type} from '../src/store/design';

type Basis=ReturnType<typeof insightBasis>;
type Answer={text:string;question:string;basis:Basis};
const line={flexDirection:'row',alignItems:'center',gap:10} as const;

function Summary({basis}:{basis:Basis}){
  const [open,toggle]=useState(false);
  const c=useThemeColors(),lang=useStore(s=>s.language);
  const {totalMonthly,sortedSubs,sortedCategories,active,recurring,asOf,currency}=basis;
  const format=(value:number)=>money(value,currency,lang);
  const [category,amount]=sortedCategories[0]??[];
  const Arrow=open?ChevronUp:ChevronDown;
  return <View style={[panel(c),{gap:10}]}>
    <Text style={[type.small,{color:c.muted}]}>{uiText('Based on your records on {0}','{0} tarihindeki kayıtlarına göre',[asOf.toLocaleDateString(lang,{day:'numeric',month:'long',year:'numeric'})])}</Text>
    <View style={[line,{flexWrap:'wrap'}]}>
      {[[uiText('Monthly average','Aylık ortalama'),totalMonthly],[uiText('Annual estimate','Yıllık tahmin'),totalMonthly*12]].map(([label,value])=>
        <View key={label} style={{flexGrow:1,flexBasis:126,gap:5}}>
          <Text style={[type.small,{color:c.muted}]}>{label}</Text>
          <Text style={[type.heading,type.numeric,{color:c.offWhite}]}>{format(Number(value))}</Text>
        </View>)}
    </View>
    {[basis.late,basis.week].map((period,i)=>i===0&&!period.payments&&!period.tasks?null:
      <View key={i} style={[line,{flexWrap:'wrap',paddingTop:10,borderTopWidth:1,borderTopColor:c.cardBorder}]}>
        <View style={{flexGrow:1,flexShrink:1,gap:3}}>
          <Text style={[type.button,{color:i?c.offWhite:c.amber}]}>{i?uiText('Next 7 days'):uiText('Past due')}</Text>
          <Text style={[type.small,{color:c.muted}]}>{uiText('{0} payments · {1} tasks',undefined,[period.payments,period.tasks])}</Text>
        </View>
        {!!period.payments&&<Text style={[type.button,type.numeric,{color:i?c.emerald:c.amber}]}>{format(period.amount)}</Text>}
      </View>)}
    <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>toggle(!open)}
      style={[line,{minHeight:44,borderTopWidth:1,borderTopColor:c.cardBorder,paddingTop:8}]}>
      <Text style={[type.button,{flex:1,color:c.emerald}]}>{uiText('Calculation details','Hesaplama ayrıntıları')}</Text>
      <Arrow {...icon} color={c.emerald}/>
    </TouchableOpacity>
    {open&&<>
      <Text style={[type.button,{color:c.muted}]}>{uiText('Monthly equivalents','Aylık karşılıklar')} · {sortedSubs.length}</Text>
      {sortedSubs.map(sub=><View key={sub.id} style={line}>
        <Text style={[type.body,{color:c.offWhite,flex:1}]}>{sub.name}{sub.billingCycle==='yearly'?' · '+uiText('Yearly','Yıllık')+' ÷ 12':''}</Text>
        <Text style={[type.button,type.numeric,{color:c.offWhite,maxWidth:'48%'}]}>{format(sub.amount)}</Text>
      </View>)}
      {!!category&&<Text style={[type.small,type.numeric,{color:c.muted}]}>{uiText('Highest category','En yüksek kategori')} · {Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,category)?uiText(category):category} · {format(amount)}</Text>}
      <Text style={[type.small,{color:c.muted}]}>{uiText('Active tasks','Açık görevler')} · {active}{'   '}{uiText('Recurring tasks','Tekrarlayan görevler')} · {recurring}</Text>
      <Text style={[type.small,{color:c.muted}]}>{uiText('Record names stay on this device during AI requests.','AI isteğinde kayıt adları gönderilmez.')}</Text>
    </>}
  </View>;
}

export default function Insights(){
  const owner=useStore(s=>s.ownerId);
  return <Assistant key={owner}/>;
}

function Assistant(){
  const router=useRouter(),safe=useSafeAreaInsets(),c=useThemeColors();
  const {subscriptions,tasks,language,currency,ownerId,aiPro,freeAiQuestionsUsed,freeAiQuestionResetMonth,canAskAiFree}=useStore();
  const valued=useValuedSubscriptions(subscriptions,currency);
  const t=translations[language].ai;
  const [answer,setAnswer]=useState<Answer|null>(null);
  const [question,write]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [checking,setChecking]=useState(true);
  const busy=useRef(false),checkingRef=useRef(false);
  const input=useRef<ComponentRef<typeof TextInput>>(null);
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  const quotaReady=freeAiQuestionResetMonth===new Date().toISOString().slice(0,7);
  const canAsk=quotaReady&&canAskAiFree();
  const reload=useCallback(async()=>{
    if(checkingRef.current||busy.current)return;
    checkingRef.current=true;setChecking(true);
    try{await refreshAIQuota();}
    catch{if(useStore.getState().ownerId===ownerId)useStore.setState({aiPro:null,freeAiQuestionResetMonth:''});}
    finally{checkingRef.current=false;setChecking(false);}
  },[ownerId]);
  useFocusEffect(useCallback(()=>{
    let first=true;
    return watchDate(now=>{
      const month=useStore.getState().freeAiQuestionResetMonth;
      if(first||month!==now.toISOString().slice(0,7))void reload();
      first=false;
    },'quota');
  },[reload]));
  const today=useToday();
  const context=useMemo(()=>({subscriptions:valued.subscriptions,tasks,language,currency,asOf:today}),
    [valued.subscriptions,tasks,language,currency,today]);
  const current=useMemo(()=>insightBasis(context),[context]);
  const hasData=!!(subscriptions.length||current.active);
  const suggestions=[
    ...(current.late.tasks||current.late.payments||current.active?[uiText('What should I tackle first?')]:[]),
    ...(current.week.tasks||current.week.payments?[uiText('How should I plan the next 7 days?')]:[]),
    ...(subscriptions.length?[uiText('Where can I cut monthly costs?')]:[]),
  ];
  const canSend=!loading&&(hasData||!!question.trim());
  const ask=async()=>{
    if(!canSend||busy.current||checkingRef.current||!valued.ready||!ownerId||useStore.getState().ownerId!==ownerId)return;
    if(!canAskAiFree()){void reload();return;}
    const prompt=question.trim();
    const request={...context,asOf:new Date()};
    const basis=insightBasis(request);
    Keyboard.dismiss();busy.current=true;setLoading(true);setError('');
    try{
      const text=await getAIInsight(request,prompt||undefined);
      if(ownerId!==useStore.getState().ownerId)return;
      setAnswer({text,question:prompt,basis});write('');
      useStore.getState().unlockAchievement('ai_curious');
      scroll.current?.scrollTo({y:0,animated:false});
    }catch(e){
      setError(e instanceof Error&&e.message==='LIMIT_REACHED'?uiText('Your monthly free quota is exhausted.','Bu ayki ücretsiz soru hakkın doldu.'):t.error);
    }finally{
      busy.current=false;setLoading(false);
      const state=useStore.getState();
      if(state.ownerId===ownerId&&state.freeAiQuestionResetMonth!==new Date().toISOString().slice(0,7))void reload();
    }
  };
  const primary=action(c,'primary');
  const Glyph=question.trim()?Send:Sparkles;
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:c.base,paddingTop:safe.top+6}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{width:'100%',maxWidth:680,alignSelf:'center',flex:1,paddingHorizontal:20}}>
      <View style={[line,{marginBottom:16}]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Back','Geri')} onPress={()=>router.back()} style={{width:44,height:44,justifyContent:'center'}}>
          <ArrowLeft {...icon} color={c.offWhite}/>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={[type.title,{flex:1,color:c.offWhite}]}>{t.title}</Text>
      </View>
      {!valued.ready?<CurrencyUnavailable error={valued.error} retry={valued.retry}/>:<ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:16,paddingBottom:safe.bottom+36}}>
        {answer&&<View style={[panel(c),{gap:12,borderColor:c.emerald+'66'}]}>
          <View style={line}><Sparkles {...icon} color={c.emerald}/><Text style={[type.heading,{color:c.emerald}]}>{t.insight}</Text></View>
          {!!answer.question&&<Text style={[type.button,{color:c.muted}]}>{answer.question}</Text>}
          <Text selectable accessibilityLiveRegion="polite" style={[type.body,{color:c.offWhite,lineHeight:24}]}>{answer.text}</Text>
        </View>}
        {(hasData||answer)?<Summary basis={answer?.basis??current}/>:<Text style={[type.body,{color:c.muted}]}>{uiText('Ask a question or add a record for a personalized suggestion.')}</Text>}
        {checking?<View style={line}><ActivityIndicator color={c.emerald}/><Text style={[type.body,{color:c.muted}]}>{uiText('Checking quota…','Soru hakkı kontrol ediliyor…')}</Text></View>:
          !quotaReady?<TouchableOpacity accessibilityRole="button" onPress={reload} style={action(c,'secondary').surface}>
            <Text style={[type.button,{color:c.emerald}]}>{uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.')}</Text>
          </TouchableOpacity>:<>
            <Text style={[type.button,{color:canAsk?c.emerald:c.amber}]}>{aiPro?uiText('Unlimited AI Assistant','Sınırsız AI Asistanı'):uiText('{0}/3 free AI questions remaining','Kalan ücretsiz soru hakkın · {0}/3',[Math.max(0,3-freeAiQuestionsUsed)])}</Text>
            {canAsk&&<>
              {!!suggestions.length&&!question.trim()&&!loading&&<View style={{gap:8}}>
                {suggestions.map(prompt=><TouchableOpacity key={prompt} accessibilityRole="button" disabled={loading}
                  onPress={()=>{write(prompt);input.current?.focus()}} style={[line,{minHeight:44,borderRadius:14,paddingHorizontal:14,paddingVertical:10,backgroundColor:c.emerald+'10'}]}>
                  <Sparkles size={16} color={c.emerald}/>
                  <Text style={[type.body,{color:c.offWhite,flex:1}]}>{prompt}</Text>
                </TouchableOpacity>)}
              </View>}
              <TextInput ref={input} accessibilityLabel={t.askAnything} style={[type.body,{minHeight:100,padding:16,textAlignVertical:'top',color:c.offWhite,backgroundColor:c.inputBg,borderRadius:16}]}
                multiline maxLength={10000} value={question} onChangeText={write} editable={!loading} placeholder={t.placeholder} placeholderTextColor={c.dim}/>
              <View style={[line,{alignItems:'flex-start'}]}>
                <Shield size={18} color={c.muted}/>
                <Text style={[type.small,{color:c.muted,flex:1,lineHeight:20}]}>{uiText('Your question, language, date, currency, totals and counts go to Gemini or xAI. Leave out personal details.')}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" disabled={!canSend} accessibilityState={{disabled:!canSend,busy:loading}} onPress={ask} style={[primary.surface,!canSend&&!loading&&{opacity:0.55}]}>
                {loading?<ActivityIndicator color={primary.ink}/>:<Glyph {...icon} color={primary.ink}/>}
                <Text style={[type.button,{color:primary.ink,flexShrink:1}]}>{loading?t.analyzing:question.trim()?uiText('Send','Gönder'):answer?t.newInsight:t.getInsight}</Text>
              </TouchableOpacity>
            </>}
            {!aiPro&&<TouchableOpacity accessibilityRole="button" onPress={()=>router.push('/modal')} style={{minHeight:44,justifyContent:'center',alignItems:'center'}}>
              <Text style={[type.button,{color:c.emerald}]}>{uiText('Unlimited AI with Pro','Pro ile Sınırsız AI')} →</Text>
            </TouchableOpacity>}
          </>}
        {!!error&&<Text accessibilityRole="alert" style={[type.body,{color:c.red}]}>{error}</Text>}
      </ScrollView>}
    </View>
  </KeyboardAvoidingView>;
}
