# KARA DÜĞÜM 6.60 V6 — Güncel referans paneli ve tarayıcı denetimleri

Taban commit: `13fba99b71bb698c9ef62bc86faf802a1b593b95`. Tüm uygulama çalışma zamanı, 300 bölüm, 6 tema, 25 dil, PNG/WebP varlıkları, oyuncu kayıt ve ekonomi kodu bayt düzeyinde değişmedi. Yalnızca test kodu, test komutu ve rapor değişti.

## Referans paneli testi — PASS
- Onaylı orijinal mağaza PNG ve 14 güncel dekor varlığı SHA-256 ile kontrol edildi. Gerçek canlı mağaza başlığı, hero, sekmeler, paket arka planları ve hediye kartı tarayıcıda yüklendi.
- B ayar tasarımı: Oyun/Hesap/Destek sekmeleri; oyun dili; ortak Ses ve Efektler kartı; gerçek ses düğmesi, ses test düğmesi, 73% ses seviyesi, titreşim aç/kapat ve ardışık native test çağrısı (sentetik köprü), Işık İzi aç/kapat; gizlilik, hesap silme ve değerlendirme erişimi. Kontroller kaldırılmadı.
- Paketler 5/15/30 ipucu için 225/600/1050 kristal; toplam 50 kupon. +25 günlük mağaza hediyesi yalnızca bir kez ödendi. Satın alınmış Gece Tapınağı yeniden ücretlendirilmedi, gerçek oyun paletine uygulandı. Yedi günlük sandık +20 kristal/+1 ipucu ve günlük görevlerin 40 kristal ödemesi ile mükerrer tıklamalar doğrulandı.
- Profil 12 başarım/stats, 3 ekran boyutu ve 6 canlı tema önizlemesi; onaylı tasarıma geri dönülmedi veya yeni tasarım üretilmedi.

## Test yürütmesi
- `npm test`: PASS, 21 çekirdek denetim; 300 bölüm, 300 gerçek yasal ipucu tıklaması ve 300 çözüm, ekonomi ve kayıt, hesap/bulut, reklam makbuzları, değerlendirme modeli.
- `npm run test:browser`, 52 önceki teste `viewport-containment-audit.cjs` eklenerek 53 test. Yeni yerel runner her dosyayı ayrı süreçte çalıştırır; bir hata diğerlerini durdurmaz; toplam çıkış kodu 1 kalır.
- 53 standart test bağımsız tek tek komutlarla ayrı izole çalışma ağacında tekrar koşturuldu. Her iki koşuda **48/53 PASS, 5/53 FAIL**; başarısızlık listeleri birebir eşleşti.
- Ek 35 eski/özel tarayıcı denetimi sınandı: **13 PASS, 22 FAIL**. Bunlar standart serinin parçası değildi; sonuçları saklanmadı.
- Chromium yerel yürütüldü, gerçek ad/Play bağlantısı veya kişisel kayıt yok. Fiziksel Android/POCO imzası veya APK/AAB işlemi yapılmadı.

