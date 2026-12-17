# GAME DESIGN CONSTITUTION 1.0
## Online Off-Road & Camping — Oyun Tasarım Anayasası

**Durum:** İlk tasarım tabanı / onaya açık  
**Tarih:** 17 Aralık 2026  
**Hedef:** Masaüstü tarayıcıda çalışan özgün, 3B, iki kişilik çevrimiçi açık dünya oyunu  
**Geliştirme modeli:** Astra ile aşamalı geliştirme, GitHub üzerinden sürüm kontrolü

> Gerçekçi fizik kurallarına sahip, içinde yaşamak isteyeceğin, iki arkadaşın kendi hikâyesini oluşturabileceği bir açık dünya.

Bu belge bir özellik listesi değil; hangi özelliklerin nasıl geliştirileceğini, hangi kalite düzeyinin kabul edileceğini ve kapsamın hangi koşullarda büyütülebileceğini belirleyen proje sözleşmesidir. Sayısal hedefler ilk mühendislik hedefleridir; ölçüm yapılmadan elde edilmiş performans olarak sunulamaz. Oyunun adı, nihai coğrafyası ve sanatsal detayları henüz kilitlenmemiştir.

## 1. Vizyon ve tasarım öncelikleri

Oyun, araç sürmek ve kamp kurmak üzerinden doğayla fiziksel ilişki kurduğumuz, keşfin kendi başına değerli olduğu sosyal bir yolculuk deneyimidir. Bir yarış oyunu, görev odaklı kamyon simülatörü, açlık barı yönetimine dayalı zorlayıcı hayatta kalma oyunu veya GTA kopyası değildir.

Referansların özgün tasarım ilkeleri: GTA San Andreas — özgür kırsal keşif; SnowRunner — zemin ve araç ilişkisinin hissedilmesi; Motor Town — stilize grafik ile sürüş fiziğinin birlikteliği; Outbound — hareketli yaşam alanı ve doğada birlikte vakit geçirme; RV There Yet? — fiziksel iş birliği; Firewatch — atmosfer ve çevrenin görsel kimliği. Mevcut oyunların haritaları, varlıkları, arayüzleri veya içerikleri kopyalanmayacaktır.

| Öncelik | Kılavuz ağırlık |
|---|---:|
| Dünya ve araç fiziği | %35 |
| Dünya doluluğu ve çevre tasarımı | %30 |
| Multiplayer ve dünya kalıcılığı | %20 |
| Görsel atmosfer | %10 |
| Arayüz ve diğer sistemler | %5 |

Bunlar geliştirme öncelikleridir; bütçe veya bağlayıcı süre dağılımı değildir.

### Değişmez ilkeler

1. Fiziksel davranış dekoratif animasyondan önceliklidir.
2. Oyuncu özgürlüğü zorunlu görev zincirinden önceliklidir.
3. Dünya sıkıştırılmış içeriğe değil, anlamlı keşif ve doğal boşluk dengesine dayanır.
4. Multiplayer ilk mimari karardan itibaren hesaba katılır.
5. Her mekanik, tek başına ve arkadaşla oynanabilirliği gözeterek değerlendirilir.
6. Performans ölçülür; düşük kaliteyi gizlemek için rastgele nesne çoğaltılmaz.
7. Bir özellik yalnızca gözle görünmesi nedeniyle çalışıyor kabul edilmez.
8. Gerçek simülasyon, kontrollü fizik yaklaşımı ve salt görsel efekt ayrı ayrı belirtilir.

## 2. Oyuncu deneyimi

### Çekirdek döngü

Hazırlan → rotayı belirle veya amaçsız keşfe çık → sürüş sırasında dünyayı gözlemle → çevresel sorunları çöz → dur, kamp kur veya yeni bir rota seç → arkadaşınla vakit geçir → ekipmanı topla, yolculuğa devam et.

Hiçbir aşama sürekli görev bildirimi veya zaman sınırı gerektirmez. Bir tepenin ardındaki manzara, geçilemeyen dere veya keşfedilen kulübe başlı başına bir motivasyondur.

### Örnek bir akşam

