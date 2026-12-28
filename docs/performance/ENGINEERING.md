# Kaliteden ödün vermeden sürdürülebilir performans

Amaç daha düşük kaliteli bir Wildter'ı hızlandırmak değil; aynı ya da daha iyi görüntüyü daha az işlem,
daha az bellek trafiği ve daha az enerjiyle üretmek. Bu belge denetimin, darboğaz haritasının, mimarinin,
yol haritasının ve her değişikliğin raporunun tek yeridir. Ölçülmemiş hiçbir şey ölçülmüş gibi yazılmaz.

## 1. Kalite anayasası

[QUALITY_CONTRACT.json](QUALITY_CONTRACT.json) kilitli tabandır; `tests/quality.test.mjs` her derlemede
web ve Android kaynaklarını ona karşı denetler. Değerler yükselebilir, düşemez.

- Çözünürlük ekranın kendi çözünürlüğüdür. Üst sınır, iç ölçek, dinamik çözünürlük, SGSR/FSR, kare üretimi yok.
- Doku, gölge haritası, görüş mesafesi, bitki yoğunluğu, sis, su, ışık, parçacık, çok örnekleme azalmaz.
- Isınınca ne kalite ne hedef kare hızı düşer. Donanım yetmiyorsa bu açıkça raporlanır.
- Eşdeğer optimizasyon (B-E) sıfır piksel farkı ister. Görsel iyileştirme (B-Q) ayrı ölçülür ve ayrı onaylanır.
- 60 kare her cihazda varsayılandır; 30 yalnız oyuncunun menüdeki seçimidir.

## 2. Denetim (9ac74ad üzerinde yeniden doğrulandı)

| # | Bulgu | Yer | Durum |
|---|---|---|---|
| 1 | Kare kapısı son çizime göre ölçüyordu: 60 seçiliyken 90 Hz'de 45, 144 Hz'de 72, 165 Hz'de 55 kare | `src/main.ts` | P0'da düzeldi |
| 2 | 150 ms'lik takılmada 50 ms oyun zamanı siliniyordu | `src/simulation/core.ts` FixedClock | P0'da düzeldi |
| 3 | Harita ve şasi göstergesi 2x piksel yoğunluğunda kesiliyordu | `map.ts`, `drivetrainHud.ts` | P0'da düzeldi |
| 4 | Sahnede çözünürlük sınırı ve otomatik kalite düşürme | `view.ts`, `quality.gd` | #84'te kalkmıştı, artık testle kilitli |
| 5 | Kamera her kıpırdadığında bütün bitki listeleri baştan kurulup GPU'ya yükleniyor; liste aynıysa bile | `landscape.ts update()`, `scenery.gd apply()` | P2 |
| 6 | Her arazi parçası beş indeks tamponunun kendi kopyasını taşıyor | `bigTerrain.ts` | P2 |
| 7 | Yakın yol şeridinin ince ağı ana iş parçacığında, 70 m'ye girince kuruluyor | `land.gd fine()` | P4: çözüldü (P4-2) |
| 8 | Bazı güncellemeler saate değil kare sayısına bağlı | `main.gd` | P2: çözüldü (P4-3) |
| 9 | Gösterge ögeleri değişmese de her kare yazılıyor | `main.ts` | P2: web bekliyor |
| 10 | Teker izi dokusunda içerik karşılaştırması yok | `bigTerrain.ts` izler | P3: Android çözüldü (P3-1); web bekliyor |
| 11 | Uzak orman kartının yarıdan fazlası boş, ama yaprak kesimi için taranıyor | `impostors.ts`, `forest.gdshader` | F0–F3, §5 |
| 12 | Rüzgâr saati 3600 saniyede başa sarıyor: saatte bir faz sıçraması | `landscape.ts`, `day.gd` | F5 |
| 13 | Isı yalnız rapor açıkken okunuyor; oyun kipi bildirimi yok | `report.gd`, Android bildirimi | P6 |
| 14 | Android denetimi `src/**` değişince çalışmıyor | `.github/workflows/android.yml` | P6 (Godot derlemesiyle değişecek) |

## 3. Darboğaz haritası

Bu ortamda gerçek ekran kartı yok; süreler yazılımsal çizicidendir ve telefon için kanıt sayılmaz. Çizim
çağrısı, üçgen, parça (fragment) ve bayt sayıları ise cihazdan bağımsızdır, kararlar onlarla verilir.

| Sistem | Bugün bilinen | Telefonda ölçülecek |
|---|---|---|
| Sahne | Yüksek, kamp: 411–448 çizim, 1,45–1,54 M üçgen. Android Ultra, kamp: 777–790 çizim, 3,4 M üçgen | GPU süresi, bant genişliği |
| Üst üste boyama (F0, 640×360, Yüksek) | Yakın bitki ekranın 3,3–4,6 katını kaplıyor, 0,5–0,7'si görünüyor. Uzak kart 0,7–1,1 katını kaplıyor, görüneni 0,00 | Parça sayacı, GPU süresi |
| Bitki listeleri | Hareket ederken saniyede en çok 7 yenileme, her birinde tüm gruplar | İşlemci süresi, yükleme baytı |
| Kare ritmi | §2/1, benzetimle doğrulandı | `presented` kare aralıkları, panel kipi |
| Fizik | 60 Hz sabit adım, tek kaynak `dynamics.mjs` | Adım süresi p95 |
| Isı ve pil | Veri yok | Android performans raporu (JSON): 5/15/30/60 dk |

## 4. Mimari

1. **Sözleşme**: §1. Her aşamanın önünde durur.
2. **Zaman**: `FrameGate` hangi ekran yenilemesinin çizileceğini mutlak takvimle seçer; `FixedClock` fiziği
   sabit adımla sürer. Biri ötekinin hatasını saklamaz.
3. **Değişim numarası**: listeler, dokular ve göstergeler girdileri değişmedikçe yeniden kurulmaz, yüklenmez.
4. **Görünmeyeni çizmemek**: yalnız muhafazakâr eleme. Kuşkulu olan çizilir.
5. **Ölçüm**: aynı kare, aynı kamera, aynı saat; ham piksel farkı + parça sayımı + çizim/üçgen sayısı.
   Telefonda uygulamanın kendi raporu.
6. **Isı**: gözlem ve önceden hazırlık işlerinin ertelenmesi. Görüntüye yazma yetkisi yok.

## 5. Bitki örtüsü (F0–F6)

Wildter'ın rüzgârı zaten köşe gölgelendiricisinde ve iki oyunda ortak kaynaktan (`air.ts`) gelir; yeniden
icat edilmez. Yedi türlü uzak kart atlasının gerçek mip zinciri `tools/foliage/analyze-alpha.mjs` ile okundu
(kart 192×256, eşik .38). Yüzdeler: *görünen alan / o düzeye kadar güvenli destek / dışbükey örtü*.

| Tür | mip 0 | mip 2 | mip 4 | mip 6 |
|---|---:|---:|---:|---:|
| Ladin | 37/48/63 | 39/56/67 | 44/76/82 | 42/100/100 |
| Göknar | 37/46/71 | 39/55/74 | 42/76/88 | 42/100/100 |
| Sarıçam | 26/35/76 | 27/45/79 | 34/68/92 | 33/96/100 |
| Karaçam (larch) | 25/44/75 | 28/55/78 | 35/78/89 | 17/100/100 |
| Huş | 39/49/74 | 41/58/77 | 45/78/90 | 42/100/100 |
| Eğik huş | 35/47/72 | 37/57/76 | 42/77/88 | 33/96/100 |
| Meşe | 47/54/71 | 48/61/75 | 54/83/91 | 67/100/100 |

Sonuç: tek bir sabit siluet ya küçük mip'lerde yaprak keser ya hiç kazandırmaz. Küçülen kartın yeniden tam
dikdörtgene açılması gerekir. Maliyetin ne kadarının uzak kartta olduğu ölçülmeden geometri değişmez.

| Aşama | İş | Kabul |
|---|---|---|
| F0 | Parça sayımı (`tools/foliage/overdraw.mjs`), A1 referans kareleri | Aynı karede iki koşu birebir |
| F1 | Atlas alfa/mip desteği | Yukarıdaki tablo; atlas değişirse yeniden |
| F2 | Mip'e göre açılan siluet | Sıfır piksel farkı, yoksa eski kart kalır |
| F3 | Liste ve tampon yüklemeleri | Aynı ağaç kimlikleri, daha az bayt |
| F4 | Maskeli gövde/dal/yaprak hareketi (B-Q) | Gölge ve LOD ile uyum, maliyeti ayrı |
| F5 | Ortak alan, 3600 s sınırı | Sınırda sıçrama yok |
| F6 | Telefonda 60 dk, en az 5 eşleşmiş çift | Cihaz verisi |

## 6. Yol haritası

