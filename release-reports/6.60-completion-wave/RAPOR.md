# KARA DÜĞÜM 6.60 · Tamamlanma dalgası

**102/102 tarayıcı testi son çalıştırmalarında geçti.** Çalışma tabanı `b133ea4`, doğrulanan kaynak `558a080`.

## Aynı koşullarda ölçüm

Bölüm 76 ve 151 gerçek oyun motorunda ipuçlarıyla çözüldü. Chromium 156, 393 × 873 CSS piksel, DPR 1, 4× işlemci yavaşlatması kullanıldı. Hafif profilde tarayıcıya 2 mantıksal çekirdek ve 2 GiB, tam profilde 8 ve 8 GiB bildirildi. Hareket ve Işık İzi açıktı. Her kaynak ve koşul üç kez çalıştı. Kaynak sırası önce/sonra, sonra/önce, önce/sonra idi. 2.400 ms gözlem penceresi ve testteki en yakın sıra p95 hesabı korundu.

Tabloda üç ayrı koşunun tuval çizim p95 değerleri ve bunların ortancaları yer alır. Son sütun, yeni sürümün üç koşusundaki en uzun tek çizimdir. Süreler ms cinsindendir.

| Bölüm | Çizici | Önce · üç p95 | Sonra · üç p95 | Ortanca önce → sonra | En uzun yeni çizim |
|---|---|---:|---:|---:|---:|
| 76 · 7×7 | Tam | 27,0 / 18,9 / 19,1 | 12,1 / 6,2 / 11,3 | 19,1 → 11,3 | 37,9 |
| 76 · 7×7 | Hafif | 19,2 / 8,8 / 7,1 | 6,5 / 6,6 / 8,9 | 8,8 → 6,6 | 18,5 |
| 151 · 8×8 | Tam | 24,2 / 25,2 / 24,7 | 11,3 / 10,1 / 7,5 | 24,7 → 10,1 | 38,6 |
| 151 · 8×8 | Hafif | 9,7 / 11,3 / 9,1 | 9,8 / 7,8 / 16,8 | 9,7 → 9,8 | 18,1 |

## Çizimde yapılan değişiklik

Bölüm 76’daki yavaş bir karede kanal çizimi 15,6 ms sürdü. Bu sürenin 10,9 ms’si doku oluşturmaya gitti. Bölüm 151’de bir karede doku hazırlığı 12,0 ms sürdü. Tahta aynı kaldığında da açılan sonuç ve bildirim katmanlarının tetiklediği yerleşim ölçümü sabit ışığı ve taş maskesini yeniden oluşturabiliyordu.

Tam çizici, büyük tahtada tamamlanma için gereken 18 bantlı kanal dokularını yerel bir Web Worker üzerinde hazırlıyor. Dalga, doku beklerken de aynı çizim yordamını kullanabiliyor. Geometri ve tema aynı kaldığında hazır yüzeyler yeniden kullanılıyor. Kanal çizimleri aynı tuval durumunu paylaşabiliyor. Hafif çizici kendi hareketli kanalını çiziyor.

Bölüm 151 boşta denetiminde tahta, bilgi satırının ızgaradaki yüksekliği nedeniyle girişte 427 → 429 → 431 piksel olarak üç kez çiziliyordu. Yerleşim hesabı aynı kare içinde dengeye ulaşınca nihai genişlik yine 431 piksel oldu.

Kısa yatay Ayarlar ekranında, taban sürümünde de 740 × 360 ölçüsünde hesap sekmesinin alt görseli ekranın dışına 387 piksel taşıyordu. Mevcut dekorun dış kutusu ayrılmış 16 piksellik satıra bağlandı. Küçük telefonun odak modundaki 1 piksellik küçülmeyi önlemek için yerleşimi tek seferde dengeleme işlemi büyük yatay tahtalarla sınırlandı.

## Görsel doğrulama ve regresyonlar

Bölüm 76 ve 151’in tamamlanma dalgalarının sekiz zaman noktasında, onaylı sürümün tam RGBA piksel özetiyle karşılaştırma yapıldı. Tam çizicinin yardımcı iş parçacığı, eşzamanlı yedek çizimi ve hafif çizici altı temada ayrı ayrı sınandı. 288 karenin piksel özetleri taban sürümüyle birebir eşleşti. Ayrı geometri testinde önbellekler boşaltılarak tam yeniden çizim ile artımlı çizim karşılaştırıldı.

| Önceki dört performans testi | Bölüm 76, 4× p95 (ms) | Bölüm 151, 4× p95 (ms) | Boşta çizim |
|---|---:|---:|---|
| `energy-finish-performance` | 7,9 | 13,5 | Durdu |
| `energy-forged-performance` | 10,2 | 9,2 | Durdu |
| `pipe-flow-performance` | 8,8 | 8,1 | Durdu |
| `poco-energy-performance` | 6,4 | 9,5 | Durdu |

Oyunun çekirdek testlerinde 300 bölüm yasal ipucu hamleleriyle tamamlandı. Mobil matrisin 108 satırında 1.854 yerleşim ve dokunma kontrolü geçti. Ayrı mobil performans denetimi 145 sahneyi ve 2.000 hamleden sonra kayıt geri yüklemeyi doğruladı.

Dört test tablosundaki süreler son yalıtılmış koşulardandır. Hafif profilin ek 8×8 ölçümünde üç koşudan birinde p95 16,8 ms oldu. Bu profilde sürekli bir hızlanma gösterilemedi. Eşzamanlı koşuda Bölüm 76 için `energy-forged-performance` 18,5 ms, `poco-energy-performance` 19,9 ms ölçtü. İlk yalıtılmış tekrarda sentetik POCO senaryosu 16,7 ms ile de sınırı aştı. Üç eşleştirilmiş koşunun tamamı ve son dört test ayrıca verildi. Tekil koşuların sonuçları saklandı.

P95 eşiği her özgün testte **16 ms’nin altı** idi. Tek kare en yüksekleri ayrıca ölçüm dosyasındadır. Fiziksel POCO ve Android WebView bu denetimde ölçülmedi.

Tam envanterde eşzamanlı çalışırken sınırı aşan veya yerleşim iddiasında duran koşular tekil sonuçlarda bulunur. Son dört bütçe testi ve üç önce/sonra çifti diğer tarayıcı işleri bittikten sonra çalıştırıldı. Son yerleşim düzeltmesinden önce başlamış 27 test son kaynak ağacında tekrarlandı.

[102 testin ayrı sonuçları](102-test.json) · [Ölçümler ve ham çizim süreleri](ölçümler.json)
