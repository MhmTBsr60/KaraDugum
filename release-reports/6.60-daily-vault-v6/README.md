# KARA DÜĞÜM 6.60 — Onaylanan V6 günlük ödül tasarımı

- Temel kaynak: `52eaeb68eadbaeb561c1f97bfa81f4440a37212a` (6.60/123).
- Onaylanan tasarım kaynak commit'i: `42af032`.
- Kapsam: yalnızca günlük giriş penceresi ve görsel regresyon testi. `index.html`, ödül makbuzu, bulut modeli, kayıt anahtarları, Android kimliği ve reklam yapılandırması değişmedi.
- Dokuz yeni WebP görseli; çerçeve, gerçekçi kristal, kupon, sandık ve TAMAM düğmesi. Metinler gerçek günlük ödülün makbuzundan ve mevcut ekonomiden okunur; dekoratör depolamaya yazmaz.
- Pencere yüksekliği oyun görünümünün %60'ı; üst ve alt boşluklar %20. Çok kısa yatay ekranlarda içerik gerektiğinde pencere içinde kaydırılabilir.

## Ödül takvimi

| Gün | Kristal | İpucu kuponu |
|---:|---:|---:|
| 1 | 5 | 0 |
| 2 | 10 | 0 |
| 3 | 0 | 1 |
| 4 | 15 | 0 |
| 5 | 20 | 0 |
| 6 | 0 | 1 |
| 7 | 50 | 0 |
| **Toplam** | **100** | **2** |

## Kaynak doğrulaması ve test yöntemi

Mevcut `scripts/verify-rc-assets.py --stage` ile geçici dizine alınan gerçek oyun web dosyaları Chromium üzerinden çalıştırıldı. Onaylanan tarayıcı önizlemesindeki 12 tasarım dosyası (mevcut kasa görseli dahil) kaynak ve hazırlanan dosyalarla bayt düzeyinde aynı. Toplam 72 oyun web dosyası hazırlandı; bu işlemin APK/AAB derlemesiyle ilgisi yoktur.

`npm test`: başarılı (300 bölüm, ipucu, çözüm, bulut modeli, ekonomi, kayıt ve diğer mevcut kaynak regresyonları).

Günlük ödül testinde yapay kayıtlar yalnızca yalıtılmış tarayıcı oturumlarında kullanıldı; gerçek oyuncu verilerine dokunulmadı.

| Kontrol | Sonuç |
|---|---|
| Yedi ayrı gün, ödül miktarı ve yeniden yüklemede çift ödeme | 7/7 başarılı |
| V6 metin sınırları, görseller ve üst-alt boşluk | 42/42 başarılı (7 gün × 6 ekran boyutu) |
| 25 dil, 3. ve 7. gün, 6 ekran boyutu | 300/300 başarılı |
| Mevcut oyuncunun aktif bulmacası, hamleleri, Geri Al, tema hakkı, ilerleme, dil ve bakiye | Başarılı |
| Çevrimdışı aynı gün / tarihi geri alma / tekrar doğru tarihe gelme | Başarılı |
| Yedi günlük döngü, gün atlama ve geçmiş ödül makbuzu | Başarılı |
| Aynı bulut kaydının tekrarlı birleştirilmesi | Başarılı |
| Tarayıcı JS hatası | 0 |

**Sınırlar:** Fiziksel Android cihaz, Android WebView ve gerçek Google Play/Bulut hizmeti bu çalışmada test edilmedi. Güvenilir sunucu saati olmadan çevrimdışı ileri tarih değişimini kesin olarak ayırt etmek mümkün değildir; mevcut koruma ve ekonomi kodu değiştirilmedi. APK/AAB üretilmedi, yayın yapılmadı. Ayrı tasarım dalı kullanıldı; mevcut yayın dalı ve main korunur.
