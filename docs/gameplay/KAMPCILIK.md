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

## Tespitler ve durum (3.0.16)

| Tespit | Kök neden | Durum |
| --- | --- | --- |
| Karavanda uyunamıyor | Yalnız tavanı açılan üç araçta uyku vardı; içeride yatak yeri hiçbir araçta tanımlı değildi. | **Giderildi.** Sekiz minibüs ve karavanda kapıdan "İçeri gir": otur, uzan, uyu. Camp-T3'te içeriden görüntüyle bakıldı; sekizinde de gözün duvarların arasında ve tavanın altında kaldığı testle ölçülür. 3.0.14 ile içeride koridor boyunca gidilir, arka kapak içeriden açılır. |
| Araç üstü çadıra çıkılamıyor | "Uyu" dışarıdan basılıyor, oyuncu yerden hiç ayrılmıyordu. | **Giderildi.** Açık çadırda "Çık": oturunca göz kapı ağzında manzaraya bakar, uzanınca çadırın içindedir; uyku oradan başlar. Merdiveni tırmanma hareketi yok, geçiş anlıktır (K1). |
| Çadırda kamera brandanın üstünde kalıyor | Barınağın bezi asıldıktan sonra sarkıyor; göz sabit 88 cm'de kalıp bezin içine giriyordu. Oturma yeri de alçak tarafa bakıyordu. | **Giderildi.** Göz, bezin o anki en alçak noktasının 34 cm altında durur ve rüzgârla birlikte iner. Oturma yeri yüksek tarafa alındı. |
| Balta ve kütük bulunamıyor | Serbest dolaşımda önde görev yokken dünyada hiçbir işaret yoktu; kütük sık otun içinde kalıyordu. | **Giderildi (yönlendirme).** 70 m içindeki bekleyen görevin yeri dünyada da içi boş baklavayla görünür. Kütüğün çevresindeki otun seyreltilmesi görsel tura kaldı. |
| Süspansiyon parçaları uzuyor | Amortisörün gövdesi de çubuğu gibi iki ucu arasında orantıyla çekiliyordu; teker boşa düşünce gövde lastik gibi uzuyordu. | **Giderildi.** Gövde aksla, körük şasiyle tek parça gider; yalnız aradaki çubuk kayar. Wildter'ın arka amortisöründe asılı araçla önce/sonra görüntüsü çekildi. Model yeniden üretilmedi, sürüş fiziği değişmedi. Diğer 50 araç aynı gölgelendiriciyi kullanır; tek tek bakılmadı. |
| Uyandıktan sonra aşırı parlama | Karartı 0,9 saniyede kalkıyor, göz karanlıktan tam sabah ışığına bir anda çıkıyordu. | **Giderildi.** Perde 2,4 saniyede açılır; pozlama %55'ten başlayıp 6 saniyede tam değerine gelir. |
| Yakın ve uzak kamera mesafeleri | İki sabit mesafe vardı. | **Giderildi (3.0.14).** Ayarlar → Kamera: uzaklık, yükseklik ve görüş açısı ayrı ayrı ayarlanır; %100 eski görüntüdür. Kamera ile araç arasına bir şey girerse kamera öne gelir, gövdenin içinden geçmez. |
| Kamp yerleşime çok yakın | İlk kamp Çamlıgöl kıyısında, evler gölün karşısında görünüyor. | Sırada (K4). Haritayla birlikte ele alınır. |

## Beş seviye

Eldeki kamp sistemi dört seviyeli (Barınak, Yeni kamp, Yerleşik kamp, Ana kamp) ve ardından ahşap eve gidiyor.
Hedeflenen beş seviye bunun üstüne oturur; hiçbiri silinmez.

| Seviye | İçerik | Kodda bugün |
| --- | --- | --- |
| 1 · İlkel | Branda, balta, ateş, basit yemek; her şey elle | Var: barınak, ateş, balık, odun |
| 2 · Donanımlı | Çadır, masa, sandalye, ocak, kahve takımı, taşınır ışık | Kısmen: çadır, masa, sandalye, fener var; kahve ve ocak yok |
| 3 · Overlanding | Tavan çadırı, yan tente, buzluk, yardımcı akü, su deposu | Kısmen: üç araçta tavan çadırı ve tente açılıyor; buzluk, akü, depo yok |
| 4 · Karavan yaşamı | İçeride uyuma, yemek, kahve, ışık, ısıtma, manzara | Başladı: içeride otur, uzan, uyu. İç mekân henüz gri kutu |
| 5 · Kendi yerin | Arsa, kulübe, iskele, garaj, odunluk | Var: arsa ve ahşap ev; garaj ve iskele yok |

## Sıra

- **K0 · Hatalar** (bu sürüm): yukarıdaki altı madde.
- **K1 · Araçta yaşam** (3.0.14, ilk sürümü bitti): aşağıdaki "K1 ile gelenler" bölümüne bakın. Kalanlar: perde, yan
  kapının açılma hareketi, merdiveni tırmanma, iç mekânın eşyası (K2 ile birlikte), radyoda müzik.
- **K2 · Elle yerleşen eşya** (3.0.15, ilk sürümü bitti): aşağıdaki "K2 ile gelenler" bölümüne bakın. Kalanlar: araç
  içine eşya koymak, tente ve rüzgârlık, eşyanın yağmurda ıslanması (K5).
- **K3 · Kahve ve mutfak** (3.0.16, ilk sürümü bitti): aşağıdaki "K3 ile gelenler" bölümüne bakın. Kalanlar: buzdolabı
  ve yiyeceğin bozulması, araç içinde termostan içmek, yudum ve pişme sesleri (gerçek kayıt bulununca), kupayı masaya
  bırakmak.
- **K4 · Yalnız kamp yerleri:** her birinin kendi karakteri olur (gün batımı, şelale sesi, yıldız, sisli orman). Orman ve
  sırt köyü görüşten saklar. Hedef sürüş süreleri: tesisli kamp 2–4 dk, göl kıyısı 5–8 dk, orman 7–12 dk, dağ 10–15 dk,
  uzak keşif 15–20 dk. Bunlar başlangıç hedefidir; gerçek süreler sürülerek ölçülür.
- **K5 · Hava ve atmosfer:** tentede damla, ıslak eşya, kar birikmesi, nefes buharı, göl sisi, çiy, ateş böceği; rüzgârın
  yönüne göre duman ve bez.
- **K6 · Kamp dükkânı ve ilerleme:** eşya ekonomisi, beş seviyenin açılması.
- **K7 · Serbest zaman:** dürbün, fotoğraf ve albüm, yıldız izleme, yürüyüş yolları, mantar ve meyve, yüzme, kano,
  kitap, gitar, seyahat günlüğü, araç ve eşya temizliği, yağmur suyu.
- **K8 · Birlikte kamp:** arkadaşlar aynı alanda farklı araçlarla buluşur; ortak ateş, eşya paylaşımı. Aynı görevi yapmak
  zorunda değillerdir.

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
- Telefonda henüz ölçülmedi.
