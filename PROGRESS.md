# 28 Aralık 2026 · Alp köyleri ve malzeme ayrıntıları

Başlangıç `e79d70a`. WILDTER Grafik ve Modelleme Teknikleri, sayfa 1–8, 01–39. Uygulama kaydı ve maliyetler [39 başlığın incelemesinde](docs/art/39-TEKNIK.md). Sanat yönü 3.0.1 ve araç referansı 3.0.7 korundu. Web ve Godot için ortak kapı oymaları, kireç, ahşap, taş ve dövme demir yüzeyleri, araç kenar aşınması, yaprak ışığı, parlak tonlar ve yakın zemin ayrıntısı. Ses, araç dinamiği ve çarpışma dosyaları bu çalışmanın dışında.

- Yerel üretim derlemesi tamamlandı. Malzeme ve zemin testleri 9/9. Godot 4.7 başsız denetiminde 28 gölgelendirici, 1.001 ton örneği. Filo 01, 12 ve 50 normal kontrolünde sıfır hata.
- Chrome karşılaştırmasında 900 × 630 dağ evi, 13.244 üçgen ve her iki karede de tek çizim çağrısı. Kapı başına yalnızca yakın modelde 12 ek üçgen. Web atlası 518.613 bayt.
- Tam yerel Godot içe aktarımı ve geniş regresyon koşusu ortam telemetrisine yönelik otomatik engelleme nedeniyle tamamlanmadı. Fiziksel Android görüntüsü, FPS, termal etki ve tüm filonun sanat kabulü açık. Bu ölçümlere başarı durumu verilmedi.

# Vehicle Dynamics Lab · aktarma ve temas

Başlangıç 890c0db, Railway sunucu değişikliği korundu. Kaynak WILDTER_Vehicle_Dynamics_Lab(1).html dosyasının 23–114 arasındaki model bölümü. Araç B–F, Terrain T2–T3. Ham HTML yayımlanmadı.

- dynamics.mjs içinde referans düzeneği ile canlı çözüm aynı motor, kavrama, diferansiyel ve lastik hesaplarını kullanır. 480 Hz, her oyun adımında 8 alt adım, temas öncesi 6 ve sonrası 12 kısıt iterasyonu, boyuna kuvvet için 14 yarılama. Tork eğrisi, motor ve teker ataletleri, vitesler, düşük oran, taşıyıcı hızları, kilit / LSD, ABS, TCS, sürtünme çemberi, basınca bağlı iz, yumuşak zemin kesme kuvveti ve güç kayıpları. Lab sıra düzeni FL FR RL RR ile oyunun FR FL RR RL sırası eşlendi.
- U veya şasi göstergesi araç ayarlarını açar. Çekiş düzeni, ön ve arka diferansiyel, basınç, kavrama, ABS, TCS, LSD oranı ve Lab süspansiyon ayarları oturuma özgüdür. Varsayılan süspansiyon Valley. Lab seçeneğinde ön yük 1286 kg yaylı kütleye göre, statik boy 215 mm. 3B kollar, Panhard, şaft, rot, diferansiyel, denge bağlantıları, tamponlar, kayışlar ve yaylar yakın mesafede fizik dönüşümlerinden çizilir.
- Kapsam farkları: referans 1840 kg ve 2,70 m, oyunda 1550 kg ve 2,50 m. Lab'ın 7 serbestlik dereceli düşey modeli, 4-link geometrisi, 13 noktalı temas, sanal platform/kriko ve gövde altı ceza kuvveti referans testlerinde. Canlıda 60 Hz Rapier aksları, kılavuz mafsallar, gövde çarpışmaları ve mevcut arazi izleri kullanılır. Görsel çubuklar ayrı fizik gövdeleri değildir. Basınç çekiş modeline girer, çarpışma yarıçapını değiştirmez. 900° direksiyon, otomatik vites zamanlaması ve kontak korunur. Otomatik modda kalkış kavraması ve konvertör uyarlaması, yumuşak zeminde daha geç TCS, düşük hız yuvarlanma direnci ve ölçülmüş iz derinliği kullanılır.
- Yerel kaynak karşılaştırması: HTML'nin arayüzsüz özgün fizik fonksiyonları ile referans kodu, dokuz senaryo × 1400 adım. Motor, konum, yön, dört teker hızı, yedi gövde koordinatı, kavrama ve aks torkları ile birikmiş kayma kaybı 12600/12600 adımda eşleşti. Canlı harita için birebir sonuç iddiası yok. 844×390 dokunmatik Chrome bileşen testi, örnek telemetriyle açma, merkez LSD seçimi ve kapama geçti. Fiziksel telefon ve eşzamanlı iki oyuncuda yük/FPS ölçülmedi. Gerçek lastik dinamometresi kalibrasyonu yok.
- 016a042 önizlemesinde TypeScript, Vite ve 87/87 test geçti. Son FWD gösterge düzeltmesi d074955 derlemesi ve 6 hedefli test geçti. 4 saniye %70 gaz, aynı çamurlu eğim 18 psi 1,79 m → Valley varsayılanı 14 psi 2,54 m. Fiziksel iz 60,647 mm ve kayıt 60,649 mm. 10 s başlangıç 0,19 mm, fren 0,31 mm, park 0,25 mm. 120 kg yolda 7,89 mm çökme. Lab süspansiyonu yerel 600 adım kalkış, viraj, duruş sonunda dört temas.

# Valley · Dinamik akslar ve şasiden kaldırma

Baz 336a957. Vehicle Physics Code Review B–F (temas, süspansiyon, kalibrasyon ve görsel eşleme), Terrain Interaction T2–T3 (yük, iz), Off-Road Süspansiyon Çalışma Fiziği PDF (yaysız kütle, strok sonu, geri açılma ve artikülasyon).

