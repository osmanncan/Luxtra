import type {LucideIcon} from 'lucide-react-native';
import {FileQuestionMark,HardDrive,RefreshCw,ShieldCheck,WifiOff} from 'lucide-react-native';
import {ActivityIndicator,ScrollView,StatusBar,Text,TouchableOpacity,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useStore} from '../../store/useStore';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {action,icon,type} from '../../store/design';

type Button={label:string;press:()=>void;glyph?:LucideIcon};
type Props={glyph:LucideIcon;title:string;message?:string;busy?:boolean;button?:Button;secondary?:Button;warning?:boolean};

export function StatusPage({glyph:Glyph,title,message,busy,button,secondary,warning}:Props){
  const c=useThemeColors(),language=useStore(s=>s.language);
  const accent=warning?c.amber:c.emerald;
  const primary=action(c,'primary'),Symbol=button?.glyph;
  return <SafeAreaView style={{flex:1,backgroundColor:c.base,direction:language==='ar'?'rtl':'ltr'}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <ScrollView contentContainerStyle={{flexGrow:1,justifyContent:'center',alignSelf:'center',width:'100%',maxWidth:440,padding:26,gap:16}}>
      <View style={{alignSelf:'center',width:84,height:84,borderRadius:28,alignItems:'center',justifyContent:'center',backgroundColor:accent+'16'}}>
        <Glyph size={38} strokeWidth={1.7} color={accent}/>
      </View>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[type.title,{color:c.offWhite,textAlign:'center'}]}>{title}</Text>
      {!!message&&<Text accessibilityLiveRegion="polite" style={[type.body,{lineHeight:23,color:c.muted,textAlign:'center'}]}>{message}</Text>}
      {button?<TouchableOpacity accessibilityRole="button" accessibilityLabel={button.label} accessibilityState={{disabled:!!busy,busy:!!busy}}
        disabled={busy} onPress={button.press} style={[primary.surface,{marginTop:10,minHeight:54}]}>
        {busy?<ActivityIndicator color={primary.ink}/>:Symbol?<Symbol {...icon} color={primary.ink}/>:null}
        <Text style={[type.button,{flexShrink:1,color:primary.ink}]}>{button.label}</Text>
      </TouchableOpacity>:busy?<ActivityIndicator color={c.emerald}/>:null}
      {secondary&&<TouchableOpacity accessibilityRole="button" onPress={secondary.press} style={{minHeight:48,justifyContent:'center'}}>
        <Text style={[type.button,{color:c.offWhite,textAlign:'center'}]}>{secondary.label}</Text>
      </TouchableOpacity>}
    </ScrollView>
  </SafeAreaView>;
}

export function StartupPage({state,retry}:{state:'storage'|'checking'|'retry';retry:()=>void}){
  useStore(s=>s.language);
  if(state==='checking')return <StatusPage busy glyph={ShieldCheck} title={uiText('Checking your session…','Oturumun doğrulanıyor…')}/>;
  const storage=state==='storage';
  return <StatusPage warning glyph={storage?HardDrive:WifiOff}
    title={storage?uiText('Could not read local data','Cihazdaki veriler okunamadı'):uiText('Could not verify your session','Oturum doğrulanamadı')}
    message={storage?undefined:uiText('Check your connection and try again. Your records stay hidden until verification.','Bağlantını kontrol edip tekrar dene. Doğrulama tamamlanana kadar kayıtların gizli kalır.')}
    button={{label:uiText('Retry','Tekrar dene'),glyph:RefreshCw,press:retry}}/>;
}

export function MissingPage({kind}:{kind:'page'|'task'|'subscription'}){
  const router=useRouter();
  useStore(s=>s.language);
  const back=kind!=='page'&&router.canGoBack();
  const title=kind==='subscription'?uiText('Subscription not found','Abonelik bulunamadı'):
    kind==='task'?uiText('Task unavailable','Görev artık açık değil veya bulunamadı.'):uiText('Page not found','Sayfa bulunamadı');
  return <StatusPage glyph={FileQuestionMark} title={title}
    button={{label:back?uiText('Back','Geri'):uiText('Home','Ana sayfa'),press:()=>back?router.back():router.replace('/')}}/>;
}