## Standart seri ve ayrı çalıştırma — dosya bazında
| Test | Standart | Tek tek |
|---|---|---|
| `chapter-rendering-audit.cjs` | PASS | PASS |
| `shop-daily-clock-audit.cjs` | PASS | PASS |
| `localized-shop-audit.cjs` | PASS | PASS |
| `account-help-audit.cjs` | PASS | PASS |
| `age-account-settings-audit.cjs` | PASS | PASS |
| `rtl-panel-art-audit.cjs` | PASS | PASS |
| `global-release-audit.cjs` | PASS | PASS |
| `gold-contrast-audit.cjs` | PASS | PASS |
| `edge-layout-audit.cjs` | PASS | PASS |
| `browser-audit.cjs` | PASS | PASS |
| `wheel-audio-audit.cjs` | PASS | PASS |
| `rewards-menu-audit.cjs` | PASS | PASS |
| `collections-audit.cjs` | PASS | PASS |
| `reference-panels-audit.cjs` | PASS | PASS |
| `crystal-shop-audit.cjs` | FAIL | FAIL |
| `expansion-audit.cjs` | FAIL | FAIL |
| `theme-gameplay-audit.cjs` | PASS | PASS |
| `home-icons-audit.cjs` | PASS | PASS |
| `final-a-layout-audit.cjs` | PASS | PASS |
| `reward-performance-audit.cjs` | PASS | PASS |
| `progression-audit.cjs` | PASS | PASS |
| `goals-finale-audit.cjs` | PASS | PASS |
| `achievements-audit.cjs` | PASS | PASS |
| `learning-audit.cjs` | PASS | PASS |
| `daily-challenge-audit.cjs` | PASS | PASS |
| `full-cloud-audit.cjs` | PASS | PASS |
| `installation-restore-audit.cjs` | PASS | PASS |
| `cloud-reconnect-audit.cjs` | PASS | PASS |
| `lesson-quest-layout-audit.cjs` | FAIL | FAIL |
| `lesson-transition-audit.cjs` | PASS | PASS |
| `weekly-quests-audit.cjs` | FAIL | FAIL |
| `privacy-settings-audit.cjs` | PASS | PASS |
| `ad-owner-audit.cjs` | PASS | PASS |
| `mechanic-progress-browser-audit.cjs` | PASS | PASS |
| `key-completion-audit.cjs` | PASS | PASS |
| `daily-growth-audit.cjs` | PASS | PASS |
| `onboarding-save-audit.cjs` | PASS | PASS |
| `learning-focus-audit.cjs` | PASS | PASS |
| `workshop-browser-audit.cjs` | PASS | PASS |
| `mechanic-quests-browser-audit.cjs` | PASS | PASS |
| `history-bound-audit.cjs` | PASS | PASS |
| `tablet-landscape-audit.cjs` | PASS | PASS |
| `reward-indicators-audit.cjs` | PASS | PASS |
| `obsidian-integration-audit.cjs` | FAIL | FAIL |
| `play-review-browser-audit.cjs` | PASS | PASS |
| `remaining-approved-matrix.cjs` | PASS | PASS |
| `remaining-fix-audit.cjs` | PASS | PASS |
| `final-locale-render-audit.cjs` | PASS | PASS |
| `gameplay-result-a-audit.cjs` | PASS | PASS |
| `reward-polish-audit.cjs` | PASS | PASS |
| `stone-stencil-equivalence.cjs` | PASS | PASS |
| `energy-render-regression.cjs` | PASS | PASS |
| `viewport-containment-audit.cjs` | PASS | PASS |

### Beş standart hata (iki koşuda da aynı)
| Test | Gerçek sonuç |
|---|---|
| `crystal-shop-audit` | Yatay ekranda mağaza başlığını tüm ekran merkezine göre bekleyen eski kontrol: güncel iki sütunlu başlık için 'Brand is not centered'. |
| `expansion-audit` | Yakut Ateşi canlı boru gradyanı URL'si ile önizlemenin düz RGB rengi eşit değil; soluk eski palet beklentisi. Sonraki çark ödül kontrollerine ulaşılamadı. |
| `lesson-quest-layout-audit` | Yakut Ateşi eğitim önizlemesi düz RGB/önceki taş gradyanı, gerçek oyun yeni metal gradyanı kullanıyor; karşılaştırma eşit değil. |
| `weekly-quests-audit` | Görev ödül rozeti seçicisi iki öğe buluyor (ana menü ve başka görev girişi); Playwright strict mode hatası. Sonraki iddialar çalışmadı. |
| `obsidian-integration-audit` | Eski UX çekirdek SHA-256 sabiti onaylanmış sonraki kaynaklarla uyuşmuyor; tarayıcı aşamasına ulaşılamadı. |

### Önemli geçişler
- `viewport-containment-audit`: iki koşuda da PASS; 100 dil/ekran kombinasyonu (25×4), geçici sistem çubukları, gerçek dokunma alanı, uzun içerikte iç kaydırma, cüzdan/ilerleme korundu.
- `theme-gameplay-audit`: 1.800 oyun tahtası (300×6), tema değiştirme, kayıt yenileme.
- `remaining-approved-matrix`: 75 dil/boyut eşleşmesi, 525 ekran, sıfır hata. `final-locale-render-audit`: 25 dil × 3, gerçek metin/ok/yerleşim.
- `reward-polish-audit`: 125 dil/boyut kombinasyonu, 750 şans çarkı durumu. `stone-stencil-equivalence`: 90 gerçek dönüş, sıfır piksel alfa farkı. `energy-render-regression`: altı temada hareket, bağlantı, düşük profil, az hareket, kayıt ve cüzdan.