- Ana Valley aracında toplam 1550 kg, şasi 1286 kg, tekerlerle beraber ön aks 126 kg ve arka aks 138 kg. Her aksta iki adet 36 kg küresel teker çarpışma şekli var. Lastik dönüşü ve çekişi mevcut lastik çözücüsü hesaplar. Yeni akslarda eski ray süspansiyonu ve geçici Beam tepkisi ayrıca uygulanmaz. Laboratuvar modu korunur.
- Her aksın şasiye göre düşey hareketi ve yatması serbest. Uçlardaki kısıtlar yaklaşık 40–460 mm aralığını korur. Son 30 mm'de elastomer devrededir. Yay çekme kuvveti üretmez. Şasi ve akslara zıt kuvvetler uygulanır. Fizik gövdeleri ve mafsallar gerçek Rapier dünyasındadır. Kütle ve strok parametreleri oyun kalibrasyonudur, gerçek araç ölçümü yoktur.
- Teker, aks ve amortisör görselleri fizik dönüşümlerini, HUD gerçek stroku izler. Kayıt yüklenince akslar kayıtlı şasi yönüne alınır. Yeni başlangıç yüksekliği teker taban izlerinden hesaplanır. Dört sabit arazi desteğinde frenlenmiş grup en az 120 sakin adımdan sonra uyuyabilir. Gaz, vinç, dış darbe veya destek kaybı dinamiği geri açar.
- tests/lift.test.mjs yalnızca şasiyi kinematik kaldırır. 15 cm yükselişte dört temas ve 546–613 N teker yükü, 23,1 cm yükselişte dört teker havada. 215,17 mm başlangıç, 460,00 mm tam açılma. Havada sağ ön göbeğe 70 N·s darbede en büyük sağ-sol farkı 28,33 mm, dengeye geri dönüş ve inişte ortalama 215,17 mm. Reset de doğrulandı.
- tests/soil.test.mjs zemin ışını artık şasiyle beraber iki yeni aksı da dışlar. Önceki ışın tekerin üstünü ölçüyordu. Kabul eşikleri aynı kaldı.
- WILDTER_Suspension_Lab(1).html, physics / lift / manual / cross. Lab'dan progresif tampon ve açılma sınırında yönlü sönüm, 2100 J/K ısı kapasitesi, 220 s soğuma ve dört platform deneyi uyarlandı. stopN ve powerW köşe başına izlenir. Lab'ın 1840 kg toplam kütlesi, 2,70 m dingil mesafesi ve sabit ilerleme hızı oyuna taşınmadı. 2,50 m ve mevcut tahrik sistemi korundu. Oyun fizik adımı 60 Hz, Lab 240 Hz. Geometrik Panhard ve 4-link yaklaşımı yerine kılavuz mafsalı kullanılır.
- node tests/hoist-force.mjs: park hâlindeki şasiye 45 adım 19500 N yukarı kuvvet. Konum müdahalesi olmadan 1,5116 m tepe, geri sekme sonrası 4 temas ve ilk yüksekliğe göre 0,041 mm fark. node tests/diagonal-platforms.mjs: yerel dört platform düzeneğinde çapraz iki köşe 20 cm kaldırıldı. Ön −6,96° arka +6,97°, dönüşte her iki aks 0,00°. Bu kontrollü deneyde düz zemindeki temas impulslarından türetilen toplam yük yaklaşık 16,7 kN, 15,2 kN statik ağırlıktan yaklaşık %10 yüksek. Yük telemetrisi tahminidir.
- Sınırlar: Ayrı döner teker gövdeleri ve gerçek 4-link çubukları yerine rijit aks ve kılavuz mafsalı var. Küresel lastiklerin yandan engel teması geniş olabilir. Strokun anlık hızı kayda veya ağ paketine eklenmedi. Hidrolik kavitasyon, mobil GPU maliyeti ve iki gerçek istemci bu deneyde ölçülmedi. Kaldırıcı bir test düzeneği, kullanıcıya yeni bir vinç tuşu eklenmedi.
- Önizleme d3cf7fd: TypeScript, Vite, harici kuvvet deneyi ve 83/83 otomatik test geçti, atlanan yok. Ayrı çapraz platform testi yerel Node 24.21.0 / Rapier 0.19.3 ile geçti. 120 kg ek yükte ortalama çökme platformda 7,91 mm ve yolda 7,88 mm. 10 saniye başlangıç 0,19 mm, fren ve park 0,55 mm kayma. Çamurda fiziksel iz 66,814 mm, kayıt 66,815 mm. tests/lift.test.mjs ve tests/hoist-force.mjs iki farklı kaldırma koşuludur.

# Valley · Mekanik aks modeli ve araç gölgesi

Baz 088d496 (arsa ve kulübe değişiklikleri dahil). Vehicle Physics Code Review B–F, Terrain T2 ve görünürlük P3. Off-Road Süspansiyon Çalışma Fiziği PDF'sindeki yaysız kütle ve artikülasyon yaklaşımı.

- Beam, ön ve arka için bağımsız düşey hareket ve boyuna eksen etrafında dönme çözer. Teker/göbek başına 36 kg, aks gövdeleri 54/66 kg varsayıldı. 60 Hz adımda sekiz alt adım. Rapier toplam kütleyi ve statik desteği korur. Yalnızca geçici tepki (en fazla ±2200 N ve teker yük sınırları içinde) temas noktasına uygulanır. Şasiye ek ağırlık eklenmez. Aks eğimi 3B tekerlere, düzeltilmiş strok HUD'a gider.
- Yakın ve uzak araç aynı anda çizilmez. Görünen modelin opak parçaları gölge üretir. tests/vehicle-shadow.mjs gerçek offroad.glb ile Chromium WebGL 320×180 sabit kamera ve ışıkta zeminin gölge almasını açıp kapatarak kırmızı kanalda 10'dan fazla koyulaşan pikselleri saydı. 6/16/11 m LOD girdilerine karşılık 228/225/228 piksel. Bu bir stüdyo testi. Telefonda GPU maliyeti ve günün farklı saatleri ölçülmedi. Yakın model artık daha fazla gölge üçgeni çiziyor.
- c9fb444 önizlemesi. 7 hedefli test geçti. Düz platformda 12 cm basamak 50,77 mm strok farkı ve ±182,78 N denge çubuğu aktarımı verdi. 120 kg yükte 120 adım ortalaması ile platformda 7,907 mm, harita başlangıcında 7,908 mm çökme. Haritada dokunulmamış zemin kullanıldı. Önceki basamak kaldırma sonrası harita senaryosuyla aynı deney değil. Sürüşte en yüksek geçici tepki 1111 N.
- 10 sn frensiz başlangıç sapması 6,49 mm'den 9,14 mm'ye çıktı (sınır 10 mm). Çamurda frenle 0,122 mm, parkta 1,34 mm. Direksiyon ±450°. Gerçek ölçülmüş aks parametreleri yok. Model temas ışınlarına dayalı, bağımsız collider'lı aks gövdeleri, 4-link mafsalları veya hidrolik kavitasyon içermiyor.
- TypeScript ve Vite derlemesi, 81/81 otomatik test başarılı. Atlanan test yok.

# Valley süspansiyonu ve aks görünümü · 21 Aralık 2026

Başlangıç 36eb7cf. Vehicle Physics Code Review B–E (ölçüm, temas, süspansiyon ve ayar), Terrain T2 (teker yükü). Kaynaklar ve model sınırları aşağıda.

- Off-Road Süspansiyon Çalışma Fiziği PDF'sinin hareket oranı, çift kademeli yay, digresif valf, konuma duyarlı sönüm, ısıl kayıp ve artikülasyon bölümleri. [Off Road Xtreme](https://www.offroadxtreme.com/features/off-road-suspension-101-an-inside-look/) aks düzenlerinin farkları, [FOX](https://pvg-portal.ridefox.com/_context/fox/__uploads/_assets/605-00-097_REV_C.pdf) bypass davranışı, [Rapier](https://rapier.rs/javascript3d/classes/DynamicRayCastVehicleController.html) teker API'si.
- 60 Hz. Rapier temas ve yay impulsunu tek kez çözer. Önceki adımın strokundan eşdeğer yay ve iki yöndeki amortisör katsayıları hesaplanır. Hareket oranının karesi kullanılır. 145 mm sıkışmada ek yay, 205 mm'de progresif tampon devreye girer. Valf eğrisi araç hızına değil mil hızına bağlıdır. Yağ sıcaklığı, tahmini güç ve soğuma ile güncellenir. Katsayılar oyun kalibrasyonudur.
- Ön ve arkada strok farkına göre 3600 ve 2200 N/m denge çubuğu. İki temastan biri yoksa aktarım sıfır. Zıt impulslar şasiye uygulanır. Düzeltilmiş yük çekiş sınırına ve iz hesabına girer. Orijinal yüksek hızlı gövde desteği korunur.
- HUD üst ve alt kesitlerinde gri çizgiler şasi ve teker merkezleri, mavi amortisör, zikzak yay. Sarı ek yük, kırmızı son strok, koyu renk temas kaybı. Düşey hareket okunabilirlik için büyütüldü. Şema fiziksel bağlantı noktalarının birebir çizimi değildir.
- Sınırlar: ışın tabanlı tekerler. Ayrı yaysız kütle, rijit aks mafsalları, 4-link, kavitasyon ve gerçek valf akışı çözülmüyor. Isıl değerler ölçümle kalibre edilmedi. Fiziksel telefon, uzun süreli ısınma ve ağ eşleşmesi denenmedi.

Ölçüm (önizleme 0ca1bc6, tests/articulation.test.mjs ve tests/static-grip.test.mjs)

