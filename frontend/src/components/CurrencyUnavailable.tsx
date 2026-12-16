import {ActivityIndicator,Text,TouchableOpacity,View} from 'react-native';
import {RefreshCw} from 'lucide-react-native';
import {uiText} from '../store/uiText';
import {useStore} from '../store/useStore';
import {useThemeColors} from '../store/theme';
import {action,panel,type} from '../store/design';

export default function CurrencyUnavailable({error,retry}:{error:boolean;retry:()=>void}){
  const c=useThemeColors();
  useStore(s=>s.language);
  return <View style={[panel(c),{gap:12}]}>
    {!error&&<View style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <ActivityIndicator color={c.emerald}/>
      <Text accessibilityLiveRegion="polite" style={[type.body,{color:c.offWhite,flex:1}]}>{uiText('Loading exchange rates…','Güncel kurlar yükleniyor…')}</Text>
    </View>}
    {error&&<Text accessibilityRole="alert" style={[type.body,{color:c.offWhite,lineHeight:23}]}>{uiText('Exchange rates are unavailable. Totals are paused to avoid mixing currencies. Your records are safe.','Kurlar alınamadı. Farklı para birimlerini yanlış toplamamak için özet bekletiliyor. Kayıtların korunuyor.')}</Text>}
    <TouchableOpacity accessibilityRole="button" onPress={retry} style={action(c,'secondary').surface}>
      <RefreshCw size={17} color={c.emerald}/>
      <Text style={[type.button,{color:c.emerald}]}>{uiText('Retry','Tekrar dene')}</Text>
    </TouchableOpacity>
  </View>;
}
