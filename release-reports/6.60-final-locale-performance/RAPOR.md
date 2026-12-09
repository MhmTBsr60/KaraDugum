# KARA DÜĞÜM 6.60 V6 — son dil ve çizim denetimi

Taban: `a13b3c862dfa607aa3e9519846a7fa4eb8346311`. Üretim veya TEST paketi oluşturulmadı. Yeni grafik/PNG üretilmedi. Oyun kuralları, ödül, fiyat, reklam, değerlendirme, hesap ve kayıt uygulaması değiştirilmedi.

## Dil ve görünüm

- Farsça bulut kaydı başlığı: **ذخیرهٔ ابری**.
- Filipince ve Cavaca: İngilizce olarak kalan/karışık oyun, hedef, hesap ve bulut, kilit, yardım, reklam ve ödül metinleri gerçek sözlüklere bağlandı. Marka adları, sayılar ve biçim yer tutucuları korunmuştur.
- Hintçe, Marathi ve diğer diller: günlük bulmaca ve öğretici/atölye yön işaretleri fonta bağımlı olmayan geometrik işaretlerle çizilir. RTL gezinme oku ters yönlenir; atölyenin mekanik yönleri aynalanmaz.
- Hesap, günlük bulmaca, atölye ve temalarda ilgili küçük metinler 11–14 CSS px alt sınırlarına getirildi; bulut işlem düğmeleri ayrı sütunda kalır.
- Ayrıca eski yatay mağaza başlığı hatası tekrar üretildi: 844×390'da 17,7 px kutuda CJK ve Devanagari gliflerinin 20–21 px çizim alanı vardı. Başlık aynı dekor üzerinde en az 24 px gerçek satır kutusuna sahip, temel sürümde de doğrulanan sorun düzeltildi.
- Altın oyun ekranında eski sabit başlık dolgusu/asimetrik güvenli alan çakışması giderildi; 255 geometri ve gerçek dokunma örneği geçti. Sıfır inset ile eski görünüm aynıdır.
- 25 dil için 320×568, 390×844 ve 430×932 gerçek etiket/ölçü testleri; ayrıca mağaza başlığının 320×568, 390×844 ve 844×390 kontrolleri. Türkçe metin şablonları, çeviri yer tutucuları ve üç RTL dilindeki çalışma düzeni korunmuştur.
- [30 sayfalık görsel kanıt PDF'si](gorsel-dogrulama.pdf): beş önce/sonra çifti ve 25 dilde günlük bulmaca/hesap, gerçek mobil tarayıcı görüntüleri. PDF boyutu 4,09 MB.

## 885 ms takılma ve ölçüm

Önceki çok ekranlı stres denetimindeki 885 ms tekil uç değerine ait detaylı iz yoktur. Aynı 8×8 Bölüm 152 ve 2.000 hamle üzerinde kontrollü ayrıntılı izde 885 ms tekrar ortaya çıkmadı; dolayısıyla o tek olayın kesin nedeni doğrulanmadı.

Chromium 156, 360×800, DPR 2, 4× CPU yavaşlatma, 8 çekirdek/8 GB simülasyon, enerji açık, azaltılmış hareket kapalı. Her koşu 40 ısınma hamlesi ve aynı 2.000 gerçek tıklama; kaynaklar çalışma sırasında sabit tutuldu. Girdi SHA-256 `5e79f00d1b81d79035f139c4114c706b6e15870432222a886d3d0b2c5ea8de71`, son tahta SHA-256 `322afee4232cb094f35a7c72a40f3924fc87f17eba119badeb23b875e0bfdd5b` eşleşti. Kayıt yeniden açılışta korundu. Sonradan eklenen yatay mağaza başlığı, sıfır olmayan güvenli alan ve TL/JV çevirileri, ölçülen dikey Türkçe oyun sahnesinde etkin değildir.

Temel sürümde en büyük enerji çağrısı 153 ms, taş yansıması 143,8 ms, maske yenileme 135,6 ms, enerji planı 129,7 ms oldu. İzde 205 ms görevin içinde MajorGC 128,5 ms ve enerji/taş yansıması görülüyor; bunlar iç içe ölçümlerdir, toplanmaz. Ayrıca stil/yerleşim ve kompozisyon sürelerinin tamamı da izde tutuldu. İlk deneme enerji uçlarını azaltmasına rağmen genel en uzun görevi yükseltti; o denemenin sonucu seçilmedi.

Son iyileştirme: yalnız gerçek boru maskesi değişince taş maskesini yenile; tek değişen taşta komşu alanı orijinal rasterle aynı şekilde çiz, birden çok değişiklikte doğrudan tam maskeyi çiz; aynı geometri revizyonundaki akış planları için komşuluk listesini paylaş; hareketli dalganın aynı Path2D konturunu daha az ara diziyle üret; renk ve yansıma sınırlarında gereksiz geçici nesne oluşturma; değişmemiş HUD boyutu ve erişilebilirlik değerlerini tekrar yazma. Dört efekt, renkler ve taş dokuları korunmuştur.

| Metrik | a13b3c8 | Son ölçüm |
|---|---:|---:|
| Ana iş parçacığı görev p95 (ms) | 46,990 | 47,396 |
| Görev p99 (ms) | 63,263 | 62,840 |
| En uzun görev (ms, yapay GC dahil) | 256,974 | 222,585 |
| En uzun görev (yapay GC hariç) | 205,604 | 158,376 |
| 50 ms üstü görev | 1.034 | 1.062 |
| Kare aralığı p95 (ms) | 75,7 | 73,3 |
| Kare aralığı p99 (ms) | 98,4 | 95,0 |
| En uzun kare aralığı (ms) | 232,9 | 183,8 |
| Enerji RAF en uzun çağrı (ms) | 153,0 | 48,2 |
| Taş yansıması en uzun çağrı (ms) | 143,8 | 31,5 |
| Maske yenileme en uzun çağrı (ms) | 135,6 | 14,9 |
| Enerji planı en uzun çağrı (ms) | 129,7 | 23,1 |
| Toplam koşu (s) | 110,64 | 112,42 |

Kare aralığı p95/p99 ve uç gecikmeler iyileşti. 50 ms üzeri görev sayısı ve toplam süre ise azalmadı; 885 ms hatasının kesin çözüldüğü söylenemez. Ölçüm fiziksel POCO veya Android WebView performans sertifikası değildir. Ayrıntılar ve reddedilen ilk deneme: [profil JSON](profil-karsilastirma.json).


## Yerel regresyon sonuçları

| Denetim | Sonuç |
|---|---|
| `npm test` | PASS, 21 test dosyası; 300 üretilen bölüm, 300 yasal ipucu tıklaması, 300 çözüm, ödül ve ekonomi, bulut/kayıt, yerel silme, Play değerlendirme ve manifest statik kontrolleri |
| Tema gerçek oyun tahtaları | PASS, 1.800 (300 × 6); üç ekran boyutu, canlı tema değiştirme ve reload |
| Son ekran matrisi | PASS, 75 dil/boyut eşleşmesi, 525 ekran kontrolü, 0 hata |
| Gerçek metin/taşma ve günlük durumlar | PASS, 25 × 3; duraklatma, dokunma, günlük durumlar, 6 tema; iki ayrı denetim |
| Mağaza başlığı ve çeviri yer tutucuları | PASS, 75 gerçek yerleşim; yatay dahil |
| Oyun/sonuç A modeli | PASS, tüm 25 dilde gerçekleşen oyun/sonuç durumları |
| Sandık, mağaza, çark, başarımlar | PASS, 125 dil/boyut eşleşmesi ve 750 çark durumu |
| Yansıma maskesi | PASS, 90 gerçek dönüş, 48 kısmi güncelleme; tam/kısmi maske piksel alfa farkı **0** |
| Dört katmanlı enerji | PASS, altı tema, hareketli enerji/halkalar/yansıma, gerçek bağlantı kopması, sönme, geri al, açık/kapalı, bitiş, düşük donanım ve az hareket, kayıt/bakiye değişmedi |
| Günlük bulmaca | PASS, 45 tarih, 15 mekanizma, ayrı kayıt/ekonomi, tarih dönüşü ve tekrar ödül koruması |
| Tema satın alma ve gizlilik | PASS, gerçek tıklamalar; bakiye, sahiplik, kayıt, 25 dilli erişim |
| Mekanik Atölyesi | PASS, altı gerçek çözülebilir görev, oklar, klavye, kayıt kesintisi, ayrı sahiplik ve ekonomi |
| Genel dil/kayıt ve Android eşlemesi | PASS, 72 TR/EN/AR/ZH ekran, gerçek destek/hesap seçimi, yasal sayfalar, RTL/LTR |
| Güvenli alan | PASS, 255 geometri örneği, 9 telefon/tablet oranı, asimetrik inset, dokunma ve kayıt koruma |
| Normal `test:browser` | Tüm seri PASS olarak işaretlenmedi; önceki B tasarımına uyumlu hale getirilen gerçek sekme tıklaması ve düzeltmelerden sonra ilerleyen seri, eski referans paneli testi `.kdRefBanner img` ararken durdu. Yeni regresyonlar ayrı ayrı çalıştırılıp geçti. |
| Eski 2026-11 enerji denetimleri | Dört eski denetim, yerel sığ kaynak ağacında bulunmayan 2917234/dd29df6/6a22ee9/f18a62f arşiv commit'lerini istedi. Bu denetimler PASS olarak gösterilmedi. Güncel gerçek oyun/çizim denetimi eklendi ve geçti. |

Yeni standart `test:browser` kapsamına: `remaining-approved-matrix`, `remaining-fix-audit`, `final-locale-render-audit`, `gameplay-result-a-audit`, `reward-polish-audit`, `stone-stencil-equivalence`, `energy-render-regression` eklendi. Testlerde eski görünümün korunması için sahte sonuç yazılmadı; gerçek sekme tıklaması ve gerçek CSSStyleDeclaration varsayılanını simüle eden test fixture'ları kullanıldı.

Fiziksel Android testi yapılmadı. Onaylı oyun PNG/WebP dosyaları, 300 bölümün verileri, tema sahipliği kuralları, ekonomi, ödül, reklam ve kayıt kodu değiştirilmedi. Ücretli CI, APK, AAB, main birleştirmesi veya Google Play işlemi yok.