| Aşama | İçerik | Ölçü |
|---|---|---|
| P0 | Sözleşme, kare takvimi, saat, tam çözünürlüklü harita | Test + benzetim |
| P1 | Piksel karşılaştırma (fark, SSIM, PSNR, ısı haritası), telemetri | A/A sıfır fark |
| P2 | Değişmeyeni yüklememek, paylaşılan indeksler, göstergeler | Bayt/yenileme, çizim, işlemci süresi |
| P3 | Çizim hattı: iz dokusu, eşdeğer gölgelendirici işi, bitki örtüsü F2–F3 | Parça, örnekleme, piksel farkı |
| P4 | Açık dünya: şeritleri önceden kurma, yükleme zirvesi | En uzun kare, bellek zirvesi |
| P5 | Fizik ve oyun mantığı | Adım süresi, ayırma sayısı, aynı sonuç |
| P6 | Android: ekran kipi, oyun kipi, ısı ve ipucu oturumu, CI | Cihaz raporu |
| P7 | 60 dk sürdürülebilirlik | §1 + cihaz raporu |
| P8 | Görsel geliştirme (F4–F5 dahil) | B-Q |
| P9 | Son doğrulama | Tüm sahne listesi |

## 7. Raporlar

### P0-1 Kare takvimi
- **Sorun**: 60 seçiliyken 90/144/165 Hz ekranlarda 45/72/55 kare; 30 seçiliyken 144 Hz'de 28,8.
- **Neden**: kapı `şimdi − son çizim < 16,7 − 4 ms` diye soruyordu; geç kalan her kare sonrakini de geciktiriyordu.
- **Kaynak**: Android Frame Pacing (Swappy) ilkesi: kareler sabit takvime göre verilir.
- **Çözüm**: `FrameGate` (`src/simulation/core.ts`). Ekranın yenileme aralığını ortanca ile öğrenir, kareyi
  mutlak takvime göre seçer. Oran tam bölünüyorsa ekranın saatine yaslanır; 59,94 Hz'de kare atlamaz.
- **Ölçüm (benzetim, 20 s, ±0,3 ms oynama)**: 59,94/60/60,5/90/119,88/120/144/165/240 Hz'in hepsinde seçilen hızın
  %1'i içinde. 90 Hz'de kareler 11 ve 22 ms aralıkla gelir; eşit aralık için panelin 60/120'ye geçmesi gerekir (P6).
- **Görüntü**: değişmez. **Enerji**: 144 Hz'de saniyede 72 yerine 60 kare; pil etkisi ölçülmedi.
- **Geri alma**: `gate.due` satırı.

### P0-2 Zaman kaybetmeyen saat
- **Sorun**: 150 ms'lik takılmanın 50 ms'si siliniyor, oyun saatinin gerisinde kalıyordu.
- **Çözüm**: bir karede en çok 6 adım kuralı aynı; kalan adımlar sonraki karelere taşınır, yalnız 167 ms'yi aşan atılır.
- **Test**: `physics.test.mjs` F07, `quality.test.mjs`. Fizik adımı ve sırası aynı.

### P0-3 Tam çözünürlüklü harita ve gösterge
- **Sorun**: 3x telefon ekranında harita ve şasi göstergesi 2x çiziliyordu.
- **Çözüm**: sınır kalktı. **Bedel**: 3x ekranda bu iki tuvalde 2,25 kat piksel (küçük harita saniyede 20 kez).
- **Test**: tarayıcı testi 3x ekranda sahne ve haritanın her pikseli aldığını denetler.

### F3-1 Uzak ağaç kartları arazinin arkasında kalınca boyanmaz (web)
- **Sorun**: uzak orman kartları araziden ve yakın ağaçlardan önce çiziliyor, sonra üstleri örtülüyordu.
- **Neden**: three opak nesneleri `renderOrder`, sonra malzeme numarasına göre dizer; kart ile arazi derinliğe göre sıralanmaz.
- **Kaynak**: Adreno kılavuzu, önden arkaya çizim; bitki örtüsü belgesi, kartlarda gereksiz parça.
- **Çözüm**: `impostors.ts` kartları araziden sonra çizer (950), uzak ağaç modelleri yakınlardan sonra gelir (`landscape.ts`, 0,4).
  Aynı derinlikte kimin kazandığı değişmesin diye kart listesi tersten dizilir ve yalnız daha yakın olan yazar (`LessDepth`).
- **Ölçüm** (`tools/perf/shading.mjs`, 480x270, Yüksek; ekran katı olarak kart parçası, önce → sonra):
  orman içi 0,61 → 0,01; sürüş 0,99 → 0,10; tepeden vadi 1,01 → 0,30 (orada arazi 0,20 → 0,24).
- **Görüntü**: orman içi ve orman kenarı 0 piksel. Tepeden vadi ve sürüşte 1'er piksel (en çok 4/255).
  Bu iki sahnede eski sürüm de kart malzemesinin yüklenme sırasına göre 1 piksel oynuyor; yeni sıra, eskinin "kart önce
  yüklendi" haliyle dört sahnede de 0 piksel farklı.
- **Enerji**: ölçülmedi. **Geri alma**: iki `renderOrder`, `trees.reverse()`, `depthFunc`.
- **Android'de alınmadı**: aynı sıra Godot'ta denendi. Tepeden bakışta üç değişikliğin her biri 7 ile 62 renk değerini oynattı,
  yazılım çizicide kare süresi kısalmadı (kartlarda uzadı). Godot'ta `LessDepth` karşılığı yok, eşitlikler korunamıyor.

### F3-2 Bitki listeleri: yalnız değişen yazılır (web + Android)
- **Sorun**: kamera 3 m ilerleyince ya da dönünce bütün bitki, ağaç ve nesne listeleri baştan kuruluyor ve gönderiliyordu.
- **Çözüm (web)**: her karenin (64/32 m) matris ve renkleri bir kez hesaplanır; kare bütünüyle görüş dışındaysa ya da içindeyse tek tek
  bakılmaz; liste ilk değişen yerden sonra yüklenir (`landscape.ts`, `impostors.ts`).
- **Çözüm (Android)**: liste, model başına yalnız o modelin bulunduğu karelerden kurulur; değişmeyen liste gönderilmez; boş yer payı arka
  planda eklenir; sınır kutusu sabit olduğundan motor her yüklemede bütün kopyaları dolaşmaz (`scenery.gd`).
- **Ölçüm (web)** (`tools/perf/repack.mjs`, saniyede 60 kare, 3 koşunun ortancası, önce → sonra): orman yolu 78 → 44 ms/sn,
  açık vadi 110 → 76, yerinde bakınma 26 → 12. Gönderilen veri 2,8 → 2,3 MB/sn, 2,8 → 2,0, 2,7 → 2,4. Ekim kazancı (P4-1) dahildir.
- **Ölçüm (Android sürümü, bu makinede)**: arka plan işi ortanca 32–35 → 16–18 ms, ana iş parçacığına teslim (boş kare dahil) 5,2 → 2,8 ms.
  Gönderilen bayt belirgin azalmadı: büyük listeler her yenilemede değişiyor, değişmeyenler çoğunlukla küçük ya da boş.
- **Eşitlik**: web'de 160 bakışta 929.395 kopyanın matris ve rengi aynı özet; Android'de iki yolun son listeleri aynı özet.
- **Telefon**: ölçülmedi. **Geri alma**: iki dosyanın önceki hali.

### P2-1 Arazi parçaları tek indeks tamponu paylaşır (web)
- **Sorun**: 1.296 arazi parçası, aynı ızgaranın indekslerini ekran kartına ayrı ayrı yüklüyordu (32 bit).
- **Çözüm**: ayrıntı basamağı başına tek `BufferAttribute`, 16 bit (en büyük indeks 1.216) (`bigTerrain.ts`).
- **Görüntü**: aynı üçgenler, aynı sıra. **Bellek**: ekran kartı belleği doğrudan ölçülmedi.

### P4-1 Bitki ekimi (web)
- **Sorun**: yeni 32 m'lik kare ekilirken her deneme aynı yerin yol ve yükseklik sorgusunu tekrarlıyor, bütün komşularla karşılaştırılıyordu.
- **Çözüm**: komşular 1 m'lik ızgarada aranır, dolu yer haritaya sorulmadan elenir (`cover.ts`); son sorgu saklanır (`valley.ts`);
  dilimler inceldi, bir dilim artık kareyi daha az uzatır.
- **Ölçüm** (Node, 60 kare): kare başına 23 → 16 ms; 1,2 ms'yi aşan dilim 274 → 32.
- **Eşitlik**: 1.774 kare, 2.094.287 bitki, aynı sha256.

### P1-1 Telefon raporu 2.1'in okunması (S26 Ultra)
- **Bulgu**: kare hızını ekran kartı süresi belirliyor (aralarındaki ilişki −0,94). Kart süresi soğukken 12 ms, ısınınca 23–24 ms.
  Araçta fizik adımı 10–16 ms'ye sıçrıyor. Sıçramalar sırasında gölgelendirici derlemesi yok.
- **Sonuç**: iş, kartın bir karede yaptığı boş hesabı azaltmak ve fizik adımının tepe süresini düşürmek. P2-2…P5-1 bunun için.
- **Araç**: rapor sürüm 2 katmanları ayrı ayrı kapatarak süreyi ölçer (`tour.gd`, menüde "Kartı ölç"). Kalite ayarı değişmez, ölçüm bitince
  her şey eski haline döner (`hud_test.gd` bunu sınar).