- Sabit düz platformda 12 cm sağ ön basamak, 90 adım sonra 50,77 mm strok farkı ve ±182,78 N aktarım. Basamağı kaldırınca ortalama boy 209,07 mm'ye döndü. 120 adım ortalaması, boş 209,072 mm ve tavanda 120 kg ile 201,165 mm. Hesap 120 × 9,81 / (4 × 37200) = 7,91 mm. Canvas çizim komutlarında aks ucu yer değiştirdi. Piksel kontrolü yapılmadı.
- Ön deneme eb8f884 harita başlangıcında basamak sonrası yükle 0,44 mm fark verdi, 2 mm alt sınırını geçemedi. Bu konumdaki değişken teker yüklerinin nedeni ayrıştırılmadı. Düz platform testi yalnızca sabit zemindeki kalibrasyonu kanıtlar.
- 10 sn dinlenme testinde başlangıçta 6,49 mm / 0,0148°, çamurlu eğimde frenle 0,061 mm / 0,00189°, parkta 1,53 mm / 0,0356°. Eski sürüme göre sapma artışı var. 10 mm ve 0,1° sınırları içinde. İki yönde 450° komut korundu.
- TypeScript ve Vite derlemesi, 75/75 otomatik test başarılı.

# Duruşta tutunma ve 900° direksiyon · 21 Aralık 2026

- Baz ef7e12b. Vehicle Physics Code Review B–C (telemetri ve temas), E (manevra), F (model), Terrain Interaction T2 (çekiş). Valley'de dört yüklü zemin teması ve sekiz sakin fizik adımından sonra lastik kuvveti sınırında yatay hız ve düşey eksen dönüşü giderilir. Gaz veya bağlı vinç bu desteği keser. Fren kullanılmadığında eğim sınırı yaklaşık %5,5.
- tests/static-grip.test.mjs, 60 Hz, 3 sn oturma + 10 sn gözlem, en büyük yatay uzaklık ve başlangıca göre yön farkı. (-700,-650) fren 40,38 cm / 3,763° → 0 cm / 0,000082°. El freni 0,092 cm / 0,597° → 0,0061 cm / 0,00187°. (0,-93) frensiz sapma yaklaşık sıfırdan 0,079 cm / 0,00183° seviyesine çıktı. Üç durumda da bırakıp gaz verince 3 sn içinde 1 m aşıldı.
- 0663e26 önizlemesinde tests/mobile-controls.cjs Chromium'da 12 ekran ölçüsünde sürüş ve yürüme düzenlerini, yatay ekranda iki yönlü tam kilidi, gazla eş zamanlı çevirmeyi, göbek sürüklemesini ve iptali doğruladı. Çember ±110° yerine ±450°. Şasi paneli gerçek lastik açısını gösterir. Valley düşük hız ilavesi 7 m/s'de sıfırlanır.
- Kabin animasyonu sol ön lastikten bağımsız. Fiziksel telefonda dokunma hissi, modelin tam kilitte çamurluğa temas görüntüsü ve farklı eğimlerde uzun süreli davranış henüz doğrulanmadı.
- 0663e26 tam test paketi 73/73. Son kabin bağlantısını içeren 97f3243 önizlemesi TypeScript, Vite ve iki hedefli fizik testini geçti. Kabin komutu ±450°, ön iç 45,25°, dış 31,38°, arka 0° ölçüldü.

# Mobil sürüş ve araç göstergeleri · 21 Aralık 2026

