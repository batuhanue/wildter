# Kampçılık

Kamp, görev bitirmek ya da enerji doldurmak için uğranan yer olmamalı; oyuncu orada vakit geçirmek istediği için
kalmalı. Hedef üç şeyin birleşimi: araçla her yere gidebilme özgürlüğü, doğayla doğrudan temas ve sıcak bir kamp
havası. Bunların hiçbiri yorucu bir hayatta kalma işine dönmez: hiçbir kamp işi zorunlu değildir.

**Başarı ölçüsü:** oyuncu tek bir görev yapmadan 45 dakika kendi kampında kalıp keyif alabiliyor mu?
Bu, telefonda oynanarak ölçülür. Henüz ölçülmedi.

## Kurallar

1. Kamp işi ödüldür, ceza değil. Kahve içmeyen oyuncu bir şey kaybetmez; içen, bir an kazanır.
2. Üst seviye alt seviyeyi boşa çıkarmaz. Karavanı olan oyuncu da zirvede çadır kurmak isteyebilir.
3. Her eşya kullanılır. Sandalyeye oturulur, hamakta yatılır, radyonun istasyonu değişir. Yalnız süs olan eşya eklenmez.
4. Düzen kalır. Oyuncu günler sonra döndüğünde bıraktığı kampı bulur.
5. Az düğme, iyi hareket. Mini oyun yerine iki üç doğal adım ve temiz bir geçiş.
6. Görüntü kalitesi ve 60 kare hedefi aynı kalır. Karavan içi yalnız girilince çizilir, uzak kamp eşyası tek
   çağrıda toplanır, etkileşimler her karede değil olay geldiğinde çalışır. Işık sayısı oyun içinde değişmez.

## Tespitler ve durum (3.0.21)

| Tespit | Kök neden | Durum |
| --- | --- | --- |
| Karavanda uyunamıyor | Yalnız tavanı açılan üç araçta uyku vardı; içeride yatak yeri hiçbir araçta tanımlı değildi. | **Giderildi.** Sekiz minibüs ve karavanda kapıdan "İçeri gir": otur, uzan, uyu. Camp-T3'te içeriden görüntüyle bakıldı; sekizinde de gözün duvarların arasında ve tavanın altında kaldığı testle ölçülür. 3.0.14 ile içeride koridor boyunca gidilir, arka kapak içeriden açılır. |
| Araç üstü çadıra çıkılamıyor | "Uyu" dışarıdan basılıyor, oyuncu yerden hiç ayrılmıyordu. | **Giderildi.** Açık çadırda "Çık": oturunca göz kapı ağzında manzaraya bakar, uzanınca çadırın içindedir; uyku oradan başlar. Merdiveni tırmanma hareketi yok, geçiş anlıktır (K1). |
| Çadırda kamera brandanın üstünde kalıyor | Barınağın bezi asıldıktan sonra sarkıyor; göz sabit 88 cm'de kalıp bezin içine giriyordu. Oturma yeri de alçak tarafa bakıyordu. | **Giderildi.** Göz, bezin o anki en alçak noktasının 34 cm altında durur ve rüzgârla birlikte iner. Oturma yeri yüksek tarafa alındı. |
| Balta ve kütük bulunamıyor | Serbest dolaşımda önde görev yokken dünyada hiçbir işaret yoktu; kütük sık otun içinde kalıyordu. | **Giderildi (yönlendirme).** 70 m içindeki bekleyen görevin yeri dünyada da içi boş baklavayla görünür. Kütüğün çevresindeki otun seyreltilmesi görsel tura kaldı. |
| Süspansiyon parçaları uzuyor | Amortisörün gövdesi de çubuğu gibi iki ucu arasında orantıyla çekiliyordu; teker boşa düşünce gövde lastik gibi uzuyordu. | **Giderildi.** Gövde aksla, körük şasiyle tek parça gider; yalnız aradaki çubuk kayar. Wildter'ın arka amortisöründe asılı araçla önce/sonra görüntüsü çekildi. Model yeniden üretilmedi, sürüş fiziği değişmedi. Diğer 50 araç aynı gölgelendiriciyi kullanır; tek tek bakılmadı. |
| Uyandıktan sonra aşırı parlama | Karartı 0,9 saniyede kalkıyor, göz karanlıktan tam sabah ışığına bir anda çıkıyordu. | **Giderildi.** Perde 2,4 saniyede açılır; pozlama %55'ten başlayıp 6 saniyede tam değerine gelir. |
| Yakın ve uzak kamera mesafeleri | İki sabit mesafe vardı. | **Giderildi (3.0.14).** Ayarlar → Kamera: uzaklık, yükseklik ve görüş açısı ayrı ayrı ayarlanır; %100 eski görüntüdür. Kamera ile araç arasına bir şey girerse kamera öne gelir, gövdenin içinden geçmez. |
| Kamp yerleşime çok yakın | İlk kamp Çamlıgöl kıyısında, evler gölün karşısında görünüyor. Ölçüldü: göz hizasından 14 ev ve elektrik teli görünüyor, en yakın ev 56 m. | **Kısmen giderildi (3.0.17).** Hiçbir evin ve hiçbir telin görünmediği altı yalnız kamp yeri eklendi (K4). Çamlıgöl Kampı yerinde duruyor; onu taşımak ya da ağaçla perdelemek harita kararıdır, yapılmadı. |

## Beş seviye

Beş seviye oyunda "beş yol" olarak durur (3.0.19, K6): sıra değil, yan yana beş kampçılık biçimi. Bir yol, onu
oluşturan şeylerin hepsine sahip olunca açılır; açılan yol açık kalır. Hiçbir eşya kilitli değildir, hiçbir yol
ötekinin önünü kesmez, tek sınır paradır. Eldeki dört kamp seviyesi (Barınak, Yeni kamp, Yerleşik kamp, Ana kamp) ve
ahşap ev olduğu gibi duruyor. Kurallar tek dosyada: `camping.gd`.

| Yol | Ne isteyince açılır | Hepsinin tutarı | Oyunda ne var | Eksik kalan |
| --- | --- | --- | --- | --- |
| 1 · İlkel kampçılık | Branda, kibrit, tencere, balta | 180 ₺ (ilk üçü oyunun başında yanında; balta kütükten alınır ya da 180 ₺) | Barınak, ateş, balık, odun, su kaynatma | — |
| 2 · Donanımlı kampçılık | Sandalye, masa, ocak, lamba, bir kahve ya da çay takımı | 1.000 ₺ | Elle yerleşen yedi eşya, dokuz tarif, termos | Taşınır "kaliteli çadır" ayrı bir eşya değil: kamp seviyesinin çadırı var |
| 3 · Overlanding | Su deposu, buzluk, büyük yakıt deposu | 3.430 ₺ | Su deposu ve buzluk (bu sürüm), üç araçta tavan çadırı ve tente | Yardımcı akü (oyunda elektrik harcayan şey yok; süs olurdu), Wildter için tavan çadırı |
| 4 · Karavan yaşamı | İçinde uyunan bir araç | 2.200 ₺ (en ucuz yataklı araç) | Sekiz araçta içeride otur, uzan, uyu; tavan lambası, radyo, içeriden yağmur | İçeride yemek ve kahve, ısıtma; iç mekân hâlâ gri kutu |
| 5 · Kendi yerin | Bir arsa ve üstünde biten ahşap ev | 1.150 ₺ (en ucuz arsa 550 ₺ + usta 600 ₺) ve elle getirilen 18 odun, 6 metal | Arsa, ahşap ev | Garaj, iskele, odunluk |

## Sıra

- **K0 · Hatalar** (bu sürüm): yukarıdaki altı madde.
- **K1 · Araçta yaşam** (3.0.14, ilk sürümü bitti): aşağıdaki "K1 ile gelenler" bölümüne bakın. Kalanlar: perde, yan
  kapının açılma hareketi, merdiveni tırmanma, iç mekânın eşyası (K2 ile birlikte), radyoda müzik.
- **K2 · Elle yerleşen eşya** (3.0.15, ilk sürümü bitti): aşağıdaki "K2 ile gelenler" bölümüne bakın. Kalanlar: araç
  içine eşya koymak, tente ve rüzgârlık. Eşyanın yağmurda ıslanması K5 ile geldi.
- **K3 · Kahve ve mutfak** (3.0.16, ilk sürümü bitti): aşağıdaki "K3 ile gelenler" bölümüne bakın. Kalanlar: buzdolabı
  ve yiyeceğin bozulması, araç içinde termostan içmek, yudum ve pişme sesleri (gerçek kayıt bulununca), kupayı masaya
  bırakmak.