İki arkadaş kasabadan çıkar; biri sürer, diğeri rotayı ve çevreyi kontrol eder. Yağmur başlar ve zemin kayganlaşır. Araç patinaja düşer. İkili farklı bir yol arar veya uygun kurtarma ekipmanıyla aracı çıkarır. Gölü bulduklarında bagajdan ekipman indirip kamp kurarlar. Akşam bittiğinde kampın konumu ve eşyalar kayıt altına alınır. Sonraki oturumda devam ederler.

Bu senaryo nihai hedefi tanımlar; ilk prototipte bütün adımlar mevcut olmayacaktır.

## 3. Fizik anayasası

### 3.1 Ortak simülasyon temeli

- Dünya ölçeği SI sistemine dayanır: 1 oyun birimi = 1 metre; kütle kilogram, hız m/s, kuvvet newton olarak tanımlanır.
- Fizik sabit zaman adımında çalışır; görüntü kare hızından bağımsızdır. Başlangıç hedefi 60 Hz fizik, 60 FPS görüntüdür. Gerektiğinde alt adımlar ölçümle belirlenir.
- Görsel poz ile fizik gövdesi ayrılır; render interpolasyonu kullanılabilir ancak fizik verisini değiştirmez.
- Dinamik nesneler için kütle, sürtünme, çarpışma katmanı ve uyku durumu tanımlanır. Hızlı hareketli kritik cisimlerde sürekli çarpışma algılama gerektiğinde etkinleştirilir.
- Uyuyan nesneler gereksiz hesaplanmaz; uzaktaki dekorlar dinamik gövdeye dönüştürülmez.
- Aynı başlangıç durumu ve kaydedilmiş girişler ile testler tekrarlanır. Tüm istemcilerin kusursuz deterministik olacağı varsayılmaz.
- Fizik değerleri merkezi ve sürümlenmiş konfigürasyonlarda saklanır; araç davranışı sahneye gömülmüş rastgele sabitlerle kurulmaz.

### 3.2 Araç

İlk araç özgün, orta boy, mekanik görünümü inandırıcı bir 4x4 olacaktır. Gerçek marka veya model zorunluluğu yoktur. Dingil mesafesi, lastik çapı ve ağırlık gibi parametreler modelle tutarlı olmalıdır.

| Sistem | İlk Physics Lab | İleri hedef |
|---|---|---|
| Gövde | Rigid body, kütle, ağırlık merkezi | Yük dağılımı, parça hasarı |
| Süspansiyon | Dört bağımsız yay/sönümleyici | Daha gelişmiş temas ve artikülasyon |
| Motor | Gaz, tork/çekiş, fren, geri vites | Motor eğrisi, vites, 4x4 ve diferansiyel |
| Tekerlek | Temas, tutuş, dönüş ve patinaj | Farklı lastik, basınç ve çekiş parametreleri |
| Devrilme | Fizik gövdesinin doğal davranışı | Kurtarma ve hasar sonuçları |
| Yük | Tek ilk test kütlesi veya yüklenebilir eşya | Bagaj, tavan yükü, ağırlık merkezi etkisi |

Raycast tabanlı Rapier araç kontrolcüsü başlangıç noktasıdır. Basamak, keskin kaya ve hendeklerde tek ışınlı tekerlek temasının yetersiz kalabilmesi beklenen bir risktir; çoklu temas/sweep tabanlı çözümler ihtiyaç doğrulandığında araştırılır. Oyuncu konumu doğrudan değiştirilerek sürüş taklit edilmez.

### 3.3 Zemin ve çamur

Yüzey türü yalnızca dokuyla belirlenmez. Her yüzey fiziksel veri taşır: boyuna/enine tutuş, yuvarlanma direnci, yumuşaklık, ıslaklık ve kurtarma zorluğu.

- Asfalt: yüksek tutuş, düşük direnç.
- Çakıl: değişken tutuş ve daha kolay kayma.
- Toprak: nemden etkilenen tutuş.
- Çamur: azalan taşıma/çekiş kapasitesi, ek hareket direnci.
- Kaya: geometrik engel ve temas farkı.

Aşama A: yüzeye göre gerçek kuvvet ve tutuş değişimi. Aşama B: lastik izleri ve ıslaklık; görsel izler fiziksel deformasyon değildir. Aşama C: yerel derinlik hücreleri ve batma/direnç modeli. Aşama D: gerçekten değişen çarpışma geometrisi, yalnızca performans ve ağ testleri başarıyla geçerse.

