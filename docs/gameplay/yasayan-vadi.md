# Wildter · Yaşayan vadi yol haritası

## Serbest dolaşım ve rastlantılar (3.0.12)

Prologdan sonra oyun görev kovalatmaz. İlk görev (Barınak) elden verilir; sonrasında hiçbir görev kendiliğinden öne
geçmez. Açık görevler haritada ve küçük haritada içi boş baklava işaretiyle bekler. İşarete gelip durunca görev başlar.
Görev listesinde (J ya da üstteki liste düğmesi) açık bir göreve dokununca o görev öne geçer; öndeki göreve bir daha
dokununca bırakılır. Bırakılan görev haritada beklemeye devam eder, yanından geçmek onu yeniden başlatmaz.
Hiçbir görev önde değilken ekranda hedef yazısı durmaz. Yapılan her şey (toplanan boru, satın alınan yakıt, bulunan
seyir noktası) görev önde olmasa da sayılır.

Yol kenarında zaman zaman derdi olan biri bekler: mazotu biten, susayan, odunu kalmayan. 260 metre yakına gelince
haritada el işaretiyle görünür. Önce derdini dinlersin, sonra istersen verirsin. Geçip gidersen hiçbir şey olmaz;
altı oyun saati sonra yoluna devam eder. Yardım edersen para, eşya ya da bilmediğin bir seyir noktasının yeri gelir
ve olay vadi günlüğüne yazılır. Kim, nerede ve ne zaman çıkacağını gün ve saat belirler; zar atılmaz. Her
karşılaşmadan sonra dört oyun saati kimse çıkmaz, son dört kişi tekrar gelmez. Kişiler `godot/data/encounters.json`
içindedir.

Eksikler ve sıradaki adımlar: `docs/gameplay/YOL-HARITASI.md`.

Testler: `roam_test`, `chance_test`.

## Sıradaki ana geliştirme · Dinamik olaylar ve rastlantısal karşılaşmalar

NPC’lerin günlük rotalarında oyuncunun müdahale edebildiği olaylar başlayacak. Olaylar oyuncu uzaklaşsa da ilerleyecek. Yardım etme, geç kalma ve müdahale etmeme sonuçları karakterin sonraki konuşmasına ve Vadi günlüğüne yansıyacak. Görsel çalışma ayrı bir yan geliştirmedir.

Çamlıgöl’de oyuncu ilk işi bitirdikten sonra aynı yoldan döndüğünde ne değiştiğini görebilmeli. İlk bölümün sorusu, “Kendi kampımı kurarken vadide kimin yolunu açıyorum?” Her yeni sistem bu soruya oyuncunun eylemiyle cevap vermeli.

## 1. Ustanın odun payı · İlk uygulama

Panodan bir tomruk işi al, kesim alanında yükle ve depoya indir. Ustanın mesajından sonra herhangi bir iş panosuna dön. Kararı erteleyip başka işler yapabilirsin. Teklif vadi başına bir kez açılır. Seçim kalıcıdır.

| Karar | Hemen | Sonraki ziyaret |
| --- | --- | --- |
| İlk kamp | Başlangıç odunluğunda en az dört odun olur. Oyuncunun fazladan dizdiği odun korunur. | Stok dördün altına düştüğünde üç oyun saatinde bir odun gelir. |
| Köyler | Ortak odunluklar 12 oduna tamamlanır. | Eksilen her odun 90 yerine 45 oyun dakikasında geri gelir. |

Kendi kurduğun taşınabilir kampı kendin beslersin. İki seçenek de aynı teslimat ücretini verir. Odunu almak, taşımak, ateşi beslemek ve arsa için biriktirmek mevcut sistemleri kullanır. Panoda ustanın sonraki notu anlaşmayı hatırlatır.

Başarılı teslimat teklifi açar. Devrilme, işi bırakma ve erzak veya cam teslimi açmaz. Eski kayıtta toplam sefer sayısı tomruk dışı sefer sayısını geçiyorsa teklif hazırdır. Seçimi ve stokları mevcut kayıt içindeki iş ve kamp bölümleri saklar. Bu mekanik ilk görev zincirini kilitlemez.