- **K4 · Yalnız kamp yerleri** (3.0.17, ilk sürümü bitti): aşağıdaki "K4 ile gelenler" bölümüne bakın. Her yerin kendi
  karakteri var (gün batımı, nehir sesi, yıldız, orman). Orman ve sırt köyü görüşten saklar. Hedef sürüş süreleri:
  tesisli kamp 2–4 dk, göl kıyısı 5–8 dk, orman 7–12 dk, dağ 10–15 dk, uzak keşif 15–20 dk. Ölçülen süreler 2,6–4,9 dk:
  hedeflerin altında, çünkü harita küçük (karar bekliyor). Kalanlar: şelale (modeli ve gerçek ses kaydı yok), ilk
  kampın yeri, sürüş süreleri. Sisin çukurda tutması K5 ile geldi.
- **K5 · Hava ve atmosfer** (3.0.18, ilk sürümü bitti): aşağıdaki "K5 ile gelenler" bölümüne bakın. Tentede damla,
  ıslak eşya, kar, nefes buharı, çukur ve göl sisi, çiy, ateş böceği geldi. Kalanlar: eşyanın üstünde kar birikmesi,
  otta çiy pırıltısı, yönü değişen rüzgâr, seviye çadırının bezinde damla, gece hayvanı sesi (gerçek kayıt bulununca),
  eşya ıslaklığının kaydı.
- **K6 · Kamp dükkânı ve ilerleme** (3.0.19, ilk sürümü bitti): aşağıdaki "K6 ile gelenler" bölümüne bakın. Kamp
  rafı, ikinci el geri verme, kamp defteri (beş yol), su deposu ve buzluk geldi. Kalanlar: yardımcı akü ve güneş
  paneli (önce elektrik harcayan bir şey gerekir), Wildter için tavan çadırı, garaj ve iskele, karavanda ısıtma ve
  yemek, eşyanın yıpranması, kazancın oynanarak ölçülmesi.
- **K7 · Serbest zaman** (3.0.20, ilk sürümü bitti): aşağıdaki "K7 ile gelenler" bölümüne bakın. Dürbün, fotoğraf
  makinesi ve albüm, yıldız izleme, mantar toplama ve mantar sote, seyahat günlüğü, yağmur suyu ve araç yıkama geldi.
  Yüzme, kürekli kayık, olta, radyo, hamak ve ateş başında oturma zaten vardı. Kalanlar: yürüyüş yolları, meyve,
  kitap, gitar, eşya temizliği, şelale ve mağara, közde patates.
- **K8 · Birlikte kamp** (3.0.21, ilk sürümü bitti): aşağıdaki "K8 ile gelenler" bölümüne bakın. Aynı ağdaki en çok
  dört arkadaş aynı vadide buluşur: herkes kendi aracıyla görünür, ateşler ortaktır, herkesin kurduğu kamp herkeste
  durur, eldeki eşya elden ele verilir, herkes yatınca sabah olur. Kimse aynı işi yapmak zorunda değildir. Kalanlar:
  internet üzerinden buluşma (aracı sunucu ister), arkadaşın ocağı ve mutfağı, çarpışma, ad ve yazışma.

## K1 ile gelenler (3.0.14)

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| İçeride hareket | Yataklı sekiz araçta sol kol oyuncuyu koridor boyunca götürür; kol oyuncuyu dışarı atmaz, yalnız "Çık" çıkarır. Koridorun sınırı elle yazılmadı: `tools/godot/art/cars/room.mjs` her aracın bitmiş modelinde başın (17 cm yarıçap) hiçbir yüzeye değmediği en uzun aralığı ölçer. Göz koltuğun, dolabın ya da duvarın içine giremez. | `car_test`: sekiz araçta koridorun önü, arkası, yanı; Camp-T3, Troopy ve Kamper'de iç görüntüler |
| Bakarak etkileşim | Düğme, bakılan şeyi yapar: tavana bakınca "Tavan lambası · Yak/Söndür", arkaya bakınca "Arka kapak · Aç/Kapat", öne bakınca "Radyo · Dinle", yana bakınca "Uyu". Uzan/Otur düğmesi her zaman durur. | `car_test`: sekiz araçta dört bakış |
| İç ışık | Tavan lambası, ateşin ve gaz lambasının kullandığı tek ödünç ışığı kullanır; sahneye yeni ışık eklenmez. Lamba yanarken dışarıdan da görülür. | `camping_test`: ışığın yeri ve gücü; gece görüntüsü |
| Yağmurda içeriden seyir | İçerideyken teneke tavan sesi çalar, dışarıdaki yağmur %45'e iner; arka kapak açılınca %70'e çıkar. Yağmur damlası aracın gövdesi boyunca içeri düşmez. | `camping_test`: dört ses ölçüsü; yağmur görüntüsü |
| Radyo | Yarının havasını söyler. Müzik yok: yapay müzik koymaktansa boş bırakıldı. | `car_test` |
| Katalog | Yataklı ve tavan çadırlı araçların sayfasında "Kamp:" satırı var (ör. "Karavan yatağı · Kamp tavanı"). | Sekiz sayfa yeniden basıldı |
| Sürüş kamerası | Ayarlar → Kamera: uzaklık %70–160, yükseklik %70–160, görüş açısı %85–130. | `camping_test`: beş ölçü; üç görüntü |

Yatma yeri de modelden ölçülür: koridorda, yerden 30 cm yukarıda başın sığdığı ilk yer.

## K2 ile gelenler (3.0.15)

Yedi eşya var: sandalye, gaz lambası, katlanır masa, kamp ocağı, kamp sandığı, kilim, hamak. Hepsi kendi modelimiz.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Satın alma | Markette üçüncü sekme: "Kamp". Alınan eşya çantaya değil bagaja gider. Sandık bir tanedir. | `outfit_test`: yedi eşya, para, ikinci sandık |
| Elde taşıma | Bagajda eşyaya dokununca ele gelir; bir seferde bir parça taşınır. Elde durmaz: bakılan yerde, yerden bir karış yukarıda bekler. | `outfit_test`; görüntü |
| Yerine koyma | Eşya bakılan yere konur: en yakın 0,95 m, en uzak 3,4 m. İkinci düğme elde 30'ar derece döndürür. | `outfit_test`: uzaklık, dönüş, yer |
| Konmayan yer | Su, dik zemin, başka eşyanın içi, araç ya da duvar, harita kenarı. Eşya kızarır, nedeni yazar, "Buraya kur" düğmesi çıkmaz. | `outfit_test`: beş neden; görüntü |
| Üst üste | Lamba ve ocak masanın ya da sandığın üstüne konur. Üstü doluyken masa alınmaz: "Önce üstündekileri al". | `outfit_test` |
| Toplama | Her eşyada "Eline al"; bagajın yanında "Bagaja koy". Tencere ocaktaysa su dökülür, tencere çantaya döner. | `outfit_test`: altı eşya toplanıp bagaja girer |
| Sandalye, kilim | Oturulur. Kilimde göz yere yakındır. | `outfit_test` |
| Hamak | "Uzan", "Otur", "Uyu", "Çık". Uzanınca hafifçe sallanır (sarsıntı ayarı kapalıysa sallanmaz). Çatı sayılmaz: yağmur ve soğuk içeri girer. | `outfit_test`: göz yüksekliği, salınım 3 cm, çatı değil |
| Kamp ocağı | Kibritle yanar, odun istemez. Tencere 24 saniyede kaynar, su bidona dolar; balık pişer. Mavi alevi vardır. | `outfit_test`: kibritsiz yanmaz, ısınma, kaynama, pişirme |
| Kamp sandığı | "Aç": çantanın yanında sekiz gözlü sandık açılır. İçindekiler sandık taşınsa da kalır. | `outfit_test`; görüntü |
| Masa ve sandık | İçinden yürünmez, araçla geçilmez. | `outfit_test`: gövde, kayıttan sonra da |
| Zemin | Eşyanın oturduğu yerde çiçek ve eğrelti çıkmaz; çim kalır. Eşya kalkınca bitki geri gelir. | Görüntü |
| Kayıt | Düzen (yer, yön, yanan lamba), sandığın içi ve eldeki parça kayda yazılır. Eski kayıtlar bozulmaz. | `outfit_test`: kayıttan sonra aynı yer ve yön |

Kod: `outfit.gd` (ölçüler, bakılan yer, neden konmaz), `camp.gd` (`set_down`, `take_up`, `_stove`), `camp_view.gd`,
`sheet.gd`, `freight.gd`, `tools/godot/art/gear.ts` (modeller). Tek ışık kuralı sürer: masadaki lamba, ateşin ve
tavan lambasının kullandığı ödünç ışığı kullanır; ocağın alevi ışık değildir.

## K3 ile gelenler (3.0.16)