### P2-2 Gölgenin yetişmediği yerde gölge örneklenmez (Android)
- **Sorun**: Godot'un mobil çizicisi, güneş gölgesi 58 m'de bittiği halde her aydınlatılan parçada gölge haritasını 8 kez okuyor, sonucu atıyordu.
- **Çözüm**: 58 m'nin ötesinde kalan arazi karesi, yol, yapı ve bitki listesi `shadows_disabled` olan aynı gölgelendiriciyle çizilir (`*_far.gdshader`).
- **Görüntü**: P2-3 ile birlikte ölçüldü. **Telefon**: henüz ölçülmedi.

### P2-3 Eleme yapmayan malzeme ve daha sıkı bitki listeleri (Android)
- **Sorun**: içinde `discard` olan gölgelendirici, kartın görünmeyen yüzeyi boyamadan elemesini (LRZ) kapatıyordu; oysa soluklaşma yalnız iki halkada var.
  Listeler de görüş alanının dışındaki kopyaları taşıyordu.
- **Kaynak**: Adreno kılavuzu, LRZ ve `discard`; meshoptimizer belgesi, gereksiz çizim.
- **Çözüm**: halkaların dışındaki kopyalar `discard` içermeyen gölgelendiriciye gider (`scenery_solid*.gdshader`, `terrain_solid.gdshader`);
  kopyalar tek tek görüş alanına göre seçilir, sınır payı kameranın dönüş hızına göre açılır (`scenery.gd`, `cover.gd`, `land.gd`).
- **Ölçüm** (Ultra, 640x288, bu makinede; önce → sonra): kasaba 990 → 748 çizim, 3.423.294 → 2.903.651 üçgen; gece 1.099 → 839,
  3.747.470 → 3.233.802; çayır 850 → 607; orman 1.053 → 777, 3.550.637 → 3.058.157. Eleme yapmayan pay %13–19 → %47–55.
- **Bedel**: listeyi kuran arka plan işi 11 → 18–21 ms (ana iş parçacığında değil).
- **Görüntü**: çayır 0 piksel, orman 1 ve 63, gece 20 (en çok 1/255), kasaba 58 (en çok 13/255). Kasabadaki pikseller 30 m halkasında; eski
  gölgelendirici orada türevi tanımsız bir dalın içinde alıyordu. **Telefon**: henüz ölçülmedi.

### P2-5 Bitki listesi zamanında gelir, durunca daralır (Android)
- **Sorun 1**: kamera hızlı dönünce görüş payı genişler, ama oyuncu durunca liste geniş kalıyordu: görünmeyen ağaç ve otlar, 3 m yürünene ya da
  5 derece dönülene kadar her karede işleniyordu. Araçtan her inişte ve ekranı her hızlı kaydırışta oluyordu.
- **Sorun 2**: liste işi düşük öncelikliydi. Godot düşük öncelikli işlere çekirdeklerin yaklaşık üçte birini verir; gölgelendirici derlemesi o yeri
  doldurunca liste bekliyordu (bu makinede yazılım çiziciyle 36 saniye). Beklerken hem eski geniş liste çiziliyor hem de yeni görüş geç doluyordu.
- **Çözüm**: göz durunca liste bir kez dar payla yeniden kurulur; liste, yaklaşan yolun kesiti ve haritanın listesi yüksek öncelikle çalışır
  (`scenery.gd`, `land.gd`, `overview.gd`).
- **Ölçüm** (Ultra, 640x288, bu makinede, kampta araçtan inip durunca; önce → sonra): 4.549.440 → 2.905.141 üçgen, 799 → 798 çizim. Bütün düşük
  öncelikli çekirdekler doluyken liste: 4 saniyede gelmiyordu → 72 ms.
- **Bedel**: hızlı bir hareketten sonra bir liste kurulumu daha (arka planda).
- **Görüntü**: aynı karede 0 piksel fark. **Sınama**: `godot/tests/lists_test.gd`, 13 denetim (eski kod 7 hata verir). **Telefon**: henüz ölçülmedi.
- **Geri alma**: üç dosyanın önceki hali.

### P2-4 Paralaks zeminde bir tam okuma (web + Android)
- **Sorun**: yakındaki zemin, paralaks için bütün katmanları fazladan okuyordu.
- **Çözüm**: ilk bakıştan yalnız yükseklik alınır, kaydırılan yerde bir tam okuma yapılır (`terrainMaterial.ts`, `patch.gdshader`).
- **Görüntü (web, 640x360)**: Yüksek'te (paralaks kapalı) üç sahnede 0 piksel. Ultra'da, yalnız bu değişiklikle, iki yakın zemin sahnesinde
  7 ve 8 piksel, en çok 2/255.

### P5-1 Tekerlek izli zemin: kare kare katı yüzey (Android)
- **Sorun**: araç iz bıraktıkça 10 m'lik zemin parçasının bütün çarpışma şekli yeniden kuruluyordu.
- **Çözüm**: dokunulmamış yerler tek şekil, izli her 2,5 m'lik kare kendi şekli; bir fizik adımında en çok bir kare yenilenir (`ground.gd`).
- **Ölçüm** (düzenleyici sürümü, bu makinede; önce → sonra): %95 dilim 3,08 → 2,14 ms ve 2,88 → 1,90 ms; en uzun adım 3,59 → 3,03 ve 3,97 → 2,45.
  Ortalama değişmedi (1,67 / 1,66 ve 1,27 / 1,31).
- **Telefon**: henüz ölçülmedi. **Geri alma**: dosyanın önceki hali.

### V-1 Yağmurun maliyeti (web + Android)
- **Ne eklendi**: hava durumu, yağmur, ıslak zemin ve birikinti, alçak bulut, oluklar. Kural: kuru havada bedava, yağmurda birkaç çizim.
- **Ölçüm** (web, Ultra, 960x540, üç kasaba karesi, kuru → yağmurlu): çizim 638 → 639, 593 → 594, 670 → 671; üçgen +2.826 ile +2.830.
  Düşen damlaların tacı ve oluk suyu yakındaysa iki çizim daha. Evlerin olukları ev başına 96 üçgen.
- **Birikinti** ayrı yüzey değil, zemin gölgelendiricisinin içindedir; yer kuruyken o dala girilmez.
- **Görüntü** (kuru hava, Ultra, 640x360, önce/sonra): orman içi ve kenarı 0 piksel, vadi 2 piksel (1/255), kasabada yalnız yeni oluklar.
- **Telefon**: henüz ölçülmedi.

### F2-1 Uzak kartın boş köşelerini kesmek: denendi, alınmadı
- **Fikir**: dört köşeli kart yerine resmin çevresinde sekiz nokta; küçülen kart yeniden tam dikdörtgene açılır (mip 0–3, 0–4, tam).
- **Ölçüm** (web, Ultra, 1920x1080, kartların ekran katı, önce → sonra): tepeden vadi 0,38 → 0,36; yüksekten 0,79 → 0,75; ova ve orman
  kenarı değişmedi. Bütün sahne 1,6–2,2 kat; kazanç en çok %2. Karşılığında ağaç başına köşe 4 → 8, üçgen 2 → 6.
- **Neden az**: arkada kalan kartı derinlik zaten eliyor (F3-1), görünenlerin çoğu da kesimin kapandığı kadar küçük.
- **Görüntü**: aynı sürüm kendisiyle 1 piksel, yeni üçgen düzeni tam dikdörtgende 0 piksel, kesimde 4.376 piksel (en çok 30/255, SSIM 0,99995).
  Görünen yer kesilmiyor; köşeler başka noktalara gelince çizici doku yerini yeniden yuvarlıyor. F2'nin kabulü sıfır pikseldi.
- **Karar**: eski kart kaldı. Telefon raporundaki "uzak orman kartları" payı büyük çıkarsa yeniden bakılır.

### F4-1 Dallar tek parça kıpırdar (web + Android, görsel geliştirme)
- **Sorun**: rüzgâr her köşeyi yerine göre ayrı itiyordu; dal kendi içinde esniyor, taç jöle gibi dalgalanıyordu.
- **Kaynak**: bitki örtüsü belgesinin F4 aşaması (köşeye yazılı gövde, dal, yaprak payı).
- **Çözüm**: ağacın birbirine bağlı parçaları bir kez bulunur; her köşeye dört küçük sayı yazılır (`treeWind.ts`, web'de `aBough`, Android'de
  `CUSTOM0`): gövdeden uzaklık, dalın zamanı, yaprağın gevşekliği, yedek. Dal kendi zamanında tek parça iner kalkar, yaprak ucunda titrer.
  Gölge ve uzak model aynı işlevi kullanır.