## 2. Nehirköy · Karşı kıyı · İlk uygulama

Odun payını seçtikten sonra iş panosundaki **Geçit** sekmesini aç. Açık bir işin varsa önce bitir veya bırak. Selden sonra Nehirköy Marketi ile Nehirköy Kereste arasındaki köprü hasarlı. Vardiya ekibi dört kasa erzak bekliyor. Plan seçimi bu kayıt için kalıcı. Malzeme ve erzak marketten yüklenir. Şantiyede yükü indirince geçiş koşulu değişir.

| Plan | Yapılacak iş | Sonuç | Sonraki Nehirköy teslimatlarında taban ücret farkı |
| --- | --- | --- | --- |
| Kalıcı onarım | Dört tomruğu şantiyeye, dört kasayı depoya götür | Köprü tüm araçlara açılır. 600 ₺ | +100 ₺ |
| Geçici geçiş | İki tomruk götür. İkişer kasalık iki sefer yap | Yüklü ağırlığı 2.400 kg ve altında olan araçlar geçebilir. 450 ₺ | +50 ₺ |
| Batı yolu | Dört kasayla batı virajından geçip depoya ulaş | Köprü kapalı kalır. 250 ₺ | 0 ₺ |

Kısa yol yaklaşık 162 m, batı yolu 463 m. Kırmızı bariyer kapalı geçidi gösterir. Açılan köprüde yeşil işaret tam onarımı, sarı işaret ağırlık sınırını belirtir. Geçici geçiş bu sürümde ağırlık sınırıyla uygulanır, süresi dolmaz. Şantiye onarımı mevcut köprüdeki bariyeri kaldırır.

Son kasayı bırakınca ücret tek seferde ödenir. Araç devrilirse, yük tamamen parçalanırsa veya iş bırakılırsa **Geçit → Sürdür** ile devam et. Tamamlanan onarım ve teslim edilmiş kasalar korunur. Yükü kaybettikten sonra batı virajından yeni yükle tekrar geçmek gerekir.

Godot proje kökünden görev testi için `godot --headless --path godot res://tests/crossing_test.tscn` çalıştır. Test üç kararı, rota farkını, yarım seferi, devrilmeyi, kayıt dönüşünü, tek ödemeyi ve sonraki teklifleri kapsar.

## 3. İnsanlar ve kamp akşamı

İşler → Kişiler ekranında 12 erkek karakter dört sayfada görünür. Her kartta ad, meslek, yaşadığı yer, mesai ve iş yeri bulunur. Tanışılan kişiler işaretlenir. Ev alanı yerleşimi gösterir. Eve varan karakter sahneden çıkar ve yol gösterme düğmesi kapanır. **Yol göster** o anki konumu işaretler. Konuşmak için araçtan in, karaktere yaklaş ve ona bak.

- **Cem Usta** 07.00’de Çamlıgöl iş panosuna gelir. İlk tomruk tesliminden önce 18.00’de ayrılır. Teslimattan sonra 17.20’de yola çıkar ve 19.00–22.00 arasında ilk kampta kalır. Odun payını hatırlar. Geçit işini bitirdikten sonra akşam kampta onunla konuşunca kararının sonucunu bir kez anlatır. Bu not Kişiler ekranındaki kamp günlüğünde kalır.
- **Murat** 06.00–20.00 arasında çalışır. İlk durağı Nehirköy Marketi. Onarım sırasında şantiyede bekler. İş bitince kalıcı onarımda kereste deposunda, geçici geçişte köprü başında, batı yolunda virajda kalır.

Yeni karakterin ilk konuşması tanışmadır. Sonraki konuşmalarda işle ilgili bilgi verir. Örneğin Yusuf Karadere deposundaki kasa sayısına, Halil Nehirköy geçidinin durumuna, Ali balık fiyatına göre konuşur. Konuşma ekranındaki **Kişiler** düğmesi karakterin sayfasını açar.