## Ek tarayıcı denetimleri (standart dışı, ayrı koşu)
| Test | Sonuç | Açıklama |
|---|---|---|
| `approved-layout-audit` | PASS | Tamamlandı. |
| `cinematic-exit-audit` | PASS | Tamamlandı. |
| `daily-treasure-animation` | FAIL | Yerel Playwright kayıt FFmpeg bileşeni (ffmpeg-1011) bulunamadı; video testi tamamlanamadı. |
| `daily-treasure-audit` | FAIL | Gerçek TL (Filipince) 3. gün 320×568 görünümünde uzun günlük giriş başlığı 197 px kutuda 387 px metin genişliği; kartta 159 px yatay taşma ölçüldü. Ödül miktarları değiştirilmedi; diğer ileri kontroller çalışmadı. |
| `energy-channel-audit` | FAIL | Arşiv commit'i 2917234 yerel sığ git ağacında yok. |
| `energy-finish-audit` | FAIL | Arşiv commit'i a723070 yerel sığ git ağacında yok. |
| `energy-forged-audit` | FAIL | Arşiv commit'i dd29df6 yerel sığ git ağacında yok. |
| `energy-layered-audit` | FAIL | Arşiv commit'i a87fde9 yerel sığ git ağacında yok. |
| `energy-rings-audit` | FAIL | Arşiv commit'i d6c83b3 yerel sığ git ağacında yok. |
| `energy-softglow-audit` | FAIL | Arşiv commit'i 2917234 yerel sığ git ağacında yok. |
| `energy-wave-audit` | FAIL | Arşiv commit'i 2917234 yerel sığ git ağacında yok. |
| `gameplay-a-energy-audit` | FAIL | Eski baseline pipe-flow.js dosyasının bayt bayt eşitliğini şart koşuyor; 13fba99'daki onaylı enerji optimizasyonu nedeniyle eşleşmiyor. |
| `gameplay-a-result-locales` | PASS | Tamamlandı. |
| `gameplay-fix-audit` | PASS | Tamamlandı. |
| `light-trace-audit` | FAIL | Arşiv commit'i e9d33bd yerel sığ git ağacında yok. |
| `light-visible-audit` | FAIL | Kaldırılmış dokunma parlaması kdLightFeedback API'sini arıyor; güncel boru içi enerjiyle uyumsuz. |
| `locale-visual-audit` | FAIL | Eski günlük ödül dekorunun daily-treasure-chest.webp dosyasını bekliyor; güncel V6 görseli farklı. |
| `pipe-energy-strength` | FAIL | f18a62f arşiv worktree oluşturulamadı. |
| `pipe-flow-audit` | FAIL | Eski UX çekirdeğinin kaynak özeti eşleşmiyor; tarayıcı aşamasına ulaşmadı. |
| `pipe-geometry-cache-audit` | PASS | Tamamlandı. |
| `poco-energy-audit` | FAIL | Arşiv commit'i 6a22ee9 yerel sığ git ağacında yok. |
| `poco-login-recovery` | FAIL | Kurumsal Chromium file:// gezinmesini engelliyor (ERR_BLOCKED_BY_ADMINISTRATOR). |
| `poco-runtime-audit` | FAIL | Eski kdLightFeedback API'si yok; boru içi enerji sistemiyle uyumsuz. |
| `poco-test4-layout-audit` | FAIL | Bölge listesi/seri kartlarının #kdShell konteynerinde 4 px dikey taşma; yeni viewport denetiminde tüm erişilebilir kontroller geçti. |
| `reward-polish-streak-audit` | PASS | Tamamlandı. |
| `ruby-fire-preview-audit` | PASS | Tamamlandı. |
| `seven-screen-mobile-audit` | FAIL | Türkçe 320 px çark görünümünde eski test belge taşmasını 4 px ölçtü; yeni viewport denetimi geçti. |
| `star-celebration-658` | PASS | Tamamlandı. |
| `temple-rewards-layout-audit` | FAIL | 275 alt kontrol hatası: eski mağaza/tema seçicisi null (200), sandıkta 33×44 px geri düğmesi (50), çark kontrolleri (25). Gerçek geometrik bulgular ayrıca incelenmeli. |
| `theme-purchase-audit` | PASS | Tamamlandı. |
| `tutorial-audit` | PASS | Tamamlandı. |
| `ux-feedback-audit` | PASS | Tamamlandı. |
| `ux-wheel-matrix` | FAIL | Türkçe 844×390 yatay ekranında çark kontrolünün altı 428,9 px; ekrandan taşma. Yeni test iç kaydırma ile erişimi doğrulasa da başlangıçta görünür değil. |
| `webview-feedback-regression` | PASS | Tamamlandı. |
| `wheel-motion-audit` | PASS | Tamamlandı. |

