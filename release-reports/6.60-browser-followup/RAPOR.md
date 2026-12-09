# KARA DÜĞÜM 6.60 · Tarayıcı regresyon denetimi

**102 testten 98 geçti, 4 kaldı.** Önceki 34 başarısız veya engellenmiş testten 30 geçti. Oyun kaynaklarının commit'i `5ca354d`.

Başlangıç kaynağı `b855c41`. Önceki envanterdeki 102 benzersiz test dosyası, yerel Chromium ve geçici test kayıtlarıyla çalıştırıldı. Aynı dosyanın tekrarları sayıya bir kez dahil edildi. Son durum son çalıştırmanın sonucudur.

[Gerçek oyun ekranlarının önce/sonra karşılaştırması (PDF)](ekranlar.pdf) · [Tekil sonuçlar (JSON)](sonuclar.json)

## Ekran kanıtları

- Filipince, 3. gün, 320 × 568. Başlık kartın sınırını 159 piksel aşıyordu. İki satırlı yerleşimde yatay taşma 0 piksel. Cava dilinin uzun başlığı da yedi günlük matriste kontrol edildi.
- B ayarları, 844 × 390. Ses sürgüsünün alt kenarı önce 428,92 pikseldi. Yeni iki sütunlu yerleşimde ses, titreşim ve Işık İzi aynı görünümde erişilebilir. Yatay çark ayrı karede gösterildi. 320 × 568 çarkta kapatma alanının sağ taşması 4 pikselden 0 piksele indi.
- Yakut Ateşi, Bölüm 23. Ders önizlemesi düz renk kullanıyordu. Ders ile oynanabilir tahta artık aynı yönlü boru gradyanını ve lav yüzeyini kullanıyor. Oyun ve ders ekranları ayrı çekildi.

## Önceki 34 sonucun sınıflandırması