Dokuz tarif var: Türk kahvesi, moka, filtre kahve, çay, kahvaltı, ızgara, çorba, güveç, konserve. Hiçbiri zorunlu
değildir: içmeyen bir şey kaybetmez, içen bir an kazanır. Mini oyun yok; üç adım var: koy, al, iç.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Mutfak kutusu | Markette dördüncü sekme: "Mutfak". Yedi kap (cezve, moka, filtre, demlik, tava, ızgara teli, termos) ve altı malzeme (kahve, çay, kahvaltılık, et, sebze, konserve). Hepsi çantaya değil, araçta duran 16 gözlü mutfak kutusuna gider. Kaplardan birer tane alınır. | `kitchen_test`: on üç kalem, 1.626 ₺, ikinci cezve alınmaz |
| Kutu nerede | Kutu araca 16 m'den yakınken elinin altındadır. Uzaktaysa: "Mutfak kutusu araçta kaldı". Termos her yerde yanındadır. | `kitchen_test` |
| Koy | Yanan ocağa ya da ateşe bakınca "Pişir". Açılan pencerede dokuz tarif, her birinin istediği ve çıkardığı yazar; eksik olan soluk durur ve nedenini söyler ("cezve yok", "su yok", "kamp ateşi ister"). Su bidondan gider. | `kitchen_test`; görüntü |
| Pişerken | Kabın kendi modeli ocağın ya da ateşin üstünde durur, piştikçe buharı artar; bakınca yüzdesi yazar. Ateş sönerse durur, yeniden yakınca kaldığı yerden sürer. Ocakta bitmeyecek olan "Dök" ile boşaltılır, ocak yeniden toplanabilir. Süreler 10–42 saniye. | `kitchen_test`: ateş söner, yeniden yanar; dökülür; görüntü |
| Al | Hazır olunca "Fincana al", "Bardağa al", "Tabağa al" ya da "Kâseye al". Çay dört bardak, çorba üç kâse çıkar; kalanı kapta bekler. | `kitchen_test` |
| İç, ye | Fincan elde, sağ altta durur; buharı tüter. "İç" deyince kamera çevrenin en açık yanına, varsa suya doğru yavaşça döner; fincan her yudumda ağza gelir. Dört yudum sürer. Bakışı elle çevirmek dönüşü keser. Sandalyede, kilimde, hamakta da içilir. | `kitchen_test`: bakış göle döner, dokununca bırakır; görüntü |
| Ne kazandırır | Kahve: susuzluk, sıcaklık ve biraz enerji. Çay: en çok sıcaklık. Kahvaltı ve ızgara: açlık. Çorba: açlık, susuzluk, sıcaklık. Sayılar `kitchen.gd` içinde `GOOD` tablosunda. | `kitchen_test`: her tarifin verdiği |
| Termos | Hazır içecekte ikinci düğme: "Termosa doldur" (üç fincan). Çantada "Termos · 3 bardak çay" düğmesi elde bir fincan doldurur. On iki oyun saati sıcak kalır; sonra "ılık" olur, susuzluğu giderir ama ısıtmaz. | `kitchen_test`: üç fincan, ılık |
| Konserve | Ocakta ısıtılır (kap istemez) ya da çantadan "Ye" ile soğuk yenir; soğuğu daha az doyurur ve bunu söyler. | `kitchen_test` |
| Izgara | Yalnız kamp ateşinde olur; ocakta "kamp ateşi ister" yazar. Çorba ve güveç eldeki tencereyle pişer. | `kitchen_test` |
| Eski işler | Mutfak kutusu boşken ocak ve ateş eskisi gibi çalışır: su kaynatma, balık pişirme. Balık varsa pencerede "Balık pişir" düğmesi de durur. | `kitchen_test`, `outfit_test`, `camp_test` |
| Kayıt | Kutu ve termosun içi kayda yazılır. Eldeki fincan yazılmaz. Eski kayıtlar bozulmaz. | `kitchen_test`: kayıttan sonra aynı |

Ses: yeni ses eklenmedi. Yağmur, ateş çıtırtısı ve kuşlar içerken de sürer; kap ocağa konarken eldeki "bırakma"
sesi çalar. Yudum, kaynama ve cızırtı için gerçek kayıt bulunmadan ses konmayacak (üretilmiş ses kuralı).

Kod: `kitchen.gd` (tarifler, kutu, termos, yudum, bakış yönü), `camp.gd`, `camp_view.gd` (kap, buhar, eldeki fincan),
`game.gd` (kameranın dönüşü), `sheet.gd` ("Mutfak" penceresi ve market sekmesi), `freight.gd`, `icons.gd`,
`tools/godot/art/galley.ts` (on iki model). Test: `kitchen_test` (108 denetim).

## K4 ile gelenler (3.0.17)

Altı yalnız kamp yeri var. Hiçbirinden ev görünmez, hiçbirinden elektrik teli görünmez. Hiçbiri görev değildir ve
hiçbiri zorunlu değildir: bulan bir manzara ve hazır bir ocak kazanır.

**Yalnızlık ölçüsü.** "Yalnız" bir his değil, bir sayıdır: bir noktadan göz hizasında (1,6 m) 900 m içinde kaç evin
görüldüğü. Her eve, çatısının beşte dördü yüksekliğine doğru bir bakış çizilir; araya arazi girerse ya da bakış üç kez
ağaç tacından geçerse o ev görünmez sayılır. Teller için aynı hesap 600 m içinde yapılır; tel uzakta da bir piksel
kalınlığında çizildiği için ufukta ev kadar göze batar. Aynı ölçüyle eski kamp alanları: Çamlıgöl Kampı 14 ev ve tel,
Nehir Kampı 9 ev ve tel, Dağ Gölü Kampı 2 ev.

| Yer | Tür | Karakteri | Görüntünün saati | Görünen ev (900 m / 2,2 km) | En yakın ev | Sayıyla |
| --- | --- | --- | --- | --- | --- | --- |
| Sazlık Koyu | Göl kıyısı | Güneş suyun üstünde batar | 18.42 | 0 / 0 | 235 m | Bakış yönü batan güneşe 0,2 radyandan yakın; önünde 14–74 m arasında bakılan on bir noktanın çoğu su. |
| Nehir Çayırı | Nehir kıyısı | Nehrin sesi on adım ötede | 14.00 | 0 / 0 | 343 m | Akan su 14 m'den yakın: nehir sesi burada duyulur. |
| Sisli Çukur | Orman | Sabah sisi ağaçların arasında kalır | 06.12 | 0 / 0 | 410 m | Çevresinden 12,9 m alçakta; ufkun yalnız sekizde biri açık. |
| Akşam Sırtı | Dağ | Bütün vadi ayağının altında | 18.30 | 0 / 4 | 422 m | 74 m yükseklikte; ufkun on altı yönü de açık, batan güneşin önünü kesen bir şey yok. |
| Yıldız Düzlüğü | Yayla | Gece gök ufuktan ufka açık | 23.30 | 0 / 0 | 518 m | Ufkun 16 yönünden 15'i açık; 9 m içinde tepede dal yok. |
| Kuzey Kuytusu | Uzak keşif | Yolun bittiği yerde, ormanın dibinde | 09.00 | 0 / 0 | 514 m | Yolu en uzun olan (2,1 km); çevresinden 18,8 m alçakta. |

"Görüntünün saati", kanıt görüntüsünün çekildiği ve o yerin en iyi göründüğü saattir (`camps.json` içinde `hour`). Oyun
bu saati ayrıca söylemez; yerin karakter cümlesi sezdirir.