| Karakter | Meslek | Yaşadığı yer | İş yeri | Mesai |
| --- | --- | --- | --- | --- |
| Salih | Bakkal | Çamlıgöl | Market | 07–21 |
| Orhan | Tamirci | Çamlıgöl | Akaryakıt istasyonu | 08–19 |
| Vedat | Su tesisatçısı | Nehirköy | Çeşme | 06–16 |
| Halil | Marangoz | Nehirköy | Kereste avlusu | 08–18 |
| Yusuf | Kamp aşçısı | Karadere | Kamp mutfağı | 05–20 |
| Bekir | Orman işçisi | Karadere | Orman yolu | 06–17 |
| İbrahim | Sütçü | Akdağ | Yukarıyayla Marketi | 05–14 |
| Osman | Meyve yetiştiricisi | Akdağ | Yayla meyve bahçesi | 07–18 |
| Ali | Balıkçı | Gölhisar | Pazar yeri | 05–17 |
| Kemal | Feribot kaptanı | Gölbaşı | İskele yolu | 06–22 |

Kimlikler ve iş noktaları `godot/scripts/population.gd` içinde tanımlıdır. Konuşmalar kalıcı karakter anahtarıyla kaydedilir. Eski kayıtlardaki iki elemanlı konuşma dizisi Cem Usta ve Murat’a aktarılır. Meslekler ve konuşmalar, kendi başına üretim yapan işçi simülasyonundan önceki aşamadır.

Cem evlerin arasından kamp patikasına çıkar. Murat görev aşaması değişince yol ağını izler. Kapalı köprüyü kullanmaz. Oyunu yolculuk sırasında kaydedersen Murat’ın çıkış yeri, hedefi ve çıkış saati korunur. Cem’in konumu oyun saatine bağlıdır.

Kişi kartı yolculuk, iş ve mola durumunu gösterir. İşaretçi, düğmeye bastığın konumu gösterir. 90 metrenin dışında konum saatten hesaplanır. Yakında yürüyen karakter konuşurken durur, oyuncu önüne dikilirse bekler. Yaya çarpışması oyuncunun karakterlerin içinden geçmesini engeller. Yakındaki karakterler oyuncunun aracına ileri ve geri giderken yol verir. Aracın gövde ve tekerlek ölçüleri geçiş alanını belirler. Yaklaşma hesabı aracın mevcut hızını ve yönünü 1,8 saniye ileriye taşır. Bir temas olursa karakter boş bulduğu tarafa çekilir. Araca kuvvet veya hasar uygulanmaz.

Park etmiş araç yolu keserse karakter iki yanındaki geçişleri kontrol eder. Su, dik zemin veya engeller yüzünden geçemezse bekler ve tekrar dener. Hedef doğrudan aracın altındaysa aracın çekilmesini bekler. Bu davranış oyuncunun aracına özeldir.

### Mahalle sakinleri ve günlük rutinler

18 bölgede toplam 512 karakter var. 500 sakinin yarısı kadın adı taşır; 12 ana karakter henüz erkektir. Kişiler rehberinde 12 ana karakter yer alıyor. Diğer 500 sakinle sokakta konuşabilirsin. İlk tanışmalar kayda yazılıyor. Cem ve Murat görev rotalarını koruyor. Rehberdeki diğer 10 kişi 12.00–12.20 arasında mola veriyor. Örneğin Çamlıgöl’de Salih ile Ahmet’in yanına yürüyerek gidersen sohbetlerini duyabilirsin. Mahalle sakinlerinin mesaileri ve molaları farklı saatlerde başlıyor. Ev içleri ve mesleğe bağlı üretim simüle edilmiyor.

`godot/data/footpaths.json` bölge adı, sınırlar ve ikili rotalar içerir. Her çift için rehber kimliği (veya -1), iş yeri türü ve iki kişinin evden işe ve işten buluşma noktasına giden x,z yolları tutulur. Sıra, mevcut kayıtların kimliklerini belirler. Yeni rotaları sona ekle. Uzak bölgelerin sakinleri her karede güncellenmez. Yaklaşınca günün saatinden konumları hesaplanır.

| Ayar | Ek karakter sınırı | Görünme mesafesi |
| --- | ---: | ---: |
| Düşük | 6 | 32 m |
| Orta | 10 | 40 m |
| Yüksek | 14 | 48 m |
| Ultra | 20 | 56 m |

