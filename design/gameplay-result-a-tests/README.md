# KARA DÜĞÜM 6.60 — Oyun ve Sonuç A

Taban: `3262896` (onaylı A ana ekranı, çıkış ve başarımlar). İki yeni özgün PNG'nin SHA-256 değerleri ZIP özetleriyle eşleşti. Üçüncü ZIP'teki 03-BASARIMLAR-ONERI.png SHA-256 değeri `08de7c55d9834071d40d66d042b0caaec76a38792dbd67c46f73d9b268f22fe4`; önceki onaylı dosyayla eşleşti, mevcut başarımlar değiştirilmedi. Kaynak parçaları, temizleme koordinatları ve özetler `../gameplay-result-a-art.json` dosyasında.

- Oyun A: özgün tapınak sütunları, alt çerçeve, altın/lacivert kontrol yüzeyleri, altın tahta çerçevesi. Canlı SVG borular, gerçek tahta ve enerji kanvası korunur. Gold dışındaki beş tema kendi boru, taş, çerçeve ve ortam görünümünü korur.
- Sonuç A: özgün çerçeve, yıldız, beş istatistik kartı, dört koşul, gerçek ödül ve iki işlem düğmesi. Yıldız ve koşul hesaplaması değişmedi. Milestone ödülü ayrı gösterilir; 2× reklam yalnızca mevcut bölüm ödüllerini katlar. Web'de native reklam köprüsü yoksa düğme devre dışıdır; Android'de adReady bildirimi görünümü günceller, mevcut yeniden deneme ve native ödül makbuzu mekanizması korunur.

## Testler
- `npm test`: 300 gerçek yasal hamleyle çözüm; motor, kayıt, ekonomi, reklam, native kaynak modeli, paketleme sözleşmeleri.
- `gameplay-result-a-audit.cjs`: 625 tahta yerleşimi (25 dil × 5 boyut × 5 görünür alan); 125 sonuç yerleşimi; 15 uzun sayı vakası; gerçek tıklama, reklam hazır/hazır değil/köprü yok. Simüle sistem insetleri, RTL, kök kaydırma yok.
- `gameplay-a-result-locales.cjs`: 100 normal sonuç yerleşiminde dört koşul birlikte görünür; web reklam açıklaması 25 dilde; tekrar oynama, ilerleme ve kapatma.
- `star-celebration-658.cjs`: üç gerçek oyun tamamlamasında 1/2/3 yıldız, ilerleme ve XP tutarlı.
- `gameplay-a-energy-audit.cjs`: 6 tema × 2 donanım profili, gerçek bağlantı grafiği ve enerji kanvası, aç/kapat, kayıt/ekonomi değişmezliği. 13 korunan motor/native dosyası 3262896 ile byte eşit.
- `theme-gameplay-audit.cjs` ve `ruby-fire-preview-audit.cjs`: 1800 tema/level ve altı gerçek tema.
- `learning-audit.cjs`, `tutorial-audit.cjs`: 300 yıldız sınırı, 15 mekanik, 25 dil, 212 öğretici düzeni.
- `reward-performance-audit.cjs`, `goals-finale-audit.cjs`, `daily-challenge-audit.cjs`, `full-cloud-audit.cjs`, `play-review-browser-audit.cjs`: ödül makbuzu, günlük/normal ayrımı, satın alma hakları, 5 cihaz/4 örnek hesap, Play değerlendirme kapıları.
- `final-a-layout-audit.cjs` ve `poco-test4-layout-audit.cjs`: önceki A ekranları ve TEST5 750 yerleşim/durum vakası.
- Tarihi `energy-forged-audit.cjs` yerel Git geçmişinde dd29df6 nesnesi bulunmadığı için başlamadı. Mevcut onaylı taban ile byte eşitlik ve yeni canlı enerji denetimi ayrıca geçti.

## Tahta boyutu
20 aynı bölüm/tahta/ekran eşleştirmesinde maske ve hamleler aynı, hiç bir tahta küçülmedi. Ayrıntı: board-parity.json.

## Performans
Bölüm 152, aynı 390×780 Chromium mobil simülasyonu, 200 hamle/koşu; normal ve 4× CPU kısıtlı profiller; iki karşılaştırmalı koşu, ikinci takım ters sırada. Toplam 1600 hamle. Her koşuda 203 bağlantı güncellemesi ve 192 geometri okuması. Normal profilde p95 ~35 ms, uzun görev yok. Düşük profilde p95 ilk önce/sonra 60.0/60.7 ms, ikinci 66.5/58.8 ms. Uzun görev toplamı 8→5, en uzun görev 83→75 ms. Tekrarlanabilir belirgin bir gerileme gözlenmedi. Gerçek cihaz performansı doğrulanmadı.

Fiziksel POCO ve Android WebView çalıştırılmadı. Canlı Google Play/AdMob bağlantısı kullanılmadı. APK/AAB oluşturulmadı, main ve Google Play değiştirilmedi.