| Test | Önceki engel | Müdahale / denetim | Son durum |
|---|---|---|---|
| `crystal-shop-audit` | Eski yerleşim beklentisi | Mağaza başlığı yatay düzende kendi sütununun merkezinde ölçülüyor. Bakiye ve satın alma kontrolleri aynı. | Geçti |
| `expansion-audit` | Görsel hata ve test beklentisi | Yakut önizlemesi gerçek boru malzemesini kullanıyor. Eşleştirme aynı yönlü gradyan üzerinden yapılıyor. Sekiz bonus ödül ve eski kayıt ödemesi ayrıca sınanıyor. | Geçti |
| `lesson-quest-layout-audit` | Görsel hata | Yakut ders tahtasındaki lav dokusu ve boru gradyanı oyundan farklıydı. Taş dönünce doğru yönün gradyanı ve renk durakları da denetleniyor. | Geçti |
| `weekly-quests-audit` | Eski seçici | İki görev girişi arasında ana menünün gerçek ödül rozeti seçiliyor. Günlük/haftalık hak ayrımı ve tek ödeme iddiaları çalışıyor. | Geçti |
| `obsidian-integration-audit` | Eski kaynak koruma referansı | Oyun çekirdeği ve korunan dosyaların özetleri istenen sabit b855c41 ağacından alındı. Durum, geometri, dokunma ve ödül iddiaları bağımsız. | Geçti |
| `daily-treasure-animation` | Ortam eksikliği ve görsel hata | Yerel Playwright FFmpeg kuruldu. Madeni ışığın üstte görünmesi sağlandı. Açılışın bekleme durumu bir gözlemciyle yakalanıyor. | Geçti |
| `daily-treasure-audit` | Görsel hata | Filipince başlık iki satıra yerleşiyor. Daha sonraki Cava dili başlık taşması da düzeltildi. Yedi ödül ve çift ödeme engeli korunuyor. | Geçti |
| `energy-channel-audit` | Arşiv bağımlılığı ve eski tasarım | Kaynak kilidi onaylı sürüme taşındı. Kanal genişliği, bağlı ağ, hareket ve düşük donanım davranışı güncel profile göre ölçülüyor. | Geçti |
| `energy-finish-audit` | Arşiv bağımlılığı ve eski tasarım | Metal, taş yansıması ve kıvrım halkası ayrı inceleniyor. Halka alfa tavanı onaylı POCO çizicisindeki değerle eşleştirildi. | Geçti |
| `energy-forged-audit` | Arşiv bağımlılığı ve eski tasarım | Dört katman, yönlü yansıma ve biten dalga onaylı oyun çekirdeğine karşı sınanıyor. | Geçti |
| `energy-layered-audit` | Arşiv bağımlılığı ve eski tasarım | Ayrı kanal, tepe, halka ve kalıcı ışık kontrolleri güncel dört katmanlı çiziciyle çalışıyor. | Geçti |
| `energy-rings-audit` | Arşiv bağımlılığı ve eski tasarım | Gerçek kıvrımlarda güncel halka profili, büyüme, saydam merkez, dış kenar ve yüzey belleği ölçülüyor. | Geçti |
| `energy-softglow-audit` | Arşiv bağımlılığı ve eski tasarım | Kıvrım halkasının güncel profili ve alfa aralığı kullanılıyor. Fırça kenarlarının dereceli geçişi korunuyor. | Geçti |
| `energy-wave-audit` | Arşiv bağımlılığı ve eski tasarım | Bilinen bağlantı oluşturan taş üzerinden dalganın yol boyunca ilerlemesi ve bitişi ölçülüyor. | Geçti |
| `gameplay-a-energy-audit` | Eski kaynak koruma referansı | Onaylı A oyun ekranı için enerji, ödeme ve kayıt kaynaklarının sabit karşılaştırma noktası b855c41. | Geçti |
| `light-trace-audit` | Kullanımdan kalkmış tanılama | Güncel test bekletme/bırakma, tek hamle, bağlanma, geri alma, kapatma ve eski native çizicinin çağrılmamasını denetliyor. Eski köprü testleri --legacy-tap-light ile saklanıyor. | Geçti |
| `light-visible-audit` | Kullanımdan kalkmış tanılama | Üç ekran ve iki profilde gerçekten çizilen piksel farkı ölçülüyor. Aynı karede saydam katman negatif kontrol. Eski tanılama senaryoları arşiv girişinde duruyor. | Geçti |
| `locale-visual-audit` | Eski görsel beklentisi | Güncel günlük ödül panosu, birleşik ana menü, mağaza resmi ve canlı sekme metni doğrulanıyor. 25 dil ve altı temanın görsel/durum karşılaştırmaları korunuyor. | Geçti |
| `pipe-energy-strength` | Arşiv bağımlılığı ve eski karşılaştırma | Onaylı sürüm ile aynı geometri ve hareket evresinde ölçüm. Tema bazında yoğunluk, metal kontrastı ve yansıma alanı karşılaştırılıyor. Eski kontrast tasarımı --original-contrast ile erişilebilir. | Geçti |
| `pipe-flow-audit` | Eski koruma ve katman beklentisi | İç boru sınırı testi kalıcı ışık katmanını ayrı ölçüyor. Tam dalga, kopma, 300 ağ ve kayıt kontrolleri ayrıca çalışıyor. | Geçti |
| `poco-energy-audit` | Arşiv bağımlılığı | Onaylı üretim dışı kaynak kilidiyle normal, hafif ve azaltılmış hareket profillerinde gerçek tahta kullanılıyor. | Geçti |
| `poco-login-recovery` | Test ortamı | Çevrimdışı tarayıcıda paket içi varlıklar diskten sunuluyor. navigator.onLine, kesilen yazma, yeniden açma ve ikinci ödemeyi engelleme kontrol ediliyor. | Geçti |
| `poco-runtime-audit` | Kullanımdan kalkmış tanılama | Gerçek enerji çizicisiyle 24 tema/donanım/köprü kombinasyonu, geri alma, sekiz eski çark kayıt durumu ve 25 dil. Önceki tanılama arşiv girişinde. | Geçti |
| `poco-test4-layout-audit` | Görsel hata ve engellenen dokunma | Bölge sayfasının fazladan alt dolgusu azaltıldı. 320 pikselde Tamilce reklam başlığı 30 ipucunun satın alma düğmesine kadar uzanıyordu. Aynı anlamdaki kısa Tamilce başlıkla dokunma alanı ayrıldı. | Geçti |
| `seven-screen-mobile-audit` | Görsel hata | 320 px telefonda çark kapatma düğmesi kartı sağdan 4 px aşıyordu. 44 px hedef kartın içine alındı. | Geçti |
| `temple-rewards-layout-audit` | Eski seçici ve görsel hata | Mağazanın üç işlevsel teklifini birleşik PNG üzerindeki gerçek başlık, düğme ve resim alanlarıyla ölçüyor. Sandık geri düğmesi genişletildi. | Geçti |
| `ux-wheel-matrix` | Görsel hata ve eski çark beklentileri | 844×390 ekranında 429 px alt koordinatı ayarlar ses sürgüsüne aitti. B düzeninin yatay kontrolleri iki sütuna alındı. Çark ve ayarlar ayrı sınanıyor. Çarkın küçük ipucu ve boş dilim etiketleri büyütüldü. Sekiz simge, dinamik etiketler ve gizli kristal biriminin anlamı ayrı doğrulanıyor. | Geçti |
| `energy-finish-performance` | Ortam ve performans | Yerel HTTP üzerinden gerçek 7×7/8×8 tamamlanma dalgası. Tuval çizimi için 16 ms p95 eşiği korunuyor. | Kaldı |
| `energy-forged-performance` | Ortam ve performans | Yükleme engeli giderildi. İşlemci yavaşlatması ve aynı 16 ms p95 ölçütüyle metal/enerji yükü ölçülüyor. | Kaldı |
| `obsidian-performance-audit` | Eksik arşiv ve tarihsel kıyas | 40b165e kaynağı yerel Git geçmişine getirildi. Eski ve güncel sahnelerle karşılaştırma deneniyor. | Geçti |
| `pipe-flow-performance` | Ortam ve performans | Yerel giriş ve güncel düşük donanım profili. Boşta çizim olmaması, bitiş ve kare bütçesi korunuyor. | Kaldı |
| `poco-energy-performance` | Ortam ve performans | POCO için hafif profil ve normal profilde 4× CPU yavaşlatmasıyla test. Fiziksel cihaz ölçümü yok. | Kaldı |
| `workshop-performance-audit` | Eski gezinme akışı | Atölye denetimi satın alınmış Yakut temasını görünür Temalar sekmesi üzerinden uyguluyor. | Geçti |
| `mobile-layout-matrix` | Eski B sekmesi / başlık ve yatay yerleşim | Gizlilik işlevi Destek sekmesinde, görev başlığı ve iki dönem etiketi kendi alanlarında denetleniyor. Geometri ve merkezden dokunma denetimleri korunuyor. Kısa yatay ekranda ayar başlığı ile sekmeler aynı satırda. Görev başlığı, geniş sütundaki başlık alanına göre boyutlanıyor. | Geçti |

