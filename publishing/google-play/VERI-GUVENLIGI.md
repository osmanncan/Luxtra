# Luxtra · Veri güvenliği formu için çalışma notları

16 Aralık 2026 · Android · Taslak

Bu tablo uygulamanın kullandığı veri yollarına göre hazırlandı. [Google Play veri güvenliği formu](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) için veri türü, toplama, paylaşım, amaç ve zorunluluk ayrı ayrı doğrulanmalı. Hizmet sağlayıcı istisnaları, sözleşmeler ve dağıtılan SDK sürümleri kontrol edilmeden kesin paylaşım beyanı verilmemeli.

| Veri | Hangi durumda ve nereye gider | Amaç ve kontrol |
| --- | --- | --- |
| Ad, e-posta, kullanıcı kimliği, kimlik doğrulama bilgileri | Kayıt ve oturum için Supabase Auth. Kullanıcı kimliği ayrıca RevenueCat ile eşleştirilir. | Hesap yönetimi ve satın alma hakkı. Kayıt için gerekli. |
| Profil fotoğrafı | Kullanıcı seçerse Supabase Storage | İsteğe bağlı profil özelleştirmesi. Eski fotoğrafların ve hesap kapatıldığında kalan nesnelerin silinmesini doğrula. |
| Abonelik adları, tutarlar, para birimi, tarihler ve ödeme geçmişi | Kullanıcı eklediğinde Supabase | Takip ve eşitleme. Diğer finansal bilgiler ve kullanıcı içeriği alanlarını incele. Kart bilgileri Luxtra formuna girilmez. |
| Görevler, tarihler, tamamlanma durumu ve kategoriler | Kullanıcı eklediğinde Supabase | Eşitleme ve geçmiş. Silinen kategori adları eski cihazlardan geri gelmelerini önlemek için saklanır. |
| Satın alma geçmişi, ürün ve üyelik durumu | Google Play ve RevenueCat, sunucuya aktarılan üyelik bilgileri | Satın alma, geri yükleme ve hak yönetimi. Sipariş verileri ile kullanıcının kendisinin girdiği takip kayıtlarını ayrı değerlendir. |
| Soru, dil, tarih, para birimi, tutar özetleri ve sayılar | AI kullanılırsa Supabase üzerinden Gemini veya xAI | İsteğe bağlı yanıt üretimi. Aylık kullanım sayacı sunucudadır. Sağlayıcı planlarına göre saklama ve eğitim kullanımını doğrula. |
| IP, yaklaşık konum, cihaz veya hesap tanımlayıcıları, etkileşimler ve tanılama | Android reklam SDK'sı | Reklam, ölçüm ve kötüye kullanımın önlenmesi. Kişiselleştirilmemiş reklamda da veri işlenebilir. SDK başlangıcını ve hedef ülkelerdeki rıza akışını incele. |
| Kaynak para birimi ve bağlantı IP'si | Kur dönüşümü gerektiğinde open.er-api.com | Döviz kuru alma. Kayıt başlığı ve tutarı kur isteğine eklenmez. |
| Biyometrik kontrol, yerel hatırlatma, rapor dosyaları | Sistem doğrulama sonucu ve bildirimler cihazda işlenir. Raporlar kullanıcının seçtiği paylaşım hedefine gider. | Biyometrik örnekler uygulamaya verilmez. Paylaşım sonunda geçici dosya temizlenir. |

## Yayın öncesinde açık olanlar

- [AdMob veri açıklaması](https://developers.google.com/admob/android/privacy/play-data-disclosure) ile son Android paketindeki SDK sürümü ve seçili reklam ayarlarını karşılaştır. Pro kullanıcıları için reklam görünmemesi, SDK'nın hiç veri işlemediğini tek başına göstermez.
- Oturum anahtarı güvenli depoda tutuluyor. Yerel kayıtlar ve tercihler uygulama düzeyinde şifrelenmiyor. Aktarım sırasında şifreleme sorusunu tüm SDK ve servis uçlarını denetleyerek yanıtla.
- [Hesap silme yönergesi](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) kapsamında uygulama içindeki e-posta yolunu ve uygulama dışından erişilebilen silme sayfasını doğrula. Talepler elle işleniyor. Silme işleminde hesap doğrulama, fotoğraflar, geçmiş, yedekler, kategori kayıtları ve üçüncü taraf verilerinin kapsamı test edilmeli.
- İşletme gerçek yanıt, silme, yedek ve yasal saklama sürelerini belirlemeli. Eski sayfadaki 7 iş günü, anında silme ve 30 gün yasal saklama ifadeleri doğrulanamadı. Taslak bunları taahhüt etmiyor. Hesap kapatma ve Play aboneliği iptali ayrı işlem.
- Kamuya açık politika adresi, sorumlu işletme adı, destek posta kutusu, yaş grubu ve beyanın yürürlük tarihi yayın öncesinde teyit edilmeli.
