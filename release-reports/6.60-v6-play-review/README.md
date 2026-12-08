# KARA DÜĞÜM 6.60 V6 — Play In-App Review
Onaylı temel kaynak: 8019f97afe16373eca23f11c4bcd6e4e5442f74f.

## Entegrasyon
- Resmî Google Play In-App Review SDK, `com.google.android.play:review:2.0.2`. Google Maven metadata, AAR sınıfları ve resmî [Android uygulama kılavuzu](https://developer.android.com/guide/playcore/in-app-review/kotlin-java) doğrulandı; Android APK/AAB derlenmedi.
- Yerel, uygulama kurulumuna bağlı 15 farklı yeni kampanya zaferi ölçülür. Gerçek sonuç penceresindeki `priorStar === 0` ve diskteki tamamlanma kaydı salt okunur gözlemlenir. Tekrar oynanan, günlük ve atölye bölümleri, eski/bulut ilerleme içe aktarımı sayılmaz. Yaş onayı yetişkin değilse native kayıt/otomatik istek yapılmaz.
- Otomatik istek, sonuç, diğer web pencereleri, UMP/yaş/hesap pencereleri ve reklamlar kapalı, uygulama önde/odakta/çevrimiçi ve güvenli oyun geçişinde olduğunda değerlendirilir. SDK bilgi isteğinden sonra aynı koşullar tekrar kontrol edilir. Başarısız istek ve Play kota nedeniyle görünmeyen pencere de deneme kabul edilir. Puan veya yorum sonucuna erişilmez.
- 60 gün = 5.184.000.000 ms. Deneme zamanı ve doğrulanmış monoton bekleme tek yerel native kayda yazılır; başarılı kalıcı yazmadan SDK çağrılmaz. Duvar saatinin geriye veya ileriye alınması tek başına yeni isteğe yetmez; gözlemlenmeyen yeniden başlatma aralıkları ihtiyatlı biçimde sayılmaz, dolayısıyla yeniden istek 60 günden daha geç olabilir. Önceki denemeden sonra en az bir başka yeni kampanya zaferi de gerekir.
- Ayarlardaki `Oyunu Değerlendir` 25 dilde gerçek Play Store uygulama kaydına gider; Android'de önce Play Store, yoksa HTTPS tarayıcı bağlantısı. Bu manuel bağlantı Play In-App Review API'sini tetiklemez. Ödül, yıldız yönlendirme, yorum filtreleme, değerlendirme sonucu telemetrisi yok.
- Mevcut oyun çekirdeği, bulmaca motoru, kayıt / bulut / reklam / ödül kaynakları ve günlük ödül varlıkları onaylı temel kaynakla aynıdır. Google Play üretim sürümü değiştirilmedi.

## Test kapsamı
Test ortamı Chromium ve native Java SDK modeli. Gerçek Google Play inceleme penceresinin gösterileceği garanti edilemez: Play Store kota ve uygunluğa göre karar verir. Fiziksel Android ve Play'den dağıtılmış APK üzerinde test yapılmadı; APK/AAB üretilmedi.