Yağmur, zemin ıslaklığını artırabilmeli; ıslak zemin sürüşü etkilemelidir. Çamura saplanma yalnızca hızın yapay biçimde sıfırlanmasıyla temsil edilmez.

### 3.4 Su, hava ve nesneler

- Su ilk aşamada derinlik, yüzey ve fiziksel hacim ile temsil edilir; daha sonra kaldırma, akıntı ve derinlik kaynaklı direnç eklenir. Görsel dalgalar gerçek akışkan simülasyonu kabul edilmez.
- Hava durumu tek bir simülasyon saatine bağlıdır. Yağmur, nem, görüş ve zemin yüzeyleri ilişkili sistemlerdir.
- Odun, kutu, bidon ve kamp eşyaları taşınabilir nesnelerdir. Nesne eldeyken taşıma durumu tanımlanır; bırakıldığında tekrar fizik kurallarına döner.
- Bir nesnenin dünya içinde her oyuncu için tek kimliği ve yetkili durumu bulunur.
- Vinç/halat için fizik kısıtları veya kuvvet tabanlı yaklaşım kullanılır; bağlantı noktaları doğrulanır. Gerçek esnek halat simülasyonu ilk sürüm zorunluluğu değildir.
- Kırılan veya hareket eden çevre nesneleri seçici tasarlanır; tüm ağaçların ve dekorların eşzamanlı dinamik olması hedeflenmez.

## 4. Yaşayan dünya anayasası

### 4.1 Coğrafya ve ölçek

Önerilen kimlik: Karadeniz ve Balkan kırsalından esinlenen özgün dağlık bölge; orman, göl, dere, yayla ve küçük yerleşimler. Karar henüz kesin değildir. Gerçek yerleşimler bire bir kopyalanmaz.

| Evre | Yaklaşık boyut | Amaç |
|---|---:|---|
| Physics Lab | 300 × 300 m | Fizik davranışlarının ölçülmesi |
| İlk dikey kesit | 1 × 1 km | Tam bir yolculuk, keşif ve kamp döngüsü |
| İlk ana bölge | 4 × 4 km | Birden çok biyom ve yerleşim |

Büyük bölgeye geçiş ancak küçük dünyanın doluluğu, fizik ve performansı kabul edildiğinde yapılır. 16 km² kesin teslim taahhüdü değildir.

### 4.2 Dörtlü doluluk modeli

**Coğrafi:** vadi, yamaç, seyir tepesi, dere, mağara, şelale, kıvrılan patikalar.  
**Yaşamsal:** hayvanlar, seyrek trafik, kasaba sakinleri ve kampçılar; atmosferik arka plandan etkileşimli yapay zekâya aşamalı ilerleme.  
**Fiziksel:** açılan bagaj, taşınabilen odun, hareket eden taş, kullanılabilen kamp eşyaları ve fiziksel engeller.  
**Hikâyesel:** eski kulübe, terk edilmiş araç, geçmişin izlerini taşıyan çevre ve özgün küçük gizemler.

Bir nesne yoğunluğu hedefi, dünya doluluğunun kanıtı değildir. İlk dikey kesitte en az bir ulaşım bağlantısı, bir kamp alanı, bir farklı rota, bir fiziksel engel ve iki anlamlı keşif noktası bulunmalıdır. Oyuncular yürüyüş veya sürüş sırasında kabaca 2–3 dakikada bir anlamlı keşif fırsatına ulaşabilmeli; bu bir test hipotezidir, her anı içerikle doldurma emri değildir.

### 4.3 Üretim ve kalıcılık

El yapımı ana yollar, arazinin topoğrafyası ve özel yapılar; tohumlu dağıtım ile bitki örtüsü ve küçük dekor üretimi. Rastgele dağıtım kuralları biyom, eğim, yükseklik, yol ve su mesafelerini dikkate alır. Yolun ortasında ağaç, su altında bina gibi hatalar otomatik kontrollerle yakalanır.

Dünya parçalara bölünür. Her parçanın sabit kimliği, üretim tohumu, sürümü ve değişiklik kaydı olur. Yakın çevre yüklenir, uzak çevre daha sade temsil edilir. İstemci ve sunucu aynı dünya sürümünü kullanır. Kamp, hareket ettirilen eşya ve oyuncunun önemli değişiklikleri baştan kayıt edilebilir biçimde modellenir.