## 102 ayrı test sonucu

| No | Dosya (tests/*.cjs) | Grup | Önce | Son | Süre (sn) |
|---:|---|---|---|---|---:|
| 1 | `chapter-rendering-audit` | standart | Geçti | **Geçti** | 7.5 |
| 2 | `shop-daily-clock-audit` | standart | Geçti | **Geçti** | 9.3 |
| 3 | `localized-shop-audit` | standart | Geçti | **Geçti** | 30.2 |
| 4 | `account-help-audit` | standart | Geçti | **Geçti** | 9.1 |
| 5 | `age-account-settings-audit` | standart | Geçti | **Geçti** | 73.7 |
| 6 | `rtl-panel-art-audit` | standart | Geçti | **Geçti** | 3.7 |
| 7 | `global-release-audit` | standart | Geçti | **Geçti** | 9.3 |
| 8 | `gold-contrast-audit` | standart | Geçti | **Geçti** | 6.8 |
| 9 | `edge-layout-audit` | standart | Geçti | **Geçti** | 29.4 |
| 10 | `browser-audit` | standart | Geçti | **Geçti** | 40.0 |
| 11 | `wheel-audio-audit` | standart | Geçti | **Geçti** | 3.6 |
| 12 | `rewards-menu-audit` | standart | Geçti | **Geçti** | 8.9 |
| 13 | `collections-audit` | standart | Geçti | **Geçti** | 13.9 |
| 14 | `reference-panels-audit` | standart | Geçti | **Geçti** | 15.1 |
| 15 | `crystal-shop-audit` | standart | Başarısız/engelli | **Geçti** | 14.2 |
| 16 | `expansion-audit` | standart | Başarısız/engelli | **Geçti** | 154.1 |
| 17 | `theme-gameplay-audit` | standart | Geçti | **Geçti** | 101.5 |
| 18 | `home-icons-audit` | standart | Geçti | **Geçti** | 18.3 |
| 19 | `final-a-layout-audit` | standart | Geçti | **Geçti** | 242.1 |
| 20 | `reward-performance-audit` | standart | Geçti | **Geçti** | 10.9 |
| 21 | `progression-audit` | standart | Geçti | **Geçti** | 7.2 |
| 22 | `goals-finale-audit` | standart | Geçti | **Geçti** | 10.0 |
| 23 | `achievements-audit` | standart | Geçti | **Geçti** | 5.8 |
| 24 | `learning-audit` | standart | Geçti | **Geçti** | 20.1 |
| 25 | `daily-challenge-audit` | standart | Geçti | **Geçti** | 63.3 |
| 26 | `full-cloud-audit` | standart | Geçti | **Geçti** | 68.1 |
| 27 | `installation-restore-audit` | standart | Geçti | **Geçti** | 14.7 |
| 28 | `cloud-reconnect-audit` | standart | Geçti | **Geçti** | 10.4 |
| 29 | `lesson-quest-layout-audit` | standart | Başarısız/engelli | **Geçti** | 124.4 |
| 30 | `lesson-transition-audit` | standart | Geçti | **Geçti** | 18.1 |
| 31 | `weekly-quests-audit` | standart | Başarısız/engelli | **Geçti** | 82.8 |
| 32 | `privacy-settings-audit` | standart | Geçti | **Geçti** | 88.2 |
| 33 | `ad-owner-audit` | standart | Geçti | **Geçti** | 33.2 |
| 34 | `mechanic-progress-browser-audit` | standart | Geçti | **Geçti** | 62.1 |
| 35 | `key-completion-audit` | standart | Geçti | **Geçti** | 18.2 |
| 36 | `daily-growth-audit` | standart | Geçti | **Geçti** | 58.3 |
| 37 | `onboarding-save-audit` | standart | Geçti | **Geçti** | 13.3 |
| 38 | `learning-focus-audit` | standart | Geçti | **Geçti** | 108.3 |
| 39 | `workshop-browser-audit` | standart | Geçti | **Geçti** | 66.9 |
| 40 | `mechanic-quests-browser-audit` | standart | Geçti | **Geçti** | 22.5 |
| 41 | `history-bound-audit` | standart | Geçti | **Geçti** | 23.4 |
| 42 | `tablet-landscape-audit` | standart | Geçti | **Geçti** | 450.2 |
| 43 | `reward-indicators-audit` | standart | Geçti | **Geçti** | 48.6 |
| 44 | `obsidian-integration-audit` | standart | Başarısız/engelli | **Geçti** | 282.8 |
| 45 | `play-review-browser-audit` | standart | Geçti | **Geçti** | 58.7 |
| 46 | `remaining-approved-matrix` | standart | Geçti | **Geçti** | 267.5 |
| 47 | `remaining-fix-audit` | standart | Geçti | **Geçti** | 419.1 |
| 48 | `final-locale-render-audit` | standart | Geçti | **Geçti** | 276.8 |
| 49 | `gameplay-result-a-audit` | standart | Geçti | **Geçti** | 168.8 |
| 50 | `reward-polish-audit` | standart | Geçti | **Geçti** | 108.6 |
| 51 | `stone-stencil-equivalence` | standart | Geçti | **Geçti** | 37.4 |
| 52 | `energy-render-regression` | standart | Geçti | **Geçti** | 29.2 |
| 53 | `viewport-containment-audit` | standart | Geçti | **Geçti** | 115.6 |
| 54 | `approved-layout-audit` | ek tarayıcı | Geçti | **Geçti** | 235.9 |
| 55 | `cinematic-exit-audit` | ek tarayıcı | Geçti | **Geçti** | 26.6 |
| 56 | `daily-treasure-animation` | ek tarayıcı | Başarısız/engelli | **Geçti** | 20.1 |
| 57 | `daily-treasure-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 359.5 |
| 58 | `energy-channel-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 25.3 |
| 59 | `energy-finish-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 24.1 |
| 60 | `energy-forged-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 23.5 |
| 61 | `energy-layered-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 24.4 |
| 62 | `energy-rings-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 26.8 |
| 63 | `energy-softglow-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 23.4 |
| 64 | `energy-wave-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 23.6 |
| 65 | `gameplay-a-energy-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 7.8 |
| 66 | `gameplay-a-result-locales` | ek tarayıcı | Geçti | **Geçti** | 34.5 |
| 67 | `gameplay-fix-audit` | ek tarayıcı | Geçti | **Geçti** | 123.7 |
| 68 | `light-trace-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 21.3 |
| 69 | `light-visible-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 64.5 |
| 70 | `locale-visual-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 761.9 |
| 71 | `pipe-energy-strength` | ek tarayıcı | Başarısız/engelli | **Geçti** | 181.1 |
| 72 | `pipe-flow-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 28.1 |
| 73 | `pipe-geometry-cache-audit` | ek tarayıcı | Geçti | **Geçti** | 41.1 |
| 74 | `poco-energy-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 23.4 |
| 75 | `poco-login-recovery` | ek tarayıcı | Başarısız/engelli | **Geçti** | 26.0 |
| 76 | `poco-runtime-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 109.9 |
| 77 | `poco-test4-layout-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 66.8 |
| 78 | `reward-polish-streak-audit` | ek tarayıcı | Geçti | **Geçti** | 50.8 |
| 79 | `ruby-fire-preview-audit` | ek tarayıcı | Geçti | **Geçti** | 140.9 |
| 80 | `seven-screen-mobile-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 175.8 |
| 81 | `star-celebration-658` | ek tarayıcı | Geçti | **Geçti** | 22.1 |
| 82 | `temple-rewards-layout-audit` | ek tarayıcı | Başarısız/engelli | **Geçti** | 174.5 |
| 83 | `theme-purchase-audit` | ek tarayıcı | Geçti | **Geçti** | 179.8 |
| 84 | `tutorial-audit` | ek tarayıcı | Geçti | **Geçti** | 582.4 |
| 85 | `ux-feedback-audit` | ek tarayıcı | Geçti | **Geçti** | 35.0 |
| 86 | `ux-wheel-matrix` | ek tarayıcı | Başarısız/engelli | **Geçti** | 46.4 |
| 87 | `webview-feedback-regression` | ek tarayıcı | Geçti | **Geçti** | 12.3 |
| 88 | `wheel-motion-audit` | ek tarayıcı | Geçti | **Geçti** | 40.0 |
| 89 | `energy-finish-performance` | performans | Başarısız/engelli | **Kaldı** | 13.5 |
| 90 | `energy-forged-performance` | performans | Başarısız/engelli | **Kaldı** | 13.4 |
| 91 | `final-a-perf` | performans | Geçti | **Geçti** | 109.2 |
| 92 | `mobile-performance-audit` | performans | Geçti | **Geçti** | 367.4 |
| 93 | `mobile-wheel-route-profile` | performans | Geçti | **Geçti** | 36.2 |
| 94 | `obsidian-performance-audit` | performans | Başarısız/engelli | **Geçti** | 325.5 |
| 95 | `performance-benchmark` | performans | Geçti | **Geçti** | 19.9 |
| 96 | `performance-first-session-659` | performans | Geçti | **Geçti** | 22.7 |
| 97 | `pipe-flow-performance` | performans | Başarısız/engelli | **Kaldı** | 13.6 |
| 98 | `pipe-soak-profile` | performans | Geçti | **Geçti** | 159.1 |
| 99 | `poco-energy-performance` | performans | Başarısız/engelli | **Kaldı** | 14.0 |
| 100 | `shop-entry-profile` | performans | Geçti | **Geçti** | 99.0 |
| 101 | `mobile-layout-matrix` | yardımcı matris | Başarısız/engelli | **Geçti** | — |
| 102 | `workshop-performance-audit` | yardımcı matris | Başarısız/engelli | **Geçti** | — |

Önceki engeller için ilk test çıktıları [temel sürümün raporunda](../6.60-reference-browser-audit/RAPOR.md) yer alır. JSON dosyasında bu turdaki ilk çalıştırma ve tekrarların çıkış durumları bulunur.

## Çalışma koşulları ve kayıt güvenliği

- Yerel Chromium 156, dokunma ve ekran boyutu emülasyonu kullanıldı. Android cihazı, Android System WebView ve fiziksel GPU ölçümü bu raporun kapsamı dışında.
- 53 standart tarayıcı dosyası, 35 ek tarayıcı dosyası, 12 performans dosyası ve iki yardımcı matris ayrı giriş noktalarından çağrıldı. İlk çalıştırma ile son tekrarı farklı olan dosyalarda JSON ilk çıkış kodunu da içerir. Çarkın ödül çizimi ile kısa Tamilce metnin dışında dosyaların tüm baytları temele karşı doğrulandı. Çark çizimi de sabit düzeltme revizyonuna karşı doğrulandı. Değişikliklerden etkilenen denetimler ve kaynak parmak izi değiştiği için geçersizleşen koşular tekrarlandı.
- 150 dil/tema durumunda aynı tahta, kayıt ve bağlantılar karşılaştırıldı. Eğitim regresyonu 300 bölümde taş dizisini, geri alma geçmişini, oyun durumunu ve taş DOM kimliğini denetledi. Ödül ve satın alma senaryoları tarayıcının geçici test kayıtlarını kullandı.
- Eski dokunma parlamasına ait üç testin asıl sürümleri `--legacy-tap-light` ile korunuyor. Bu üç arşiv senaryosu 102 güncel sonuca dahil edilmedi. Desteklenen çizicide pozitif ve negatif piksel karşılaştırması, Işık İzi kapalıyken tuvalin kaldırılması, gerçek hamle ve geri alma bağımsız ölçüldü.
- `index.html`, `pipe-flow.js`, özgün görsel dosyaları, kayıt ve bulut modülleri temel commit ile aynı. Çark değişikliği ödül etiketlerinin SVG çizimine ait. Ödül seçimi, hak, ödeme ve yeniden açılış akışlarında kaynak farkı yok.
- 108 satırlık yerleşim matrisinde 1.854/1.854 kontrol geçti. Koşu boyunca HTML, JS ve CSS özetleri sabit kaldı. 750 POCO yerleşim/durum senaryosu, 750 çark durumu ve ayrı 100 dil/ekran taşma senaryosu geçti.
- İlave olarak standart `npm test` çalıştırıldı. Eşzamanlı ilk koşu 15 saniyelik VM sınırına takıldı. Yalıtılmış koşu aynı sınırla çıkış kodu 0 verdi. Tam çözüm, ipucu maliyeti, bulut, silme ve değerlendirme sistemi denetimleri dahildir.
- [Görsel ve kaynak bütünlüğü](koruma.json) 787 sürüm kontrollü görsel dosyasını kapsar.

## Başarısız performans ölçümleri

Bölüm 76, 7 × 7 tahta, tamamlanma dalgası, 53 bağlantı. Dört dosya aynı Canvas çizim bütçesini ayrı ayrı denetliyor. Aşağıdaki sütunlar sınırın aşıldığı ilk senaryoya aittir. 8 × 8 ve sonraki denetimler bu dört dosyada bu koşunun sonucu olarak sayılmadı.

| Dosya | Paylaşımlı koşuda p95 | Tek başına p95 | Tek başına en uzun çizim |
|---|---:|---:|---:|
| `energy-finish-performance` | 66.4 | 29.1 | 43.2 |
| `energy-forged-performance` | 79.9 | 19.3 | 52.1 |
| `pipe-flow-performance` | 252.8 | 16.6 | 61.0 |
| `poco-energy-performance` | 30.9 | 21.0 | 57.9 |

Başlangıç sürümünün aynı web kaynaklarıyla yalıtılmış kıyasta çizim p95 süresi 22.0 ms ölçüldü. Bu sınır aşımı temel sürümde de yeniden üretildi. Ölçüm, fiziksel cihazdaki kare hızını veya tek başına renderer içindeki maliyet dağılımını belirlemiyor.

Bağımsız mobil stres testinin ilk denemesi 900 saniyelik koşu sınırına ulaştı. Aynı sınır ve profillerle tek başına tekrarlandı. Sonuç ve ölçüm ayrıntıları [performans JSON dosyasında](performans.json).

Mobil stres testinde 145 sahne tamamlandı. Bölüm 152'de gönderilen 2.000 girdinin tamamı hamleye dönüştü ve yeniden yüklemede aynı tahta geri geldi. Sentetik 4× profilde bu örneklemin en uzun tarayıcı görevi 243 ms, uzun görev sayısı 1.213 oldu. Bunlar Canvas çizim p95 ölçümünden ayrı değerlerdir. Kale/taş görselleri, Işık İzi katmanları ve kare bütçesi bu testleri geçirmek için azaltılmadı.