**Görsel riskler:** Filipince günlük giriş başlığı küçük ekranda taşabiliyor; eski ek testler de bölge/çarkın bazı ekran oranlarında 4 px taşma ve bazı sandık düğme genişliği bulguları bildirdi. Yeni viewport testi iç kaydırmayla gerçek erişimi doğruluyor; farklı testler farklı koşul/ölçüt denetlemektedir. Bunları eski seçici hatalarıyla karıştırmamak gerekiyor. Bu görevde kullanıcı yalnızca referans testi uyarlamasını istediği için oyun kaynaklarına müdahale edilmedi.


## Ek tarayıcı performans denetimleri
| Test | Sonuç | Açıklama |
|---|---|---|
| `energy-finish-performance` | FAIL | Eski file:// girişini Chromium yönetici politikası engelledi. |
| `energy-forged-performance` | FAIL | Eski file:// girişini Chromium yönetici politikası engelledi. |
| `final-a-perf` | PASS (tekrar) | İlk çağrıda zorunlu staged URL/çıktı argümanları eksikti; gerçek localhost kaynağı ve çıktı yolu verilerek tekrar çalıştırıldı: PASS, normal ve düşük donanım profilleri, 200’er hamle. |
| `mobile-performance-audit` | PASS | 145 sahne, 3 sentetik cihaz profili, 2.000 hamle ve yeniden yükleme, sıfır hata; kaynaklar çalışma boyunca aynı. |
| `mobile-wheel-route-profile` | PASS | Gerçek zamanlı geçiş/çark kontrolleri tamamlandı. |
| `obsidian-performance-audit` | FAIL | Arşiv 40b165e kaynağında beklenen index.html yok. |
| `performance-benchmark` | PASS | Yerel ölçüm tamamlandı. |
| `performance-first-session-659` | PASS | İlk oturum, dört öğretici adımı ve yeniden yükleme tamamlandı. |
| `pipe-flow-performance` | FAIL | Eski file:// girişini Chromium yönetici politikası engelledi. |
| `pipe-soak-profile` | PASS | 2.000 gerçek tıklama, önceki giriş ve son tahta SHA-256 ile aynı, kayıt yeniden açılışta korundu. |
| `poco-energy-performance` | FAIL | Eski file:// girişini Chromium yönetici politikası engelledi. |
| `shop-entry-profile` | PASS | Normal/düşük donanım mağaza ölçüm örnekleri tamamlandı. |
| `workshop-performance-audit` | FAIL | 12 sahneden 6 altın sahnesi tamamlandı; 6 Ruby sahnesinde test eski akışla gizli tema düğmesine tıklamaya çalıştığı için 30 sn zaman aşımı. |
| `mobile-layout-matrix` | FAIL | 108/108 profil, 1.854 kontrol: 1.530 PASS, 324 FAIL. Eski gizlilik düğmesi oyun sekmesinde aranıyor (108); eski görev başlığının seçicisi boş (216). Bu 108 ayar hatasının 24 yatay profilde ek olarak ilk görünümde kontrol taşması/hit uyuşmazlığı var. İç kaydırma ile erişim ve ilk görünüm geometrisi ayrı ölçütler. 0 sayfa hatası, 0 dış ağ çağrısı. |

**Nihai kapsam:** 102 farklı yerel tarayıcı/performans test dosyası (53 standart + 35 ek tarayıcı + 14 ek profil/matris). Zorunlu parametrelerle başarılı yeniden çalıştırma dahil 68 PASS, 34 FAIL/engellendi. Standart 53 test iki kez (bağımsız ve standart komutla) çalıştırıldı. İlk `final-a-perf` çağrısının başarısızlığı ayrıca kaydedildi.

### Android / APK gerektirenler
Aşağıdaki 9 test yalnızca mevcut cihaz veya APK ile çalışır; APK üretmeme sınırı ve bu yerel tarayıcı görevinin kapsamı nedeniyle çalıştırılmadı. PASS sayılmadılar.
- `apk-tutorial-delivery-audit.cjs`
- `energy-channel-webview.cjs`
- `energy-layered-webview.cjs`
- `energy-rings-webview-performance.cjs`
- `energy-rings-webview.cjs`
- `energy-softglow-webview.cjs`
- `energy-wave-webview.cjs`
- `locale-visual-webview.cjs`
- `poco-energy-webview.cjs`

## Koruma
Yeni grafik üretimi, uygulama kaynaklarına müdahale, APK, AAB, ücretli GitHub Actions, main değişikliği veya Google Play işlemi yapılmadı. Gerçek Android cihaz testi değildir.