## 5. Sanat yönetimi

**Detailed Stylized Low Poly.** Stilize formlar, özgün silüetler, kontrollü detay, doğal malzemeler ve inandırıcı ışık.

- Araçlar yalnızca kutu geometrilerden oluşan geçici maketler olarak kalmamalı. Tekerlekler, tampon, şasi, farlar, kabin ve ekipman ayrı görsel öğeler olarak tasarlanır.
- Ağaçlar ve taşlar birkaç anlamlı varyanttan oluşur. Bitkilerin boy, renk, dönüşü kontrollü çeşitlendirilir.
- Arazi keskin üçgenlerden oluşsa dahi güzergahta istemsiz tümsek ve fiziksel artefakt oluşmamalıdır. Görsel ağ ile çarpışma ağı ayrı optimize edilebilir.
- Renk paleti: çam yeşili, toprak kahvesi, taş grisi, sisli mavi, kamp ışığında sıcak amber.
- Gün batımı, sis, yağmur ve gece atmosfere hizmet eder; zorunlu aşırı bloom, agresif renk doygunluğu veya yapay cam arayüz yoktur.
- 3B modeller özgün oluşturulur veya kullanım izni doğrulanmış kaynaklardan alınır. Kaynak ve lisans bir varlık envanterinde kaydedilir.
- UI sade ve bilgi odaklıdır: küçük hız/yakıt göstergesi, bağlamsal etkileşim istemi ve açılabilir harita. Geliştirici telemetrisi ortak oyun HUD'ına dönüşmemelidir.
- Ses: motor yüküne, zemine ve hava durumuna tepki veren katmanlar; rüzgâr, kuş, su ve kamp ateşi. Müzik keşfi boğmaz. Ses varlıkları özgün veya uygun lisanslıdır.

## 6. Karakter, kamp ve etkileşim

İlk kamera planı: araçta üçüncü şahıs takip kamerası, kabin içinde birinci şahıs; yürüyüşte birinci/üçüncü şahıs alternatifleri tasarım onayına bağlıdır. Klavye/fare ana giriş, gamepad daha sonra.

- Karakter collider'ı dünyayla fiziksel olarak etkileşir; eğimler ve engeller sınırlıdır.
- Araca binme/inme, koltuklar, sürücü yetkisi ve kontrol aktarımı sunucu durumunda tutulur.
- Kamp ekipmanı menüden sınırsızca üretilmez; araç veya oyuncu envanterindeki öğeden dünyada bir nesne oluşturulur. Yerleştirme yüzey ve çarpışma kontrolü yapar.
- İlk kamp kapsamı: çadır, ateş, sandalye, fener ve ekipman kutusu. İleri kapsam: yemek, olta, su, bakım ve daha geniş kişiselleştirme.
- Ağır açlık/uyku cezaları, zorunlu görevler ve tekrarlı kaynak toplama ilk kapsamın dışındadır. Bunların eklenmesi ayrı tasarım kararı gerektirir.

## 7. Multiplayer anayasası

Başlangıç hedefi özel kod/bağlantı ile katılınan **iki kişilik oda**. Dört oyuncuya genişleme sonra değerlendirilir. Ortak dünyada iki ayrı araç sürme ve sürücü/yolcu olarak birlikte yolculuk nihai hedeftir.

### Yetki ve senkronizasyon

- Sunucu dünya, araç fizik durumları, koltuk sahipliği, envanter ve nesne sahipliğinin yetkili kaynağıdır.
- İstemci giriş komutları gönderir. Kritik fizik ve oyun olayları sunucuda doğrulanır; istemci kendi konumunu doğrudan gerçek kabul ettiremez.
- İlk ağ hedefi: simülasyon 60 Hz, durum yayınları 15–20 Hz. Ölçümlerle revize edilir. Uzak nesnelerde interpolasyon; kendi araç girdilerinde gerektiğinde client prediction ve reconciliation.
- Araç ile vinç veya taşınan eşya gibi bağlı objeler tek yetki modeli altında değerlendirilir. Eşzamanlı nesne alma ve koltuk seçme sunucuda atomik olarak çözülür.
- Bağlantı kopması güvenli durum oluşturmalıdır. Oyuncu yeniden bağlandığında sunucudan güncel durum alır; eşya kopyalanmamalı, araç veya kamp silinmemelidir.
- Odaya erişim doğrulanır; tahmin edilemeyen oturum anahtarları, mesaj doğrulama ve hız sınırlama uygulanır.
- Çevrimiçi oyun tarayıcıda iki sekmenin birbirinden bağımsız bağlanmasıyla değil, iki ayrı cihazdan gerçek internet bağlantısı üzerinden de test edilir.