Ek karakterler aynı MultiMesh’i paylaşır. Çarpışmalar yalnızca 12 metre içinde açılır. Hedef kare süresi uzun süre aşılırsa sınır ikişer azalır, en az iki kişi için yer kalır. Sekiz saniye kararlı performanstan sonra sınır ikişer artar. Rehber kişileri bu sınırdan etkilenmez.

Performans ve test raporlarındaki `nufus` bölümünde ek karakterlerin anlık ve en yüksek sayıları, sınır, son taranan aday sayısı, tamamlanan sohbet sayısı ve ortalama yenileme süresi bulunur. `refresh_us` yalnızca konum ve seçim güncellemesini ölçer. `res://tests/routine_test.tscn` ayrıca altı fizik adımı başına bir yenileme ile CPU maliyetini ölçer. Bu ölçüm çizim süresini içermez.

Ayrı bir kayıt dizininde test etmek için depo kökünden `XDG_DATA_HOME="$(mktemp -d)" godot --headless --path godot --fixed-fps 60 res://tests/residents_test.tscn` çalıştır. Yeni karakterler için aynı komutta `res://tests/population_test.tscn` kullan. Kayıt varsa test başlamaz.

## 4. Çamlıgöl bölümü

Prologdaki araç seçimi ve lastik değişiminden sonra barınağı kur. Cem Usta ilk siparişi haber verir. Suyunu hazırlayınca yönlendirme köye, ardından tomruk işine geçer. Görev listesinden balıkçılık, ev ve kamp geliştirmeyi dilediğin zaman takip edebilirsin.

**Çamlıgöl · Akşam dönüşü** barınak ve ilk sipariş tamamlandığında açılır. Panoda odun payını seç, Geçit sekmesinde bir rota belirle ve dört kasayı ulaştır. Yarım kalan seferde panoya dönüp **Sürdür** düğmesini kullan. Teslimattan sonra ilk kampta 19.00–22.00 arasında Cem Usta ile konuş. Erken geldiysen barınaktan akşam 19.00’a kadar uyuyabilirsin. Son konuşma seçtiğin rotaya göre değişir, kamp günlüğüne yazılır ve bir defa 300 XP kazandırır. Geçidin teslimat ücreti ayrıca ödenir.

Eski kayıtlarda odun payı, geçit ve kamp günlüğü okunur. Yapılmış işleri tekrar etmek gerekmez. Normal performans raporunda ve bot raporunda `camligol` bölümü bulunur.

| Alan | Ne ölçer |
| --- | --- |
| sure_sn | Çamlıgöl’de yeni görev tamamlanana kadar geçen simülasyon süresi. Uyku ile atlanan saatler ve duraklatma hariç. |
| ilk_karar_sn | Odun payının seçildiği saniye. Ölçülmediyse boş. |
| odun_payi, rota, teslim_kasa | Kayıttaki seçimler ve erzak sayısı. Rota tercih oranları birden çok vadinin raporundan hesaplanabilir. |
| yarim_sefer | Geçit tamamlanmadan bırakılan veya kaybedilen nakliye işleri. |
| kampa_donus | Dört kasadan sonra kamptan 35 m uzaktayken 14 m içine girişler. |
| acik_is | Rapor alındığında açık nakliye işi olup olmadığı. |

Bot yeni bir vadide ilk kamp ve kalıcı onarım seçeneklerini kullanır. Mevcut seçimi varsa onu sürdürür. Botun tercihi oyuncu tercih oranlarına katılmamalı. İlk 90 dakikanın yeterli olduğu varsayımı oyuncu testleriyle sınanacak.

`XDG_DATA_HOME="$(mktemp -d)" godot --headless --path godot --fixed-fps 60 res://tests/chapter_test.tscn` bölümün açılışını, yarım kalmış seferi, kayıt dönüşünü ve üç son konuşmayı denetler.

## 5. Bölgeler ve ekonomi

