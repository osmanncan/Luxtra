import {useRouter} from 'expo-router';
import {ArrowLeft,ArrowRight,CalendarDays,Check,Cloud,CreditCard,Music,Sparkles,Wifi} from 'lucide-react-native';
import {useEffect,useRef,useState,type ComponentRef} from 'react';
import {ScrollView,StatusBar,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AccountHeader} from '../src/components/shared/AccountForm';
import {useReduceMotion} from '../src/hooks/useReduceMotion';
import {action,type} from '../src/store/design';
import {useThemeColors} from '../src/store/theme';
import {useStore} from '../src/store/useStore';

const translationsMap = {
    en: {
        skip: 'Skip',
        next: 'Next',
        start: 'Get Started for Free',
        slides: [
            { id: 1, title: 'Track Everything', sub: 'Netflix, Spotify, Insurance... all your subscriptions in one place.', icon: 'wallet' },
            { id: 2, title: 'Never Miss a Task', sub: 'Visual timelines and smart reminders for your responsibilities.', icon: 'calendar' },
            { id: 3, title: 'AI Assistant', sub: 'Your personal AI analyzes your spending and helps you save money.', icon: 'sparkles' }
        ],
        footer: 'Your data stays secure.'
    },
    tr: {
        skip: 'Atla',
        next: 'İleri',
        start: 'Ücretsiz Başla',
        slides: [
            { id: 1, title: 'Aboneliklerin tek yerde', sub: 'Aylık ve yıllık ödemelerini bir arada gör, sıradaki vadeye hazırlan.', icon: 'wallet' },
            { id: 2, title: 'Gününü planla', sub: 'Görevlerini ve ödemelerini zaman çizelgesinde takip et. Hatırlatma zamanını kendin seç.', icon: 'calendar' },
            { id: 3, title: 'Harcamalarını incele', sub: 'AI asistanına harcamalarını sor. Önerinin dayandığı aylık tutarları incele.', icon: 'sparkles' }
        ],
        footer: 'Verilerin güvende kalır.'
    },
    es: {
        skip: 'Omitir',
        next: 'Siguiente',
        start: 'Empezar gratis',
        slides: [
            { id: 1, title: 'Rastrea Todo', sub: 'Netflix, Spotify, Seguros... todas tus suscripciones en un solo lugar.', icon: 'wallet' },
            { id: 2, title: 'Nunca Olvides Tareas', sub: 'Líneas de tiempo y recordatorios inteligentes para ti.', icon: 'calendar' },
            { id: 3, title: 'Asistente de IA', sub: 'Tu IA personal analiza tus gastos y te ayuda a ahorrar.', icon: 'sparkles' }
        ],
        footer: 'Tus datos se mantienen seguros.'
    },
    de: {
        skip: 'Überspringen',
        next: 'Weiter',
        start: 'Kostenlos starten',
        slides: [
            { id: 1, title: 'Alles Verfolgen', sub: 'Netflix, Spotify, Versicherungen... alle Ihre Abonnements an einem Ort.', icon: 'wallet' },
            { id: 2, title: 'Nie Wieder Aufgaben Verpassen', sub: 'Visuelle Zeitleisten und intelligente Erinnerungen für Sie.', icon: 'calendar' },
            { id: 3, title: 'KI-Assistent', sub: 'Ihre persönliche KI analysiert Ihre Ausgaben und hilft Ihnen beim Sparen.', icon: 'sparkles' }
        ],
        footer: 'Ihre Daten bleiben sicher.'
    },
    fr: {
        skip: 'Passer',
        next: 'Suivant',
        start: 'Commencer gratuitement',
        slides: [
            { id: 1, title: 'Tout Suivre', sub: 'Netflix, Spotify, Assurances... tous vos abonnements au même endroit.', icon: 'wallet' },
            { id: 2, title: 'Ne Manquez Jamais Rien', sub: 'Chronologies visuelles et rappels intelligents pour vos tâches.', icon: 'calendar' },
            { id: 3, title: 'Assistant IA', sub: 'Votre IA personnelle analyse vos dépenses et aide à économiser.', icon: 'sparkles' }
        ],
        footer: 'Vos données restent sécurisées.'
    },
    it: {
        skip: 'Salta',
        next: 'Avanti',
        start: 'Inizia gratuitamente',
        slides: [
            { id: 1, title: 'Monitora Tutto', sub: 'Netflix, Spotify, Assicurazioni... tutti i tuoi abbonamenti in un solo posto.', icon: 'wallet' },
            { id: 2, title: 'Non Dimenticare Mai Nulla', sub: 'Scadenziari visivi e promemoria intelligenti per te.', icon: 'calendar' },
            { id: 3, title: 'Assistente IA', sub: 'La tua IA personale analizza le tue spese e ti aiuta a risparmiare.', icon: 'sparkles' }
        ],
        footer: 'I tuoi dati restano al sicuro.'
    },
    pt: {
        skip: 'Pular',
        next: 'Próximo',
        start: 'Começar grátis',
        slides: [
            { id: 1, title: 'Acompanhe Tudo', sub: 'Netflix, Spotify, Seguros... todas as suas assinaturas em um só lugar.', icon: 'wallet' },
            { id: 2, title: 'Nunca Perca Tarefas', sub: 'Cronogramas visuais e lembretes inteligentes para suas responsabilidades.', icon: 'calendar' },
            { id: 3, title: 'Assistente de IA', sub: 'Sua IA pessoal analisa seus gastos e ajuda você a economizar.', icon: 'sparkles' }
        ],
        footer: 'Seus dados permanecem seguros.'
    },
    ar: {
        skip: 'تخطى',
        next: 'التالي',
        start: 'ابدأ مجاناً',
        slides: [
            { id: 1, title: 'تتبع كل شيء', sub: 'نتفليكس، سبوتيفاي، التأمين... جميع اشتراكاتك في مكان واحد.', icon: 'wallet' },
            { id: 2, title: 'لا تفوت المهام', sub: 'جداول زمنية مرئية وتذكيرات ذكية لمسؤولياتك.', icon: 'calendar' },
            { id: 3, title: 'مساعد الذكاء الاصطناعي', sub: 'الذكاء الاصطناعي الشخصي يحلل نفقاتك ويساعدك على التوفير.', icon: 'sparkles' }
        ],
        footer: 'بياناتك تبقى آمنة.'
    }
} as const;


