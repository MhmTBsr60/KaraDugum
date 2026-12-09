# KARA DÜĞÜM 6.60 — Son A görsel denetimi

Taban: TEST5, `ddd6a3d`. Android paketleme yapılmadı. Yeni arayüz özgün PNG dekorasyonlarını kullanır; oyuncu verileri, kurallar, ödül hesapları ve native köprüler değiştirilmedi. Görsel kaynak özetleri `../final-a-art-manifest.json` dosyasındadır.

## Otomatik kontroller

- `npm test`: 300 seviyenin gerçek yasal ipucu hamleleriyle çözülmesi ve ilgili kayıt, ekonomi, reklam, native kaynak modeli denetimleri geçti.
- `poco-test4-layout-audit.cjs`: 750 dil/ekran/durum vakası, güvenli alan simülasyonu, gerçek kısa yol dokunuşları ve çözüm katmanı geçti.
- `viewport-containment-audit.cjs`: 100 dil ve ekran kombinasyonu, kayıt ve iç kaydırma geçti.
- `cinematic-exit-audit.cjs`: 125 dil/ekran düzeni, çıkış/vazgeç/kapat, kayıt başarısızlığı ve Geri Al geçmişi geçti.
- `home-icons-audit.cjs`: gerçek menü etkileşimi, 25 dil, rozetler, düşük donanım/hareket azaltma ve eksik görselden kurtarma geçti.
- `achievements-audit.cjs`: 12 başarım, ödül hakları, tekrar ödeme ve yarım kayıt kurtarma geçti.
- `wheel-audio-audit.cjs`, `wheel-motion-audit.cjs`: 8 ödül, 16 normal/düşük donanım dönüşü, iki reklam şartı, animasyon ve ödeme güvenliği geçti.
- `theme-gameplay-audit.cjs`, `ruby-fire-preview-audit.cjs`: 1800 temalı tahta ve gerçek tema geçişleri geçti.
- `rewards-menu-audit.cjs`, `shop-daily-clock-audit.cjs`, `reward-indicators-audit.cjs`: ödül ve mağaza ekonomisi, kayıt kesintisi ve tekrar ödeme geçti.
- `tutorial-audit.cjs`: 25 dil, 212 öğretici yerleşimi ve akış/kayıt regresyonu geçti.
- `full-cloud-audit.cjs`, `play-review-browser-audit.cjs`: 5 yalıtılmış tarayıcı cihazında/4 örnek hesapta kayıt ve bulut model denetimi, 15 yeni bölüm ve değerlendirme kapıları geçti. Canlı Play hesabı, reklam SDK ve fiziksel Android cihaz kullanılmadı.

## Performans ölçümü

Aynı 390×780 Chromium mobil simülasyonu, Bölüm 152, 200 gerçek hamle/koşu; normal ve 4× CPU yavaşlatılmış düşük donanım profili. İki önce-sonra takımı (toplam 1600 hamle). İlk takım sırasında başka denetimler de çalışıyordu; ikinci takım tek başına, ters sırada çalıştırıldı. p95/p99, en uzun tarayıcı görevi ve 50 ms üstü görev sayısı `performance.json` içindedir. Geometri okuması 192 ve bağlantı güncellemesi 203 olarak sabit kaldı. Ölçümlerde dalgalanma var; normal profilde yeni sürümde uzun görev gözlendiğinden performans eşitliği kesin olarak onaylanmadı. Boru/enerji çizim kodu değişmedi. Fiziksel POCO ve Android WebView ölçümü yapılmadı, dahili cihaz testi ayrıca gerekir.