| Bağlantı | Sorun | Yaşayan sonuç |
| --- | --- | --- |
| Çamlıgöl – Karadere | Hasarlı köprü | Kereste ve parça taşımacılığı, yeni işçi seferleri |
| Karadere – Akdağ | Kar ve kaya düşmesi | Yayla ikmali, değişken dağ rotaları |
| Çamlıgöl – Gölhisar | Atıl feribot | İskele onarımı, araçlı feribot ve kıyı pazarı |
| Akdağ – Gölhisar | Terk edilmiş tünel | İkinci ticaret yolu ve kışın alternatif ulaşım |

### Karadere · İlk vardiya

Karadere, Kuzey Yayla yakınındaki ahşap köprünün karşı yakasına eklenen işçi kampıdır. Mevcut yol ağını kullanır. **Çamlıgöl · Akşam dönüşü** bitince herhangi bir iş panosunda **Geçit → Karadere → Başlat** seç. Önceden bu görevi bitirdiysen görev listesinden **Karadere · İlk vardiya** seçilebilir. Nehirköy’deki üç karar da geçerlidir.

| Sefer | Yük ve rota | Sabit ücret | Teslimatın etkisi |
| --- | --- | ---: | --- |
| 1 | Çamlıgöl Kereste → Karadere Şantiyesi, 4 tomruk | 360 ₺ | Kirişler hazır, bariyer yerinde kalır. |
| 2 | Kuzey Yayla Marketi → şantiye, 2 sandık bağlantı parçası | 180 ₺ | Bariyer kalkar, Murat’ın durağı karşı kıyıya geçer. |
| 3 | Kuzey Yayla Marketi → Karadere Kampı, 4 kasa erzak | 220 ₺ | Ekip dönüş kerestesini hazırlar. |
| 4 | Karadere Kampı → Çamlıgöl Kereste, 4 tomruk | 410 ₺ | Vardiya tamamlanır. 350 XP bir kez verilir. |

İlk vardiyada her teslimat bir sonraki seferi açar. Çekici çağırma, yük kaybı veya işi bırakma son teslimatı geri almaz. Panodan **Geçit → Sürdür** ile kalan aşamaya dön. İlk dört seferin toplamı 1.170 ₺. Köylerin erzağı veya Birikim gibi görevlerin kendi ödülleri ayrıdır. Sonraki vardiyalarda iş panosunda bir erzak ve bir kereste ilanı sırayla çıkar. Her tam tur 630 ₺ kazandırır. Oyuncu istediği zaman başka iş seçebilir.

Köprü ilk seferi kabul edince kapanır. Yol, bariyer, yük seçimi, haritadaki rota ve Murat’ın vardiyası aynı kayıt verisini okur. Raporun `camligol.karadere` alanı mevcut aşamayı ve tamamlanan vardiya sayısını içerir. `phase` 0 başlamadı, 1 tomruk, 2 parça, 3 erzak ve 4 dönüş yükü anlamına gelir.

Test için depo kökünden `XDG_DATA_HOME="$(mktemp -d)" godot --headless --path godot --fixed-fps 60 res://tests/north_test.tscn` çalıştır.

### Akdağ · Yayla ikmali

Karadere’de ilk vardiyayı tamamladıktan sonra iş panosunda **Akdağ** sekmesini aç. Dört kasa erzağı Karadere Kampı’ndan al, işaretli geçidi araçla geç ve Yukarıyayla Marketi’nde dur. Geçiş noktasında durman gerekmez. Market, geçiş kaydedilmeden yükü kabul etmez. İlk teslimat 400 XP verir. Ücret her başarılı teslimatta alınır.

| Gün | Aktif seferde yol durumu | İzlenecek güzergâh | Yaklaşık yol | Ücret |
| --- | --- | --- | --- | --- |
| 1 | Kar birikmesi | Batı orman yolu | 2,33 km | 920 ₺ |
| 2 | Virajda kaya düşmesi | Taşlık yan yol | 1,17 km | 570 ₺ |
| 3 | Açık | Doğu sırtı | 1,15 km | 480 ₺ |