function Illustration({index}:{index:number}){
  const c=useThemeColors(),{height}=useWindowDimensions();
  const accent=[c.emerald,c.blue,c.purple][index];
  const Glyph=[CreditCard,CalendarDays,Sparkles][index];
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{height:height<740?188:240,alignItems:'center',justifyContent:'center',borderRadius:30,overflow:'hidden',backgroundColor:accent+'10'}}>
    {[300,228,156].map(size=><View key={size} style={{position:'absolute',width:size,height:size,borderRadius:size/2,borderWidth:1,borderColor:accent+'25'}}/>)}
    <View style={{width:204,padding:18,borderRadius:22,borderWidth:1,borderColor:c.cardBorder,backgroundColor:c.card,gap:16}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
        <Glyph size={25} color={accent}/><View style={{height:7,borderRadius:4,width:69,backgroundColor:c.muted+'55'}}/>
        <View style={{flex:1}}/><View style={{height:9,width:9,borderRadius:5,backgroundColor:accent}}/>
      </View>
      {index===0?<View style={{flexDirection:'row',gap:12}}>
        {[Music,Wifi,Cloud].map((Icon,i)=><View key={i} style={{flex:1,height:48,borderRadius:15,alignItems:'center',justifyContent:'center',backgroundColor:[c.purple,c.blue,c.emerald][i]+'19'}}>
          <Icon size={22} color={[c.purple,c.blue,c.emerald][i]}/>
        </View>)}
      </View>:index===1?<View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
        {Array.from({length:14},(_,i)=><View key={i} style={{width:18,height:18,borderRadius:5,backgroundColor:[1,5,10].includes(i)?accent:c.inputBg}}/>)}
      </View>:<View style={{flexDirection:'row',gap:6,alignItems:'flex-end'}}>
        {[22,38,26,46,32,42,52].map((h,i)=><View key={i} style={{height:h,flex:1,borderRadius:5,backgroundColor:i===6?accent:accent+'50'}}/>)}
      </View>}
      <View style={{position:'absolute',bottom:-15,right:-15,borderRadius:23,borderWidth:4,borderColor:c.card,backgroundColor:c.emerald,padding:8}}>
        <Check size={21} color={action(c,'primary').ink} strokeWidth={3}/>
      </View>
    </View>
  </View>;
}