Akşam Sırtı'ndan 900 m içinde ev görünmez; vadinin öbür ucunda, 2,2 km içinde dört çatı seçilir. Bu yerin karakteri
zaten vadiyi görmesidir.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Bulmak | Yerler haritada baştan görünmez. Oraya varıp durunca (1,4 saniye) "Sazlık Koyu · Yalnız kamp yeri 1/6 · Güneş suyun üstünde batar" bildirimi gelir, yer büyük haritaya adıyla işlenir. Geçerken bulunmaz. | `retreat_test`; görüntü |
| Duymak | Yolda karşılaşılan yabancının "söylenti" hediyesi artık bulunmamış bir kamp yerini de haritada gösterebilir. | `retreat_test` |
| Hazır ocak | Her yerde taş ocak ve bir kütük bekler: kütük, ocağın manzaraya uzak yanında durur. Ocak sönüktür; odunla yakılır, üstünde yemek ve kahve pişer, kütüğe oturulur. İkisi de eldeki modellerdir. | `retreat_test`: düz zemin, kuru, yolun dışında; ağaç ve kaya yok |
| Bakış | Bu yerlerde içilen ilk yudumda kamera, o yerin kendi manzarasına döner (K3'teki genel hesap yerine). | `retreat_test` |
| Kendi yerini seçmek | Kendi kampını kurarken ipucu artık "Kamp yeri · ev görünmüyor" ya da "Kamp yeri · 3 ev görünüyor" yazar. Yasak koymaz, yalnız söyler. Sayım kareye yayılır. | `retreat_test`: 14 ev, 11 karede, karede en çok 0,7 ms |
| Kayıt | Bulunan yerler ve ocakların durumu kayda yazılır. Eski kayıtlar bozulmaz. | `retreat_test`: kayıttan sonra aynı |

**Sürüş süreleri.** Çamlıgöl'deki evden her yere, test sürücüsü (bot) araçla götürüldü: önce yollardan, sonra yoldan
ayrılıp aracın çıkabileceği en az dik araziden. Hız 43 km/s'i geçmedi. Bot köy içinde ve çamurda sık sık takıldı;
takılı kaldığı süre ayrı yazıldı. "Net" sütunu aracın gerçekten gittiği süredir.

| Yer | Yol + arazi | En dik yer | Net sürüş | Takılmayla | Hedef |
| --- | --- | --- | --- | --- | --- |
| Nehir Çayırı | 1.129 + 137 m | 9,9° | 2,6 dk | 4,4 dk | 5–8 dk |
| Sisli Çukur | 1.375 + 72 m | 11,2° | 3,0 dk | 9,8 dk | 7–12 dk |
| Sazlık Koyu | 1.492 + 46 m | 2,1° | 3,4 dk | 10,6 dk | 5–8 dk |
| Yıldız Düzlüğü | 1.967 + 239 m | 11,6° | 3,8 dk | 5,6 dk | 7–12 dk |
| Kuzey Kuytusu | 2.136 + 160 m | 11,4° | 4,0 dk | 5,3 dk | 15–20 dk |
| Akşam Sırtı | 1.542 + 448 m | 11,5° | 4,9 dk | 13,3 dk | 10–15 dk |

- **Hedefler tutmuyor ve bu haritada tutamaz.** Harita 2,9 km kenarlı; en uzak yer evden 2,3 km. 25 km/s ortalamayla
  bile 5,5 dakikadır. Hedeflere varmak için ya harita büyümeli ya da bu yerlere giden yollar çok daha bozuk olmalı.
  İkisi de harita kararıdır; K4'te dokunulmadı.
- Sazlık yolundaki çamurda bot beş kez saplandı. Oyuncu için de orası 4L ve kilit ister; onun süresi net süreden uzun
  olur.
- Yıldız Düzlüğü'nde bot son 15 m'de takıldı; oraya araç 15 m kala bırakılıp yürünerek varıldı sayılmalı.
- Bu süreler bilgisayardaki bot sürüşüdür. Elle ve telefonda sürülerek henüz ölçülmedi.

Bilinen eksikler: tasarımdaki "şelale sesi" yerine nehir sesi var, çünkü oyunda şelale modeli ve gerçek şelale kaydı
yok (üretilmiş ses kuralı). K4'te sis saate bağlıydı ve her yerde aynı koyuluktaydı; çukurun sis tutması 3.0.18'de K5
ile geldi.

Ses, ışık, model: yeni ses yok, yeni ışık yok, yeni model yok. Nehir ve göl sesi eldeki su sesidir; suya yakınlıkla
kendiliğinden duyulur.

Kod: `retreat.gd` (yerler, bulma, yalnızlık ölçüsü, kareye yayılan sayım), `data/camps.json` (altı yer), `camp.gd`
(hazır ocak ve kütük, kamp ipucu), `game.gd`, `big_map.gd`, `kitchen.gd` (bakış), `director.gd` (söylenti),
`save_game.gd`. Test: `retreat_test` (102 denetim). Ölçüm aracı: `tests/retreat_drive.tscn` ve
`tests/retreat_ways.json` (yoldan ayrılınca izlenen arazi yolu); takımın parçası değildir.

## K5 ile gelenler (3.0.18)

Aynı kamp yerine ikinci gelişte hava başka olsun diye, hava artık yalnız göğe değil yere de bağlı: sis çukurda ve
gölde toplanır, kar hattında yağmur kar olur, açıkta kalan ıslanır, örtünün altı kuru kalır. Kuralların hepsi tek
dosyada durur (`climate.gd`, "yerin havası"): yere ve saate bağlı saf hesaptır, kendisi bir şey çizmez. Hiçbiri
zorunlu değildir: ıslanmak can götürmez, yalnız üşütür.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Çukur sisi | Sabah, akşam, gece ve yağmur sisi çukurda toplanır. Bir yerin çevresindeki 24 noktanın (40, 90, 160 m) ortalaması o yerden 12 m yüksekse orası tam çukurdur ve sis 1,9 kat olur. Sisli Çukur ve Kuzey Kuytusu 1,9 kat. Sis katsayısı yürürken yumuşak geçer. | `climate_test`; görüntü |
| Göl sisi | Durgun suyun (göl, bataklık, gölet) üstünde ve kıyısından 110 m'ye kadar sis artar: suyun üstünde +0,7 kat. Sazlık Koyu 2,05 kat, Çamlıgöl 2,3 kat, Dağ gölü 2,6 kat. Nehir akar, sis tutmaz (Nehir Çayırı 1,33 kat, yalnız çukurluğundan). | `climate_test`; görüntü |
| Sırt sisin üstünde | Sisin tabanı artık ayağın altında değil, çevredeki en alçak zeminde durur (en çok 14 m aşağıda). Akşam Sırtı'nda (74 m) taban 60 m'ye iner: sırt açık kalır, sis aşağıda vadide yatar. | `climate_test`; görüntü |
| Öğle aynı | Öğlenin ince pusu hiçbir yerde değişmedi; yeni kural yalnız yerde yatan sise uygulanır. | `climate_test` |
| Kar | Kar zemininde (haritanın kuzeybatı tepesi) yağmur kar olarak yağar: aynı çizimde damla yerine tane. Sessizdir (yağmur ve tavan sesi kısılır); sıçrama, oluk ve cam damlası olmaz. Hava 7 derece soğur. Kar, yağmurun dörtte biri hızında ıslatır. Bildirim: "Kar yağıyor · hava soğudu". | `climate_test`; görüntü |
| Nefes buharı | Hava 9 derecenin altındayken yaya oyuncunun önünde 3,6 saniyede bir küçük buhar çıkar; koşunca sıklaşır. Vadide gece her yerde, kar yağarken gündüz de görünür. Araçta ve çadırda çıkmaz. | `climate_test`; görüntü |
| Islanmak | Açıkta, yağmurda oyuncu ıslanır: en sert yağmurda 100 saniyede sırılsıklam olur ("Islandın · ateşin başında ya da örtü altında kurursun"). Islak giysi havayı 4 dereceye kadar daha soğuk hissettirir. Ateş başında 28, araçta 55, güneşte 110, örtü altında 240 saniyede kurur ("Kurudun"). | `climate_test` |
| Islak eşya | Açıkta bırakılan kamp eşyası ıslanır: rengi koyulaşır (nemli %16, ıslak %32), adı "Kamp sandalyesi · ıslak" olur. Islak oturağa oturanın üstü nemlenir. Örtü altındaki eşya kuru kalır. Yanan ateşin 3,5 m yakınındaki ıslak eşya kurur ve kururken buhar çıkarır. Islaklık eşya ele alınıp bırakılınca da korunur. | `climate_test`; görüntü |
| Örtü altında | Brandanın, kamp tentesinin, çadırın, ambarın ve hangarın altında yağmur ıslatmaz. Yağmurda örtü altında kuru bir oturağa oturmak dinlenme sayılır: "Yağmur dışarıda kaldı · kuru yerde dinleniyorsun" (yağış başına bir kez). | `climate_test`; görüntü |
| Tentede damla | Elle gerilen brandanın ve kamp tentesinin üstüne düşen damlalar bezin üstünde patlar. Branda, suyunu alçak kenarından üç ince ip halinde yere süzer. Kuru alan artık göze en yakın örtüye göre hesaplanır. | `climate_test`; görüntü |
| Çiy | Açık havada gün doğumu çevresinde (yaklaşık 04.40–07.05) açıkta kalan eşya nemlenir ama ıslanmaz; zemin hafif ıslak görünür. Lastik tutuşu değişmez. | `climate_test` |
| Ateş böceği | Önceden de vardı. Artık açık gecede durgun suyun kıyısında sıklaşır; kapalı havada ve karda görünmez. | `climate_test` |
| Kayıt | Oyuncunun ıslaklığı kayda yazılır. Eski kayıtlar kuru açılır, bozulmaz. | `climate_test` |

Bilinen eksikler:

- **Kar birikmesi yapılmadı.** Eşyanın ve çadırın üstünde kar birikmez. Kar yağan yerin zemini zaten kardır; üstüne
  yalnız tane yağar.
- Otta çiy pırıltısı yok; çiy yalnız eşyayı nemlendirir ve zemine hafif ıslak görünüm verir.
- Rüzgârın yönü değişmez: haritada tek bir hâkim rüzgâr var. Duman ve bez zaten ona göre hareket ediyordu; K5 buna
  dokunmadı.
- Seviye çadırının bezinde damla patlamaz; yalnız branda ve kamp tentesinde.
- Gece hayvanı sesi yok: elde gerçek kayıt yok (üretilmiş ses kullanılmaz).
- Eşyanın ıslaklığı kayda yazılmaz; oyun yeniden açılınca eşya kurudur.
- Dünyadaki hazır oturaklar (kütük, bank) ıslanmaz.

Ses, ışık, model: yeni ses yok, yeni ışık yok, yeni model yok, yeni doku yok. Yeni olan tek çizim malzemesi kar
tanesi gölgelendiricisidir (`snow.gdshader`); yağmur damlasının çizimini devralır.

Kod: `climate.gd` (kurallar), `day.gd` (sisin katsayısı ve tabanı, çiy), `rain.gd` ve `shaders/snow.gdshader` (kar,
bezde damla, brandadan süzülen su, en yakın örtü), `game.gd` ve `needs.gd` (ıslanma, üşüme), `camp.gd` (eşyanın
ıslanması, örtü altında dinlenme, kayıt), `scenery.gd` ve `things.gd` (ıslak renk), `air.gd` (nefes, ateş böceği),
`camp_view.gd` (kuruyan eşyanın buharı), `life_sound.gd` (karda sessizlik). Test: `climate_test` (93 denetim).

## K6 ile gelenler (3.0.19)

Kampçılığın ilerlemesi artık görünür: neyin var, neyin eksik, eksik olan kaç para. Hiçbiri görev değildir; defter
yalnız nerede durduğunu gösterir. Pahalı olan, ucuz olanı boşa çıkarmaz: karavanı olan da branda gerer. Kuralların
hepsi `camping.gd` içindedir; pencere yalnız çizer.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Kamp rafı | Marketin "Kamp" sekmesi dokuz eşyayı gösterir. Her kartta türü (Mobilya, Mutfak, Aydınlatma, Depolama, Su, Barınma, Dekorasyon), ne işe yaradığı, fiyatı ve sende kaç tane olduğu yazar. | `campshop_test`: dokuz eşyanın fiyatı, modeli, simgesi, kullanım satırı; ekrana sığar; görüntü |
| Geri verme | Bagajla geri getirilen eşyayı market yarı fiyatına alır ("Geri ver · 70 ₺"). Kurulu duran eşya geri verilmez: önce toplanır. Dolu sandık geri verilmez. Al-sat kâr bırakmaz. | `campshop_test`: para, kurulu eşya, dolu sandık, düğme |
| Kamp defteri | Beş yol tek sayfada: her yolun parçaları, sahip olunanın yanında tik, açık olana "Açık", olmayana kalan tutar. Çantadaki defter düğmesinden ve kamp rafının son kartından açılır; "Geri" gelinen yere döner. Satırlar sırayla kayarak gelir, açık yolun simgesi büyüyerek oturur. | `campshop_test`: iki yoldan açılış, geri dönüş, tutarlar; görüntü |
| Yolun açılması | Son parça gelince bir kez bildirilir ("Donanımlı kampçılık · Kamp defterinde yeni bir yol açıldı", başarım sesiyle). Açılan yol, parçası sonradan geri verilse de açık kalır. | `campshop_test`: bir kez, ikinci kez değil |
| Unvan | En ileri açık yolun adı: Yolcu, İlkel kampçı, Donanımlı kampçı, Overlander, Karavancı, Yer sahibi. Defterin başında yazar. | `campshop_test` |
| Su deposu (380 ₺) | Yirmi litre. Araçtayken, eldeyken ya da yakında kuruluyken "Su tankı"ndan dolar. Kampta yere konur: "İç, doldur" yarım litre içirir ve küçük bidonu depodan doldurur. Yemek ve kahvenin suyu önce bidondan, sonra depodan gider. Üstünde ve elde kaç litre kaldığı yazar. | `campshop_test`: dolma, içme, bidon, mutfak suyu, boş depo; görüntü |
| Buzluk (650 ₺) | Kampa konunca mutfak kutusu 16 m içinde "elinin altında" sayılır: araç uzakta kalsa da pişirilir. Elle alınınca mutfak yine araçtadır. İçinden yürünmez. | `campshop_test`: araçtan uzak yerde mutfak; görüntü |
| Kayıt | Açık yollar ve depodaki su kayda yazılır. Eski kayıt açılınca sahip olunanların yolu sessizce açık gelir: bildirim çıkmaz. | `campshop_test`: kayıt, eski kayıt |

Fiyat ve kazanç. Bir taşıma işinin ücreti formülden 180–2.120 ₺ çıkar (yol 350–2.600 m, dört yük türü, parça sayısı,
acele); hangi işin ne sıklıkta çıktığı oynanarak ölçülmedi. Buna göre:

| Yol | Tutar | Yaklaşık iş sayısı |
| --- | --- | --- |
| İlkel | 180 ₺ | 1 (balta kütükten alınırsa 0) |
| Donanımlı | 1.000 ₺ | 1–6 |
| Karavan (en ucuz yataklı araç) | 2.200 ₺ | 2–13 |
| Overlanding | 3.430 ₺ | 2–20 |
| Kendi yerin | 1.150 ₺ + 18 odun, 6 metal | 1–7 ve bir inşaat |
| Hepsi | 7.960 ₺ | 4–45 |

Bilinen eksikler:

- Yardımcı akü, güneş paneli, jeneratör yok. Oyunda elektrik harcayan bir eşya olmadığı için süs olurlardı; "her eşya
  kullanılır" kuralı gereği eklenmedi.
- Wildter'ın (ana araç) tavan çadırı yok; tavan çadırı üç araçta var.
- Garaj, iskele, odunluk, pergola yok. Karavanda ısıtma ve içeride yemek yok.
- Eşya yıpranmaz, bakım istemez. Buzluk yiyeceği saklamaz, çünkü yiyecek bozulmuyor.
- Su deposunun içindeki su geri verilince gider. Depo göl suyuyla dolmaz (yalnız içme suyu tankından).
- Kazanç ve fiyat dengesi oynanarak ölçülmedi; tablodaki iş sayıları formülden hesaptır.

Ses, ışık, model: yeni ses yok (bildirim eldeki başarım sesini çalar), yeni ışık yok, yeni doku yok. İki yeni model:
su deposu 304, buzluk 252 üçgen (`tools/godot/art/gear.ts`).

Kod: `camping.gd` (yollar, raf, geri verme), `sheet.gd` (kamp rafı, kamp defteri), `camp.gd` (depo, bakınca çıkan
düğmeler, kayıt), `kitchen.gd` (suyun depodan gitmesi, buzluğun yanında mutfak), `freight.gd`, `bag.gd`, `outfit.gd`,
`things.gd`, `scenery.gd`, `icons.gd` (iki eşya, üç simge), `game.gd` (bildirim), `save_game.gd` (eski kayıt).
Test: `campshop_test` (122 denetim).

## K7 ile gelenler (3.0.20)

Hiçbir işin istemediği, yalnız can istediği için yapılan şeyler. Hiçbiri görev değildir, hiçbiri para kazandırmaz,
hiçbiri bir şeyin kilidini açmaz; yaptıkça kamp defteri kendiliğinden dolar. Kuralların hepsi `leisure.gd` içindedir;
`leisure_view.gd` yalnız çizer.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Dürbün (540 ₺) | Marketin yeni "Gezi" sekmesinden alınır, çantada durur. Çantadan seçilince göze kalkar: görüş 70°'den 10°'ye iner (sekiz kat), bakış aynı oranda yavaşlar, çevresi yuvarlak kararır. 520 m içinde bakılan hayvanın adı ve uzaklığı yazar; üstünde 1,1 saniye durunca gözlem defterine geçer (inek, koyun, ren geyiği, karga). Araya tepe, ev, ambar, sera, baraka ya da kaya girerse görmez. Eli doluyken kalkmaz; "İndir" ile iner. | `leisure_test`: görüş açısı, ad ve uzaklık, bir kez bildirim, yavaş bakış, araya giren ambar, alçak çit, evin ve seranın arkası; görüntü |
| Fotoğraf makinesi (720 ₺) | Göze kalkar (38°), ekranda üçe iki bir kadraj çıkar. "Çek" yalnız o kadrajı, arayüz olmadan kaydeder (640 piksel, telefonun kendi klasöründe). Altına yer, gün, saat, hava ve varsa o an görülen hayvan yazılır. Albüm 24 kare tutar; dolunca en eskisi yerini yenisine bırakır. Deklanşör sessizdir: ekran bir an beyazlar. | `leisure_test`: 38°, çekimde arayüz gizli, bir kare, albüm yaprağı ve yakından bakış; görüntü |
| Kamp defteri | Dört yaprak oldu: Yollar (K6), Günlük, Gözlem, Albüm. Günlük son 60 satırı tutar: geceyi geçirmek, balık, kamp kurmak, tente, tütsü, ocakta pişirmek, ağaç kesmek, yağmur suyu, araç yıkamak ve ilk kez görülen her şey; yapılacak iş listesi değildir. Gözlem dört hayvanı, üç mantarı, yedi takımyıldızı gösterir; bilinmeyen "?" durur. Albümde sekizli sayfa, yakından bakış ve silme var. | `leisure_test`: yapraklar, satırlar, "?" sayısı; görüntü |
| Yıldızlar | Açık gecede vadinin kendi yedi takımyıldızı görünür: Pusula, Çadır, Balta, Geyik, Kanca, Kazan, Olta. Bulut kapandıkça solar, yağışta hiç görünmez. Göz birinin üstünde 1,4 saniye durunca çizgileri sırayla çizilir, adı ve bir satırı yazılır, deftere geçer. Pusula'nın parlak ucu kuzeyi gösterir; yerleri her gece aynıdır. Şekil çıplak gözle (ya da fotoğraf makinesiyle) okunur; dürbün kalkıkken okunmaz, çünkü sekiz kat büyütmede şeklin ancak onda biri görünür. | `leisure_test`: 37 yıldız tek toplu çizim, yalnız açık gecede görünür, takımyıldızlar birbirinden en az 28° uzak, Kanca okunur ve yazılır, dürbünle okunmaz ve çizgisi kalmaz; görüntü |
| Mantar | Üç tür, her biri kendi yerinde: çam mantarı ladin, göknar ve sarıçam dibinde (598 yer), çayır mantarı ineklerin ve koyunların otladığı çimde (212), sinek mantarı huş ve ladin dibinde (342). Yolda, derede, gölde, dik yamaçta, çakılda, bir eşyanın ya da evin içinde çıkmaz. Bakınca "Mantar · Topla": yenen ikisi çantaya girer ve üç gün sonra aynı yerde yeniden çıkar. Sinek mantarı zehirlidir: toplanmaz, bakınca deftere yazılır. Simge mantarın bir karış üstünde durur, üstünü örtmez. Çayır mantarı öbek öbek çıkar; üstüne kilim, çadır ya da başka bir eşya konunca altında kalan mantar görünmez, eşya kalkınca yerindedir (`things.gd`). | `leisure_test`: sayılar, zemin, su, yükseklik ve ağaç denetimi, toplama, zehirli olan, üç günde geri gelme; görüntü |
| Mantar sote | Üç mantar, tavada, ocakta ya da ateşte. Tarif, ilk yenen mantar bulunana kadar mutfak listesinde görünmez; görününce liste on tarife sığacak biçimde sıkışır. | `leisure_test`: liste, "3 mantar gerek", on düğme, alttaki düğmelere binmez; `kitchen_test` dokuz tarifle aynı |
| Yağmur suyu | Açıkta duran su deposu yağmurda dolar; gerili tentenin ucunda (4,5 m içinde) dört kat çabuk. Çatı altında ve karda dolmaz. Dolunca günlüğe yazılır. | `leisure_test`: açıkta, tente ucunda, dolunca durur |
| Araç yıkama | Araç kirliyken ve su varken kaputa bakınca ikinci düğme "Yıka" olur. Yakındaki ya da bagajdaki depodan 4 litre gider; göl kıyısında su harcanmaz. Kirin yarısı birkaç saniyede akar. Temiz araçta düğme çıkmaz. | `leisure_test`: susuz, depoyla, dört litre, kirin akması, temiz araç |
| Kayıt | Görülenler, bulunanlar, takımyıldızlar, günlük, albüm ve toplanmış mantarların yeri kayda yazılır. Eski kayıt boş defterle açılır. | `leisure_test`: kayıt, bozuk veri, eski kayıt |

Bilinen eksikler:

- Yürüyüş yolu ve taş kule (cairn) yok. Meyve toplanmaz (çalılardaki meyve süs). Şelale ve mağara haritada yok.
- Kitap ve gitar yok: ikisi de gerçek içerik ve gerçek kayıt ister; üretilmiş ses kullanılmadı.
- Eşya temizlenmez; yalnız araç yıkanır. Közde patates yok.
- Ürkek bir yaban hayvanı (karaca, tilki) yok: dürbünle görülenler sürü hayvanları ve kargalardır.
- Deklanşörün sesi yok: eldeki kayıtların gerçek kayıt olduğu doğrulanamadığı için sessiz bırakıldı.
- Görüş hesabı her yapıyı (ev, ambar, sera, baraka, samanlık) bütün bir kutu sayar: açık kapıdan ya da sundurmanın
  altından görünen hayvanı görmez. Ağaç gövdesi ve tabela görüşü kesmez.
- Yeni oyuna başlanınca eski albümün dosyaları telefonda kalır; silinmez.
- Mantarın uzak gövdesi yakın gövdesiyle aynıdır (48 m ötesinde çizilmez). Otun içinde seçilebilsin diye gerçeğinin
  iki katı boydadır; yine de sık orman otunun ve çiçeklerin arasında gözle zor seçilir, yaklaşınca üstünde beliren
  küçük simgeyle bulunur. Otlağın kısa çiminde rahat görünür.
- Fotoğraf başka uygulamaya aktarılamaz; yalnız oyunun albümünde durur.

Ses, ışık, model: yeni ses yok, yeni ışık yok, yeni doku yok. Üç yeni model (`tools/godot/art/forage.ts`): çam mantarı
384, çayır mantarı 384, sinek mantarı 540 üçgen. Yerleri `tools/godot/art/forage.mjs` haritadan hesaplar; gölge
haritasına girmezler.

Kod: `leisure.gd` (kurallar, takımyıldızlar, defterin verisi), `leisure_view.gd` (dürbün yuvarlağı, kadraj, yıldızlar,
çizgiler), `shaders/binoculars.gdshader`, `shaders/starcard.gdshader`, `game.gd` (göze kaldırma, çekim, günlük),
`ground.gd` (görüşü kesenler), `camp.gd` (mantar, yağmur suyu, yıkama), `effects.gd` (kirin akması), `kitchen.gd`
(mantar sote), `sheet.gd` (Gezi sekmesi, defterin yaprakları), `herds.gd`, `things.gd`, `scenery.gd`, `bag.gd`,
`freight.gd`, `icons.gd`, `story_hud.gd`, `hud.gd`, `save_game.gd`. Test: `leisure_test` (99 denetim).

Yolda bulunan ve düzeltilen bir tuzak: GDScript'te tek satırlık bir `if`in içinde ikinci bir tek satırlık `if` varsa,
alt satırdaki `else` içtekine bağlanır. Bu yüzden (1) bulunan takımyıldızın çizgileri gökte hiç silinmiyordu (K7'nin
kendi hatası, yayımlanmadan düzeltildi), (2) test modunun raporundaki "oyun işleri" ve "fizik işleri" tabloları
başından beri boş çıkıyordu (`telemetry.gd`; `bot_test` artık bunu denetler), (3) pencere kapatılırken kayıt
yazılmıyordu (`menu.gd`; yalnız bilgisayarda, telefonda uygulama arkaya alınınca zaten yazılıyor). Bütün betikler bu
kalıp için tarandı; başka yerde yok.

Mantarlar eski testleri de oynattı: kıyafet, mutfak ve kamp dükkânı testlerinin kamp kurduğu düz çayır artık çayır
mantarının çıktığı yer (14 m içinde 12 mantar) ve testler "çevrede hiçbir şey olmasın" diyordu. Mantar kampa engel
değildir; testlerin yer seçimi artık mantarı engel saymaz ve seçtiği yerdekileri bir kampçı gibi önce toplar. Aynı
turda hamağın sallanması duvar saatinden oyunun kendi zamanına alındı (his aynı; test artık makinenin hızına bağlı
değil).

## K8 ile gelenler (3.0.21)

Arkadaşlar aynı vadide, aynı kamp yerinde buluşur. Herkes kendi oyununu oynar: hikâye, para, ihtiyaçlar, çanta ve kamp
seviyesi kimseyle paylaşılmaz; biri odun toplarken öteki kahve demler. Paylaşılan yalnız yerdir: kimin nerede olduğu,
gök, bütün ateşler, herkesin kurduğu kamp ve elden ele verilen şey. Ortada sunucu yoktur: telefonlar aynı ağda (aynı
Wi-Fi ya da birinin hotspot'u) doğrudan konuşur. Ad, hesap, kişisel veri gönderilmez; herkes ötekine "Arkadaşın" diye
görünür. Kuralların hepsi `together.gd` içindedir; `together_view.gd` yalnız çizer.

| Ne | Nasıl çalışır | Kanıt |
| --- | --- | --- |
| Buluşma | Kamp defterinin beşinci yaprağı "Birlikte". Biri "Kampı aç" der; ekranda kamp kodu çıkar (telefonun ev ağındaki adresinin sesli söylenebilen hâli, örneğin "1 00517"). Öteki aynı ağdaysa kampı "Yakındaki kamplar" listesinde aracıyla birlikte görür ve "Katıl" der; görmezse kodu yazar. En çok dört kişi. Kampı açan, ötekilerin söylediğini birbirine aktarır. Kod yalnız Wi-Fi ya da hotspot adresinden çıkar; mobil veri ağının adresi kullanılmaz. | `together_test`: kod gidiş dönüş, ev ağı dışındaki adres kodsuz, mobil ağ adresi kodsuz, yayının duyulması, sayfanın ekrana sığması, sayfa kapanınca dinlemenin durması |
| Arkadaşın aracı | Herkes kendi aracıyla görünür (50 araçtan hangisindeyse). Yer saniyede 12 kez söylenir, arası yumuşatılır; paket gecikirse araç biraz ileri yürütülür. Direksiyon açısı, tekerin dönüşü, bagaj kapağı, tavan çadırı ve farın camı da gelir. Gece arkadaşın farının camı parlar ama yeri aydınlatmaz: ışık sayısı değişmez. | `together_test`: araç çizilir, ışık eklenmez; iki ayrı oyun sürecinde misafirin aracı doğru kimlikle görünür |
| Arkadaşın kendisi | Araçtan inince kutulardan kurulu bir figür olur: yürürken kolu bacağı sallanır, sandalyeye oturunca kalçası oturağa gelir ve dizi bükülür, çadırda ve hamakta uzanır. Araçtayken gizlidir. Üstüne bakınca "Arkadaşın" yazar. | Görüntü: oturan ve ayakta duran iki arkadaş |
| Haritada | Arkadaşın yeri büyük haritada sarı araç işaretiyle, "Arkadaşın" adıyla durur. | `together_test`: işaret listede; görüntü |
| Ortak gök | Saat, gün hızı ve o günün havası kampı açanınkidir; katılan kendi takvimini kaybetmez, ayrılınca kendi havasına döner. Gece yarısını birlikte geçerler. | `together_test`: göğün izlenmesi, gece yarısı, kamp kapanınca kendi göğü |
| Ortak ateş | Her ateş herkesindir: biri yakar, hepsi yanar görür; atılan odun herkeste artar, söndürülen herkeste söner. Buluşma anında birinde yanıp ötekinde olmayan ateş de söylenir, kimsenin odunu kaybolmaz. İki kişi aynı ateşe aynı anda dokunursa sonraki değişiklik geçer; tam aynı andaysa kampı açanınki. | `together_test`: iki yönde yakma ve odun, çakışma kuralı, hazır ocak taşı ve kurulan ateş |
| Arkadaşın kampı | Kurduğu her şey (sandalye, masa, ocak, lamba, sandık, hamak, çadır, ateş yeri, kamp seviyesinin parçaları) herkeste aynı yerde durur, en çok 96 parça. Sandalyesine oturulur, çadırında yatılır, ateşinde ısınılır. Toplanmaz, ele alınmaz, lambası yakılıp söndürülmez: bakınca "Arkadaşının · Katlanır masa" yazar. Kayda girmez, kamp dükkânındaki sayıma girmez; arkadaş ayrılınca onunla gider. Vadinin ağacı, taşı bu yolla yerinden oynatılamaz. | `together_test`: kamp burada durur, kayda girmez, toplanmaz, masa kalkınca sandalye yerinde kalır, ağaç içeren düzen reddedilir |
| Elden ele | Eldeki kamp eşyası, bir kucak odun ya da fincan ve tabak, arkadaşa bakıp "Ver" denince ona geçer. Eli doluysa düğme çıkmaz ("Arkadaşın · eli dolu"); yine de gönderilmişse ya da dört saniyede yanıt gelmezse eşya geri gelir. Hiçbir şey kaybolmaz, hiçbir şey çoğalmaz. | `together_test`: iki yönde verme, ret, süre aşımı; iki oyun sürecinde sandalye elden ele |
| Birlikte uyku | Biri yatınca "Arkadaşın da yatınca sabah olur" yazar ve bekler; herkes yatınca gece herkes için birlikte geçer, kampı açanın istediği kadar. Kalkan beklemeyi bırakır. Yalnızken uyku eskisi gibidir. | `together_test`: tek kişi yatınca gece geçmez, herkes yatınca geçer; iki oyun sürecinde birlikte uyku |
| Ayrılma | "Ayrıl" ya da "Kampı kapat". Kampı açan kapatırsa herkes "Kamp kapandı" görür; hat koparsa "Bağlantı koptu". Ana menüye dönmek de ayrılmaktır. Ayrılınca arkadaşların kampı ve araçları gider, kendi oyunun olduğu gibi kalır. | `together_test`: ayrılma temizliği, kamp kapanması, bulunamayan kampta süre aşımı |
| Paket denetimi | Gelen her paket açılmadan önce biçim ve sınır denetiminden geçer: yer haritanın içinde, eşya listede, boyut ve sayı sınırlı, araç katalogda. Geçmeyen okunmadan atılır; başkasının adına konuşan paket sayılmaz; yirmiden çok bozuk paket yollayan hattan çıkarılır. Sürüm ayrıysa "Sürümler farklı" denir. | `together_test`: sahte, bozuk ve yetkisiz paketler, çöp yollayanın çıkarılması, sürüm reddi |

Bilinen eksikler:

- Yalnız aynı ağda çalışır (aynı Wi-Fi ya da birinin hotspot'u). İnternet üzerinden buluşmak için arada bir sunucu
  gerekir; yapılmadı, karar bekliyor.
- Telefonda denenmedi. Test, bilgisayarda iki ayrı oyun sürecini birbirine bağlar. Kimi ağlar ve kimi telefonlar
  yayın paketini geçirmez; o zaman kamp listede çıkmaz, kod yazılır. Misafir ağı gibi cihazları birbirinden ayıran
  ağlarda hiç bağlanmaz.
- Arkadaşın aracı ve figürü çarpışmaz, içinden geçilir. Süspansiyonun hareketi gelmez: tekerler durma yüksekliğinde
  döner. Arkadaşın motorunun sesi duyulmaz.
- Ateş dışındaki eşya durumu eşitlenmez: arkadaşın ocağındaki tencere, sandığının içi, hamağının sallanması yalnız
  onda görünür.
- Dünyadaki değişiklikler kişiye özel kalır: birinin kestiği ağacı öteki ayakta görür; mantarlar, taşlar, yükler
  ve hayvanların yeri de öyle.
- Birlikte balık tutmak, yan yana durup herkesin kendi oltasını atmasıdır; göldeki balıklar ortak değildir.
- Ad, yazışma, ses yok. Figür gri kutudur ve herkeste aynı renktedir.
- Uygulama artık ağ izni ister (dört izin, yalnız yerel ağ için). Oyun hiçbir sunucuya bağlanmaz.

Ses, ışık, model: yeni ses yok (verip alırken eldeki "göz atma" sesi çalar), yeni ışık yok, yeni model ve doku yok.
Figür yedi parçadır (gövde ve baş tek parça, iki uyluk, iki baldır, iki kol; toplam 15 kutu, 180 üçgen), eldeki düz
gölgelendiriciyle çizilir.

Kod: `together.gd` (buluşma, paketler ve denetimi, gök, ateş, kamp düzeni, verme, uyku), `together_view.gd`
(arkadaşın aracı ve figürü), `truck_view.gd` (farsız misafir aracı), `day.gd` (gün kayması), `camp.gd` (arkadaşa
bakma ve verme, arkadaşın eşyası), `things.gd`, `camping.gd` (misafir eşyası kayda ve sayıma girmez), `sheet.gd`
(Birlikte yaprağı, birlikte uyku), `big_map.gd` (işaret), `game.gd`, `main.gd`, `menu.gd`, `export_presets.cfg`
(ağ izinleri). Test: `together_test` (79 denetim).

Yolda öğrenilenler: (1) ENet hattı, kendi `poll()` çağrısının içinden gelen bir işaretin içinde kapatılırsa oyun
çöker; gelenler ve gidenler önce sıraya yazılır, okuma bittikten sonra işlenir. (2) Kampı açan "kapandı" deyip hattı
aynı anda kapatırsa söz yola çıkmadan hat düşer ve misafir "Bağlantı koptu" görür; hat yarım saniye sonra kapanır.
(3) Oturan oyuncunun ayağı kalktığı yerde kalır, gözü oturağa gider; arkadaşa söylenen yer gözün yeridir, yoksa
oturan arkadaş sandalyenin yanında ayakta görünür.

## Ölçüm

- Yeni ışık yok, yeni çizim çağrısı yok: karavan ve tavan çadırı gözü eldeki araç modelinin içine koyar.
- Dünyadaki bekleme işareti ekran üstü çizimdir; 70 m içindeki her görev için bir çokgen.
- Amortisör düzeltmesi köşe gölgelendiricisinde üç karşılaştırmadır; üçgen ve çağrı sayısı aynı.
- K1 (3.0.14): yeni ışık, yeni model, yeni doku yok. İç lamba eldeki ödünç ışığı kullanır; koridor ve bakış
  hesabı yalnız araçtayken ve altı karede bir çalışır.
- K2 (3.0.15): beş yeni model, toplam 1.518 üçgen (masa 216, ocak 244, sandık 402, kilim 128, hamak 528). Yedi
  parçalık kurulu kamp, aynı yerden aynı bakışla (Ultra, 1300×600): 634 → 660 çizim çağrısı, 2.488.528 → 2.489.991
  üçgen (+1.463, %0,06); ikinci bakışta 781 → 794 çağrı, +1.025 üçgen. Yeni ışık, yeni doku yok. Eşya durduğu sürece
  hiçbir hesap çalışmaz; bakılan yer yalnız elde eşya varken hesaplanır.
- K3 (3.0.16): on iki yeni model, toplam 4.060 üçgen (cezve 182, moka 238, demlik 376, filtre 372, tava 374, ızgara
  teli 388, konserve 220, fincan 204, çay bardağı 264, kahvaltı tabağı 548, ızgara tabağı 454, kâse 340). Aynı anda en
  çok ocak ve ateş başına bir kap ile elde bir fincan ya da tabak çizilir; ötekiler gizlidir. Aynı yerden aynı bakışla
  (Ultra, 1300×600): ocak sönük ve boşken 289 çizim çağrısı, 2.349.091 üçgen; ocak yanıp üstünde cezve dururken 295
  çağrı, 2.349.160 üçgen. Aynı bakış kareden kareye 286–296 çağrı arasında oynadı (parçacık, rüzgâr); fark bu oynamanın
  içinde kalıyor. Yeni ışık, yeni doku, yeni ses yok. Buhar eldeki duman halkasına yazılır, ayrı çizim açmaz. Pişme
  hesabı yalnız üstünde kap olan ocakta çalışır; bakış yönü yalnız "İç" denince bir kez hesaplanır (24 yön, 10 nokta).
- K4 (3.0.17): yeni model, yeni ışık, yeni doku, yeni ses yok. Her yerde eldeki iki model durur (taş ocak, kütük).
  Aynı yerden aynı bakışla (Ultra, 1300×600), Nehir Çayırı: ocak ve kütük yokken 516 çizim çağrısı, 2.146.112 üçgen;
  varken 522 çağrı, 2.148.650 üçgen (+6 çağrı, +2.538 üçgen, %0,12). İkinci koşuda 511 → 517 çağrı, +2.164 üçgen; ilk
  seçilen noktada +7 çağrı, +2.886 üçgendi. Uzaktaki yerler çizilmez. Bulma denetimi saniyede dört kez altı uzaklık hesabıdır. Ev sayımı yalnız kamp
  kurma hayaleti açıkken çalışır, kareye yayılır: 14 evli en ağır noktada 11 kare, karede en çok 0,7 ms (bilgisayarda).
- K5 (3.0.18): yeni model, yeni ışık, yeni doku, yeni ses yok. Aynı yerden aynı bakışla (Ultra, 1300×600):
  sis kuralı çizimi değiştirmez (Sisli Çukur 631 → 630 çağrı, 2.357.885 → 2.357.883 üçgen; Sazlık Koyu 687 → 687,
  2.158.843 → 2.158.843; Akşam Sırtı 490 → 490, 1.299.650 → 1.299.650). Kar, yağmurun çizimini devralır: aynı yerde
  yağmur 692 çağrı, kar iki koşuda 691 ve 692 çağrı; karda sıçrama olmadığı için üçgen yaklaşık 180 az. Brandadan
  süzülen su yalnız brandaya yağmur yağarken çizilir: +1 çağrı, +84 üçgen (594 ↔ 593 çağrı; ikinci bakışta 517 ↔ 516).
  Nefes ve eşya buharı eldeki duman halkasına yazılır, ayrı çizim açmaz; halka o an boşsa çizime girer (iki koşuda 0
  ve +2 çağrı, +1.118 ve +1.122 üçgen). Yerin sis hesabı yalnız göz 6 m yer değiştirince sorulur (sis katsayısı ve
  taban birlikte 61 µs, bilgisayarda). Eşyanın ıslanması saniyede bir, kurulu eşya başına tek hesaptır; eşya yalnız
  kuru, nemli, ıslak arasında geçerken yeniden çizilir.
- K6 (3.0.19): iki yeni model, toplam 556 üçgen (su deposu 304, buzluk 252). Aynı yerden aynı bakışla (Ultra,
  1300×600), Sazlık Koyu yakınında masa, sandalye, kilim, ocak ve lambalı kamp: ikisi yokken 687 çizim çağrısı,
  2.448.028 üçgen; ikisi kuruluyken 690 çağrı, 2.450.182 üçgen (+3 çağrı, +2.154 üçgen, %0,09; gölge geçişleri
  dahil). Yeni ışık, yeni doku, yeni ses yok. Yolların denetimi saniyede dört kez çalışır: hiçbir yol açık değilken
  çağrı başına 50 µs (bilgisayarda), beş yol da açıkken hiç hesap yapmaz. Kamp rafı ve defter yalnız pencere açıkken
  çizilir.
- K7 (3.0.20), Ultra, 1300×600 (bilgisayarda), aynı yer ve aynı bakış, önce/sonra:
  - Mantar, ormanda (70 m içindekiler gizli / görünür): 579 → 581 çizim çağrısı, 2.701.703 → 2.702.465 üçgen
    (+2, +762). Tekrarı: 579 → 581, +933 üçgen.
  - Yıldızlar, açık gecede çayırda (gizli / görünür): 392 → 393 çizim çağrısı, 2.509.502 → 2.509.576 üçgen
    (+1, +74: 37 kart, tek toplu çizim). Tekrarında sahnenin kendi oynaması (ateş böcekleri; ±1 çağrı, yaklaşık bin
    üçgen) bu farktan büyüktü.
  - Dürbün kalkıkken görüş 10°'ye indiği için çizilen azalır: aynı yerde 882 → 441 çizim çağrısı. Uzak sürüler
    (520 m'ye kadar) yalnız dürbün kalkıkken çizilir.
  - Görüş hesabı (araya giren ev, kaya, tepe): saniyede en çok dört kez, yalnız dürbün ya da makine kalkıkken ve
    ortada bir hayvan varken çalışır. İlk çağrıda 891 yapı kutusu bir kez kurulur (1,9 ms); sonraki her çağrı 424 metrelik bir bakış için 58 µs sürer
    (başsız ölçüm, bilgisayarda).
  - Kamp defteri, albüm ve Gezi rafı yalnız pencere açıkken çizilir. Fotoğraf çekimde bir kez diske yazılır
    (640 piksel JPEG).
- K8 (3.0.21), Ultra, 1300×600 (bilgisayarda), Çamlıgöl Kampı, aynı yer ve aynı bakış, önce/sonra:
  - Gündüz (17:00), yalnızken: 827 çizim çağrısı, 2.614.331 üçgen. İki arkadaşın kampı (çadır, ateş yeri, sandalye,
    masa) ve iki figür gelince, araçları daha yüklenmeden: 859 çağrı, 2.618.580 üçgen (+32, +4.249). İki araç da
    görüntüye girince: 868 çağrı, 3.182.309 üçgen (+41, +567.978; iki koşuda aynı).
  - Gece (21:30), aynı sahne: 821–822 → 876 çağrı, 2.626.485 → 3.194.585 üçgen (+54, +568.100).
  - Üçgenlerin neredeyse hepsi iki aracın kendi modelidir: arkadaşın aracı, oyuncunun kendi aracıyla aynı modelle ve
    aynı ayrıntıyla çizilir, uzaklaştıkça motorun kendi ayrıntı kademeleriyle hafifler. Dört kişilik kampta en kötü
    durumda üç araç daha demektir. Figür yedi çizim, 180 üçgendir.
  - Yeni ışık yok: arkadaşın farı açıkken yalnız camı parlar. Işık sayısı buluşunca da, ayrılınca da değişmez
    (`together_test` bunu denetler).
  - Ağ: her oyuncu yerini saniyede 12 kez söyler (180 baytlık paket); ateş, kamp düzeni, verme ve uyku yalnız
    değişince gider. Yalnızken hiçbir ağ işi çalışmaz; yayın yalnız Birlikte yaprağı açıkken dinlenir.
- Telefonda henüz ölçülmedi.