Bu sıra vadi takviminde üç günde bir tekrarlanır. Yerel yağıştan bağımsızdır. Pano bugünün seferiyle yarının durumunu gösterir. Yol engeli yalnızca ilgili iş sürerken bulunur. Fiziksel engel, küçük harita, büyük harita ve bot aynı yol düğümünü kullanır. Seferin başladığı gün, yük ve kontrol noktası kaydedilir. Gece yarısı geçse de fiyat ve rota aynı kalır. Teslimat yapılan gün başka bir Akdağ seferi açılamaz. İptalde ödeme yapılmaz, yol açılır, yeni seferde kontrol noktasından yeniden geçilir.

Performans ve bot raporunda `camligol.akdag.trips` açık yol, kar ve kaya güzergâhlarındaki başarılı sefer sayılarını bu sırayla verir. `interrupted` bırakılan veya yükü kaybedilen seferlerin sayısıdır. `day` süren seferin başlangıç günüdür, sıfırsa açık sefer yoktur. `last` son teslimat gününü, `passed` açık seferin geçiş kaydını gösterir.

`XDG_DATA_HOME="$(mktemp -d)" godot --headless --path godot --fixed-fps 60 res://tests/peak_test.tscn` üç güzergâhı, kayıttan devamı ve ödemeleri denetler.

### Gölhisar · İki kıyı

Akdağ’a ilk teslimattan sonra **İş panosu → İskele → Seferi al** yolunu izle. Turna Gölü’nün doğu yakasındaki Gölbaşı ile batıdaki Gölhisar Pazarı arasında çalışırsın.

| Aşama | Teslimat | Kazanç |
| --- | --- | ---: |
| Onarım | Çamlıgöl Kereste’den Gölbaşı İskelesi’ne 4 tomruk | Bir defa 440 ₺ |
| Gidiş | Gölbaşı Marketi’nden Gölhisar Pazarı’na 4 kasa erzak | 240 ₺ |
| Dönüş | Pazardan Gölbaşı Marketi’ne 3 kasa balık | 270, 345 veya 420 ₺ |

Onarım kalıcıdır. İlk tur 350 XP verir. Sonraki turlar erzak yüklemesiyle başlar. Kasa fiyatı her üç oyun gününde 90, 115 ve 140 ₺ olarak döner. Erzağın teslim edildiği gün fiyat sabitlenir. İşi bırakıp yeniden almak fiyatı değiştirmez.

Yüklemeden sonra işaretli iskelede araçla 3 saniye dur. Feribot talep üzerine kalkar. 18 saniyelik geçişten sonra diğer kıyıda el frenini indir. Geçiş sırasında oyun kapanırsa son kayıt kalkış kıyısındadır. Yük kaybında işi İskele sekmesinden yeniden al. Raporun `camligol.golhisar` alanında onarım, erzak teslimi, dönüş fiyatı, geçiş ve tamamlanan tur sayısı yer alır.

### Akdağ · Eski tünel

Gölhisar’daki ilk gidiş dönüşün ardından **İş panosu → Tünel** sekmesi açılır. İki seçenek vardır.

- **Seferi al** ile Yukarıyayla Marketi’nden iki sandık havalandırma parçası al. Akdağ girişine teslim ettiğinde 520 ₺ kazanırsın. İki girişteki ışıklar yeşile döner. Onarım kalıcıdır ve ilk erzak işi otomatik başlar.
- **Batıdan git** ile dört kasa erzağı uzun yoldan pazara götür. Batı yol ayrımında durup işaretli patikayı izle. Bu iş 960 ₺ kazandırır. Onarım ve ilk konvoy görevi açık kalır.

Konvoyda yayladan pazara dört kasa erzak 640 ₺, pazardan yaylaya üç kasa balık 690 ₺ kazandırır. İlk erzak tesliminde bir kez 400 görev XP’si verilir. Dönüşü Gölhisar’daki tezgâhların yanında bulunan panodan al. Bir tur bitince yeniden erzak taşıyabilir veya batı yolunu seçebilirsin.

Yüklü araçla işaretli girişte 3 saniye dur. Konvoy şeridi otomatik izler. Gaz hızlandırır, fren yavaşlatır. Normal geçiş 30 saniye sürer. Çıkışta el frenini indir. Tünel yalnızca konvoy işi sırasında kullanılır. Geçiş sırasında kapanan oyun girişteki güvenli kaydı yükler. Yük kaybı veya iptal onarımı geri almaz.