### Kalıcı dünya

Neon/PostgreSQL bir öneridir. Her fizik karesini veritabanına yazmak yerine önemli olaylar ve belirli aralıklarla dünya kaydı tutulur. Dünya, dünya sürümü, oyuncu, araç, kamp, nesne durumu ve oturum ayrı kimlikler taşır. Oluşturma/silme işlemleri tekrarlı istemlere karşı güvenli olmalıdır. Dünya kaydı ile geçici oda durumu farklı katmanlardır.

İlk ağ prototipinde tam veri tabanı zorunlu değildir; kayıt modeline uygun tasarım zorunludur. Eşya kaydı ve yeniden bağlanma doğrulanmadan kamp kalıcılığı tamamlandı denmez.

## 8. Teknik mimari

| Katman | Başlangıç tercihi | Açıklama |
|---|---|---|
| İstemci | TypeScript + Vite + Three.js | Modüler tarayıcı oyunu |
| Renderer | WebGL 2, ardından WebGPU değerlendirmesi | İlk uyumluluk, ölçüme göre WebGPU; aynı görsel çıktıyı doğrulama |
| Fizik | Rapier WASM | Sabit adım ve ortak fizik konfigürasyonu |
| Multiplayer | Node.js + Colyseus | Uzun ömürlü yetkili oda sunucusu |
| Kayıt | Neon PostgreSQL | Sunucudan kontrollü kalıcılık |
| Varlıklar | Özgün veya lisanslı GLB/glTF | Modeller, dokular, animasyonlar |
| Dağıtım | GitHub + Vercel istemci | Oyun sunucusu için ayrı sürekli çalışan host |
| Test | Otomatik birim, entegrasyon, browser ve gerçek cihaz | Performans/fizik telemetrisi |

Sunucu sağlayıcısı henüz seçilmemiştir. WebSocket desteği tek başına sürekli çalışan simülasyon sunucusu garantisi değildir. Oyun sunucusunun süre sınırları, bellek ve gecikme koşulları kurulmadan önce doğrulanır.

### Önerilen kod sınırları

- client: render, kamera, input, UI, ses, istemci ağ katmanı.
- simulation: ortak tipler, araç, fizik, yüzey, etkileşim, simülasyon saati.
- world: arazi, parçalar, biyom, varlık yerleşimi, kalıcı nesne kimlikleri.
- server: oda, yetki, state, bağlantı, kayıt, doğrulama.
- assets: özgün varlıklar, sürümlü varlık manifesti ve lisans kayıtları.
- tests: fizik benchmark sahneleri, ağ testleri, kayıt senaryoları.
- docs: anayasa, mimari karar kayıtları, ilerleme ve test sonuçları.

Bu yapı ilk günden ayrı klasörlere ayrılabilir; gereksiz mikroservis karmaşıklığı oluşturmaz.

### Optimizasyon

- Instance rendering, LOD, frustum culling ve gerektiğinde parça yükleme.
- Bir görsel mesh için gerektiğinde daha sade collider geometrisi.
- GPU ve CPU süreleri ayrı ölçülür, fizik sabit adımı görsel FPS'ye bağlanmaz.
- Varlıklar sıkıştırılır, görünürlük mesafesi ve kalite ayarı tanımlanır.
- Dinamik dünya objelerinin fizik ve ağ güncellemeleri önem ve yakınlığa göre filtrelenir.
- İlk platform masaüstü Chrome/Edge ve klavye/fare; Firefox ve diğer tarayıcılar test kapsamı aşamalı genişletilir. Mobil ve konsol ilk sürüm şartı değildir.

## 9. İlk sürüm kabul testleri — Physics Lab 0.1