- **Ölçüm** (tam rüzgârda, 12 m'lik ağacın kenarlarının boyca esnemesi, karekök ortalama, eski → yeni): ladin 5,45 → 2,55, göknar 5,09 → 2,72,
  karaçam 4,76 → 2,28, eğik huş 4,73 → 2,26, sarıçam 5,37 → 3,72, huş 5,84 → 3,94, meşe 4,08 → 3,75 (yüzde). En çok gidilen yol aynı (0,32–0,44 m).
- **Bedel**: köşe başına 4 bayt ve bir sinüs fazla (rüzgârın kendisi hariç 3 → 4). Çizim ve üçgen sayısı değişmez.
- **Sınama**: `tests/tree-wind.test.mjs`. **Telefon**: henüz ölçülmedi. **Geri alma**: `windTree` ve `aBough` eski hali.

### F5-1 Rüzgâr saati sıçramadan başa döner (web + Android)
- **Sorun**: saat web'de 3.600, Android'de 36.000 saniyede sıfırlanıyordu; o an bütün bitkiler başka bir yere sıçrıyordu.
- **Çözüm**: rüzgârdaki her dalganın hızı 0,01 rad/s'nin katı; saat 200π saniyede (628 s) döner, dalgalar tam başladıkları yerdedir.
  Bulut gölgesi ve ışın hüzmeleri için 20.000π saniye (17 saat). Bulut gölgesinin hızı bu yüzden 5,2 / 2,9 yerine 5 / 3 m/s.
- **Sınama**: `tests/tree-wind.test.mjs` hızları gölgelendirici metninden okur; bozan bir hız eklenirse sınama düşer.

### P6-1 Android'e iş süresini bildirmek (ADPF ipucu oturumu): deney
- **Fikir**: oyun her karede işinin ne kadar sürdüğünü sisteme bildirir; sistem saat hızını ona göre seçer.
- **Telefon** (S26 Ultra, iki rapor): 2.3'te ipucusuz 18,33 / 18,44 ms, ipuçlu 16,65 / 24,18 ms. 2.4'te dörder dilimin ortalaması
  ipucusuz 18,09 ms, ipuçlu 19,17 ms. **Kazanç yok; alınmadı**, `pace_hint.gd` silindi.
- **Bakılıp alınmayanlar**: Game Mode ayar dosyası manifest ister, hazır Godot şablonu buna izin vermez (uygulama sınıfı zaten "oyun").
  Isı durumu yalnız okunur ve rapora yazılır; oyun ısınınca kaliteyi ya da kare hedefini düşürmez. Swappy ayarına dokunulmadı.

### P5-2 Park hâlindeki araç dinlenir (Android)
- **Sorun**: araç dururken de her fizik adımında bütün süspansiyon, lastik ve aktarma hesabı yapılıyordu.
- **Kaynak**: `truck.gd`, gövde ve akslarda `can_sleep = false`. Web'de bu dinlenme zaten vardı (`drive.ts`).
- **Çözüm**: motor kapalı, fren tutuyor, dört teker de kıpırdamayan zemine basıyor ve hız 1 cm/sn'nin altındaysa iki saniye sonra
  gövdeler uyur, hesap durur. Gaz, direksiyon, fren, vites, yük, hava, ayar, patlak, vinç ya da çarpan bir cisim onu
  aynı adımda uyandırır. Kriko takılıyken ve lastik inerken uyumaz; uykuda lastik ve amortisör soğumaya devam eder.
- **Ölçü** (bu makine, başsız Godot): `drive()` 0,40–0,63 ms → 0,005 ms; bütün programın oyun saniyesi başına işlemci süresi
  151–159 ms → 96–108 ms. Telefonda henüz ölçülmedi.
- **Fizik doğruluğu**: uyurken yer değiştirme tam 0; uyanınca 4 mm'den az oynar. 400 kg'lık cisim çarpınca itilir.
- **Sınama**: `godot/tests/rest_test.gd` (19 kontrol). **Geri alma**: `drive()` başındaki `_rest()` satırı.

### P4-2 Yaklaşan yolun ince şeridi arka planda hazırlanır (Android)
- **Sorun**: yol 70 m'ye girince ince ağı ana iş parçacığında kuruluyordu; tek karede takılma.
- **Çözüm**: 130 m'de iş parçacığı havuzunda hazırlanır, 70 m'de yalnız gösterilir. Yetişmezse eskisi gibi beklenir; ağ aynıdır.
- **Ölçü**: bir şeridin hazırlığı bu makinede ortanca 6,5 ms, en çok 7,9 ms (368 şerit); bu süre artık ana iş parçacığında değil.
- **Geri alma**: `land.gd _ribbon` içindeki `add_task`.

### P4-3 Zemin parçalarının işi karelere bölündü (Android)
- **Sorun**: saniyede beş kez, 1296 arazi parçasının ve bütün yolların ayrıntı ve malzeme kararı tek karede veriliyordu.
- **Çözüm**: `Land.step` her karede sıradaki dilimi bakar; her parça yine en geç 0,2 sn'de bir sıra alır, yalnız değişen düğüme yazılır.
  Oyuncunun altındaki ince zemin yer değiştirince çevresindeki parçalar aynı karede güncellenir. 40 m'den uzun sıçramada hepsi birden yapılır.
- **Ölçü** (bu makine): tek karede 1,9–2,5 ms → kare başına ortanca 0,19 ms, p99 0,58 ms (1680 kare).
- **Görüntü**: her durakta bütün parçaların görünürlüğü, ayrıntısı ve malzemesi, yollar ve ot, hepsi birden yapılan hesapla birebir aynı.
- **Yan kazanç**: "Kartı ölç" turu uzak zemini ve yolları gizlediğinde eski güncelleme onları 0,2 sn içinde geri açıyordu.
  2.2 ve öncesi raporlarda bu iki katmanın değeri bu yüzden güvenilmezdir.
- **Sınama**: `godot/tests/land_test.gd` (129 kontrol). **Geri alma**: `main.gd` içinde `land.step` yerine `land.update`.

### P3-1 Teker izi dokusu yalnız renk değişince yüklenir (Android)
- **Çözüm**: iz derinliği iki milimetreden az değişip aynı griye denk gelirse o kare parçası yeniden gönderilmez (`ruts.gd`).
  Aks çubukları da yalnız aks ya da direksiyon oynayınca kurulurdu (`undercarriage.gd`; 3.0.4'te yerini yeni aracın gölgelendiricisi aldı).
- **Görüntü**: gönderilen baytlar aynı; fark yok.

### P5-3 Sürüş fiziğinin en ağır üç parçası (Android)
- **Sorun**: telefon raporunda araç çamurda 2–4 km/sa ile ilerlerken tek fizik adımı 12–14 ms'ye çıkmıştı. Aynı noktada (35, 440)
  adımın içi ölçüldü: ortalama 2 ms'nin 0,52'si lastik ve aktarma çözücüsü, 0,37'si izin basılması, 0,33'ü iz karesinin ağıydı.
- **Çözüm**
  - `dynamics.gd`: bir adım boyunca değişmeyen değerler (teker açısı, zemin katsayıları, temas alanı, batma) sekiz alt adımda
    yeniden hesaplanmaz; diferansiyel turları yerel değişkenlerle döner. İşlem sırası `dynamics.mjs` ile aynıdır.
  - `ruts.gd`: iz basılırken fayans bir kez aranır; her kare hangi noktasının oynadığını bilir.
  - `ground.gd`: 200 üçgen baştan kurulmaz, yalnız oynayan noktalar yazılır.
- **Ölçü** (bu makine): çözücü 441 → 259 µs (24 000 adım). Adımdaki bütün betik, beş noktada ortanca 2,04–2,42 ms → 1,51–2,03 ms
  (noktadan noktaya %16–21 az). Telefonda henüz ölçülmedi.
- **Fizik doğruluğu**: çözücünün 24 000 rastgele adımda bütün çıktıları eskisiyle bit bit aynı; web'deki asıl çözücüyle
  72 durumun hepsi aynı. Beş sürüşün sonunda araç aynı koordinatta durur. İz ağı, sıfırdan kurulanla her noktada aynı.
- **Sınama**: `godot/tests/ruts_test.gd` (33 kontrol), `dynamics_test.gd`. **Geri alma**: üç dosyanın bir önceki sürümü.

### P1-2 Telefon raporu 2.3'ün okunması (S26 Ultra)
- **Oturum**: 192 sn oyun, Ultra, 60 fps hedefi, 3120×1440. Ortalama 52,6 fps, %1 23,5, %0,1 19,4, en kötü kare 55,6 ms; karelerin
  %17,06'sı hedefi kaçırdı. Pil 35,1 → 41,7 °C, ısı durumu 42. saniyeden sonra 2. **Sürdürülebilir 60 fps hedefi tutmuyor.**
- **2.1'e göre**: fizik tepesi 10–16 ms → 3–8 ms, sürüşte 37–46 fps → 42–59 fps. 2.1 oturumu daha uzun ve sıcaktı; birebir karşılaştırma değildir.
- **Darboğaz**: betik + fizik + çizim kare başına 7–8 ms; ekran kartı ortalama 16,02 ms. Kartın 17–19 ms olduğu satırlar 42–48 fps,
  14,6 ms'nin altındakiler 58–59 fps. 60 Hz panelde 16,7 ms'yi az aşan kare 33 ms bekler.
- **Kart ölçümü güvenilmez çıktı**: aynı katman iki turda 5,68 ve 0,76 ms verdi; bazıları eksiye düştü. Kare sınırı açıkken iş azalınca
  kart saatini düşürüyor. ADPF ipucu denemesi de sonuçsuz; kapalı kalır.

### P1-3 Doğru gösterge ve güvenilir "Kartı ölç" (Android)
- **Sorun**: göstergedeki "oyun" ve "fizik" son saniyenin en kötüsüydü, "oyun" ekran kartını beklemeyi de sayıyordu; satır görev yazısına biniyordu.
- **Çözüm**: kare başına gerçek betik ve fizik süresi (`report.gd worked`); gösterge küçük haritanın altında, beş kısa satır.
  "Kartı ölç" sırasında kare sınırı kalkar, dört tur yapılır, ortanca alınır; bitince sınır geri gelir. Ölçüm bu sürede telefonu daha çok yorar.
- **Sınama**: `hud_test.gd` her katmanın ve kare sınırının geri geldiğine bakar. Telefonda henüz denenmedi.

### P2-6 Üçgenler köşeleri yeniden kullanacak sırada (Android)
- **Sorun**: aynı üçgen için gereğinden çok köşe hesaplanıyordu: 2,7–3,5 milyon üçgene 7–9,5 milyon köşe.
- **Neden**: `cook.gd` üçgen sıralamasını yalnız normal dokusu olan modellere uyguluyordu; ağaç ve bitkiler ham sırayla kaydediliyordu.
- **Çözüm**: `godot/tools/order.gd`. Bit bit aynı köşeler birleşir, üçgenler komşularını izler. İki yüz aynı derinliğe düşerse sonra çizilen
  görünür; bu yüzden değen, kesişen, üst üste binen ve modelin %2'sinden yakın geçen bütün çiftler kendi aralarındaki sırayı korur.
- **Ölçü** (iki Ultra sahne, 16 köşelik bellek modeli, aynı üçgenler): bitki ve nesnelerde 4,85 → 3,96 M ve 5,47 → 4,29 M köşe (%18 ve %22);
  bütün sahnede 7,09 → 6,18 M ve 9,56 → 8,35 M (%13). Bu bir sayım modelidir, süre değildir. **Telefonda henüz ölçülmedi.**
- **Görüntü**: altı sahnede (yol, çayır, kasaba, gece, orman, kır) fark 0 piksel.
- **Denendi, alınmadı**: kısıtsız sıralama bitkilerde %40 kazandırıyordu ama 465 ve 1247 pikseli değiştirdi; daha gevşek kısıtlar 1–18 piksel bıraktı.
- **Bedel**: dünyayı pişirmek 7 sn yerine yaklaşık 2,5 dk sürer; oyunun açılışına etkisi yok.
- **Sınama**: `godot/tests/order_test.gd` (6 kontrol). **Geri alma**: `cook.gd mesh()` içindeki `Order.tidy(a)` satırı.

### P1-4 Telefon raporu 2.4'ün okunması (S26 Ultra)
- **Özet yanıltıcı**: "Ultra 60 fps, ortalama 58,9" içinde "Kartı ölç"ün sınırsız kareleri de var (ilk 40 sn, 120 Hz). Ölçüm dışı sekiz
  satırın (70–140. sn) ortalaması **55 fps, ekran kartı 15,6 ms**, satırların %1 düşükleri 22–28 fps. 60 fps hâlâ sürdürülemiyor.
- **2.3'e göre, yakın yerler** (ısı payı ,92–,94): (226, 131) 17,23 → 15,50 ms ve 48,7 → 56,8 fps; (251, 232) 16,74 → 15,62 ms ve 51,5 → 54,8 fps.
  2.4'te pil 1 °C kadar serindi; iyileşmenin ne kadarı üçgen sırasından, ne kadarı ısıdan geliyor bu veriyle ayrılamaz.
- **Panel**: 60 Hz'de en kötü kareler 45–56 ms, 120 fps ayarında (panel 120 Hz, telefon daha sıcak) 31–39 ms; satırların %1 düşükleri 22–28 yerine 30–36 fps.
- **Katmanlar**: araç yürürken ölçüldüğü için kaba. En pahalısı yakın zemin (1,74 ms); hepsinin toplamı 5 ms kadar, tüm kare 11,8 ms.
  Kalanın çoğu tek katmana ait değil: bir katman kalkınca arkasındaki boyanıyor. Boş sahnenin bedeli bilinmiyor, 2.5 ölçer.

### P1-5 "Kartı ölç": duran dünya, boş sahne, panel karşılaştırması (Android)
- **Çözüm**: ölçüm boyunca dünya durur; kareler ayar özetine girmez, satırda "ölçüm" yazar. "hepsi birden" satırı bütün katmanlar kapalıyken
  kalan bedeli verir. Sonunda 60 fps hedefi panel 60 ve 120 Hz iken dörder dilim ölçülür (kare, p99, geciken, akım).
- **Neden panel**: 60 Hz'de 16,7 ms'yi az aşan kare 33 ms sürer, 120 Hz'de 25 ms. Çizilen kare sayısı ve görüntü değişmez.
  Kazanç ve akım telefonda görülmeden oyunda açılmaz. **Henüz ölçülmedi.**
- **Sınama**: `hud_test.gd`. **Geri alma**: `tour.gd`.

### P1-6 Telefon raporu 2.5'in okunması (S26 Ultra)
- **Oturum**: 628 sn, Ultra, 3120×1440, **hedef 120 fps**. Ortalama 43,4 fps, %1 16,3, %0,1 9,3; 324 takılma. Pil 31 → 44 °C, ısı durumu 2.
  60 fps sürdürülemiyor. Önceki raporlar 60 fps hedefiyleydi; birebir karşılaştırma değildir.
- **Kart**: kampta serin telefonda 9,5–11,5 ms; ısınınca araçta 15–25, yürürken 20–32 ms.
- **Katmanlar** (kamp, ms): çalı ve çiçek 1,68, yakın zemin 1,41, ağaç 0,97, uzak zemin 0,85, ot 0,48, gökyüzü 0,26, yol 0,22, arayüz 0,21,
  uzak ağaç kartları 0,20, gölge 0,20, bina 0,13; boş sahne 2 kadar.
- **Takılmalar**: yürürken her 0,7 sn'de bir işlemci karesi uzuyordu. Bizim hatamızdı; P4-4.

### P4-4 Yürürken 0,7 saniyede bir takılma (Android)
- **Sorun**: `boat.gd` boştaki kayıkları ararken 45 m içindeki **her** ağaç ve taş için sözlük kuruyordu. Görev rehberi ve elin altındaki
  nesne araması da aynı bedeli ödüyordu. Ayrıca oyuncu araçtan 112 m uzaklaşınca çalı hücreleri yarım saniyede bir silinip yeniden kuruluyordu.
- **Çözüm**: `Things.near(..., of)` yalnız istenen türlere bakar. `brush.gd` hücreleri oyuncunun ve aracın çevresinde tutar, sonrakileri arka planda hazırlar.
- **Ölçü** (bu makine, tepelerden yürürken): `pose` en uzun 48 → 0,9 ms, ortalama 1,3 → 0,39 ms; hedef arama 9,3 → 0,9; çevre tarama 7,7 → 0,9.
  Eski `boat.gd` ile yeni sınama 27,5 ms ölçüp kalıyor. **Telefonda henüz ölçülmedi.**
- **Görüntü**: çizilen hiçbir şey değişmedi. **Sınama**: `godot/tests/smooth_test.gd` (19 kontrol; türe göre arama tam aramayla aynı sonucu verir).
- **Geri alma**: `things.gd`, `boat.gd`, `brush.gd`, `guide.gd`.

### P1-7 Geciken karenin nedeni (Android)
- **İstek**: raporda fps düşüşüne o an neyin yol açtığı yazsın.
- **Çözüm**: `lap.gd` oyunun ve fizik adımının parçalarını kronometreyle tutar; yalnız gösterge ya da rapor açıkken çalışır. Hedefi dörtte
  birden çok aşan her kare bir neden alır: oyun ya da fizik (hangi parça), yeni gölgelendirici, çizim hazırlığı, ekran kartı
  (telefon sıcaksa belirtilir), sistem ya da ekran beklemesi. Göstergede 4 sn görünür. Rapor 3: `dusme_nedenleri` ve her takılmada `neden`.
- **Sınır**: neden, sürelerden çıkarılır. Kart süresi birkaç kare geriden gelir; "ekran kartı" en yakın karenin ölçüsüdür.
- **Sınama**: `hud_test.gd` (her neden türü ve gerçekten geciktirilmiş bir kare). **Geri alma**: `lap.gd` ve `report.gd`.

### Q-1 Orman içinde daha az taş (Android; kullanıcının isteği, görüntü değişir)
- **İstek**: "orman içlerindekini azalt, yol kenarları kalsın". Kalite sözleşmesine taşlar için tek, açık istisna.
- **Çözüm**: `tools/godot/maps.mjs`: yoldan 9 m'den uzak orman zemininde beş çakıl ve taştan ikisi kalır. Yol kenarı, çayır, dere ve göl kıyısı,
  büyük kayalar, bütün bitki ve ağaçlar aynıdır.
- **Ölçü**: 2 904 201 taşın 928 229'u kalktı. Eski ve yeni dünya kayıt kayıt karşılaştırıldı: taş dışında değişen kayıt 0.
- **Geri alma**: aynı dosyada `strewn`.

### P1-8 Telefon raporu 2.6'nın okunması (S26 Ultra)
- **Oturum**: 626 sn, Ultra, 3120×1440, hedef 60 fps. Ortalama 43,6 fps, %1 16,4, %0,1 14,2; karelerin %32,6'sı gecikti.
  Pil 35,3 → 44,4 °C; ısı durumu 50. saniyede 1, 130.'da 2, 484.'te 3.
- **Kart**: yürürken 12,6–13,1 ms (60 fps), sürerken 16,3–17,7 ms (47–52 fps), 43 °C'de 18–20 ms, kısılınca 32–37 ms.
- **Kayıp süre nedeni**: ekran kartı 174,6 sn, arayüz 2,2 sn (rota araması), sistem 2,1 sn, yeni gölgelendirici 0,5 sn, katı zemin 0,36 sn, çalı ve taş teması 0,31 sn.
- **Sonuç**: 60 fps'in önündeki engel sürüşte ekran kartıdır. P2-7, P2-8 ve P4-5 bunun içindir. **3.0 telefonda henüz ölçülmedi.**

### P2-7 Görünmeyen parça çizilmez: lamba, tabela, yakın zemin, dağlar (Android, bütün ayarlar)
- **Sorun**: 118 sokak lambası ve bütün tabelalar tek parçaydı; oyuncu nerede olursa olsun hepsi, üstüne gölgesi, her karede çiziliyordu.
  Aracın çevresindeki sık zemin (90 bin üçgen) ve uzak dağ halkası (64 bin) da öyle.
- **Çözüm**: lambalar 80 m'lik, tabelalar 160 m'lik karelere, sık zemin 16 parçaya, dağlar 16 yöne bölündü (`order.gd` `split`, `land.gd`, `day.gd` `face`).
- **Ölçü** (Ultra, 640×296, üçgen): Çamlıgöl 2 890 427 → 2 722 672, Gölbaşı 2 917 690 → 2 768 411, motor çalışırken 2 977 590 → 2 797 100.
  Çizim çağrısı 871 → 909, 915 → 969, 942 → 988: çağrı arttı, işlenen köşe azaldı. **Telefonda henüz ölçülmedi.**
- **Görüntü**: üç bakışta fark 0 piksel. **Geri alma**: `land.gd`, `day.gd`, `cook.gd`.

### P2-8 Egzoz dumanında boş hava aydınlatılmaz (Android, bütün ayarlar)
- **Sorun**: motor çalışırken dururken duman kareleri ekranı 5–6 kez kaplayabiliyor; karelerin çoğu boş, ama ışığı yine hesaplanıyordu.
- **Çözüm**: `smoke.gdshader` ışığı ve iki gürültü okumasını yalnız duman olan pikselde hesaplar.
- **Ölçü**: dumanın içinden bakışta fark 0 piksel. Kazanç yalnız kartta ölçülebilir. **Telefonda henüz ölçülmedi.** **Geri alma**: `smoke.gdshader`.

### P4-5 Rota arka planda aranır (Android)
- **Sorun**: 2.6 raporunda 99 karenin nedeni arayüzdü: rota aynı karede aranıyordu. **Çözüm**: arama iş parçacığında; çizgi hazır olunca değişir.
- **Görüntü**: aynı. **Sınama**: `hud_test.gd`. **Telefonda henüz ölçülmedi.** **Geri alma**: `hud.gd`.

### Q-2 Düşük, Orta ve Yüksek ayar hafifletildi (Android; kullanıcının isteği, görüntü değişir)
- **İstek**: Düşük ayar zayıf, Orta ve Yüksek orta sınıf telefonda 60 fps; "diğer ayarlar için düşürebilirsin". Ultra ve çözünürlük aynı kalır, hiçbir ayar kendiliğinden düşmez.
- **Çözüm**: yakın model mesafesi, çalı ve küçük eşya menzili, ot sıklığı, gölge menzili (34 / 46 / 58 m). Düşük'te zemin tek doku okumasıyla ve daha seyrek
  ağla çizilir. Düşük ve Orta'da aracın gölgesini sade model atar. Görüş mesafesi, sis ve gölge dokusu değişmedi.
- **Ölçü** (sürücü koltuğu, üçgen; önce → sonra):

| Ayar | Yer | Üçgen | Fark | Çizim |
|---|---|---|---|---|
| Düşük | Çamlıgöl | 1 918 482 → 1 311 056 | −%32 | 570 → 563 |
| Düşük | Gölbaşı | 2 028 114 → 1 404 151 | −%31 | 542 → 541 |
| Orta | Çamlıgöl | 2 156 265 → 1 602 868 | −%26 | 637 → 660 |
| Orta | Gölbaşı | 2 243 121 → 1 557 808 | −%31 | 624 → 638 |
| Yüksek | Çamlıgöl | 2 482 954 → 2 095 581 | −%16 | 725 → 764 |
| Yüksek | Gölbaşı | 2 508 301 → 2 150 520 | −%14 | 727 → 755 |

  Tablo aracın gölgesi ve Düşük'ün seyrek zemini eklenmeden önceki ölçüdür.

- **Sınır**: bu bir çizim yükü ölçüsüdür, kare hızı değildir. Hiçbir düşük ya da orta telefonda **henüz ölçülmedi**; 60 fps ancak telefon raporuyla doğrulanır.
- **Geri alma**: `quality.gd` ve `QUALITY_CONTRACT.json`.

### 3.0.1 Sanat geçişinin maliyeti (Android; görüntü bilerek değişti)
- **Ne eklendi**: zemine pişirilmiş gök payı ve duvar dibi (`stand.res`, 8,5 MB dosyada), gölge haritasının ötesinde uzak gölge, ufalanan meydan kenarı,
  camda gök yansıması, yeni istasyon modeli ve çevre eşyası. Işık sayısı, çözünürlük, yoğunluk, görüş ve gölge mesafesi aynı.
- **Ne azaldı**: meydanlar arazinin kendi üçgenleriyle bir kez kesiliyor: 84 458 → 48 122 üçgen. Asfaltın içinden çıkan çimin nedeni de buydu.
- **Ölçü** (Ultra, 1200×560, aynı nokta; 3.0 → 3.0.1). 3.0 kareleri ayrı çalıştırmadan; canlılar ve bulutlar yüzünden birkaç binlik oynama olağandır:

| Yer | Çizim | Üçgen |
|---|---|---|
| Çamlıgöl istasyonu, öğle | 726 → 737 | 2 805 425 → 2 861 608 (+%2,0) |
| Çamlıgöl istasyonu, gece | 725 → 736 | 2 805 367 → 2 861 550 (+%2,0) |
| Orman | 740 → 740 | 3 309 185 → 3 296 879 |
| Yol kenarı, taşlık | 836 → 840 | 2 701 242 → 2 700 078 |
| Kıyı | 789 → 790 | 2 249 683 → 2 231 780 |
| Doğanlı, ambar | 731 → 730 | 2 237 618 → 2 209 480 |

- **Sınır**: gölgelendiricilere eklenen doku okumalarının piksel maliyeti çizim ve üçgen sayısında görünmez. Telefonda **henüz ölçülmedi**; 3.0.1 raporu bekleniyor.
- **Geri alma**: `tools/godot/art/`, `godot/tools/stand.gd`, zemin gölgelendiricilerinde `wtSky`, `farShade`, `uRim`.

### P1-9 Telefon raporu 3.0.1'in okunması (S26 Ultra)
- **Koşul**: Ultra, 3120×1440, 60 hedef, %25 → %21 pil, 33 → 42 °C. İki dosya: serbest oyun ve "Kartı ölç".
- **Oyun**: ortalama 53,1 kare/sn, %1 en düşük 24,1. Karelerin %15,0'ı geç; bunların 1535'inde (27,1 sn) kart yetişemedi, 189'unda (1,1 sn) sistem ya da ekran bekletti.
- **İşlemci boşta**: betik 3–5 ms, fizik 1–3,6 ms, çizim ≈2 ms. Sınır ekran kartı.
- **Kart**: soğukken 9,5 ms, ısınınca aynı yerde 13,7–14,1 ms; Çamlıgöl merkezinde 16,4–19,9 ms (41–52 kare/sn). Raporda kart hızı (MHz) olmadığı için
  artışın ne kadarı ısı, ne kadarı Android'in kartı bilerek yavaşlatması, **bilinmiyor**.
- **Katmanlar** (toplam 10,4 ms): hepsi bir arada 7,9; yakın zemin 1,37; çalı ve çiçek 0,53; gök 0,41; ağaç 0,36; uzak zemin 0,27; araç 0,21; gölge 0,15; binalar ≈0.
- **Ekran denemesi**: 60 karede 120 Hz ekran, karelerin %99'u ≤17,3 ms ve hiç geç kare yok; 60 Hz ekranda 18,7–21,0 ms. Akım aynı (≈2255 ve ≈2300 mA).

### P6-2 Kare ritmi ve kartın hızı (Android, bütün ayarlar)
- **Ne**: `Tour.pace_screen` ve `godot/scripts/pace.gd`. 60 karede ekran 120 Hz yenilenir (yapamayan ekranda eskisi gibi), menüde 30 Hz. 1 ms geciken kare 17 ms değil
  8 ms bekler. Android'e her karenin gerçek süresi ve hedefi bildirilir (PerformanceHintManager). Rapora kartın hızı ve doluluğu yazılır (telefon izin verirse).
- **Görüntü**: hiç değişmez. **Ölçü**: ekran denemesi P1-9'da; ADPF'in etkisi telefonda **henüz ölçülmedi**.
- **Geri alma**: `main.gd` içindeki `Pace` düğümü.

### P2-9 Sonucu sıfır olan ışık hesabı yapılmaz (Android, bütün ayarlar)
- **Ne**: 10 m'den yakında hava pusu tam sıfırdır, hesaplanmaz. Güneş yokken bulut gölgesi okunmaz. Parıltısı sıfır olan ışık toplanmaz. Ot olmayan zeminde rüzgâr hesaplanmaz.
- **Görüntü karşılaştırması** (640×296 Ultra, aynı dünya, eski ve yeni gölgelendirici): öğle 0, gece 0, akşam 0 piksel farklı; sabah 189 440 pikselin 2'si 1/255 farklı.
- Karşılaştırma, main'deki 25–26 Aralık GPU işi birleşmeden önce yapıldı. Işık satırlarında artık main'in sürümü var (gölgede ve güneşe dönük olmayan yüzeyde hesap yok).
- **Kazanç**: telefonda **henüz ölçülmedi**. Çizim çağrısı ve üçgen değişmez.
- **Geri alma**: `common.gdshaderinc` (`w_haze`, `W_AIR`) ve beş yüzey gölgelendiricisindeki `if` satırları.

### 3.0.2 Sanat geçişinin maliyeti (Android; görüntü bilerek değişti)
- **Ne değişti**: 10 eski bina türü ve bütün hazır eşya kendi modellerimle değişti; ayrıntı `docs/art/3.0.2-RAPOR.md`. Işık sayısı, çözünürlük, ağaç yoğunluğu, görüş ve gölge mesafesi aynı.
- **Ucuzlayan**: kaya 619 → 174–275 üçgen (17 853 yer), kütük 1800 → 212–311 (2 554), devrik ağaç 318 → 232–284 (2 432), direk 900 → 561, çit taşı 1013 → 432.
- **Pahalanan**: binalar (ör. ambar 3 357 → 10 768, market 4 198 → 16 278); hepsinin uzak hâli var.
- **Ölçü** (Ultra, 1200×560, aynı nokta; 3.0.1 → 3.0.2):

| Yer | Çizim | Üçgen |
|---|---|---|
| Çamlıgöl, market | 918 → 923 | 2 862 824 → 2 936 245 (+%2,6) |
| Çamlıgöl, tamirhane | 910 → 930 | 2 933 509 → 2 632 958 (−%10,2) |
| Ova, atölye | 658 → 696 | 2 584 863 → 2 629 649 (+%1,7) |
| Nehirköy, su değirmeni | 666 → 670 | 2 772 752 → 2 722 987 (−%1,8) |
| Doğanlı, kilise | 772 → 794 | 2 596 939 → 2 570 180 (−%1,0) |
| Doğu yolu, orman kıyısı (yeni tomruk istifi) | 646 → 709 | 2 357 304 → 2 427 564 (+%3,0) |
| Çiftlikköy, süt sehpası (yeni) | 507 → 522 | 3 058 784 → 2 970 348 (−%2,9) |

Canlılar ve bulutlar yüzünden birkaç binlik oynama olağandır. Sayılar main'deki 25–26 Aralık GPU işi birleşmeden öncedir.

- **Sınır**: telefonda **henüz ölçülmedi**.
- **Geri alma**: `tools/godot/art/` (özgün pişirme `world.base.json` ve `cover.base.bin` içinde durur).

### 3.0.3 Görsel güncellemenin maliyeti ve telafisi (Android; görüntü bilerek değişti)
- **Ne değişti**: ışık, gök, su, yüzey kabartısı, bitkiler, köy ayrıntısı; `docs/art/3.0.3-RAPOR.md`. Işık sayısı, çözünürlük, ağaç yoğunluğu, görüş ve gölge mesafesi aynı.
- **Telafi 1, aracın gölgesi**: yakın araç modelinin gölgesini her ayarda hafif model atar (`truck_view.gd`). Aynı görüntü, −138 bin üçgen.
- **Telafi 2, binaların gölgesi**: 36 m içinde ince, ötesinde hafif model gölge atar; eskiden ikisi birden atıyordu (`scenery.gd`, `RELIEF`).
- **Telafi 3, bitkiler**: yeni çayır modelleri daha az noktalı (ör. funda 192, uzakta 36 üçgen); yalnız 7,5 m içindeki ot eğilir.
- **Ölçü** (Ultra, 1400×640, aynı nokta ve saat; 3.0.2 → 3.0.3):

| Yer | Çizim | Üçgen |
|---|---|---|
| Çamlıgöl, hedef kadraj | 734 → 735 | 2 450 956 → 2 311 158 (−%5,7) |
| Çamlıgöl, sokak (yürürken) | 799 → 798 | 2 617 205 → 2 454 765 (−%6,2) |
| Çamlıgöl, göl kıyısı | 300 → 301 | 1 922 283 → 1 667 702 (−%13,2) |
| Orman (−234, 312) | 831 → 835 | 3 250 326 → 2 624 077 (−%19,3) |
| Açık çayır (726, −110) | 868 → 898 | 2 445 871 → 2 213 154 (−%9,5) |
| Yukarıyayla | 623 → 627 | 2 623 372 → 2 450 083 (−%6,6) |
| Kayalı | 870 → 883 | 2 639 044 → 2 526 330 (−%4,3) |

Kıyı bitkileri tablodan sonra eklendi; hedef görselin açısında öncesi 734 çizim, 2 357 898 üçgen, sonrası 733 ve 2 351 859.

- **Pahalanan**: piksel başına iş. Su en çok 6 yerine 12 (sığ kıyıda; açıkta 6–8), kabartmalı duvar bir yerine iki doku okur; ağaç güneşe karşı bakınca birkaç işlem fazla yapar. Zemin dokuları 1024 piksel oldu: yaklaşık +31 MB bellek.
- **Piksel süresi**: yazılım ekran kartında hedef kadraj 3.0.3'te 7,5 ve 9,4 sn, 3.0.2'de 8,9 sn. Fark ölçüm gürültüsü içinde; buradan telefon için sonuç çıkmaz.
- **Sınır**: telefonda **henüz ölçülmedi**. Çamlıgöl'ün ortası 3.0.1'de ısınınca 16–20 ms idi; ilk bakılacak yer orası.
- **Geri alma**: yüzey kabartısı `skins.mjs`, su `water.gdshader`, bitki `flora.ts` ve `meadow.mjs`.

### 3.0.4 Wildter aracı: 41 parça yerine dört parça (Android; görüntü bilerek değişti)
- **Ne değişti**: ana araç baştan modellendi (`docs/art/3.0.4-RAPOR.md`). Fizik, çarpışma kutusu, ışık sayısı, gölge ve çözünürlük aynı.
- **Çözüm**: kapı, teker, yay, ibre, pedal, vites kolu… 37 hareketli parça ayrı nesne değil, aynı dört modelin içindedir. Parçanın yeri
  gölgelendiriciye bir dizi olarak gider (`truck_view.gd` → `wildter.gdshaderinc`). Hareket eden parça yeni çizim çağrısı açmaz.
- **Doku yok**: renk, pürüz, metallik ve pişmiş gölge noktalarda durur; deri, kumaş ve ahşap dokusu gölgelendiricide üretilir. Eski
  aracın 27 resmi paketten çıktı (içe aktarılmış hâli 63 MB).
- **Görünmeyeni çizmemek**: kokpitte alt takım, öne bakarken tekerler çizilmez. Üç bakış yönünde açık/kapalı karşılaştırıldı: fark yok (yalnız
  ekrandaki uçan zerreler, en çok bir piksel).
- **Ölçü** (Ultra, 1400×640, Çamlıgöl, 16:45; 3.0.3 → 3.0.4):

| Bakış | Çizim | Üçgen |
|---|---|---|
| Sürüş kamerası | 734 → 696 | 2 351 992 → 2 308 641 (−%1,8) |
| Kokpit | 815 → 794 | 2 462 773 → 2 450 543 (−%0,5) |

| Araç | 3.0.3 | 3.0.4 |
|---|---|---|
| Yakın model | 191 132 üçgen, 41 parça | 191 887 üçgen, 4 parça |
| Uzak model ve gölge | 53 437 üçgen | 16 953 üçgen |
| Doku belleği (bütün oyun) | 305 MB | 274 MB |

- **Pahalanan**: yakında deri, kumaş ve ahşap için piksel başına birkaç gürültü işlemi; karşılığında aracın üç doku okuması kalktı. Köşe başına iş arttı
  (parçanın yeri okunur).
- **Sınır**: telefonda **henüz ölçülmedi**. Sayılar yazılım ekran kartındandır; kare süresi için sonuç çıkmaz.
- **Sınama**: `godot/tests/truck_test.gd`. **Geri alma**: `tools/godot/art/wildter/`, `godot/tools/truck.gd`, `truck_view.gd`.

### 3.0.5 Hangar, katalog, sinematik (Android; görüntü bilerek değişti)
- **Ne eklendi**: Çamlıgöl'e girilebilir bir hangar, katalog sahnesi, üç kısa film. Çözünürlük, gölge, görüş mesafesi, bitki yoğunluğu aynı.
- **Hangar iki parçadır**: dışı köyün öteki binaları gibi toplu çizilir; içi ve ışık huzmeleri yalnız kapı açıkken ya da oyuncu içerideyken çizilir.
  Kapalı ve uzakta iki küçük kapı kanadı kalır, 330 m ötede o da çizilmez.
- **Katalog açıkken vadi çizilmez.** Bellekte yalnız açık sayfa ve iki yanı durur; kapanınca hepsi bırakılır.
- **Işık**: hangarın bir lambası var, gölge atmaz. Farlar ve lamba görünür/görünmez olur; gölgelendirici yeniden derlenmez.
- **Ölçü** (Ultra, 1400×640, 16:45; 3.0.4 ve 3.0.5 aynı yerde, aynı makinede):

| Bakış | Çizim | Üçgen |
|---|---|---|
| Sürüş kamerası, Çamlıgöl | 697 → 698 | 2 277 018 → 2 274 850 |
| Kokpit | 768 → 768 | 2 332 587 → 2 329 747 |
| Hangarın önü, kapı kapalı | 838 → 851 | 2 446 358 → 2 394 433 (−%2,1; arkasındaki ağaçlar yerini binaya bıraktı) |
| Hangarın önü, kapı açık | 838 → 854 | 2 446 358 → 2 408 365 |
| Doku belleği | 372 → 373 MB | |

- **Pahalanan**: ses paketi 8,3 → 10,1 MB (sinematik ve alım ezgileri), katalog sayfaları içe aktarılmış hâliyle 13 MB; paket 195 → 211 MB.
- **Sınır**: telefonda **henüz ölçülmedi**. Sayılar yazılım ekran kartındandır; kare süresi için sonuç çıkmaz.
- **Sınama**: `godot/tests/hangar_test.gd`, `prologue_test.gd`, `anew_test.gd`. **Geri alma**: `hangar*.gd`, `catalogue.gd`, `cinema.gd`, `prologue.gd` ve
  `main.gd` içindeki bağlantıları.

### 3.0.6 Elli araç (Android; görüntü bilerek değişti)
- **Ne eklendi**: elli aracın dışı, içi, şasisi, sesi ve fiziği. Çözünürlük, gölge, görüş mesafesi, bitki yoğunluğu aynı; ışık sayısı aynı.
- **Aynı çizim düzeni**: her araç Wildter gibi dört parçadır (gövde, cam, alt düzen, tekerlek) ve onun malzemelerini kullanır; yeni gölgelendirici yok,
  doku belleği değişmez. Uzaktan görünen araç için sade bir eş vardır.
- **Bellekte tek araç durur.** Yalnız sürülen aracın modeli ve motor sesi yüklenir; değiştirilince eskisi bırakılır. Katalogda yine açık sayfa ve iki yanı durur.
- **Ölçü** (Ultra, 1400×640, 16:45, Çamlıgöl, aynı yer ve aynı makine; en ağır ve en hafif araçlar):

| Araç | Sürüş: çizim | Sürüş: üçgen | Kokpit: çizim | Kokpit: üçgen | Köşe belleği |
|---|---|---|---|---|---|
| Wildter, 3.0.5 | 698 | 2 274 850 | 768 | 2 329 747 | |
| Wildter, 3.0.6 | 698 | 2 274 850 | 769 | 2 330 506 | 137 MB |
| 36 Forst-LKW | 700 | 2 297 420 | 763 | 2 297 466 | 137 MB |
| 11 Wanderer 4x4 | 696 | 2 302 713 | 756 | 2 320 248 | 137 MB |
| 45 Lakeside Camper | 696 | 2 295 751 | 761 | 2 315 208 | 137 MB |
| 37 Trail-XJ | 694 | 2 285 022 | 765 | 2 315 372 | 136 MB |
| 01 Atlas 80 | 695 | 2 284 459 | 765 | 2 334 838 | 137 MB |
| 21 Ibex 4x4 | 694 | 2 259 382 | 762 | 2 294 404 | 135 MB |
| 18 Metro | 694 | 2 219 418 | 761 | 2 306 122 | 135 MB |
| 13 Compact 88 | 694 | 2 222 041 | 763 | 2 313 999 | 135 MB |
| 08 Piko | 694 | 2 223 448 | 764 | 2 293 220 | 134 MB |

- **Sonuç**: en ağır araç sahneye Wildter'a göre en çok %1,2 üçgen ekler (kokpitte %0,2); çizim çağrısı en çok 2 artar. Doku belleği hepsinde 373 MB.
- **Pahalanan**: paket 211 → 390 MB. Araç modelleri 136 MB, katalog sayfaları 47 MB, motor sesleri 7 MB. Oyun açılırken yüklenmezler.
- **Katalog sayfaları pakete olduğu gibi girer** (`keep`), oyun onları arka planda kendisi açar. Motor sayfaları kayıpsız yeniden yazıyordu: 2,8 MB yerine
  0,7 MB, aynı piksel; paket 500 yerine 390 MB. Araç sayfalarına küçültülmüş basamaklar da eklendi, ince yazı uzaktan titremez.
- **Sınır**: telefonda **henüz ölçülmedi**. Sayılar yazılım ekran kartındandır; kare süresi için sonuç çıkmaz.
- **Sınama**: `godot/tests/fleet_test.gd`, `car_test.gd`, `hangar_test.gd`. Wildter'ın sürüşü 3.0.5 ile bit bit aynı çıkar. **Geri alma**: `cars.gd` ve `data/cars.json`.

### 3.0.7 Araçlar baştan (Android; görüntü bilerek değişti)
| Araç (çizim / üçgen) | Sürüş, 3.0.6 | Sürüş, 3.0.7 | Kokpit, 3.0.6 | Kokpit, 3.0.7 |
|---|---|---|---|---|
| Wildter | 698 / 2 274 850 | 699 / 2 348 338 | 769 / 2 330 506 | 768 / 2 391 932 |
| 36 | 700 / 2 297 420 | 700 / 2 305 812 | 763 / 2 297 466 | 766 / 2 328 251 |
| 11 | 696 / 2 302 713 | 696 / 2 390 889 | 756 / 2 320 248 | 757 / 2 406 887 |
| 45 | 696 / 2 295 751 | 696 / 2 383 235 | 761 / 2 315 208 | 761 / 2 400 949 |
| 37 | 694 / 2 285 022 | 694 / 2 329 001 | 765 / 2 315 372 | 762 / 2 355 235 |
| 01 | 695 / 2 284 459 | 694 / 2 329 354 | 765 / 2 334 838 | 764 / 2 379 287 |
| 21 | 694 / 2 259 382 | 694 / 2 297 169 | 762 / 2 294 404 | 765 / 2 342 477 |

Ultra, 1400×640, 16:45, Çamlıgöl. Ölçülen yedi araçta üçgen en çok %3,8 arttı, çizim çağrısı en çok 3. Doku belleği 373 MB, aynı; köşe belleği 137–139 MB.
18, 13 ve 08 bu sürümde ölçülmedi. Telefonda **henüz ölçülmedi**.
- **Paket**: `tools/godot/pack.py` kaynakları 256 KB bloklarla yeniden sıkıştırır; içerik baytı baytına aynı, masaüstünde yükleme süresi aynı, APK 407 → 354 MB.

### 3.0.9 Motor sesleri (Android; görüntü değişmedi)
- Her aracın kendi sesi var: 51 motor, sekiz devir, gazlı ve gazsız. Aynı anda en çok altı kayıt çalar; hepsi tek krank açısına kilitlidir (`motor.gd`).
- **İşlemci**: karıştırma kare başına 43 µs (bu makinede, başsız). **Bellek**: yalnız sürülen aracın kayıtları yüklüdür, yaklaşık 0,63 MB (sıkıştırılmış).
- **Paket**: motor sesleri 7 → 32 MB. Telefonda **henüz ölçülmedi**; ses kulakla değil dalga biçimi, tayf ve devir iziyle denetlendi.
- **Sınama**: `godot/tests/motor_test.gd`, `car_test.gd`.

### Denendi, alınmadı (2.6)
- **Yakındaki nesneleri önce çizmek**: yazılım ekran kartında 2340×1080'de en iyi kare 13,6 → 12,6 sn, ortanca aynı (24,95 / 24,81); bir piksel değişti.
  Kazanç kanıtlanmadı, fark sıfır değil.
- **Tepenin arkasındaki ağaç ve bitkileri çizmemek**: beş noktanın dördünde üçgenlerin %5–10'u, (226, 131)'de %74'ü tepe arkasında. Göz payı bırakan
  güvenli bir ufuk hesabı yazıldı (8 559 bakışta hata yok) ama gizli payı ölçülür biçimde azaltmadı: %74'ün nedeni birkaç metre
  ötedeki sırt, oyuncu bir adım atınca arkası görünüyor. Liste başına 3,5 ms arka plan işine değmedi.

