import {Alert,Linking,ScrollView,StatusBar,Text,TouchableOpacity,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useLocalSearchParams,useRouter} from 'expo-router';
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
  const {section}=useLocalSearchParams<{section?:string}>();
  const order=section==='terms'?[0,1,2]:[1,2,0];
  const data=tr?copy.tr:copy.en;
  const headings=[uiText('Terms of use'),uiText('Privacy'),uiText('Data and account deletion')];
  const subject=tr?'Luxtra hesap silme talebi':'Luxtra account deletion request';
  return <View style={{flex:1,backgroundColor:c.base,paddingTop:safe.top+6}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{width:'100%',maxWidth:680,alignSelf:'center',flex:1}}>
      <View style={[row,{paddingHorizontal:20,paddingBottom:12}]}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Back','Geri')}
          style={{width:44,height:44,justifyContent:'center'}} onPress={()=>router.canGoBack()?router.back():router.replace('/')}>
          <ArrowLeft {...icon} color={c.offWhite}/>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={[type.title,{flex:1,color:c.offWhite}]}>{uiText('Terms and privacy')}</Text>
      </View>
      <ScrollView contentContainerStyle={{paddingHorizontal:20,gap:18,paddingBottom:safe.bottom+32}}>
        {order.map(i=>{
          const paragraphs=data[i];
          const Glyph=[FileText,Shield,User][i];
          return <View key={i} style={[panel(c),{gap:12}]}>
            <View style={row}>
              <Glyph {...icon} color={c.emerald}/>
              <Text accessibilityRole="header" style={[type.heading,{flex:1,color:c.offWhite}]}>{headings[i]}</Text>
            </View>
            {paragraphs.map((body,j)=><Text selectable key={j} style={[type.body,{color:c.offWhite,lineHeight:24}]}>{body}</Text>)}
            {i===1&&<View style={[row,{flexWrap:'wrap'}]}>
              {['https://ai.google.dev/gemini-api/terms'].map(url=>
                <TouchableOpacity key={url} accessibilityRole="link" onPress={()=>open(url)}
                  style={[action(c,'secondary').surface,{flexGrow:1}]}>
                  <Text style={[type.button,{color:c.emerald}]}>Google Gemini</Text>
                  <ExternalLink size={16} color={c.emerald}/>
                </TouchableOpacity>)}
            </View>}
            {i===1&&<TouchableOpacity accessibilityRole="link" style={[row,{minHeight:44}]} onPress={()=>open('mailto:'+email+'?subject='+encodeURIComponent(uiText('Privacy request')))}>
              <Mail {...icon} color={c.emerald}/>
              <Text selectable style={[type.button,{color:c.emerald,flexShrink:1}]}>{uiText('Privacy request')} · {email}</Text>
            </TouchableOpacity>}
            {i===2&&<TouchableOpacity accessibilityRole="link" style={[row,{minHeight:44}]} onPress={()=>open('https://play.google.com/store/account/subscriptions')}>
              <ExternalLink size={16} color={c.emerald}/>
              <Text style={[type.button,{color:c.emerald,flexShrink:1}]}>{uiText('Manage Google Play subscriptions')}</Text>
            </TouchableOpacity>}
            {i===2&&<TouchableOpacity accessibilityRole="link" onPress={()=>open('mailto:'+email+'?subject='+encodeURIComponent(subject))}
              style={[row,{paddingTop:14,paddingBottom:6,borderTopWidth:1,borderTopColor:c.cardBorder}]}>
              <Mail {...icon} color={c.emerald}/>
              <View style={{flex:1,gap:5}}>
                <Text style={[type.button,{color:c.emerald}]}>{uiText('Request account deletion')}</Text>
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
      "Yerel taslak · Luxtra kullanım sözleşmesi. Hizmeti Osmancan Altınkaynak sunar. Destek ve başvurular için osmancann25@gmail.com adresine yazabilirsiniz. Luxtra 18 yaşını doldurmuş kişilerin kendi bütçelerini takip etmesi için tasarlanmıştır.",
      "1. Hizmetin kapsamı. Harcamalarınızı, aboneliklerinizi, görevlerinizi ve vadelerinizi kaydedebilirsiniz. Ödendi işareti yalnızca kaydınızı günceller. Luxtra para transferi yapmaz, bankanıza talimat vermez ve takip ettiğiniz abonelikleri iptal etmez.",
      "2. Hesap güvenliği. Erişebildiğiniz bir e-posta adresi kullanın. Parolanızı ve tek kullanımlık kodlarınızı paylaşmayın. Tanımadığınız bir işlem görürseniz parolanızı değiştirin ve desteğe bildirin. Destek ekibi sizden parola veya doğrulama kodu istemez.",
      "3. Kayıtlarınız. Yalnızca kullanma yetkiniz olan bilgileri ekleyin. Notlara, adlara veya görsellere kimlik numarası, kart bilgisi, sağlık bilgisi ya da başkalarına ait kişisel veri eklemeyin. Dışa aktardığınız dosyaların nerede saklandığını ve kimlerle paylaşıldığını kontrol edin.",
      "4. Hatırlatmalar ve hesaplamalar. Bildirimler cihaz iznine, saat ayarlarına ve pil kısıtlamalarına bağlıdır. Kur ve bütçe sonuçları girilen tutarlara ve mevcut kur bilgisine dayanır. Ödeme öncesinde güncel tutarı ve vadeyi hizmet sağlayıcınızdan doğrulayın.",
      "5. Yapay zekâ. Hazır soruyu göndermek isteğe bağlıdır. Yanıtlar hatalı veya eksik olabilir. Bunları genel bilgi olarak değerlendirin. Kişisel yatırım, kredi veya vergi kararlarınızı yalnızca bu yanıtlara dayandırmayın.",
      "6. Pro üyelik. Satın almadan önce Google Play onay ekranında ürünü, fiyatı, dönemi ve yenileme koşullarını kontrol edin. Otomatik yenilenen planlar iptal edilene kadar ekranda belirtilen koşullarla yenilenir. Ödeme ve üyelik durumunun doğrulanması bağlantı gerektirebilir.",
      "7. İptal ve iade. Google Play’de satın alma yaptığınız hesapla Ödemeler ve abonelikler bölümünü açıp Abonelikler listesinden Luxtra’yı seçin. Uygulamayı kaldırmak veya Luxtra hesabını silmek mağaza aboneliğini iptal etmez. İade için Google Play üzerinden başvurabilir veya bize yazabilirsiniz. Kanuni tüketici haklarınız saklıdır.",
      "8. Kullanım sınırları. Başka hesaplara izinsiz erişmeyin, hizmetin çalışmasını engellemeyin ve kullanım sınırlarını aşmak için sahte hesaplar oluşturmayın. Hesabınıza erişimde bir hata olduğunu düşünüyorsanız inceleme isteyebilirsiniz.",
      "9. Gizlilik ve tercihler. KVKK aydınlatma metni hangi verilerin hangi amaçla işlendiğini açıklar. Bu sözleşme, isteğe bağlı veri işleme, kişiselleştirilmiş reklam veya yurt dışına aktarım için açık rıza yerine geçmez.",
      "9.1. Yurt dışında işleme. Luxtra, hesap açma ve kayıtları cihazlar arasında eşitleme için Supabase’in Almanya bölgesini kullanır. Bu işlemler düzenlidir. Reklam, Pro üyelik, kur dönüşümü, yapay zekâ, destek ve yedekleme için kullanılan hizmetlerin kapsamı KVKK aydınlatma metninde ayrı ayrı açıklanır.",
      "9.2. Aktarım güvenceleri. Düzenli aktarımlar için ilgili veri işleme şartına ek olarak KVKK m.9 uyarınca aktarımı kapsayan bir yeterlilik kararı veya gerekli koşulları karşılayan uygun bir güvence gerekir. Bu koşullar sağlanamıyorsa ilgili aktarım durdurulmalı veya hizmet aktarım gerektirmeyecek şekilde değiştirilmelidir. Bu sözleşmeyi kabul etmeniz bu koşulların sağlandığı anlamına gelmez.",
      "9.3. Bilgi talebi. Hangi bilgilerinizin hangi amaçla yurt dışındaki kimlere aktarıldığını ve hangi güvencelerin uygulandığını osmancann25@gmail.com üzerinden sorabilirsiniz. Başvuru için parola veya doğrulama kodu göndermeyin.",
      "10. Hizmetin sona ermesi ve değişiklikler. Hesap silme adımları aşağıdaki bölümde yer alır. Silme öncesinde ihtiyacınız olan kayıtların kopyasını alın. Önemli koşul değişikliklerini yürürlüğe girmeden önce uygulamada duyuracağız. Sorunları bize iletebilirsiniz. Yetkili tüketici mercilerine ve mahkemelere başvuru haklarınız saklıdır."
    ],
    [
      "20 Aralık 2026 · Yerel taslak. Aktarım ve işleme koşulları doğrulanmadan yayımlanmayacak.",
      "Veri sorumlusu Osmancan Altınkaynak. Luxtra ile ilgili başvurular için osmancann25@gmail.com adresini kullanabilirsiniz. Bu bilgilendirme açık rıza talebi içermez. Kayıt olmak, isteğe bağlı işlemlere onay verdiğiniz anlamına gelmez.",
      "E-posta adresiniz ve hesap kimliğiniz kayıt ve oturum işlemleri için kullanılır. İsterseniz profiliniz için bir takma ad ve fotoğraf ekleyebilirsiniz. Abonelik, tutar, para birimi, not, kategori, görev, tarih, hatırlatma ve işlem geçmişini formlarla elektronik ortamda iletirsiniz. Lütfen hassas bilgileri ve başkalarının verilerini eklemeyin.",
      "Hesap açma, giriş, kayıtları saklama ve cihazlar arasında eşitleme için gerekli veriler KVKK m.5/2-c kapsamında sözleşmenin kurulması ve ifası amacıyla Supabase üzerinden işlenir. Fotoğrafınız seçiminizle yüklenir. Bu isteğe bağlı işlemin hukuki dayanağı yayın öncesinde ayrıca doğrulanacaktır.",
      "Google Play ödemeyi alır. Luxtra kart numaranızı saklamaz. RevenueCat, hesap kimliğinizi, ürün bilgisini, işlem kayıtlarını ve üyelik tarihlerini Pro erişimini doğrulamak ve geri yüklemek için işler. Bu hizmet için gerekli işlemlerin dayanağı m.5/2-c’dir. Kur dönüşümünde open.er-api.com kaynak para birimini ve bağlantı sırasında IP adresini görebilir.",
      "Hatırlatmalar cihazda planlanır. Android ayarlarından bildirimleri kapatabilirsiniz. Biyometrik kilitte cihazın doğrulama sonucu kullanılır. Luxtra parmak izi veya yüz şablonunu almaz. Bu Android sürümü oturumu, yerel takip kopyasını ve tercihleri şifreler. Dışa aktardığınız PDF ve CSV dosyaları bu korumanın dışındadır.",
      "Bu sürümde Gönder’e dokunursanız Supabase hesap kimliğinizle üyeliğinizi ve aylık kullanım sayısını denetler. İstenen hizmet için gereken bu kontrol m.5/2-c kapsamındadır. Google Gemini’ye hazır soru ve dil iletilir. Hesap kimliği, görevler ve tutarlar isteme eklenmez. Ücretsiz hizmette Google soru ve yanıtları ürün geliştirmede kullanabilir.",
      "Önceki sürümlerde serbest sorular, tarih, para birimi, finansal özetler, sayılar ve bazı kayıt başlıkları sağlayıcıya iletilebilir. Bu sürümlerde kişisel bilgileri korumak için yapay zekâ özelliğini kullanmayın.",
      "Ücretsiz sürümde Google AdMob, kişiselleştirilmemiş reklamlarda da reklam sunumu, ölçüm ve kötüye kullanımı önleme için IP adresi, cihaz veya hesap tanımlayıcıları, reklam etkileşimi, hata ve tanılama verilerini toplayıp paylaşabilir. IP adresinden yaklaşık konum çıkarılabilir. Bunlar cihaz ve hizmet yazılımlarıyla otomatik toplanır. Reklam işlemlerinin dayanakları ve gerektiğinde ayrı açık rıza akışı doğrulanmayı bekliyor.",
      "Hesap ve takip verileri hizmetin sunulması için gerekli olduğu sürece saklanır. Eski cihazların silinmiş kategorileri geri getirmesini önlemek için adları sıfırlamaya veya hesap silmeye kadar kalabilir. İşlem güvenliği ve veri kaybını önleme için sınırlı yedekleme m.5/2-f kapsamında ancak gereklilik ve hak dengesi sağlanırsa yapılabilir. Bu değerlendirme henüz tamamlanmadı.",
      "Temel hesap bilgileri, takip verileri, üyelik durumu, kullanım ve fotoğraflar yerel diskte şifreli olarak yedeklenir. Parolalar ve oturum anahtarları yedeklere alınmaz. Hedef saklama süresi 30 gündür. Daha yeni bir arşivin geri yüklenebildiği doğrulandığında süresi dolan otomatik yedekler silinir. Doğrulama gecikirse daha eski kopyalar kalabilir. Taşınabilir kopyalar elle yönetilir. Microsoft OneDrive’a otomatik yedek gönderimi durduruldu. Geçmiş kopyaların sürüm ve çöp kutusu kayıtları ayrıca değerlendirilir.",
      "Supabase’in Almanya bölgesinde oturum ve eşitleme için e-posta adresiniz, hesap kimliğiniz, takip ettiğiniz tutarlar, tarihler, notlar ve işlem geçmişiniz saklanır. Yüklerseniz profil fotoğrafınız da burada tutulur.",
      "Satın alımlarda Google Play ve RevenueCat ödeme ve üyelik doğrulamasıyla ilgili verileri işler. Google AdMob reklam sunumu ve ölçümü için cihaz ve bağlantı bilgilerini işleyebilir. Bu sürümde Google Gemini’ye yalnızca göndermeyi seçtiğiniz hazır soru ve dil iletilir. Eski sürümlerin kapsamı yukarıdaki yapay zekâ bölümünde açıklanır.",
      "Kur sorgularında open.er-api.com kaynak para birimini ve IP adresinizi görebilir. Destek için yazdığınızda Google’ın Gmail hizmeti e-posta adresinizi, mesajınızı ve varsa eklerinizi işler. Bu hizmetler Türkiye dışında işleme veya erişim içerebilir.",
      "Supabase dışındaki hizmetlerin işlem ülkeleri ve sağlayıcıların diğer ülkelerden destek erişimleri henüz tam olarak doğrulanmadı. KVKK m.9 kapsamındaki aktarım dayanakları alıcı bazında belgelenmedi. Bu bilgilendirme, reklam tercihi veya hesap açılması düzenli aktarımlara izin vermez.",
      "KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenebilir, bilgi isteyebilir, amacı ve amaca uygun kullanımı sorgulayabilir, yurt içi ve yurt dışındaki alıcıları öğrenebilirsiniz. Eksik veya yanlış bilgilerin düzeltilmesini, şartları varsa silinmesini ya da yok edilmesini ve bu işlemlerin alıcılara bildirilmesini isteyebilirsiniz. Yalnızca otomatik analizden kaynaklanan aleyhinize sonuçlara itiraz edebilir, hukuka aykırı işleme nedeniyle uğradığınız zararın giderilmesini talep edebilirsiniz.",
      "Luxtra’ya kayıtlı e-posta adresinizden talebinizi iletebilirsiniz. Diğer yasal başvuru yollarınız saklıdır. Başvuruların değerlendirilmesi ve gerekli işlem kayıtları m.5/2-ç kapsamında hukuki yükümlülüğün yerine getirilmesi içindir. Başvurular en kısa sürede ve en geç 30 gün içinde yanıtlanır. Parola, doğrulama kodu, kimlik görseli veya finansal kayıt göndermeyin.",
      "Luxtra 18 yaş ve üzeri kullanıcılara yöneliktir. Bir çocuğa ait kayıt fark ederseniz bize bildirin. İşleme amaçları değişirse yeni işlem başlamadan önce bilgilendirme güncellenir."
    ],
    [
      "Hesabınızı silmek için kayıtlı adresinizden osmancann25@gmail.com adresine “Luxtra hesap silme talebi” konulu e-posta gönderin. Hesaba erişemiyorsanız güvenli doğrulama için destek isteyin. Parola, kod veya kimlik fotoğrafı göndermeyin.",
      "Veri sorumlusu Osmancan Altınkaynak talebi elle inceler. Hesap sahipliği doğrulanır. En geç 30 gün içinde sonuç veya gerekçeli yanıt bildirilir. Uygulama içindeki bağlantı e-posta taslağı açar. İşlem, talep gönderilmesiyle otomatik tamamlanmaz.",
      "Kapsam hesap, profil fotoğrafı, takip edilen abonelikler, görevler, geçmiş, kategoriler, sıfırlama işareti, Pro erişim kaydı ve yapay zekâ sayacıdır. Sıfırlama yalnızca takip verilerini temizler. Telefonda kalan kopyalar için Android ayarlarından Luxtra verilerini temizleyin. Dışa aktarılan dosyaları ayrıca yönetin.",
      "İşleme şartları ortadan kalkan veriler için silme veya imha uygulanır ve ilgili alıcılara bildirilir. Hukuken saklanması gereken kayıtlar sınırlı amaçla tutulabilir. Google Play ve RevenueCat işlem kayıtlarının süreleri ayrıca değerlendirilir. İmha işlem kayıtları en az üç yıl saklanır.",
      "Şifreli yedekler için 30 günlük hedef, yeni yedeğin doğrulanmasına bağlıdır. Taşınabilir kopyalar ayrıca incelenir. Başvurunun sonucunda yedeklerde kalan bilgiler ve imha takvimi belirtilmelidir. Geri yüklemeden önce silinen hesaplar dışlanmalıdır. Hesabı silmek Pro üyeliğini iptal etmez."
    ]
  ],
  "en": [
    [
      "Local draft · Luxtra user agreement. Osmancan Altınkaynak provides Luxtra. Contact osmancann25@gmail.com for support or requests. Luxtra is for people aged 18 or over who track their personal budgets.",
      "1. Scope. You can track expenses, subscriptions, tasks and due dates. Marking an item paid only changes your record. Luxtra cannot transfer funds, instruct your bank or cancel subscriptions you track.",
      "2. Account security. Use an email address you can access. Keep passwords and one-time codes private. If you notice unfamiliar activity, change your password and contact support. Support will never ask for your password or verification code.",
      "3. Your records. Only enter information you are entitled to use. Keep identification numbers, card details, health information and other people's personal data out of notes, names and images. Check where you store exports and who can access them.",
      "4. Reminders and calculations. Notifications depend on device permissions, clock settings and battery restrictions. Budget and currency estimates depend on your entries and available rates. Check the amount and due date with your provider before paying.",
      "5. AI. Sending a preset question is optional. Responses may contain errors or omissions. Treat them as general information. Avoid relying on them alone for investment, credit or tax decisions.",
      "6. Pro membership. Review the product, price, period and renewal terms on the Google Play confirmation screen before purchasing. Automatically renewing plans renew under the displayed terms until cancelled. Payment and membership verification may require connectivity.",
      "7. Cancellation and refunds. Sign in to Google Play with the purchasing account. Open Payments and subscriptions, then Subscriptions and select Luxtra. Uninstalling the app or deleting a Luxtra account does not cancel a store subscription. Request a refund through Google Play or contact us. Your statutory consumer rights remain in effect.",
      "8. Acceptable use. Do not access other accounts without permission, disrupt the service or create fake accounts to bypass usage limits. Contact us to request a review if you believe your access is affected by an error.",
      "9. Privacy and choices. The privacy notice explains what data we process and why. This agreement does not give explicit consent for optional processing, personalised ads or international transfers.",
      "9.1. Processing abroad. Luxtra uses Supabase’s Germany region for accounts and syncing records across devices. These transfers are regular. The privacy notice describes the services involved in ads, Pro membership, currency conversion, AI, support and backups.",
      "9.2. Transfer safeguards. In addition to a basis for processing, regular transfers require an applicable adequacy decision or appropriate safeguards meeting the conditions of Article 9 of Turkish Law No. 6698. If those conditions cannot be met, the transfer must stop or the service must be changed to avoid it. Accepting this agreement does not satisfy those conditions.",
      "9.3. Information requests. Contact osmancann25@gmail.com to ask which data is transferred abroad, who receives it, why and what safeguards apply. Do not send passwords or verification codes.",
      "10. Ending use and changes. See the account deletion section for instructions. Save copies of any records you need before requesting deletion. We will announce material changes in the app before they take effect. Contact us about disputes. You retain the right to apply to competent consumer authorities and courts."
    ],
    [
      "20 December 2026 · Local draft. Release pending verification of processing and transfer conditions.",
      "The data controller is Osmancan Altınkaynak. Contact osmancann25@gmail.com about Luxtra. This notice does not request consent. Registering does not authorize optional processing.",
      "Your email and account ID are used for registration and sign-in. You can optionally add a nickname and profile photo. You provide subscriptions, amounts, currencies, notes, categories, tasks, dates, reminders and history through electronic forms. Avoid sensitive details and other people’s data.",
      "Supabase processes the information necessary to create your account, sign you in, store records and sync devices to perform our agreement under Article 5(2)(c) of Law No. 6698. The legal basis for optional photo uploads requires separate confirmation before release.",
      "Google Play handles payment. Luxtra does not store card numbers. RevenueCat processes your account ID, product, transactions and membership dates to check and restore Pro access under Article 5(2)(c). For currency conversion, open.er-api.com receives the source currency and may see your IP address.",
      "Reminders are scheduled locally. You can disable notifications in Android settings. Device authentication provides a result without sharing face or fingerprint templates with Luxtra. This Android version encrypts local sessions, cached records and preferences. PDF and CSV exports are outside this protection.",
      "When you tap Send in this version, Supabase uses your account ID to verify membership and monthly usage under Article 5(2)(c). Google Gemini receives the preset question and language without your account ID, tasks or amounts. Google may use free-tier questions and answers to improve products.",
      "Older releases may send free text, dates, currency, financial summaries, counts and some record titles to the provider. Avoid the AI feature in those releases to protect personal information.",
      "Even for non-personalized ads, Google AdMob may collect and share IP addresses, device or account identifiers, ad interactions, crash logs and diagnostics through device and service software for ad delivery, measurement and fraud prevention. IP addresses can indicate approximate location. Legal grounds and any required separate opt-in still need verification.",
      "Account and tracking data are kept as needed to provide the service. Deleted category names may remain until tracking reset or account deletion to prevent older devices from restoring them. Limited security backups require a documented necessity and rights-balancing assessment under Article 5(2)(f). The assessment is pending.",
      "Basic account details, tracked records, membership status, usage and photos are backed up locally in encrypted form. Backups exclude passwords and session keys. The retention target is 30 days. Expired automatic backups are deleted after a newer archive passes a restore check. Delays may extend retention. Portable copies are managed manually. Automatic backups to Microsoft OneDrive have stopped. Version history and recycle bin entries for past copies require separate review.",
      "Supabase’s Germany region stores your email address, account ID, tracked amounts, dates, notes and transaction history for authentication and syncing. It also stores your profile photo if you upload one.",
      "For purchases, Google Play and RevenueCat process payment and membership verification data. Google AdMob may process device and connection information to deliver and measure ads. In this version, Google Gemini receives only the preset question you choose to send and the language. The AI section above explains how older versions differ.",
      "For currency queries, open.er-api.com may see your source currency and IP address. When you contact support, Google’s Gmail processes your email address, message and any attachments. These services may involve processing or access outside Türkiye.",
      "Processing countries for services other than Supabase and support access from other countries have not been fully verified. Transfer grounds under Article 9 have yet to be documented for each recipient. This notice, ad choices and registration do not authorise regular transfers.",
      "Under Article 11, you may ask whether data is processed, obtain information about processing, check purposes and actual use and learn who receives data in Türkiye or abroad. You can request correction, erasure or destruction where applicable and notification of recipients. You may object to adverse outcomes based solely on automated analysis and claim compensation for damage from unlawful processing.",
      "Contact us from your registered email. Other statutory channels remain available. We handle requests and keep required records to meet legal obligations under Article 5(2)(ç). Requests are answered as soon as possible and within 30 days. Do not send passwords, verification codes, ID scans or financial records.",
      "Luxtra is intended for users aged 18 and over. Please report records that belong to a child. If processing purposes change, the notice will be updated before the new processing begins."
    ],
    [
      "Email osmancann25@gmail.com from your registered address with the subject “Luxtra account deletion request”. If you cannot access the account, ask for secure verification. Do not send passwords, codes or ID scans.",
      "The controller, Osmancan Altınkaynak, reviews the request manually and checks account ownership. You receive the result or a reasoned response within 30 days. The app opens an email draft. Sending a request does not automatically erase the account.",
      "The request covers your account, profile photo, tracked subscriptions, tasks, history, categories, reset marker, Pro access record and AI counter. Tracking reset keeps your account active. Clear Luxtra data in Android settings for remaining local copies. Manage exported files separately.",
      "Data without a remaining legal basis is erased or destroyed and relevant recipients are notified. Required records may be retained for limited legal purposes. Retention of Google Play and RevenueCat transactions is assessed separately. Disposal records are kept for at least three years.",
      "The 30-day target for encrypted backups depends on verifying a recent backup. Portable copies are reviewed separately. Your response should identify residual backup data and the disposal schedule. Deleted accounts must be excluded before restoration to service. Account deletion does not cancel Pro."
    ]
  ]
};