Test sahnesi: asfalt düz hat, fren bölgesi, çakıl, çamur, kontrollü eğim, kayalık basamak, dere yatağı ve taşınabilir nesneler. İlk su bölgesi gelişmiş akıntı simülasyonu içermek zorunda değildir.

| ID | Senaryo | Başarı ölçütü |
|---|---|---|
| P01 | Sabit fizik | Aynı girişler 30 ve 60 FPS'de aynı fizik süresine yakın sonuç verir; farklar raporlanır, anlamlı davranış değişimi oluşmaz. |
| P02 | Sürüş ve fren | Gaz, fren, geri gidiş ve direksiyon kesintisiz çalışır. 3 tekrarlı fren ölçümü kaydedilir. |
| P03 | Süspansiyon | Bir teker engeldeyken ilgili teker sıkışması ve gövde eğimi görünür; teker zemin altına sürekli geçmez. |
| P04 | Zemin karşılaştırması | Aynı araç ve kontrollü girişte kuru asfalt ile çamur arasında ölçülebilir hız, kayma veya ivme farkı bulunur. |
| P05 | Eğim | Aynı eğimde durma, kalkış ve çekiş sınırı tutarlı davranır. |
| P06 | Devrilme | Araç zorlayıcı eğim veya çarpışmada fizik kurallarına göre devrilebilir; gizli otomatik düzeltme yoktur. |
| P07 | Nesne çarpışması | Araç kutuya çarpar, kutu itilir ve uygun fizik olayları tetiklenir; sürekli gövde içinden geçmez. |
| P08 | Kamera | Araç takip ve kabin kameraları fark edilir biçimde çalışır; aşırı titreşim ve duvar içi görüntü kontrol edilir. |
| P09 | Karakter | Araçtan çıkıp yürünebilir, engel ve eğim davranışı kontrollüdür; tekrar araca binilebilir. |
| P10 | Uzun oturum | 20 dakikalık sürüşte çökme veya simülasyonun kilitlenmesi görülmez; bellek ve fizik adımı takip edilir. |
| P11 | Performans | Belirlenmiş referans PC'de 1080p orta kalite için medyan 60 FPS hedefi; %1 low, CPU/GPU süreleri kaydedilir. |
| P12 | Tekrarlanabilirlik | Sahne tohumu, araç konfigürasyonu ve giriş kaydıyla test yeniden üretilebilir. |

Telemetri paneli: FPS, frame time, fizik adımı süresi, araç hızı, gövde açısı, dört teker temas ve süspansiyon verisi, yüzey türü, patinaj, aktif fizik gövdesi sayısı. Uygulanabilen metrikler sayısal, kalanlar açıkça etiketli gözlem olarak tutulur.

FPS hedefi donanımın GPU/CPU bilgisi alındıktan sonra kesinleştirilecektir. İlk prototipte tüm fizik sistemlerinin gerçek dünyaya bire bir uyumu iddia edilmeyecektir.

## 10. Sürüm yol haritası ve geçiş kapıları

| Sürüm | Kapsam | Sonraki sürüme geçiş şartı |
|---|---|---|
| 0.0 Foundation | Yeni repo, simülasyon adımı, sahne, input, test altyapısı | Temiz kurulum ve üretim build'i, temel çarpışma testi |
| 0.1 Physics Lab | Bir araç, test arazisi, yüzeyler, kamera, karakter, nesneler, telemetri | P01–P12 sonuçları; kritik fizik hatası yok |
| 0.2 Shared World | İki kişilik özel oda, sunucu fiziği, koltuk, etkileşim senkronizasyonu | İki ayrı cihaz, yeniden bağlanma ve nesne kopyalanmama testleri |
| 0.3 Living Nature | Biyom, bitki örtüsü, gündüz/gece, dinamik yağmur ve zemin nemi | Hava ve zemin arası ölçülebilir etki; performans hedeflerinin yeniden doğrulanması |
| 0.4 Camp Life | Çadır, ateş, eşya taşıma, kamp kaydı | İki oyuncunun kamp kurup çıkıştan sonra geri dönmesi |
| 0.5 First Expedition | Küçük elle tasarlanmış bölge; yol, alternatif rota, keşif, kamp | İki oyuncunun 30–60 dakika görev olmadan keşif yapabilmesi; oyun testi |
| 0.6+ Expansion | Yeni bölgeler, yerleşimler, araçlar, dinamik olaylar | Mevcut dünyada kalite, kayıt uyumu ve performans korunmalı |