Raporda `camligol.tunel` altında `opened` onarımı, `trips` tünelden geçen teslimatları, `detours` batı yolu teslimatlarını ve `passed` açık işin ara hedefini geçip geçmediğini gösterir.

### Vadi günlüğü ve kalıcı dünya hafızası

**Duraklat → İşler ve arsalar → Vadi** yoluyla beş yerleşimin erzak stoklarını aç. Aynı ekran ilan panolarında da var. Her depo 12 kasa alır. Koyu sarı sayı, ikiden az kasa kaldığını gösterir. Çamlıgöl ve Nehirköy başlangıçta faaldir. Karadere köprünün açılmasıyla, Akdağ ilk yayla teslimatıyla, Gölhisar iskelenin onarılmasıyla sisteme katılır.

| Oyun saati | Oyuncu uzaktayken de gerçekleşen işlem |
| --- | --- |
| 06.00 | Çamlıgöl boş yer varsa en çok 5 kasa üretir. |
| 12.00 | Çamlıgöl akşam için bir kasa ayırır. Kalanı, beş kasadan az erzağı olan yerleşimler arasında en az stoku olandan başlayarak dağıtır. Eşitlikte öncelik her gün değişir. |
| 18.00 | Karadere iki kasa, diğer faal yerleşimler birer kasa tüketir. Eksik kalan miktar kayda geçer. |

Öğle sevkiyatı başlangıçta bir kasadır. Nehirköy ekibine erzak ulaştıktan sonra orman yolu iki, hafif köprü üç, onarılmış köprü dört kasa taşıyabilir. Tünel kapasiteyi bir kasa artırır. Otomatik sevkiyatlar oyuncuya para veya görev ilerlemesi kazandırmaz.

Oyuncunun uygun erzak teslimatı depoyu doldurur. Fazlası halka dağıtılır. Gölhisar tezgâhları ve Karadere’de erzak bekleyen kampın deposu stokla değişir. Murat kampın ihtiyacından söz eder. Bu aşamada erzak açığı görevleri veya ödemeleri engellemez.

Son 48 olay **Vadi günlüğü** ekranında sayfalanır. İlk kalıcı seçimler ve açılan bağlantılar **Dönüm noktaları** ekranında ayrı tutulur. Eski kayıtların bilinen kararları tarih uydurmadan **Önceki kayıt** olarak gösterilir. Uyku sırasında geçen vardiyalar sırayla işlenir. Duraklatma ve oyun dışındaki süre simülasyonu ilerletmez.

Kayıtta `valley`, test ve performans raporlarında `camligol.vadi` aynı durumu taşır. `stock` dizisinin sırası Çamlıgöl, Nehirköy, Karadere, Akdağ ve Gölhisar şeklindedir. `runs` işlenen vardiyaları, `sent` otomatik taşınan kasa sayısını, `unmet` tüketimde karşılanamayan toplam kasayı sayar. `minute` ilk günün gece yarısından itibaren oyun dakikasıdır.

## 6. Mobil doğrulama ve ortak oyun

Her aşamada Android’de uzun sürüş, uyku, yükleme ve tekrar ziyaret dene. Kare sürelerinin yüzde 95 ve 99 değerlerini, bellek artışını, kayıt boyutunu ve pil tüketimini aynı rotada kıyasla. Ortak oyun aşamasında dünya kararını oturum sahibi uygulasın. İki oyuncunun eşzamanlı seçimi, bağlantı kopması ve tekrar katılma testlerinde stok veya ödeme çoğalmamalı.

## Tasarım dayanağı

Yaşayan Oyun Dünyaları Teknik Mimarisi, nesne durumları ve düşük maliyetli uzaktaki karakterler için temel oldu. Oyunlarda Hikâye ve Döngü Tasarımı, yolculuk ve sakin kamp dönüşü arasındaki ritmi belirledi. Üç Wildter metnindeki bölgesel bağlantılar, ilk 90 dakika ve kalıcı dünya önceliği bu sıraya uyarlandı. Ustanın odun payı ve ikmal süreleri bu prototip için seçildi.