- [Başlangıç sürümü](https://github.com/batuhanue/wildter/commit/85954aa7ee10ef58f28f32d0216d1db16058094a) üstüne uygulandı. İlgili bölümler Foundation 0.0 ve 0.1A girdi örnekleme, Vehicle Physics Code Review B–C teker verileri ve P0 ölçüm. Direksiyon komutu mevcut InputState.read yolunda örneklenir. Süspansiyon, lastik ve aktarma katsayıları değiştirilmedi.
- [Mobil görünüm](https://wildter.vercel.app/?mobile=1) dokunmatik cihazlarda otomatik açılır. Sol alttaki direksiyonun kenarını döndür veya göbeğini yatay sürükle. Tam giriş için görsel dönüş sınırı her yönde 110°, merkez boşluğu 2°. Sağ altta gaz, fren, geri ve el freni var. Çekiş ve yön bilgisi sağdaki canlı şasi çiziminden okunabilir. Harita ve kurtarma komutları ayarlarda. Haritanın mobil çizim düzlemi 700 yerine 360 CSS piksel, yenileme sınırı 20 Hz.
- [Chromium önizlemesinde](https://github.com/batuhanue/wildter/commit/972bb693050198f226bbfe327aaa33ea3b5bbfaf) 320×568 ile 1024×768 arasında 12 boyutta sürüş ve yaya düzenleri kontrol edildi. İlk koşuda kamera dokunuşu kaçtı. Düğmeler işaretçi kimliğini takip edecek şekilde düzeltildi. Yeni koşuda aynı anda gaz ve yön, bırakma, iptal ve kamera geçti. Çalışan laboratuvarda −0,434 yön komutu, −0,224 radyan ön teker açısı ve 0,625 gaz ölçüldü. Her iki tuvalde çizim ve ayarlardan harita kapatma/açma doğrulandı.
- Küçültmenin işaretçi koordinatlarını da kaydırdığı görüldü. Boyutlar ve merkez ofsetleri ayrı ayarlandı. [Son yerleşim ölçümünde](https://github.com/batuhanue/wildter/commit/ea240e4c51b22908adbcb75f5f365299238e7045) 667 × 375 CSS pikselde yatay merkez farkı 0,0234 piksel. CPU görüntüleyicide de gaz, ön teker açısı, harita ve şasi çizimi, giriş bırakma ve harita açma/kapama doğrulandı. İlk tam koşuda TypeScript, Vite ve 71/71 Node testi geçti, atlanan test yok. Sonraki önizlemede yalnız işaretçi stili ile test araçları değişti.
- Tekrar için Playwright Chromium kurulu ortamda `node tests/mobile-controls.cjs` ve `node tests/mobile-drive.mjs` çalıştırılır. Yerel ek kontrollerde açı sarması, fren, geri, ekran yönü değişiminde bırakma ve klavye/kumanda önceliği doğrulandı. Fiziksel iOS ve Android cihazlarda dokunma hissi, çentik yerleşimi ve uzun sürüş performansı ölçülmedi.

# Çamlıgöl · Deforme olabilen zemin · 21 Aralık 2026

[Uygulama, tekrar adımları ve sınırlar](docs/terrain/VALLEY-SOIL.md) · [Yağmurlu çamur rotası](https://wildter.vercel.app/?at=-700,-650&weather=rain)

- Teknik dayanaklar arasında [T1](docs/terrain/T1.md) ve [T2](docs/terrain/T2.md) yüzey, nem, yük ve tutuş sözleşmeleri, Terrain Interaction Roadmap v1 T3–T4, [P2](docs/performance/P2.md) tasarım ve sınırlar, P3–P4 geometri ve collider yaşam döngüsü, [M1](docs/network/M1.md) oda ve ilgi alanı, Vehicle Physics Code Review C–D temas ve süspansiyon yer alıyor. GIANTS ve Chrono bağlantıları uygulama belgesinde.
- [Başlangıç](https://github.com/batuhanue/wildter/tree/250727d380ed274b905dfbec391132ff79f0de83) üzerinde 66/66 Node testi geçti. Varsayılan lastik çözümünde çökme adımı atlanıyordu. Yeni sürümde Rapier üçgenleri değişir. Yaya, tekerlek ve yükler değişen yüzeye aynı fizik dünyasında temas eder. Yüksek çözünürlük yalnız araç ve oyuncu yakınındaki değişen karelerde etkinleşir. Y ile kuru, nemli ve yağmurlu koşullar seçilebilir.
- İlk denemede araç dört saniyede yalnız 0,83 m ilerledi. Dururken kazma ve yumuşak zeminde yokuş desteğinin gazla çatışması düzeltildi. [Tam kontrol](https://github.com/batuhanue/wildter/commit/3fc357c477d27b50348d9b6b40d8ca7bda8ec3fb) Vercel önizlemesinde TypeScript, Vite, 29 araç ses kaydı ve 69/69 Node testini geçti. Node süresi 85,13 sn. Atlanan test yok.
- [Son ölçüm](https://github.com/batuhanue/wildter/commit/017655acda4a57ec3919ae498b485f4d03371123) başlangıcında x = −700, z = −650, frenle 120 adımda sıfır değişen parça. %70 gazla 240 adımda +5,605 m ileri hareket. Fizik ışını farkı 77,764 mm, aynı noktadaki iz verisi 77,764 mm. Serileştirip geri yükledikten sonra şasi 62,710 mm aşağıda ve dört teker temas halinde. Kuru 0,550 ve ıslak 0,299 tutuş katsayısı, kanalda 48,04 mm hesaplanan su derinliği. Bölgeden çıkış ve dönüşte collider testi geçti.
- Oda testinde iki yakın oyuncu, 180 m uzaktaki gözlemci, geç katılma, tekrar gönderim ve sınır dışı hücre reddi doğrulandı. Ayrı yerel WebSocket testinde 9 hücre aktarıldı. Gönderen ve alıcı 78 mm ölçtü. Tekrar için `node tests/soil-socket.mjs`.
- İlk Chromium denemesinde eksik sistem kitaplığı, ardından sayfa yenilemesinde 30 sn aşımı görüldü. Son iki önizlemede Chromium WebGL 2 ile 70.225 köşeli yakın zemin açıldı. Yağmurlu başlangıçta derinlik 0 mm, test izi oluşturulup sayfa yenilendikten sonra 68 mm. Geçici derleme komutları ve Chromium kurulumu önizlemeye özgüdür.
- Açık riskler gerçek telefon ve masaüstü GPU süreleri, uzun süreli yoğun izler, sert sınır geçişleri, sınırlı oda önbelleği ve iki fiziksel cihazla internet testi. Ayrı WebSocket servisinin yayını doğrulanmadı. Oda kayıtları kalıcı sunucu veritabanına yazılmıyor. Nem yerel senaryo ayarıdır. T5 kalibrasyonu ve 60 FPS hedefi için kabul verilmedi.

# Ses ve çayır · 18 Aralık 2026 · Engine Simulator motor sesleri

Önceki ses bankasının tamamı kaldırıldı: public/audio/i6 altındaki 12 dosya, i6.json, ses paneli, audio-local ve audio-check araçları, audio-decode ve audio-drive testleri ile /?audio=local denemesi. Referans 35c1ac3.

- Yeni sesler [Engine Simulator](https://github.com/Engine-Simulator/engine-sim-community-edition) (MIT) ile [engine-sim-sound-exporter](https://github.com/Talhasarac/engine-sim-sound-exporter) a548360 kaynağından üretildi. Motor 2JZ [I6]. 850–6000 d/d arasında 13 devir noktası, her noktada yüksüz ve tam gaz döngü, ayrıca marş, çalışma, başarısız marş ve stop. 30 WAV, 44,1 kHz mono, 5.204.124 bayt. Devir dinamometreyle sabitlendi, döngüler tam 720° çevrim. Döngülerde enerjinin %98–100'ü motor çevrim harmoniklerinde.
- Oyunda iki komşu devir noktası ve iki yük katmanı eşit güçle karışır. Kalkışta tork konvertörü kayması gibi devir rölantinin 650 d/d üstüne kadar çıkar. Marştan sonra rölanti yumuşak girer.
- Çayır: kameranın 62 m çevresinde 16 m parçalar halinde çim öbekleri, rüzgâr salınımı, uzakta sönümlenme ve aracın altında ezilme. Yalnız görsel, çarpışma yok. Vadiye 509 eğrelti, çiçekli ot ve böğürtlen eklendi (845 → 1354 yerleşim). Engel sayısı değişmedi.
- 31/31 Node, tsc, Vite derleme ve ses yayın denetimi geçti. Chrome ses testi 30 dosyanın yalnız Ses aç sonrasında indiğini, 850–3700 d/d noktalarının çaldığını, en fazla 4 eşzamanlı kaynağı ve tek AudioContext'i doğruladı. Vadi tarayıcı testi 11.313 çim öbeği ile geçti.
- Açık: çakıl yolu ve fren sesi kaldırıldı, yerine ses yok. Engine Simulator marş motoru vınlaması üretmez, marş yalnız krank sesidir. Kabin sesi dış sesin süzülmüş halidir. İnsan dinlemesi, Safari, Firefox, mobil ve çimin FPS etkisi ölçülmedi. Yeniden üretim: [tools/engine-sim](tools/engine-sim/README.md).

---

# G4 / Vehicle C–D · 18 Aralık 2026 · Karma fren düzeltmesi

Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6 T02/T03/T06/T08 ve 8 C–D, Terrain Roadmap v1 §§5, 8–9 TI-02/03 ve ADR 0002. Referans 8b68e4a, test edilen sürüm a1e0019. Standart Rapier sürüşü varsayılan kaldı.

- [Fren kabulü](https://github.com/batuhanue/wildter/actions/runs/50216513699) 62 önce/sonra çifti ve 124 iz, sıfır karşılaştırma hatası. 76 Vehicle C, 112 Vehicle D izi ve iki modun tarayıcı kontrolleri geçti.
- [Genel kabul](https://github.com/batuhanue/wildter/actions/runs/50216513655) 24/24 Node, derleme, hızlandırılmış fizik, CPU, WebGL, kurtarma ve çevrimdışı kayıtlar geçti. Ayrı endurance işi atlandı.
- Islak asfalt–çamur, 25 km/sa, deneysel C. Tepe yön sapması 59,34° → 5,08°, kilitli adım 67 → 0. Duruş yolu 4,81 → 9,95 m, en yüksek yanal yer değiştirme 19,5 → 33,1 cm. Denge kazancı duruş mesafesini uzattı. Varsayılan kullanıma geçiş önerilmedi. Yeni fiziksel cihaz, mobil ve uzun sürüş ölçümü yok.
- [Teknik rapor](docs/vehicle/BrakeBalance.md) · [Ölçümler](reports/brake-balance.json) · [Ham izler](https://github.com/batuhanue/wildter/actions/runs/50216513699/artifacts/17191460904). Vehicle E, main aktarımı ve dağıtım yapılmadı.

---

# G4 / Vehicle D · 18 Aralık 2026 · Teker teması ve süspansiyon

Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6 ve 8 D, Terrain Interaction Roadmap v1 §5.3, ADR 0002. Deneysel D modları Vehicle C lastiğini kullanır. Standart Rapier davranışı varsayılan kalır.

- [Genel kabul 1890955](https://github.com/batuhanue/wildter/actions/runs/50146946995) 24/24 Node, derleme, hızlandırılmış fizik, CPU/WebGL ve G1 geçti. Ayrı endurance işi atlandı. Sonrasında yalnız testler, iş akışı ve kayıtlar değişti.
- [D kabulü b5de604](https://github.com/batuhanue/wildter/actions/runs/50215501660) 132 kalibrasyon koşusu, 112 iz × 3 zamanlama, 28 önceki sürüm eşleşmesi. Üç tarayıcı modu, JSON ve standart moda dönüş geçti.
- 30 cm boşluk düzeneğinde tek ışın 39/401, beş ışın ve küre 0/401 geometrik kaçırma. Hareketli ıslak sağ basamakta çubuk açık beş ışın 32 adım, küre 8 adım yük kaybetti. Islak karma fren sapması C 59,34°, D küre 58,57°, standart 5,14°. Kontrol kaybı açık. Deneysel ayarlar varsayılana alınmadı.
- D için fiziksel GPU kayıt dizisi ortam değişiminde doğrulanamadı. Mobil ve 20 dakikalık D sürüşü ölçülmedi. [Rapor](docs/vehicle/D.md) · [JSON](reports/vehicle-d.json) · [Ham izler](https://github.com/batuhanue/wildter/actions/runs/50215501660/artifacts/17191226013). Vehicle E, main ve deployment başlatılmadı.

---

# G4 / Vehicle C · 17 Aralık 2026 · Deneysel lastik

Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6, 8 C, Terrain Roadmap v1 §§5, 8–9 ve ADR 0002. Karşılaştırma referansı 992b0eb. Deneysel mod yalnız T panelindeki Lastik seçimiyle açılır. Standart model varsayılandır.

- [Araç C kabulü cde9a0a](https://github.com/batuhanue/wildter/actions/runs/50144874303) 378 tek teker kombinasyonu, 76 iz, 228 zamanlama koşusu, standart modelde 38/38 B eşleşmesi. Her deneysel tekerde Rapier motor, fren ve lastik darbeleri sıfır doğrulandı. Tarayıcıda deneysel → standart geçişi ve iki JSON kaydı geçti. B, T2 ve T1 tekrarları geçti.
- [Genel kabul 7d51097](https://github.com/batuhanue/wildter/actions/runs/50144395889) 24/24 Node, derleme, hızlandırılmış fizik, WebGL ve CPU kurtarma ve G1 geçti. [Son genel tekrar cde9a0a](https://github.com/batuhanue/wildter/actions/runs/50144874214) da geçti. Ek yay ve ani manevra testi yerel Rapier 0.19.3 yükleyicisiyle iki tekrarda doğrulandı.
- İlk 80 km/sa çamur denemesi yüzey dışına çıktığı için dışlandı. Düz pist devamıyla ıslak çamurda 66,77 → 114,34 m. Islak karma zeminde tepe fren sapması 5,14° → 59,34°. **Varsayılan geçişi önerilmedi.** Tek ışın, kilitlenme, güç aktarımı ve birleşik kayma kalibrasyonu açık. Arc 130V kısa sürüşte kare p95 16,80 ms. Mobil ve C için gerçek 20 dakika NOT RUN.
- [Rapor](docs/vehicle/C.md) · [JSON](reports/vehicle-c.json) · [Ham izler](https://github.com/batuhanue/wildter/actions/runs/50144874303/artifacts/17156193901). Vehicle D, main aktarımı ve dağıtım başlatılmadı.

---

# G4 / Vehicle B · 17 Aralık 2026 · Araç telemetrisi

Teknik Belge Koordinasyonu v1 G4, Vehicle Physics Code Review v1 §§3–4, 6 ve 8 B ile ADR 0002. T panelindeki Araç dinamikleri ve JSON şeması 2, kontrolcü darbeleri, yanal ivme, yön değişim hızı, yük dağılımı, süspansiyon hızı ve tork komutlarını kaydeder. Kayma ve kilit işaretleri tahmindir.

- [Vehicle B kabulü a829b3a](https://github.com/batuhanue/wildter/actions/runs/50142346918) 19 senaryo, iki zemin nemi ve üç zamanlama ile 114 tekrar. Karşılaştırılan alanların tümü T2 2268af7 ile eşleşti. 22 T2 senaryosu ve T1 karşılaştırması geçti. Chrome JSON indirmesinde 252 adım doğrulandı. İlk testte dönüşten sonra bütün tekerler için asfalt varsayılmıştı. Hareket sırasında yüzey profili kontrol edilerek düzeltildi. Son tarayıcı koşusu yalnız asfalt gördü.
- [Genel kabul 7e38dc6](https://github.com/batuhanue/wildter/actions/runs/50141596037) 24/24, derleme, hızlandırılmış fizik, CPU ve WebGL, bağlam kurtarma, G1 tarayıcı ve çevrimdışı kayıt geçti. Bu sürümden a829b3a'ya yalnız Vehicle B test ve iş akışı dosyaları değişti.
- Arc 130V 1080p, iki 30 saniye. Kopyalama kapalı/açık 56,33/56,39 FPS. Fizik p95 0,60 ms. Kare p95 18,20 ms ile 16,67 ms hedefi karşılanmadı. Mobil, B için 20 dakika, gerçek teker kilidi ve sabit yarıçap doğrulaması açık. Önceki adım teması ve tek ışın sınırlamaları sürüyor.
- [Teknik rapor](docs/vehicle/B.md) · [Sonuçlar](reports/vehicle-b.json) · [38 ayrıntılı sürüş](https://github.com/batuhanue/wildter/actions/runs/50142346918/artifacts/17157373245). Vehicle C, main ve deployment başlatılmadı.

---

# G4 / T2 · 17 Aralık 2026 · Aktif çekiş

Koordinasyon v1 G4, Terrain Roadmap v1 §§4–5, 7–9, 11 (TI-01–05, TI-09), Vehicle Review v1 T02/T05/T06 ve ADR 0002. Rapier tek lastik kuvveti otoritesi. T panelinden T1 karşılaştırması seçilebilir. Yaylar, sönümleme ve kütle merkezi korundu.

- [T2 kabulü 20edfc0](https://github.com/batuhanue/wildter/actions/runs/50119343448) 22 senaryo × 3 nem × 3 zamanlama geçti. Kuru fizik T1 ile aynı. 25 km/sa asfalt fren mesafesi 2,333 → 2,523 m, toprak 3,188 → 5,121 m, çamur 6,416 → 8,479 m. Karma fren yön sapması 3,45° → 5,14°.
- [Son genel kabul 20edfc0](https://github.com/batuhanue/wildter/actions/runs/50119343498) 24/24 Node, derleme, hızlandırılmış fizik, tarayıcı, G1 CPU ve WebGL geçti. Ayrı endurance işi atlandı.
- [Aynı oyun kodu c9fca69](https://github.com/batuhanue/wildter/actions/runs/50118625619) genel kabul ve 24/24 Node geçti. Sonrasında yalnız T2 testine kısmi gaz deneyleri eklendi. %18 gazda 2H ve 4H sıralaması beklentisi hatalıydı. İkisi de kaydı. %32 gaz ve 5° eşdeğer yükte ıslak çamurda üç saniyelik ilerleme 0,106 / 1,046 / 2,516 m.
- Açık riskler: basamakta en çok 100 ms temas kaybı, bir adımlık yük gecikmesi, tahmini kayma ve oyuncu hissi. 1080p Arc 130V'de üç kısa sürüşte kare p95 16,80 ms. 16,67 ms hedefi karşılanmadı. T2 uzun cihaz ve mobil testleri NOT RUN.
- [Rapor](docs/terrain/T2.md) · [Ölçümler](reports/t2-traction.json). Vehicle B, T3, main aktarımı ve dağıtım başlamadı.

---

# G4 / T1 · 17 Aralık 2026 · Yüzey ve nem ölçümü

Teknik Belge Koordinasyonu v1 G4 ve Terrain Interaction Roadmap v1 §§4–5, 7–9, 11 temel alındı. T1 işlevsel kabulü geçti. Test edilen sürüm dfe92a6, karşılaştırma d0876c0. T panelinde kuru, nemli ve ıslak senaryolar ile dört bağımsız temas örneği var. Tahmini tutuş raporlanıyor. T2 çekiş kuvvetleri uygulanmadı.

- [T1 kabulü](https://github.com/batuhanue/wildter/actions/runs/50094809885) 3.721 nokta, yedi yüzey, 1.880 ışında en çok 0,016 mm yükseklik farkı. 36 fren/viraj, dört yüzey geçişi ve dokuz karma fren tekrarı P2 ile eşleşti. 155 satırlık tarayıcı kaydı üç senaryoyu korudu.
- [Genel kabul](https://github.com/batuhanue/wildter/actions/runs/50094809881) 24/24 Node, derleme, hızlandırılmış fizik, tarayıcı, CPU, WebGL ve çevrimdışı ölçüm kontrolleri geçti. Ayrı CI endurance işi atlandı.
- Yerel 20 dakika, 1080p Arc 130V, ıslak asfalt, 72.000 adım, 10.703 m, 123 yön değişimi, sıfır kayıp süre. Fizik p95 0,80 ms. Kare p95 16,80 ms ile 16,67 ms hedefi karşılanmadı.
- Açık riskler arasında kalibre edilmemiş ıslak profil, eski temasın kuvvetlerde bir adım kullanılması ve göl görseli ile kategorik su sınırının ayrışması var. Mobil ve ayrı örnekleme maliyeti ölçülmedi. T2, main aktarımı ve dağıtım başlatılmadı.

[T1 raporu](docs/terrain/T1.md) · [Ölçümler](reports/t1-terrain.json)

---

# G3 / P2 · 17 Aralık 2026 · Arazi parçalarının yüklenmesi

**İşlevsel kabul geçti. Performans hedefi açık.** Referanslar Teknik Belge Koordinasyonu v1 G3/P2 ve World Streaming, Visibility & Performance v1.1 §§5, 9, 15, 21–22. Test edilen kod eb783a6. Dal feature/g3-p2-streaming.

- [S01 ve genel kabul](https://github.com/batuhanue/wildter/actions/runs/50090297558) derleme, 21/21 Node, hızlandırılmış sürüş, CPU ve WebGL tarayıcı, G1 ölçüm paketi geçti. Ayrı endurance işi atlandı.
- [S02, S04 ve S05](https://github.com/batuhanue/wildter/actions/runs/50090297592) 12.240 zemin ışını, en çok 0,021 mm üçgen farkı, beş pozda piksel eşitliği, ters kamera ve eski iş reddi, 100 geçiş, 854/854 geometri temizliği. P1 testi de geçti.
- [S03 son kod](https://github.com/batuhanue/wildter/actions/runs/50090297557) 60 km/sa hedefli 10 dakika, 36.000 fizik adımı, 9.992,81 m, kayıp temas sıfır. SwiftShader kare p95/p99 133,4/150,1 ms. Tam zemin yedeği 2.730/9.072 kare.
- 1080p Intel Arc 130V, 3+3 kısa koşu. Örneklenen üçgenler %19,7 azaldı, çağrılar %21,1 arttı. P2 kare p95 16,9–17,0 ms. 16,67 ms hedefi karşılanmadı. İki koşuda GPU p95 yükseldi. Yedek tam arazi bellekte. Analitik yükseklik ve fizik üçgeni yer yer ayrışıyor. Mobil ve fiziksel 20 dakika P2 NOT RUN.
- [Rapor](docs/performance/P2.md) · [Ölçümler](reports/p2-streaming.json). G4/T1, M1, collider bölme, main aktarımı ve deployment başlatılmadı.

---

# G3 / P1 · 17 Aralık 2026 · Graybox görünürlük

**Karar** — G2/M0 karşılaştırması sonrasında kullanıcı Colyseus seçimini onayladı. Bu karar ilerideki M1 çalışması için kaydedildi. Ağ kodu değişmedi. Sürüm ve nanoid uyumluluğu üretim öncesinde yeniden incelenmeli.

**Kapsam** — Teknik Belge Koordinasyonu v1 G3/P1 ve World Streaming, Visibility & Performance v1.1 §§5, 9, 21–22. Dal feature/g3-p1-visibility. 32 m görünürlük bölgeleri, kamera ve gölge sınırları, mesafeye göre sis kesimi ve kalite A/B deneyi. Tek arazi, fizik, collider ve CPU çizim yolu korundu.

- [P1 kabulü 6013376](https://github.com/batuhanue/wildter/actions/runs/50084864187) geçti. 540 ağaç, 75 dolu bölge, 628 collider. Normal sisle 5/5 karede RGB farkı sıfır. Ağaç gönderimi 2.700 → 1.678, üçgen 393.996 → 369.468, çizim çağrısı 406 → 406. Her açıda 19–84 ağaç yalnız gölge için korundu.
- İlk karede gölge projeksiyonu ve deneysel yoğun sis ufku düzeltildi. Yoğun sis A/B farkı en çok 1/255. Varsayılan yoğunlukta sis kesimi beş pozda hiç tetiklenmedi. İki yönlü sınır testi ayrıca geçti.
- [Aynı oyun koduyla genel kabul](https://github.com/batuhanue/wildter/actions/runs/50086077433) e9403ee üzerinde geçti. Node 21/21, derleme, hızlandırılmış fizik, WebGL ve CPU F05/F07, V04 tarayıcı, G1 CPU, çevrimdışı üç kayıt ve yazılımsal WebGL doğrulandı. Ayrı endurance işi atlandı. [İlk koşu #49](https://github.com/batuhanue/wildter/actions/runs/50084863683) CPU adımında uzadı. Nedeni doğrulanmadı, başarı sayılmadı.
- [P1 ölçüm raporu](docs/performance/P1.md) · [Veri](reports/p1-visibility.json)
- Açık riskler arasında hareketli kamerada matris yükleme maliyeti, fiziksel GPU ve mobil kare süreleri var. SwiftShader sayımlarıyla FPS hedefi doğrulanmadı. P2, M1, main ve deployment başlatılmadı.

---

# G2 / M0 · 17 Aralık 2026 · Ağ deneyi

Koordinasyon v1 G2 ve Multiplayer Network Architecture v1.0 §12 M0 uygulandı. G1 yetki incelemesi ile mevcut Game ve 0.1A sürüşü temel alındı. Deney dalı feature/g2-m0-network. Oyun kaynak kodu ve kök bağımlılıkları değişmedi.

- [M0 kabul koşusu f06c6b5](https://github.com/batuhanue/wildter/actions/runs/50082397624) geçti. Sunucu tek aracı 60 Hz simüle etti. İki istemcinin 822 ortak durumu eşleşti. 10 koşu, 2.719 fizik adımı, sıfır işlem süresi aşımı. Tekrar konum farkı en fazla 0 m.
- Her yöntemde yedi geçersiz komut reddedildi. Sürücü kopması, fren komutu, eski oturum, yeni bağlantı ve giriş zaman aşımı denendi. Her istemci dalgalanmada 9 gecikmiş durumu eledi, ayrı kayıp koşusunda 4 mesaj atıldı.
- 80 ms hedefinde sürücüye WS/JSON 9.618 B/s, Colyseus 5.767 B/s gönderdi. Kodlamalar farklı. Seçim açık. Colyseus 0.16 için nanoid uyarlaması gerekli oldu. İlk sürüm uyumsuzluğu ve test aracındaki süreç mesajı karışıklığı giderildi.
- Açık riskler arasında kısa yerel koşular, geçici kimlikler, tek araç, eski URL API uyarısı ve tek ortamda tekrar var. İnternet, gerçek iki cihaz, üretim yükü, canlı düzeltme ve çökme sonrası kurtarma NOT RUN. G1 kare p95 hedefi ve mobil ölçüm açık.
- [Aynı kodda Foundation, 0.1A ve G1](https://github.com/batuhanue/wildter/actions/runs/50082397546) geçti. Node 21/21, derleme, hızlandırılmış fizik, tarayıcı, CPU, çevrimdışı üç kayıt ve yazılım çizimi doğrulandı. Ayrı endurance işi atlandı. G1 fiziksel cihaz testi tekrarlanmadı.
- [Ayrıntılı rapor](docs/network/M0.md) · [Ölçüm verileri](reports/m0-comparison.json) · [Ham deney çıktısı](https://github.com/batuhanue/wildter/actions/runs/50082397624/artifacts/17130391435)

Sırada ayrı onayla G3/P1 graybox görünürlük var. P2 parça yükleme, M1, main ve dağıtım için onay verilmedi.

---

# G1 · 17 Aralık 2026 · Ortak ölçümler

**Masaüstü ölçümleri tamamlandı.** Graybox ve 0.1A sürüş davranışı korundu. Oyun referansı 9630edd, dal feature/g1-baseline. [Son kontrol #24](https://github.com/batuhanue/wildter/actions/runs/50076065714) ile kesinti denetimi dahil 21 Node testi ve tarayıcı paketi geçti.

| Koordinasyon v1 / G1 kaynağı | Kullanılan bölüm ve kanıt |
|---|---|
| World Streaming v1.1 §§8, 15–17, 20–22 • P0 | 1080p Intel Arc 130V, üç kısa koşu 59,94–60,00 FPS. Kare p95 16,9–17,0 ms. Önerilen 16,67 ms hedefi karşılanmadı. Mobil NOT RUN. |
| Vehicle Review v1 §§3–6, 8 • A | Rapier 0.19.3 fren sınırı kaynak ve altı deneyle kontrol edildi. 180 N istekte 60 Hz için 3 N·s. V01–V08 ve hızlandırılmış V09 korundu. |
| Terrain Roadmap v1 §§2–5, 7–9 • T0 | 11 rotada 30/60/120 FPS yerel tekrar özetleri eşleşti. Altı geçişin altısında önceki temasın tutuşu kullanıldı. Bir adım gecikme açık. |
| Meshy Pipeline v1 §§1–6, 9 • A | 9 FBX ve 10 GLB, sırasıyla 99.790 ve 28.113 üçgen eşdeğeri. 36/36 gömülü PNG yan dosyalarla eşleşti. Ölçek, pivot ve PBR görsel kontrolü açık. |
| Multiplayer v1.0 §§1–8, 13 • inceleme | Yerel saat, yetki, kimlik ve snapshot eksikleri kaydedildi. Ağ ve kalıcı kayıt NOT RUN. |

20 dakikalık gerçek zamanlı Canvas deneyi 72.000 adım ve 123 yön değişimiyle tamamlandı. Kayıp süre sıfır. Intel Arc 130V uzun sürüşünde 72000 adım ve 10,703 km. Kare p95 16,90 ms, p99 17,10 ms. GPU p95 11,39 ms. Toplam atılan süre 0,000 s.

[Ölçümler ve tekrar komutları](docs/performance/BASELINE.md) · [JSON](reports/performance-baseline.json) · [Varlıklar](docs/performance/ASSETS.md) · [Yetki incelemesi](docs/performance/AUTHORITY.md)

**G2 / M0** için yalnız ayrı deney dalı onaylandı. 03, main, Vercel, Neon ve model dönüşümü başlatılmadı. Aşağıdaki bölümler tarihsel kayıtlardır.

---

# Physics Lab 0.1A · 17 Aralık 2026

Araç kabul kapısı V01–V08 geçti. Paket 0.1.0-a.1. Fizik ölçümleri 08b605e, Foundation ana dal kaydı 75e0a2f. Son kontrolde CPU çizimi, 50 m işaretleri ve ek pist regresyonları eklendi.

- 15 pist, birleşik gövde, gerçek tavan yükü, 2H / 4H / 4L, beş ileri oran, Ackermann ve teker bazlı zemin tepkisi.
- 0–30 km/sa 2,067 s. 25 km/sa civarında fren mesafesi asfalt 2,353 m, çamur 6,400 m. [Kabul ve ölçüm raporu](docs/VEHICLE-ACCEPTANCE.md).
- Tekrar için Node 24 ve Chrome ile `npm ci && npm run build && npm test && npm run soak && npm run ui -- --benchmark`.
- 20 dakika hızlandırılmış fizik zamanı ölçüldü. Gerçek zamanlı uzun tarayıcı testi, fiziksel GPU ve mobil bekliyor. Tek ışınlı teker, devir ve kayma tahmini mevcut sınırlardır.
- Vercel ve Neon değişmedi. Dünya etkileşimi ve karakter aşaması 03_PHYSICS_LAB_0.1_B_WORLD_INTERACTION.md ayrı onay bekliyor.

---

# Wild Terrain · 17 Aralık 2026

**Foundation 0.0 PASS** · paket 0.0.2 · doğrulanan oyun kodu [60cb94f](https://github.com/batuhanue/wildter/commit/60cb94f2c805fab08272c16c25429983932785ad).

- Başlangıç kaynağı 100bc04. Sabit saat, giriş, varlık kayıtları, dünya ve Rapier simülasyonu ayrıldı. Geçici modeller collider verisinden bağımsız.
- F00–F05 ve F07 geçti. F02 konum farkı 0 m, F04 kutu hareketi 7,481 m. F06 WebGL 2 yazılımsal ve CPU doğrulandı. Fiziksel GPU ile F09 gerçek mobil testi yapılmadı.
- F08 CPU 800 × 600 durgun araç ölçümü 60,02 s, 3.604 tick ve sıfır kayıp. [Rapor ve sınırlamalar](docs/ACCEPTANCE.md).
- Tekrar için Node 24 ve Chrome ile `npm ci && npm run build && npm test && npm run ui -- --benchmark`.
- Vercel yayını, Neon, sunucu, karakter, kamp ve final sanat çalışması uygulanmadı.
- **Tarihsel kayıt.** 02_PHYSICS_LAB_0.1_A_VEHICLE.md için ayrı kullanıcı onayı bekleniyor.

## 18 Aralık 2026 · Araç giydirmesi · feature/vehicle-skin

**Dönüş noktası Vehicle E, sürüş ve fren kalibrasyonu.** C/D düzeltmesi c15da6c üzerinde kaldı. Islak karma zeminde C savrulması 5,08°, fren mesafesi 9,95 m. Giydirme için kullanıcı önceliğiyle E ertelendi. Fizik, kayıt, ağ, dünya ve varsayılan araç değişmedi.

Kullanılan belgeler 00 Master Prompt, Constitution 1.0, Foundation 0.0, 0.1A, 11 Visual Art Direction, Koordinasyon v1 G4/G5, Meshy v1 §§5–9 araç B–E, Vehicle Physics §8 F, World Streaming P0/P3, Terrain T0 teker pivotları ve Multiplayer M0 görsel/otorite ayrımı. Kapsam tek araç. [Montaj, görüntüler ve yeniden üretim](docs/vehicle/Skin.md)

- npm test 24/24, TypeScript ve Vite derlemesi başarılı. npm run ui ile F05/F07 WebGL ve CPU, V04 tarayıcı testi geçti. CPU yolu model kalitesini ölçmez.
- Yerel Chrome testi model yükleme, dört temas, sürüş, LOD geçişi, bir teker dönüşü, tek kaldırma ve yükleme hatasında graybox dönüşünü doğruladı. Yakın 191.132, uzak 53.437 üçgen. GLB 0 hata ve 54 KTX2 uyarısı.
- Intel Arc 130V, 1080p sabit sahne, iki tamamlanmış 360 karelik koşu. Graybox ve araç ortalama 60 FPS, p99 sırasıyla 17,1 ve 16,8 ms. [Ham ölçüm](reports/skin-perf.json). Ek tekrarlar otomatik denetimin olası Visual Studio telemetrisi uyarısıyla kesildi. Performans artışı veya genel 60 FPS kabulü çıkarılamaz.
- Açık kapılar görsel onay, menteşe hareketleri, stepne ve tavan çıkıntıları, mobil, uzun sürüş ve bellek tekrarları. Üretim kabulü bekliyor. Main ve dağıtım kapsam dışında.



## 18 Aralık 2026 · Varsayılan araç düzeltmesi

Kullanıcı onayıyla WebGL 2 normal girişinde offroad açılır. ?vehicle=graybox, CPU ve yükleme hatası yolları korunur. Meshy §6 ve Vehicle F kapsamında npm run build ile npm run skin başarılı. Chrome testi parametresiz girişte araç ve dört teması, engellenmiş model isteğinde graybox dönüşünü doğruladı. Mobil, uzun sürüş ve Vehicle E açık.

### AUDIO-0 · 18 Aralık 2026 · yerel
Integration v1.1 A–C ve Architecture v1 §§2,6,10. Başlangıç fafda90. tools/audio-check.mjs 13/13 SHA, süre, yollar, WAV ve AAC kapsayıcı kontrolü. 12 runtime 6.837.931 bayt. Referans sunulmaz. Drive 850/4800/6100, statik gazda şaft devri sabit. M0 ayrı deney. Lisans ve dinleme bekliyor. Geri dönüş fafda90.

### AUDIO-1 · 18 Aralık 2026 · yerel
Integration C1. tools/audio-local.mjs yalnız 127.0.0.1, src/client/audioBus ve audioPanel. tests/audio-decode.mjs Chrome 12/12, 6 × 8 s, en yüksek örnek 0,590 FS, 12 ortak tampon ve duruş sonrası 0 kaynak. İnsan A/B, Safari ve Firefox bekliyor. Geri dönüş c728bd7.

### AUDIO-2 · 18 Aralık 2026 · yerel
Integration C2. audioMix, audioVoice, tests/audio.test.mjs 2/2 ve tsc. Gerçek Drive tork talebi / 265 Nm yük tahmini, ölçülmüş krank yükü değil. RPM ve yüzey adaptörü, alternatif önceliği, geçersiz veri ve rate sınırları. Üst devir ve kalibrasyon eksik. Geri dönüş AUDIO-1.

### AUDIO-3 · 18 Aralık 2026 · yerel
Integration C3. ignition.ts, game.ts, audioLocal.ts, view.ts, main.ts, index.html. I kontak, V yakın. Motor varsayılan açık. Kapalıyken gaz engelli, fren ve süspansiyon korunur. Sentetik arıza sadece test panelinden. 4/4 test ve tsc. Shutdown yerine fade, olay dinlemeleri açık. Geri dönüş 9420520.

### AUDIO-4 · 18 Aralık 2026 · yerel
Integration C4 ve Architecture §10. audioSpace.ts kamera yönü ve araç konumu, 5 m referans, 68/80 m, 750 ms timeout. Chrome audio-decode testi aynı tampon ile sentetik M0 snapshot kopya, self, epoch ve uzaklık testini geçti. M0 gerçek tek araçlı ayrı deney. Ağda kontak/yük/olay kimliği yok, canlı iki araç kabulü açık. Edge başlatılamadı. Geri dönüş 4ca650b.

### AUDIO-5-local · 18 Aralık 2026 · yerel
Integration C5. Yerel prototip, yayın kabulü yok. tests/audio-drive.mjs Chrome 1366×768, tek AudioContext, gerçek kapalı gaz, FAILED, tekrar çalışma, hızlanma, V/C ve odak testi geçti. 180'er kare önce 58,70 FPS p99 33,3 ms JS heap 177798378 bayt, idle 60 FPS 17 ms 183352158 bayt. Tek kısa koşu, nedensellik ve sızıntı sonucu çıkarılmaz. Otomatik ses indirme 0, açınca 1 WAV 768044 bayt. 28/28 Node, tsc, Vite build, F05 WebGL geçti. Genel tarayıcı devamı Visual Studio telemetri denetimiyle kesildi. Edge Crashpad açılmadı, Firefox ve Safari ölçülmedi. İki gerçek araç, panner dinleme, 20 dk yük, miks taşması, tını, 30–60 s dikiş ve lisans bekliyor. Git ve dist ses dosyası 0. Yerel deneme node tools/audio-local.mjs ve /?audio=local. Ses kapalı varsayılan. Geri dönüş 0c6a1f7 veya sesin tamamı için fafda90. Main, Vercel, Neon değişmedi.

### Ses yayını · 18 Aralık 2026
Kullanıcı, üretici lisansının herkese açık GitHub ve oyun dağıtımını kapsadığını ve kayıtları dinleyip onayladığını bildirdi. Wildter için testleri geçen değişikliklerin main ve canlıya geçişini onayladı. Integration v1.1 B/C, AUDIO-0–5. Yalnızca onaylı 12 runtime dosyası (6.837.931 bayt). Kaynaklar, ZIP ve sweep hariç. Derlemede tools/audio-release.mjs boyut ve SHA-256 denetler.
Ses aç ile başlar. I kontak, V yakın, C kamera. 28/28 Node, tsc, Vite ve tests/audio-release.mjs Chrome geçti. Normal giriş 0 ses isteği, sonra idle, starter, catch, exterior ve heavy load doğrulandı. Motor kapalı gaz, açık hareket ve susturma kontrol edildi. Rev ve deceleration otomatik oynatılmaz. Gerçek shutdown, kalibre devir/yük, mobil, farklı tarayıcılar ve iki araçlı ağ kabulü açık. Vehicle E beklemede. Geri dönüş fafda90.


### Çamlıgöl 01 · 18 Aralık 2026
İlk oynanabilir 300 × 300 m köy ve göl haritası. WebGL girişinde aktif, ?world=lab ile deney alanına geri dönülür. Kullanıcı iki paketin optimize sürümlerini açık depoda ve oyunda paylaşmayı onayladı. Master Prompt, Constitution, 11 Visual Art Direction, Meshy B–E, World P1–3, Terrain T1/T2 ve Vehicle F dikkate alındı. Vehicle E henüz açık.

- src/valley.ts, world.ts, game.ts ve client altında landscape, tiles worker, stream ve map. 16 bina, 845 toplam yerleşim, 540 sabit blok, 8 hareketli kasa. 22 ayrı GLB 6.427.480 bayt. Meshopt, WebP, paylaşılan geometri, instancing ve doğa için iki ayrıntı seviyesi. Ham ZIP eklenmedi. Yeniden üretim için iki paketi aynı girdi dizinine açıp node tools/valley-assets.mjs <dizin> çalıştırın. reports/valley.json SHA ve üçgenleri içerir.
- 31/31 Node testi, TypeScript ve Vite derlemesi. tests/valley.test.mjs simülasyonda 370 adımda z -93 → -41,80 m, çarpışma ışını, zemin ve tile eşleşmesi, yol açıklığı. İlk tarayıcı denemesi zaman aşımına uğradı. Tam derleme sonrasında tests/valley-browser.mjs Chrome 1280 × 720 iki kez 22/22 model, dört temas, sürüş, reset ve ayrı lab girişini doğruladı.
- Açık konular gerçek cihazlarda uzun sürüş ve mobil kare süreleri, tüm ring turu, bina içleri ve ayrıntılı çarpışma sınırları. Yapılar yaklaşık kutu collider kullanır, servis ve yakıt mekaniği eklenmedi. CPU görünümü sade. M0 ayrı laboratuvarda kalır. Geri dönüş 1fa6b1f.

