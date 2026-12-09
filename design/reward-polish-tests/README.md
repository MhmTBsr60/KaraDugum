# KARA DÜĞÜM 6.60 — Ödül ekranlarının görsel düzeltmesi
Taban: `0c61888`. Son istekte beş yeni ekran görüntüsü dosya olarak görünmedi; bildirilen hatalar aynı kaynakların çalışan gerçek ekranlarında yeniden oluşturuldu. Onaylı PNG'den daha önce çıkarılan dekorlar tekrar kullanıldı; yeni grafik üretilmedi. Kaynak özetleri ve katman temizleme bilgileri `../reward-polish-art.json`.

- Sandık: +20 kazanım bildirimi artık gerçek ödül satırının içinde, çerçeve ve menü düğmesi üzerinde toast yok. Eşit 7 kart, gerçek seri sayacı ve 7. gün kuponu.
- Mağaza: aynı orijinal cüzdanın boş ek bölmesi temizlendi. Kartın işlem metni ile ödül durumu ayrı alanlarda. Ödül sayacı lacivert-altın tasarımda.
- Çark: orijinal altın dış çerçeve ve merkez madalyonu, temizlenmiş lacivert dilimler, tek grup olarak dönen simge/rakam. Duruşta grup bütünü dik kalır. Kalan reklam sayısı, gerçek sonuç, tek açıklama. Eski yazı artıkları, yinelenen çerçeve ve boş işlem kutuları temizlendi. Seçim, sekiz ödül, olasılıklar, ödeme ve reklam kuralları byte düzeyinde aynı.
- Başarımlar: çift ok kaldırıldı, madalyaların çevresi transparan, iki tam satırlı portre ve kompakt yatay liste. 12 gerçek hedef, ilerleme ve ödeme hakları. Ödül özetine önceki detay bağlantısı taşındı, ayrı sabit bant kaldırıldı; yalnızca liste kayar.

## Testler
- `npm test`: 300 bölüm gerçek yasal hamlelerle çözüldü, kaynak modelleri/ekonomi/native sözleşmeler geçti.
- `reward-polish-audit.cjs`: 125 dil/ekran kombinasyonu (25×5), 750 çark durum yerleşimi; eşit sandık kartları, ayrık mağaza durumları, dik/ayrık çark simgesi ve rakamı, görünür tam kartlar, RTL ve simüle sistem güvenli alanı.
- `reward-polish-streak-audit.cjs`: 7 gerçek günlük sandık talebi, 140 kristal + 1 kupon, yeniden açmada tekrar ödeme yok; 100 çeviri/ekran bildirimi.
- `wheel-motion-audit.cjs`, `wheel-audio-audit.cjs`: 16 gerçek dönüş, sekiz sonuç, iki reklam şartı, iptal ve tekrar ödeme koruması.
- `achievements-audit.cjs`, `reward-indicators-audit.cjs`, `shop-daily-clock-audit.cjs`, `rewards-menu-audit.cjs`: gerçek 12 başarım, hazır ödül sayacı, günlük mağaza ödülü, yarım kayıt kurtarma ve haklar.
- `final-a-layout-audit.cjs` ve `poco-test4-layout-audit.cjs`: önceki 100 ekran/dil ve 125 cüzdan vakası, 750 önceki yerleşim.
- 1800 temalı tahta, öğretici, 5 örnek cihaz/4 hesap bulut modeli ve değerlendirme kapıları geçti. 12 enerji tema/profil vakası ve korunan motor/native dosyalarının byte eşitliği geçti.

## Performans
Aynı Bölüm 152; 390×780 Chromium, 200 hamle/koşu, normal ve 4× yavaşlatılmış profil, üç önce/sonra takımı, toplam 2400 hamle. İlk iki takım ön optimizasyon (ilk takım başka denetimlerle çakıştı), üçüncü takım son görsel sıkıştırma sonrası. Bütün ölçümler tutuldu: medyan p95 normal 35,2→36,1 ms, düşük 66,6→65,2 ms; p99 normal 37,2→50,7 ms, düşük 89,9→92,3 ms. Uzun görevlerde değişkenlik ve ilk düşük koşuda 501 ms uç değer var. Kesin tahta performansı eşitliği doğrulanmadı. Geometri okuma (192) ve güncelleme (203) sayıları aynı. Yeni kod motor/enerji çizim döngüsüne dokunmuyor.

4× CPU kısıtlı mağaza/çark geçişi ve gerçek 4,2 saniyelik dönüş: ilk takım açılışta gerileme gördü; yeni varlıklar yeniden sıkıştırıldı. Son takım mağaza 120→99 ms, çark 122→101 ms, sandık 153→127 ms, profil 245→209 ms (iki kareye kadar). Çark dönüş p95 18→17 ms, maksimum 50→36 ms, uzun görev yok, doğru +20 gerçek ödül. İlk/son değerlerin tamamı performance.json ve routes.json içinde.

Fiziksel POCO / gerçek Android WebView denenmedi; canlı reklam, Google Play ve üretim kayıtlarına dokunulmadı. APK/AAB yok, main yok, ücretli Actions yok.
