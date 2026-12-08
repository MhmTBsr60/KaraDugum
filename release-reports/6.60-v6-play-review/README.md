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

| Test | Sonuç |
|---|---|
| `npm test` (son kaynak) | Başarılı; 300 bölüm yasal ipucu hamleleriyle tamamlandı, kayıt/bulut/reklam/manifest kaynak testleri geçti |
| Native review kapısı ve asenkron SDK modeli | 59/59 kontrol |
| Review gerçek oyun akışı | 15 ilk zafer, tekrar bölüm hariç, sonuç/reklam/yaş/arka plan/aktif hamle engelleri, manuel bağlantı başarılı |
| Review yerelleştirmesi ve yerleşimi | 25 dil × 4 ekran, 100/100; 568×320 yatay dahil |
| V6 günlük ödül | 7/7, 42/42 Türkçe gün/ekran, 300/300 dil/ekran; kayıt ve çift ödül koruması başarılı |
| Geniş mobil düzen matrisi | 108/108 profil, 1854/1854 kontrol; son 568×320 düzeltmesinde ek 12/12 profil, 206/206 kontrol |
| Öğretici ve eski TEST karşılaştırmaları | Başarılı (tarihî commit'ler getirildikten sonra yeniden çalıştırıldı) |
| Atölye performansı | Başarılı (sentetik Chromium) |
| Genel mobil performans | Tam test başarısız: standard-mid 2000 hamle soak grubunda 20 saniye yanıt süresi sınırı aşıldı. İlk iki profil 98 sahne hatasız ölçüldü; üçüncü large-fast profili ayrıca 47/47 başarılı. Gerçek Android performansı doğrulanmadı. |
| Diğer yapılandırılmış test komutları | 53/56 başarılı; aşağıda üç başarısız test ve kapsamı |

**Başarısız testler:** `reference-panels-audit.cjs` eski görsel genişliği beklentisi ve `crystal-shop-audit.cjs` sabit 6.50 sürüm beklentisi, değişiklik yapılmamış 8019f97 üzerinde de aynı nedenle başarısız. Bunlar review gerilemesi olarak sınıflandırılmadı ve eski beklentiler değiştirilmedi. `mobile-performance-audit.cjs` sentetik stres zaman aşımı nedeniyle geçmedi; nedeni kesin doğrulanmadı.

Testler, eski Playwright varsayılan tarayıcısının kurulu olmadığı durumlarda da mevcut sistem Chromium kullanılarak çalıştırıldı. Kaynak oyun motorunun tamamı, günlük ödül, bulut, kayıt ve reklam kaynakları 8019f97 ile bayt düzeyinde eşleşir; eski bulut hash test sabiti onaylı 8019f97 değerine güncellendi.

### Yapılandırılmış ek test komutları

| Test | Sonuç |
|---|---|
| `chapter-rendering-audit.cjs` | Başarılı |
| `shop-daily-clock-audit.cjs` | Başarılı |
| `localized-shop-audit.cjs` | Başarılı |
| `account-help-audit.cjs` | Başarılı |
| `age-account-settings-audit.cjs` | Başarılı |
| `rtl-panel-art-audit.cjs` | Başarılı |
| `global-release-audit.cjs` | Başarılı |
| `gold-contrast-audit.cjs` | Başarılı |
| `edge-layout-audit.cjs` | Başarılı |
| `browser-audit.cjs` | Başarılı |
| `wheel-audio-audit.cjs` | Başarılı |
| `rewards-menu-audit.cjs` | Başarılı |
| `collections-audit.cjs` | Başarılı |
| `reference-panels-audit.cjs` | Başarısız — başlangıç kaynakta da aynı |
| `crystal-shop-audit.cjs` | Başarısız — başlangıç kaynakta da aynı |
| `expansion-audit.cjs` | Başarılı |
| `theme-gameplay-audit.cjs` | Başarılı |
| `home-icons-audit.cjs` | Başarılı |
| `reward-performance-audit.cjs` | Başarılı |
| `progression-audit.cjs` | Başarılı |
| `goals-finale-audit.cjs` | Başarılı |
| `achievements-audit.cjs` | Başarılı |
| `learning-audit.cjs` | Başarılı |
| `daily-challenge-audit.cjs` | Başarılı |
| `full-cloud-audit.cjs` | Başarılı |
| `installation-restore-audit.cjs` | Başarılı |
| `cloud-reconnect-audit.cjs` | Başarılı |
| `lesson-quest-layout-audit.cjs` | Başarılı |
| `lesson-transition-audit.cjs` | Başarılı |
| `weekly-quests-audit.cjs` | Başarılı |
| `privacy-settings-audit.cjs` | Başarılı |
| `ad-owner-audit.cjs` | Başarılı |
| `mechanic-progress-browser-audit.cjs` | Başarılı |
| `key-completion-audit.cjs` | Başarılı |
| `daily-growth-audit.cjs` | Başarılı |
| `onboarding-save-audit.cjs` | Başarılı |
| `learning-focus-audit.cjs` | Başarılı |
| `workshop-browser-audit.cjs` | Başarılı |
| `mechanic-quests-browser-audit.cjs` | Başarılı |
| `history-bound-audit.cjs` | Başarılı |
| `tablet-landscape-audit.cjs` | Başarılı |
| `reward-indicators-audit.cjs` | Başarılı |
| `obsidian-integration-audit.cjs` | Başarılı |
| `play-review-browser-audit.cjs` | Başarılı |
| `ux-protected-core.cjs` | Başarılı |
| `ui-feedback-native-audit.cjs` | Başarılı |
| `ux-feedback-audit.cjs` | Başarılı |
| `ux-wheel-matrix.cjs` | Başarılı |
| `wheel-motion-audit.cjs` | Başarılı |
| `native-haptic-player-audit.cjs` | Başarılı |
| `webview-feedback-regression.cjs` | Başarılı |
| `gameplay-fix-audit.cjs` | Başarılı |
| `tutorial-audit.cjs` | Başarılı |
| `mobile-layout-matrix.cjs` | Başarılı |
| `mobile-performance-audit.cjs` | Başarısız — stres zaman aşımı |
| `workshop-performance-audit.cjs` | Başarılı |