Ağ sürümünün hedef testleri: 50–150 ms gecikme ve sınırlı paket kesintisi simülasyonu; iki oyuncu aynı nesneyi almaya çalıştığında tek sonuç; linkle odaya katılma; host/istemci bağlantı kopması ve yeniden bağlanma; dünya kaydında çifte nesne oluşmaması. Yumuşak görsel geçiş hedeflenir, gecikmenin tamamen ortadan kalkacağı vaat edilmez.

## 11. Değişiklik yönetimi

- Her görev küçük ve geri alınabilir bir commit ile ilerler; çalışan sürümler etiketlenir.
- PROGRESS.md fiilen biten işler, açık sorunlar, ölçüm sonuçları ve bir sonraki adımı tutar.
- Mimari kararlar tarih, gerekçe ve alternatiflerle kaydedilir.
- Test başarısızlığı gizlenmez. Geçici maketler ve simüle edilmeyen efektler işaretlenir.
- Bir kapsam eklemesi çekirdek fizik veya dünyayı zayıflatıyorsa ayrı sürüme ertelenir.
- Gerçek dünyada çalışan test yapılmadığında «online hazır», «fizik gerçekçi» veya «60 FPS» gibi doğrulanmamış beyanlar kullanılmaz.
- Kod ve veri kayıtları birbirinden bağımsız test edilir; veri kaybına yol açabilecek şema değişiklikleri kontrollü migration ve geri dönüş planı gerektirir.

## 12. Şimdilik kapsam dışı

MMO, açık herkese sunucular, PvP, büyük görev senaryosu, sınırsız prosedürel dünya, ileri akışkan simülasyonu, BeamNG seviyesinde soft-body araç hasarı, yüzlerce tamamen simüle edilen NPC, gerçek marka araç kataloğu, mobil oyun ve konsol çıkışı. Bunlar kalıcı yasak değil; doğrulanmış temel altyapıdan önce ele alınmayacak özelliklerdir.

## 13. Açık kararlar

1. Özgün oyun adı ve dünya coğrafyası.
2. Nihai kamera tercihi, karakter görünümü ve kampın hayatta kalma derinliği.
3. Referans oyuncu bilgisayarının GPU/CPU/RAM özellikleri ve tarayıcı desteği.
4. Oyun sunucusu sağlayıcısı ve işletim maliyeti.
5. İlk 4x4 modelinin tasarım dili.
6. Ücretsiz veya ücretli varlık kullanım sınırı.

Bunlar Physics Lab temelinin hazırlanmasına engel değildir. Ancak bağlı özelliklerin kalıcı kararlarından önce doğrulanmalıdır.

## 14. İlk uygulanacak görev

**Foundation 0.0 ve ardından Physics Lab 0.1.** Ayrı bir yeni proje oluştur. Three.js + Rapier WASM simülasyon çekirdeğini, giriş sistemi ve test sahnesini kur. İlk aracı geçici ama doğru ölçekli bir modelle çalıştır. Önce sürüşün gerçek kuvvetlerden doğduğunu ve fizik testlerinin anlamlı sonuç verdiğini doğrula. Bundan sonra sanat varlıklarını ve büyük dünyayı genişlet. Online sunucu entegrasyonu için ortak durum tiplerini gün birden tanımla, ancak henüz gerçek ağ testi yapılmadan multiplayer çalışıyor kabul etme.

### Teknik referanslar (ön araştırma)

- Three.js WebGPU renderer: https://threejs.org/manual/pages/webgpurenderer
- Rapier araç kontrolcüsü: https://rapier.rs/docs/user_guides/javascript/character_controller/
- Rapier determinism koşulları: https://rapier.rs/docs/user_guides/javascript/determinism/
- Colyseus: https://docs.colyseus.io/
- Colyseus durum senkronizasyonu: https://docs.colyseus.io/state
- Three.js instancing: https://threejs.org/docs/pages/InstancedMesh.html

Bu belge tasarım tabanıdır; kod, oynanabilir demo veya yayınlanmış multiplayer hizmeti henüz değildir.
