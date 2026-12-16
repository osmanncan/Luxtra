import {Alert,Linking,ScrollView,StatusBar,Text,TouchableOpacity,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {ArrowLeft,ExternalLink,FileText,Mail,Shield,User} from 'lucide-react-native';
import {useStore} from '../src/store/useStore';
import {uiText} from '../src/store/uiText';
import {useThemeColors} from '../src/store/theme';
import {action,icon,panel,type} from '../src/store/design';

const row={flexDirection:'row',alignItems:'center',gap:10} as const;
const email='osmancann25@gmail.com';
const open=(link:string)=>Linking.openURL(link).catch(()=>Alert.alert('Luxtra',email));

export default function Policies(){
  const c=useThemeColors(),router=useRouter(),safe=useSafeAreaInsets();
  const tr=useStore(s=>s.language)==='tr';
  const data=tr?copy.tr:copy.en;
  const headings=tr?['Kullanım şartları','Gizlilik','Veri ve hesap silme']:['Terms of use','Privacy','Data and account deletion'];
  const subject=tr?'Luxtra hesap silme talebi':'Luxtra account deletion request';
  return <View style={{flex:1,backgroundColor:c.base,paddingTop:safe.top+6}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{width:'100%',maxWidth:680,alignSelf:'center',flex:1}}>
      <View style={[row,{paddingHorizontal:20,paddingBottom:12}]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Back','Geri')}
          style={{width:44,height:44,justifyContent:'center'}} onPress={()=>router.canGoBack()?router.back():router.replace('/')}>
          <ArrowLeft {...icon} color={c.offWhite}/>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={[type.title,{flex:1,color:c.offWhite}]}>{tr?'Şartlar ve gizlilik':'Terms and privacy'}</Text>
      </View>
      <ScrollView contentContainerStyle={{paddingHorizontal:20,gap:18,paddingBottom:safe.bottom+32}}>
        {data.map((paragraphs,i)=>{
          const Glyph=[FileText,Shield,User][i];
          return <View key={i} style={[panel(c),{gap:12}]}>
            <View style={row}>
              <Glyph {...icon} color={c.emerald}/>
              <Text accessibilityRole="header" style={[type.heading,{flex:1,color:c.offWhite}]}>{headings[i]}</Text>
            </View>
            {paragraphs.map((body,j)=><Text selectable key={j} style={[type.body,{color:c.offWhite,lineHeight:24}]}>{body}</Text>)}
            {i===1&&<View style={[row,{flexWrap:'wrap'}]}>
              {['https://ai.google.dev/gemini-api/terms','https://x.ai/api'].map((url,j)=>
                <TouchableOpacity key={url} accessibilityRole="link" onPress={()=>open(url)}
                  style={[action(c,'secondary').surface,{flexGrow:1}]}>
                  <Text style={[type.button,{color:c.emerald}]}>{j?'xAI':'Google Gemini'}</Text>
                  <ExternalLink size={16} color={c.emerald}/>
                </TouchableOpacity>)}
            </View>}
            {i===2&&<TouchableOpacity accessibilityRole="link" onPress={()=>open('mailto:'+email+'?subject='+encodeURIComponent(subject))}
              style={[row,{paddingTop:14,paddingBottom:6,borderTopWidth:1,borderTopColor:c.cardBorder}]}>
              <Mail {...icon} color={c.emerald}/>
              <View style={{flex:1,gap:5}}>
                <Text style={[type.button,{color:c.emerald}]}>{tr?'Hesap silme talebi':'Request account deletion'}</Text>
                <Text style={[type.small,{color:c.muted}]}>{email}</Text>
              </View>
            </TouchableOpacity>}
          </View>;
        })}
      </ScrollView>
    </View>
  </View>;
}

const copy={
  "tr": [
    [
      "Luxtra kayıt ve hatırlatma hizmetidir. Ödendi işareti para transferi yapmaz. Tutar ve vadeleri kontrol edin.",
      "Bildirimler cihaz iznine bağlıdır. AI yanıtları hatalı olabilir. Hesabınızı koruyun ve yalnızca paylaşma yetkiniz olan verileri girin.",
      "Pro ücreti ve yenileme dönemi mağaza onayında gösterilir. Aboneliği satın aldığınız mağazada yönetebilirsiniz."
    ],
    [
      "Supabase hesap, seçtiğiniz fotoğraf, abonelik, görev, geçmiş ve özel kategorileri saklar. Eşitleme için silinen kategori adları korunur. Kayıtların cihaz kopyası ve tercihler uygulama düzeyinde şifrelenmez. Mobil oturum şifreleme anahtarı cihazın güvenli deposunda tutulur.",
      "RevenueCat satın alma durumunu işler. Android’de kişiselleştirilmemiş reklamlar gösterilebilir. AdMob, kişiselleştirilmemiş reklamlar için de IP adresi, cihaz veya hesap tanımlayıcıları, reklam etkileşimleri ve tanılama verilerini toplayıp paylaşabilir. IP adresinden yaklaşık konum çıkarılabilir. Bu veriler reklam, ölçüm ve kötüye kullanımı önleme amaçlarıyla işlenir. open.er-api.com kaynak para birimini alır. Sağlayıcılar IP adresini görebilir.",
      "AI kullanırsanız sorunuz, dil, tarih, para birimi, özet tutarlar ve sayılar Gemini veya xAI ile paylaşılır. Eğitim ve saklama koşulları kullanılan plana bağlıdır."
    ],
    [
      "Sıfırlama bu hesabın takip kayıtlarını, geçmişini ve özel kategorilerini buluttan siler. Eşitlemede tüm cihazlarda bütçe, para birimi, rozetler ve seri sıfırlanır. Hesap ve cihaz kilidi korunur.",
      "Hesap ve fotoğraf dahil bulut verilerini sildirmek için kayıtlı e-posta adresinizden talep gönderin. Mağaza aboneliğinizi ayrıca iptal edin. Çıkıştan sonra kalabilen yerel tercihleri temizlemek için uygulama verilerini silin."
    ]
  ],
  "en": [
    [
      "Luxtra tracks records and reminders. Marking a payment does not transfer money. Check amounts and due dates.",
      "Notifications depend on device permissions. AI responses can be inaccurate. Protect your account and enter only data you may share.",
      "The store shows Pro pricing and renewal periods at checkout. Manage subscriptions in the store where you purchased them."
    ],
    [
      "Supabase stores your account, selected photo, subscriptions, tasks, history and custom categories. Deleted category names are retained for synchronization. Cached records and preferences lack app-level encryption. The mobile session encryption key uses secure device storage.",
      "RevenueCat processes purchases. Android may display non-personalized ads. Even for non-personalized ads, AdMob may collect and share IP addresses, device or account identifiers, ad interactions and diagnostics for advertising, measurement and fraud prevention. IP addresses can indicate approximate location. open.er-api.com receives the source currency. Providers may see your IP address.",
      "AI sends the question, language, date, currency, summary amounts and counts to Gemini or xAI. Training and retention depend on the plan."
    ],
    [
      "Reset deletes this account’s tracking records, history and custom categories from the cloud. Budget, currency, badges and streak reset on all devices when they sync. Your account and device lock are preserved.",
      "Request account and cloud data deletion, including your photo, from your registered email. Cancel store subscriptions separately. Clear app data to remove local preferences that may remain after sign-out."
    ]
  ]
};
