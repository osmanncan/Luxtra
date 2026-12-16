# Luxtra · Google Play hazırlık dosyaları

16 Aralık 2026 · Android · `com.luxtra.app` · 1.1.1

Bu klasör yerel inceleme içindir. Henüz mağazaya, EAS'e veya bir web sunucusuna gönderilmedi.

## Mağaza sayfası

- [Türkçe](tr-TR/) ve [İngilizce](en-US/) klasörlerinde başlık, kısa açıklama, tam açıklama ve yenilik metni bulunuyor. Uygulamadaki diğer altı dil için mağaza çevirileri hazırlanmadı.
- [Simge](icon.png) mevcut logonun 512 × 512 PNG çıktısıdır. [Tanıtım görseli](feature.png) 1024 × 500 piksel ve Türkçedir. Mevcut uygulama simgesi ve açılış görseli korundu. Android simge arka planı açılıştaki koyu renkle eşleştirildi.
- [Dört ekran taslağı](taslak/) özet, harcamalar, zaman çizelgesi ve Pro takvimini gösterir. Örnek verilerle masaüstünde oluşturulan bu taslaklarda Android sistem çubukları ve uygulama sekmeleri yoktur. Son yüklemede gerçek Android görüntüleri kullanılacak. Takvim için Pro erişimi gerektiği belirtilecek.
- Destek adresi osmancann25@gmail.com. Mağaza formunda reklam ve uygulama içi satın alma alanları işaretlenecek. Hedef yaş, içerik derecelendirmesi, finansal özellikler ve inceleme hesabı bilgileri işletme tarafından teyit edilecek. Luxtra ödeme kaydını işaretler, para transferi yapmaz.

## Derleme ve dahili test

1. Yerel kontrolleri `frontend` içinden `npm test` ve `npm run typecheck` ile çalıştır. Expo dışa aktarımı JavaScript paketini doğrular. Android SDK ve JDK bu ortamda bulunamadı.
2. `preview` test reklamlı APK, `playTest` Play dahili testine özel test reklamlı AAB, `production` canlı reklamlı AAB üretmek için yapılandırıldı. Test reklamlı AAB'yi üretime yükseltme. EAS sürüm kaynağı uzaktır. Yerel versionCode 11 kaydını yeni Expo projesindeki uzak sayaç ve Play'de kullanılmış en yüksek değerle karşılaştır. Sonraki kod Play'deki tüm kodlardan büyük olmalı.
3. İzlenmeyen `frontend/android` klasöründeki eski Gradle dosyası release için debug imzasını kullanıyor. Buradan alınan paketi yükleme. Temiz bir çalışma kopyasında Expo yapılandırmasından yerel Android projesini yeniden üret. Mevcut Play uygulamasının yükleme sertifikasıyla imzayı karşılaştır. Yeni Expo projesinde eski imza ve ortam değişkenlerinin taşındığını varsayma.
4. Mağaza yüklemesinden önce AAB'nin birleştirilmiş manifestinde izinleri, reklam kimliğini, hedef API'yi ve sürümü doğrula. Bildirim, seçilen profil fotoğrafının kırpılması ve dosya paylaşımını gerçek cihazda tekrar dene.
5. Harici işlemler ayrıca onaylandığında imzalı AAB'yi önce Play dahili test kanalında değerlendir. Üretime otomatik gönderim yapılandırılmadı. Test için Play lisans test hesabı, test reklamı ve örnek Luxtra hesabı kullan. Gerçek ödeme veya gerçek kullanıcı verisi kullanma.

## Üyelikler

Önceki incelemenin ürün eşlemesi aşağıda. Canlı konsollar bu aşamada açılmadı.

| Play ürün ve temel plan | RevenueCat paketi | Hak |
| --- | --- | --- |
| `pro_monthly:monthly-base` | MONTHLY | Luxtra Pro |
| `pro_yearly:yearly-base` | ANNUAL | Luxtra Pro |

Önceki incelemede Android paketleri default teklifinde görünmüyordu. Webhook ve sunucu anahtarları da eksikti. İki paketin doğru Android uygulamasında ve varsayılan teklifte göründüğünü, kullanıcı kimliğini, yerel fiyatı, mağaza bildirimlerini ve sunucuya hak aktarımını doğrulamadan ödeme hazırlığını tamamlanmış sayma. Son cihaz turunda iptal, geri yükleme, yenileme ve süre bitimini ayrı ayrı kontrol et.

## Gizlilik ve veri güvenliği

[Veri beyanı taslağı](VERI-GUVENLIGI.md), [gizlilik metni](../docs/index.html) ve [hesap silme sayfası](../docs/account-deletion.html) işletme incelemesini bekliyor. Her iki sayfanın herkese açık HTTPS adresini ve destek posta kutusunu doğrulamadan mağaza formuna ekleme.

Ölçü ve metin sınırları [Google Play görsel yönergesi](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en) ve [mağaza giriş formu](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en) üzerinden kontrol edildi.