export default function OnboardingScreen(){
  const c=useThemeColors(),router=useRouter(),safe=useSafeAreaInsets();
  const {width}=useWindowDimensions(),reduced=useReduceMotion();
  const language=useStore(s=>s.language),t=translationsMap[language];
  const [index,setIndex]=useState(0);
  const scroll=useRef<ComponentRef<typeof ScrollView>>(null);
  const last=t.slides.length-1;
  const rtl=language==='ar';
  const Arrow=rtl?ArrowLeft:ArrowRight;
  const primary=action(c,'primary');
  const pageWidth=Math.min(500,width);
  const offset=(n:number)=>(rtl?last-n:n)*pageWidth;
  useEffect(()=>{
    scroll.current?.scrollTo({x:offset(index),animated:false});
  },[pageWidth,rtl]);
  const go=(n:number)=>{
    if(n>last){router.replace('/login');return;}
    setIndex(n);
    scroll.current?.scrollTo({x:offset(n),animated:!reduced});
  };
  const slides=rtl?[...t.slides].reverse():t.slides;
  return <View style={{flex:1,backgroundColor:c.base}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{flex:1,width:pageWidth,alignSelf:'center',paddingTop:safe.top+16,paddingBottom:safe.bottom+14}}>
      <View style={{paddingHorizontal:22}}><AccountHeader/></View>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        style={{direction:'ltr',flex:1}} contentContainerStyle={{direction:'ltr'}}
        onMomentumScrollEnd={event=>{
          const page=Math.max(0,Math.min(last,Math.round(event.nativeEvent.contentOffset.x/pageWidth)));
          setIndex(rtl?last-page:page);
        }}>
        {slides.map(slide=><ScrollView key={slide.id} style={{width:pageWidth,direction:rtl?'rtl':'ltr'}}
          contentContainerStyle={{flexGrow:1,justifyContent:'center',gap:18,padding:22}}>
          <Illustration index={slide.id-1}/>
          <Text accessibilityRole="header" style={[type.title,{color:c.offWhite,fontSize:30,marginTop:12}]}>{slide.title}</Text>
          <Text style={[type.body,{color:c.muted,lineHeight:23}]}>{slide.sub}</Text>
        </ScrollView>)}
      </ScrollView>
      <View style={{paddingHorizontal:22,gap:12}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <View style={{flexDirection:'row',gap:6}}>
            {t.slides.map((slide,i)=><View key={slide.id} style={{height:7,width:i===index?26:7,borderRadius:4,backgroundColor:i===index?c.emerald:c.cardBorder}}/>)}
          </View>
          {index<last?<TouchableOpacity accessibilityRole="button" onPress={()=>router.replace('/login')} style={{minHeight:44,justifyContent:'center',paddingHorizontal:8}}>
            <Text style={[type.button,{color:c.muted}]}>{t.skip}</Text>
          </TouchableOpacity>:<View style={{height:44}}/>}
        </View>
        <TouchableOpacity accessibilityRole="button" onPress={()=>go(index+1)} style={[primary.surface,{minHeight:54}]}>
          <Text style={[type.value,{flexShrink:1,color:primary.ink}]}>{index===last?t.start:t.next}</Text>
          <Arrow size={20} color={primary.ink}/>
        </TouchableOpacity>
      </View>
    </View>
  </View>;
}
