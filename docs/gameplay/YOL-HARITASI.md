# Yaşayan dünya · yol haritası

Bu belge "Kopmuş Yollar" tasarımındaki eksikleri, sırasını ve her adımın kabul ölçüsünü tutar.
Görsel işler bu sürede bekler: yeni her şey gri kutu (greybox) ile kurulur, sonra hepsi birlikte yeniden tasarlanır.
Yalnız Godot oyunu geliştirilir.

## Yön

1. **Oyuncu dünyada yaşar, görev kovalamaz.** Hiçbir görev kendiliğinden öne geçmez. Görev haritada bir yerde bekler;
   oyuncu ne zaman isterse oraya gider. Gitmezse hiçbir şey kaybetmez.
2. **Dünya oyuncuyu beklemez.** İnsanlar işine gider, stoklar tükenir, hava yolu kapatır, biri yol kenarında kalır.
   Oyuncu bunlara rastlar; ekrana yazıyla çağrılmaz.
3. **Hikâye yük taşımak değildir.** Her yeni içerik bir insanın derdinden doğar ve dünyada kalıcı bir iz bırakır.
4. **Rastgelelik yok, yönetmen var.** Kim, nerede, ne zaman: gün, saat ve o ana kadar olanlar belirler. Aynı oyun
   aynı sonucu verir, bu yüzden test edilebilir. Üretken yapay zekâ kullanılmaz.
5. **Aşk, sevgi, romantik ilişki yok.** Oyunun hiçbir yerinde yer almaz: hikâyede, konuşmada, görevde, rastlantıda,
   sakinlerin kendi aralarındaki sözlerde. İnsanlar arasındaki bağ komşuluk, tanışıklık, iyilik ve verilen sözdür.

## Her yeni içerik için yedi soru

Yedisine de "evet" denmeyen iş yapılmaz:
oyuncu bunu neden istesin · gerçek bir karar var mı · anlamı mekanikten mi geliyor · sonuç dünyayı değiştiriyor mu ·
bir saat sonra hatırlanır mı · birden fazla yolu var mı · eldeki mekaniklerle çalışıyor mu.

## 3.0.12 ile gelenler

| Ne | Nasıl çalışır | Kod | Test |
|---|---|---|---|
| Serbest dolaşım | Prologdan sonra ilk görev (Barınak) elden verilir, sonra hiçbir görev kendiliğinden öne geçmez. Açık görevler haritada ve küçük haritada içi boş baklava ile bekler. Oyuncu işarete gelip durunca görev başlar. Listeden seçilir, aynı satıra bir daha dokununca bırakılır. Yapılan her şey görev önde olmasa da sayılır. Ekranda hedef yazısı yalnız bir görev öndeyken durur. | `story.gd` (`roam`, `WAITS`, `release`), `guide.gd` (`waits`, `spot`), `game.gd` (`_waits`) | `roam_test` · 23 kontrol |
| Rastlantılar | Yol kenarında derdi olan biri bekler (8 kişi: mazot, su, odun, elma, balık, çalı, metal boru, sohbet). 260 m yakına gelince haritada el işareti çıkar. Önce derdini dinlersin, sonra istersen verirsin. Geçip gidersen bir şey kaybetmezsin; yardım edersen para, eşya ya da bilmediğin bir seyir noktasının yeri gelir ve vadi günlüğüne yazılır. Her karşılaşmadan sonra dört oyun saati sessizlik olur, son dört kişi tekrar çıkmaz. | `director.gd`, `data/encounters.json` | `chance_test` |
| Kadın sakinler | 500 sakinin yarısı kadın adı taşır; yol kenarındaki sekiz kişinin altısı kadın. 12 ana karakter henüz erkek. | `neighborhood.gd` | `population_test` |

Test sürücüsü (bot) ve eski testler görevleri eski sıralı düzende oynar; serbest dolaşım yalnız gerçek oyunda açıktır.

## 3.0.13 ile gelenler · kampçılığın altı hatası

Ayrıntı ve sıradaki adımlar: [`KAMPCILIK.md`](KAMPCILIK.md).

| Ne | Nasıl çalışır | Kod | Test |
|---|---|---|---|
| Karavanda uyuma | Sekiz minibüs ve karavanda (20, 25, 30, 35, 40, 41, 45, 50) yan kapıdan "İçeri gir". Göz aracın içine geçer; otur, uzan, uyu. İçerideyken camlar sürücü koltuğundaki gibi saydamlaşır. | `cars.json` · `berth`, `camp.gd` · `bed`, `enter` | `car_test`, `camping_test` |
| Tavan çadırına çıkma | Açık çadırda "Çık". Oturunca göz kapı ağzında, merdivenin üstünde, manzaraya bakar; uzanınca çadırın içindedir. Uyku oradan başlar. | `camp.gd` · `enter`, `game.gd` | `car_test` |
| Barınakta kamera | Göz, bezin o anki en alçak yerinin 34 cm altında kalır; bez rüzgârla inince göz de iner. Oturma yeri yüksek tarafa alındı. | `shelter.gd` · `head`, `camp.gd` · `under` | `camping_test` |
| Yakındaki görev dünyada görünür | 70 m içindeki bekleyen görevin üstünde içi boş baklava durur. Odunluk görevi baltanın saplı olduğu kütükte bekler; artık listeye bakmadan bulunur. | `story_hud.gd` · `_mark` | `camping_test` |
| Amortisör uzamıyor | Teker boşa düşünce turuncu gövde aksla birlikte iner, körük şasiyle kalır, aradaki çubuk kayar. Önce/sonra görüntüsü çekildi. Yay ve kollar eskisi gibi orantıyla uzar. Sürüş fiziğine dokunulmadı. | `wildter.gdshaderinc` | görüntüyle |
| Yumuşak uyanış | Perde 2,4 saniyede açılır, pozlama %55'ten 6 saniyede tam değerine çıkar. Aynı sahnede ölçülen ortalama parlaklık: uyanış anında 107, tam açıkken 138. | `day.gd` · `rouse`, `sheet.gd` · `rest` | `camping_test` |

## 3.0.14 ile gelenler · araçta yaşam (K1)

Yataklı sekiz araçta içeride koridor boyunca gidilir; tavana, arkaya ve öne bakınca düğme lambayı, arka kapağı ve radyoyu
verir. İçerideyken yağmur tavanda çalar, dışarısı kısılır. Katalogda kamp satırı, Ayarlar'da Kamera sekmesi var. Tablo ve
kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) · "K1 ile gelenler". Kod: `camp.gd` (`shift`, `within`), `game.gd`, `camp_view.gd`,
`life_sound.gd`, `rain.gd`, `menu.gd`, `tools/godot/art/cars/room.mjs`. Test: `camping_test`, `car_test`.

## 3.0.15 ile gelenler · elle yerleşen eşya (K2)

Markette "Kamp" sekmesi: sandalye, gaz lambası, katlanır masa, kamp ocağı, kamp sandığı, kilim, hamak. Eşya bagaja
gider, elde taşınır, bakılan yere konur, döndürülür, geri toplanır. Lamba ve ocak masanın üstüne konur; ocakta su
kaynar, balık pişer; sandık eşya saklar; kilimde oturulur, hamakta uzanılır. Düzen kayda yazılır. Tablo ve kanıtlar:
[`KAMPCILIK.md`](KAMPCILIK.md) · "K2 ile gelenler". Kod: `outfit.gd`, `camp.gd` (`set_down`, `take_up`, `_stove`),
`camp_view.gd`, `sheet.gd`, `tools/godot/art/gear.ts`. Test: `outfit_test` (90 denetim).

## 3.0.16 ile gelenler · kahve ve mutfak (K3)

Markette "Mutfak" sekmesi: cezve, moka, filtre, demlik, tava, ızgara teli, termos ve altı malzeme; hepsi araçtaki
mutfak kutusunda durur. Yanan ocağa ya da ateşe bakınca "Pişir": Türk kahvesi, moka, filtre kahve, çay, kahvaltı,
ızgara, çorba, güveç, konserve. Kap ateşin üstünde görünür ve buharı tüter; hazır olunca fincana ya da tabağa alınır.
İçerken kamera manzaraya döner. Termos üç fincan taşır. Hiçbiri zorunlu değildir. Tablo ve kanıtlar:
[`KAMPCILIK.md`](KAMPCILIK.md) · "K3 ile gelenler". Kod: `kitchen.gd`, `camp.gd`, `camp_view.gd`, `game.gd`,
`sheet.gd`, `tools/godot/art/galley.ts`. Test: `kitchen_test` (108 denetim).

## 3.0.17 ile gelenler · yalnız kamp yerleri (K4)

Evden ve elektrik telinden uzak altı kamp yeri: Sazlık Koyu (göl, gün batımı), Nehir Çayırı (nehir sesi), Sisli Çukur
(orman), Akşam Sırtı (dağ, vadi manzarası), Yıldız Düzlüğü (gece göğü), Kuzey Kuytusu (en uzak). Hiçbirinden ev ve tel
görünmez; bu, testte sayıyla denetlenir. Yerler gidilince bulunur ve haritaya işlenir; her birinde hazır taş ocak ve
kütük bekler. Kendi kampını kuran oyuncuya da kaç evin göründüğü söylenir. Ölçülen sürüş süreleri 2,6–4,9 dakika:
tasarım hedeflerinin (5–20 dk) altında, çünkü harita küçük. Tablo ve kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) ·
"K4 ile gelenler". Kod: `retreat.gd`, `data/camps.json`, `camp.gd`, `game.gd`, `big_map.gd`, `kitchen.gd`,
`director.gd`. Test: `retreat_test` (102 denetim).

## 3.0.18 ile gelenler · hava ve atmosfer (K5)

Hava artık yere de bağlı. Sabah sisi çukurda ve durgun suyun üstünde toplanır (Sisli Çukur 1,9 kat, Sazlık Koyu 2
kat); Akşam Sırtı sisin üstünde kalır ve sisi aşağıda vadide görür. Kar zemininde yağmur kar olarak, sessizce yağar ve
hava 7 derece soğur. Soğukta nefes buharı görünür. Açıkta kalan oyuncu ve kamp eşyası ıslanır, eşyanın rengi koyulaşır
ve adı "ıslak" olur; brandanın, tentenin, çadırın altı kuru kalır, ateş kurutur. Damlalar bezin üstünde patlar, branda
suyunu alçak kenarından süzer. Sabah çiyi eşyayı nemlendirir; ateş böcekleri açık gecede su kıyısında sıklaşır.
Hiçbiri zorunlu değildir. Yapılmayanlar: eşyanın üstünde kar birikmesi, otta çiy pırıltısı, yönü değişen rüzgâr,
gece hayvanı sesi. Tablo ve kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) · "K5 ile gelenler". Kod: `climate.gd`,
`day.gd`, `rain.gd`, `shaders/snow.gdshader`, `game.gd`, `needs.gd`, `camp.gd`, `air.gd`. Test: `climate_test`
(93 denetim).

## 3.0.19 ile gelenler · kamp dükkânı ve ilerleme (K6)

Kampçılığın beş seviyesi oyunda "beş yol" oldu: İlkel, Donanımlı, Overlanding, Karavan yaşamı, Kendi yerin. Bir yol,
parçalarının hepsine sahip olunca açılır ve bir kez bildirilir; hiçbir eşya kilitli değil, hiçbir yol zorunlu değil,
üstteki alttakini kapatmaz. Kamp defteri (çantadan ve marketin kamp rafından açılır) her yolun parçalarını, eksiğini
ve kalan tutarı gösterir. Marketin kamp rafında her eşyanın ne işe yaradığı yazar; bagajla geri getirilen eşya yarı
fiyatına geri verilir. İki yeni eşya: su deposu (20 litre, kampta içilir, bidonu ve yemeği besler) ve buzluk (mutfağı
araçtan uzağa taşır). Yapılmayanlar: yardımcı akü (elektrik harcayan şey yok), Wildter için tavan çadırı, garaj ve
iskele, karavanda ısıtma; kazanç dengesi oynanarak ölçülmedi. Tablo ve kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) ·
"K6 ile gelenler". Kod: `camping.gd`, `sheet.gd`, `camp.gd`, `kitchen.gd`. Test: `campshop_test` (122 denetim).

## 3.0.20 ile gelenler · serbest zaman (K7)

Zorunlu olmayan, oyuncunun yalnız canı istediği için yaptığı şeyler geldi. Marketin "Gezi" sekmesinde iki eşya var:
dürbün (sekiz kat yaklaştırır, bakılan hayvanın adını ve uzaklığını yazar) ve fotoğraf makinesi (kadrajı arayüzsüz
kaydeder, 24 karelik albüm). Açık gecede vadinin kendi yedi takımyıldızı görünür; göz üstünde durunca şekil kendini
çizer. Ormanda ve çayırda üç tür mantar çıkar, her biri kendi ağacının ya da otlağının dibinde; yenen ikisi toplanır,
üç günde geri gelir, tavada sote olur; kırmızı olan zehirlidir. Açıkta bırakılan su deposu yağmurda dolar, tentenin
ucunda dört kat çabuk; o suyla araç yıkanır. Kamp defteri dört yaprak oldu: Yollar, Günlük, Gözlem, Albüm. Hiçbiri
görev değil, hiçbiri para ya da kilit değil. Yapılmayanlar: yürüyüş yolu, meyve, kitap, gitar, eşya temizliği, şelale
ve mağara, ürkek yaban hayvanı. Tablo ve kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) · "K7 ile gelenler". Kod:
`leisure.gd`, `leisure_view.gd`, `camp.gd`, `sheet.gd`, `tools/godot/art/forage.*`. Test: `leisure_test` (99 denetim).

## 3.0.21 ile gelenler · birlikte kamp (K8)

Kampçılık sırasının son adımı. Aynı ağdaki (aynı Wi-Fi ya da birinin hotspot'u) en çok dört arkadaş aynı vadide
buluşur: biri kamp defterinin "Birlikte" yaprağından kampı açar, ötekiler onu listede görür ya da kodunu yazar.
Herkes kendi aracıyla görünür, araçtan inince bir figür olur; haritada yeri durur. Gök ortaktır (kampı açanın saati
ve havası), bütün ateşler ortaktır, herkesin kurduğu kamp herkeste durur ve kullanılır, eldeki eşya arkadaşa
verilir, herkes yatınca sabah olur. Hikâye, para, ihtiyaçlar ve çanta kişiye özel kalır: kimse aynı işi yapmak
zorunda değildir. Sunucu yoktur, ad ve kişisel veri gönderilmez, birlikte oynanan hiçbir şey kayda girmez.
Yapılmayanlar: internet üzerinden buluşma (aracı sunucu ister, karar bekliyor), çarpışma, arkadaşın ocağı ve
mutfağı, ad ve yazışma. Telefonda denenmedi. Tablo ve kanıtlar: [`KAMPCILIK.md`](KAMPCILIK.md) · "K8 ile gelenler".
Kod: `together.gd`, `together_view.gd`, `camp.gd`, `sheet.gd`. Test: `together_test` (79 denetim).

## 3.0.22 ile gelenler · dünya kendi kurallarıyla işler (Adım 2)

Dünya artık oyuncunun aldığı işe bakmadan işler. Yeni görsel katman yok; yeni her şey gri kutu.

| Ne | Nasıl çalışır | Kod | Test |
|---|---|---|---|
| Akdağ geçidi havaya bağlı | Geçidin hâli saatin saf bir fonksiyonu: yağış başladıktan 25 dakika sonra yol kapanır. Yağış bitince kar 8 saat kalır; sert yağışın (şiddet 0,9 üstü) düşürdüğü kaya 10 saat kalır. 240 gün üzerinden ölçülen pay: açık %52, kar %28, kaya %19. İş alınmasa da yığın yoldadır ve yolu keser. Oyuncu 90 m içindeyken yol değişmez: gözünün önünde ne kar düşer ne kaya kalkar. Pano önümüzdeki saatleri söyler ("Kar 14:30 gibi kalkar"), radyo kuzeye varınca geçidi de anar. | `akdag.gd` · `left`, `turn`, `outlook`; `trade_view.gd` · `_slide` | `weather_road_test` (24), `peak_test` (51) |
| Tünel her zaman geçilir | Konvoy yalnız ilk açılış seferidir. Tünel açıldıktan sonra ağzına araçla gelip duran herkes geçer; iş gerekmez. | `tunnel.gd`, `freight.gd`, `game.gd` | `tunnel_test` (67) |
| Kıtlık ücrete girer | Deposu boş, yolu açık köye giden erzak seferi %30 fazla öder; o köy üst üste iki akşam aç kaldıysa %50. İşler listesinde fiyatın altında "kıtlık +%30", özel kartlarda "kıtlık primi %30" yazar. Prim iş alınırken sabitlenir ve kayda girer. Yalnız erzak kasası için geçerlidir; kereste için değil. | `valley.gd` · `premium`, `short`; `freight.gd` · `worth`, `wanted` | `valley_test` (46) |
| Sakinler kıtlığı konuşur | İki akşam üst üste erzak yetmeyen köyde yedi ana karakter bunu söyler, sokakta kulak misafiri olunan konuşma da buna döner. Depo dolunca söz biter. | `population.gd` · `HUNGRY`, `neighborhood.gd` · `SCARCE` | `routine_test` (2080) |
| Yönetmen oyuncunun hâline bakar | Araç kurtarıldıysa ya da depo boşaldıysa yarım saat (gerçek süre) yeni dert çıkmaz. Kayda girer. | `director.gd` · `hardship` | `trouble_test` (54) |
| Devrilen çam | Kuru, düz bir yol kesiminde yolu enine kapatır. Balta ya da testereyle dalları, gövdesi ve kütükleri kaldırılınca yol açılır; odun oyuncuda kalır. Dokunulmazsa köylüler kaldırır. | `director.gd` · `_fell`, `_work` | `trouble_test` |
| Çamura saplanan araç | Yol kenarında saplı araç ve sahibi (Nuri). Konuşmak kurtarmaz; vinç halatı araca takılır. Halat 1,5 kN'u geçince araç gelmeye başlar, 3 m çekilince kurtulur. Ölçülen: 7,2 saniye, en çok 3,4 kN, kamyon 0,67 m kaydı. Teşekkür 260 ₺. Çekilen yol kayda girer. | `director.gd` · `step`, `_car` | `trouble_test` |
| Yoldan geçen sürü | Çoban (Dursun) yedi koyunu yoldan karşıya geçirir. Beklersen teşekkür eder ve bir söylenti verir. 22 m içinde 3 m/sn'den hızlı gelirsen koyunlar ürker, teşekkür olmaz. | `director.gd` · `_work`, `_sheep`; `herds.gd` | `trouble_test` |

Üç yeni rastlantı da aynı kurala uyar: geçip gidersen bir şey kaybetmezsin. Aynı kayıt aynı beş karşılaşmayı verir
(`trouble_test`). Toplam rastlantı: 11.

## 3.0.23 ile gelenler · nesne yenileme (Adım 3'ten önce)

Hikâye adımlarında görsel kenarda duruyordu; bu sürüm bilerek bir istisna. Evler, yapılar, araçlar ve karakterler
dışındaki bütün 3B nesneler tek bir parça kitiyle ve tek bir boya kutusuyla baştan üretildi; kodla çizilen kutular
(yük kasaları, arsa kazıkları, heyelan kayaları, bariyer, geçit direkleri, depo ve pazar malları) gerçek modele çevrildi;
karavan içleri (dolap, evye, ocak, sedir, yatak) yeniden yapıldı. Kurallar ve liste: `docs/art/PROPS.md`.

Oynanış değişmedi: oturma, yatma, ocak, fener ve tel noktaları eski yerinde; çarpışma kutuları aynı.

İkinci geçiş: eski ve yeni sürüm yan yana çekilince beş kusur çıktı ve düzeltildi (bariyerin kırmızı bantları, meydan
bayrağının rengi ve direğin yeri, balık ağının ipleri, kuru taş duvarın örgüsü). Ayrıntı ve bundan çıkan kural: `docs/art/PROPS.md`.

## 3.0.24 ile gelenler · sinematik yönetmenliği (Adım 3'ten önce)

Oyundaki üç film (açılış, aracın teslimi, patlak lastik) ve bütün konuşma anları (köylü, komşu, yolda rastlanan kişi)
tek tek çekildi ve ışık, renk, açı, konum ve günün saati bakımından baştan düzenlendi. Hikâyenin metni değişmedi.

- **Yeni oyun 05:48'de başlar** (eskiden 09:00): güneş gölün üstünde alçak, kamp altın ışıkta. İlk menünün arkası da o sabah.
- **Açılış filmi** beş çekim: göl ve gün doğumu, boş kamp, göle bakan boş sandalye, soğuk ateşin üstündeki tencere,
  yataktan ayağa kalkış.
- **Hangar filmi** içeriden açılan kapıyla başlar; lambalar, farlar ve aracın adı eldeki ezginin vuruşlarına oturur.
  Hangarın tek lambası çekimden çekime yer değiştirir; ışık sayısı aynı.
- **Patlak lastik filmi**: kamera artık ağaç gövdesinin içinde kalmaz, yazı boş tarafta durur.
- **Konuşmalar**: ekranın ortasındaki kutu kalktı. Kamera konuşana döner (güneşi arkasına alan yandan), konuşan resmin
  bir üçte birinde durur, adı ve sözü öbür yarıda yazılır. Yolda rastlanan kişi de aynı dille konuşur.
- **Film dili**: perde oranı ekrana göre hesaplanır, yazılar alt üçte birde, kenar kararması yalnız film ve konuşmada.

Kurallar, çekim listeleri ve ölçüm: `docs/art/SINEMATIK.md`. İnsan figürleri hâlâ kutu; Adım 7'de yenilenecek.

## 3.0.25 ile gelenler · insanlar (Adım 3)

Vadinin adı olan insanları artık oyuncuyu tanır. Hiçbir yerinde aşk ya da romantik ilişki yoktur (Yön · 5).

- **Tanışıklık defteri**: on dört kişiyle (on iki eski ana karakter, Feride, Seher) tanışıklık, yapılan iyilik ve
  verilen söz tutulur. Dört basamak: Yabancı, Tanış, Ahbap, Güvenilen. Ahbabın çalıştığı markette %5, güvenilenin
  markette %10 indirim olur; söz borcu varken indirim olmaz. Konuşma da buna bakar.
- **Söz**: bir iş için bir saate kadar verilir. Tutulursa puan, geçerse borç olur; kişi ilk sözünde bunu söyler.
  İş başkasınca yapılırsa söz tutulamaz olur; bir iyilik unutturur ya da beş gün sonra konuşulmaz.
- **İki yeni ana karakter**: Karadere kamp şefi **Feride** ve Gölhisar iskele sorumlusu **Seher**. İkisi de köyün
  sakinidir, mesaisi vardır, kalabalıkta kaybolmaz.
- **Sırt patikası** (Feride): patikaya devrilen çam. Söz verilir ya da verilmez, balta ile açılır; kalan odun ocağa
  gider (her akşam bir tabak sıcak yemek) ya da patika başına bank olur. Üç gün açılmazsa ekip açar.
- **Kıyı feneri** (Seher): sönük fener direği. Kendi lambanı ver, 90 ₺ bırak ya da söz ver; akşam direğe gidip yak.
  O geceden sonra her akşam yanar. İlk yakan oyuncuysa her gün bir balık payı var. Işık sayısı değişmez.
- **Ateş başı**: Cem Usta akşam o gün ne olduysa onu anlatır (geciken söz, açılan patika, yanan fener, yetişen erzak,
  yolda yardım, aç kalan köy, bulunan seyir yeri, balık, sefer, yağmur); bir şey olmadıysa sakin günü.
- İşler > Kişiler sayfası on dört kişiyi, basamağını, iyiliğini ve bekleyen sözünü gösterir.

Kurallar, konuşma verisinin biçimi, yedi soru ve ölçüm: `docs/gameplay/INSANLAR.md`.

## 3.0.26 ile gelenler · konuşma ve metin temizliği (Adım 4'ten önce)

Yanına gidilen kişi artık kendini tanıtmaz; aklındakini söyler.

- **Sınıflama**: beş yüz sakin dört sınıfa (işçi, yaşlı, genç, gezgin) ve 53 alt sınıfa ayrıldı (33 meslek, 8 emekli,
  5 genç, 7 gezgin). Her birinin altı mizaçtan biri ve hayatından iki izi var. "Arkadaş" doğuştan bir sınıf değil,
  kazanılan bir basamaktır: konuşuldukça yabancı tanış, tanış ahbap olur.
- **Söz seçimi**: 814 kurallık söz kitabı o anın gerçeklerine karşı okunur; en çok şeyi tutan söz söylenir. Gerçekler
  konuşanı (meslek, mizaç, hayat, o an ne yaptığı), oyuncuyu (gün, oynanan saat, para, seviye, sefer, araç, garaj,
  arsa, ev, kamp, komşuluk, ıslaklık, açlık, yorgunluk, çamur) ve dünyayı (saat, hava, sis, köprü, geçit, tünel, iskele,
  kıtlık) kapsar. Rastgelelik yok.
- **Bellek**: kimse aynı sözü iki kez söylemez; bir konu bir konuşmada bir kez geçer; oyuncuya dair sözden sonra kişi
  kendi işine döner. Konuşkan dört, ketum iki söz söyler ve kendi vedasını eder.
- **Metin temizliği**: elli katalog sayfası baştan yazılıp basıldı; "Ben Cem", "Ben Feride" gibi tanıtmalar, rapor
  ağzıyla haber sözleri, süslü teşekkürler ve uzun arayüz açıklamaları sadeleşti.

Kurallar, söz kitabının biçimi ve ölçüm: `docs/gameplay/KONUSMA.md`.

## Eksikler ve durum

Durum sütunu koda bakılarak yazıldı. "Ölçülmedi" yazan yerde henüz deneme yapılmadı.

| # | Eksik | Önem | Koddaki durum | Plan |
|---|---|---|---|---|
| 1 | Ana hikâye hâlâ çoğunlukla nakliye | Kritik | Çamlıgöl bölümünün 29 görevinden köprü, Karadere, Akdağ, Gölhisar ve tünel işleri panodan alınan yük seferi. **3.0.25:** yük taşımayan iki dert (sırt patikası, kıyı feneri) zincirin dışında haritada bekliyor. | Adım 5 |
| 2 | Güçlü çatışma ve duygusal final yok | Kritik | Bölüm sonu yok; son görev bir konvoy seferi. | Adım 5 |
| 3 | Dört ayrı ana kara yok | Kritik | Tek vadi ve tek yol ağı; köprü, feribot ve tünel yalnız iş sırasında anlam taşıyor. | Adım 6 · önce karar gerekli (aşağıda) |
| 4 | Akdağ'da kar ve kaya, gerçek havadan bağımsız | Yüksek | **Giderildi (3.0.22):** geçidin hâli `weather.gd` yağışlarından hesaplanır. | — |
| 5 | Akdağ engelleri yalnız iş açıkken var | Yüksek | **Giderildi (3.0.22):** yığın iş alınmasa da yoldadır. | — |
| 6 | Tünel yalnız konvoy işinde kullanılıyor | Yüksek | **Giderildi (3.0.22):** açıldıktan sonra her zaman geçilir. | — |
| 7 | Feribot geçişi otomatik | Orta | Araçla üç saniye durunca kendiliğinden kalkıyor. | Adım 4 |
| 8 | 512 sakinin hepsi erkek | Yüksek | **Giderildi (3.0.12, 3.0.25):** 500 sakinin yarısı kadın; iki kadın ana karakter (Feride, Seher) kendi dertleriyle geldi. Eski 12 ana karakter erkek. | — |
| 9 | Meslek var, üretim yok | Yüksek | `valley.gd` yalnız erzak kasasını sayıyor (06, 12, 18). Marangoz, sütçü, balıkçı bir şey üretmiyor. | Adım 4 |
| 10 | Kıtlık görevleri ve ücreti etkilemiyor | Yüksek | **Giderildi (3.0.22):** boş depoya sefer %30, iki akşam aç köye %50 fazla öder; pano yazar, sakinler konuşur. Yeni görev doğurmuyor (Adım 4). | Adım 4 |
| 11 | Dinamik olaylar | — | **Geldi (3.0.12, 3.0.22):** 11 rastlantı; devrilen çam, çamura saplanan araç, yoldan geçen sürü dahil. | — |
| 12 | Anlatı yönetmeni doğrulanmadı | — | **Geldi (3.0.22):** belirlenimci, sessizlik süresi var, tekrar etmiyor; kurtarma ya da boş depodan sonra yarım saat dert çıkarmıyor. Telefonda uzun oyunla denenmedi. | — |
| 13 | Web ve Godot eşitliği | — | Web donduruldu; yalnız Godot geliştiriliyor. Godot'un `chapters.json` dosyası yeni görevleri taşıyor, web kopyası eski. `tests/story.test.mjs` ikisinin aynı olmasını istediği için CI'daki `foundation` işi kırmızı (196 testten 1). | Karar bekliyor |

## Sıra

Her adımın sonunda testler geçer ve bir APK çıkar.

### Adım 1 · Serbest yaşam (bu sürüm, bitti)
Görevler bekler, rastlantılar başlar. Kabul: yeni oyunda prologdan sonra ekranda hedef yazısı olmadan yarım saat
oynanabilir; haritada en az iki bekleyen görev ve bir rastlantı görülür.

### Kampçılık (ayrı sıra, hikâyeyle yan yana yürür)

Kamp, oyuncunun orada kalmak istediği yer olmalı. Tespitler, beş seviye ve K0–K8 sırası:
[`KAMPCILIK.md`](KAMPCILIK.md). 3.0.13 ile K0 (altı hata), 3.0.14 ile K1 (araçta yaşam: içeride hareket, tavan lambası,
arka kapak, radyo, içeriden yağmur, katalogda kamp satırı, ayarlanır sürüş kamerası), 3.0.15 ile K2 (elle yerleşen
yedi eşya), 3.0.16 ile K3 (kahve ve mutfak: dokuz tarif, termos, içerken manzaraya dönen kamera), 3.0.17 ile K4
(evden ve telden uzak altı yalnız kamp yeri), 3.0.18 ile K5 (hava ve atmosfer: çukur ve göl sisi, kar, nefes buharı,
ıslanan eşya, tentede damla), 3.0.19 ile K6 (kamp dükkânı ve ilerleme: beş yol, kamp defteri, geri verme, su deposu,
buzluk), 3.0.20 ile K7 (serbest zaman: dürbün, fotoğraf ve albüm, yıldızlar, mantar, günlük, yağmur suyu, araç
yıkama), 3.0.21 ile K8 (birlikte kamp: aynı ağda buluşma, ortak ateş, arkadaşın kampı, elden ele verme, birlikte
uyku) bitti. Kampçılık sırası (K0–K8) böylece tamamlandı; her adımın kalanları `KAMPCILIK.md` içinde yazılı. Sıradaki:
Adım 3. Açık harita kararı: sürüş süresi
hedefleri (5–20 dk) bu haritada tutmuyor, ölçülen 2,6–4,9 dk. Kabul ölçüsü tek cümle: oyuncu
hiçbir görev yapmadan 45 dakika kendi kampında keyifle kalabiliyor mu. Telefonda oynanarak ölçülür; henüz ölçülmedi.

### Adım 2 · Dünya kendi kurallarıyla işler (3.0.22, bitti)
- Akdağ geçidi gerçek havaya bağlanır: kar yağdıysa kar, sağanak sonrası kaya. İş alınmasa da yol kapalıdır.
- Tünel açıldıktan sonra her zaman geçilir; konvoy yalnız ilk açılış seferidir.
- Kıtlık ücrete girer: deposu boş köye giden sefer daha çok kazandırır, pano bunu yazar. Üst üste iki akşam erzak
  yetmeyen köyde sakinler bunu konuşur.
- Yönetmen oyuncunun hâline bakar: son yarım saatte araç kurtarıldıysa ya da yakıt bittiyse yeni dert çıkarmaz.
- Üç yeni rastlantı türü: yola devrilen ağaç (balta ya da testere), çamura saplanan komşu aracı (vinç), yoldan geçen sürü (bekle).

Kabul: `peak_test`, `north_test` güncellenir; yeni `weather_road_test`; aynı kayıtla iki koşu aynı olayları verir.
Sonuç: üçü de sağlandı (`peak_test` 51, `north_test` 28, `weather_road_test` 24, `trouble_test` 54 denetim).

### Sinematik yönetmenliği (3.0.24, bitti)
- Oyundaki bütün sinematikler ve diyalog anları tek tek ekran görüntüsüyle çekildi; her birinin kamera açısı, konumu,
  günün saati, ışığı ve rengi bir yönetmen gözüyle yeniden düzenlendi. Önce/sonra kareleri verildi.
- Hikâye kurgusu bu işten sonra ele alınır. Romantik hiçbir şey içermez (Yön · 5). Işık sayısı değişmedi.

### Adım 3 · İnsanlar (3.0.25, bitti)
- Tanışıklık defteri: her ana karakterle tanışıklık, yapılan iyilik, verilen söz. Diyalog ve fiyat buna bakar.
  Romantik hiçbir şey içermez (Yön · 5).
- İki kadın ana karakter (Karadere kamp şefi Feride, Gölhisar iskele sorumlusu Seher) ve her birinin üç adımlık kendi
  derdi. Dert haritada bekler; yük taşıma içermez.
- Kamp ateşi sohbeti koşula bağlandı: o gün ne olduysa o anlatılır.

Sonuç: `bonds_test` 66, `people_test` 134 denetim. Ayrıntı `docs/gameplay/INSANLAR.md`.

### Konuşma ve metin temizliği (3.0.26, bitti)
Sakinlerin sınıflanması, koşullu söz kitabı, bellek ve tanışıklık; katalog ve arayüz metinlerinin sadeleşmesi.
Sonuç: `chatter_test` 823 denetim. Ayrıntı `docs/gameplay/KONUSMA.md`.

### Adım 4 · Üretim ve ekonomi
Marangoz kereste ister ve sıra, kapı üretir; sütçü süt, balıkçı balık getirir. Stok yalnız erzak değil, beş mal olur.
Feribotu oyuncu kaldırır ve yanaştırır.

### Adım 5 · Omurga: "Kopmuş Yollar"
Beş bölümün çatışması, Çamlıgöl'ün üç perdesi ve final. Final büyük bir teslimat olmaz; oyuncunun yol boyunca
verdiği kararların toplandığı bir akşam olur. Yazım önce belge olarak onaya sunulur.

### Adım 6 · Dört ana kara
Karadere, Akdağ ve Gölhisar'ı gerçekten ayıran geçitler: hasarlı köprü, kapalı geçit, feribot, tünel. Bağlantı
grafiği ve her bağlantının coğrafi, ekonomik, toplumsal ve anlatısal sonucu.

### Adım 7 · Yeniden tasarım
Kalan gri kutular (insanlar, şantiyeler, iskele, tünel ağzı) sanat yönüne göre baştan yapılır. Eşya ve yük
nesneleri 3.0.23'te yapıldı (`docs/art/PROPS.md`).

## Karar bekleyenler

1. **Harita.** "Haritayı büyütme" kuralı ile "dört ayrı ana kara" isteği çakışıyor. İki yol var: eldeki vadiyi
   dağ sırtı, nehir ve gölle dört parçaya bölmek (harita büyümez) ya da haritayı büyütmek. Öneri: bölmek.
2. **CLAUDE.md.** "Oyunda insan karakter (NPC) yok" satırı artık doğru değil. Düzeltilsin mi?
3. **Web.** Web oyunu yeni hikâye düzenini almıyor ve CI bu yüzden kırmızı. İki yol var: web kopyasını Godot'a eşitlemek
   (web oyununda görevler değişir) ya da eşitlik kontrolünü testten çıkarmak (web eski hikâyesiyle kalır).
4. **İnternet üzerinden birlikte kamp.** K8 yalnız aynı ağda çalışır. Ayrı evlerdeki arkadaşların buluşması için arada
   bir sunucu gerekir (yalnız paketleri aktaran küçük bir sunucu yeter). Kurulsun mu?

## Ölçüm

3.0.26 (konuşma): yeni model, doku, ışık, ses yok; çizim çağrısı ve üçgen sayısı değişmez. Söz seçimi yalnız
konuşma anında çalışır, bilgisayarda bir söz 1 ms. Telefonda henüz ölçülmedi.

Yol rastlantıları yeni görsel katman eklemez. Yol kenarındaki kişi tek gri kutu modeldir: bir çizim çağrısı, 108 üçgen,
yalnız 240 m içinde görünür; yeni ışık yok. Telefonda henüz ölçülmedi.

3.0.24 (sinematik yönetmenliği), Ultra, 1300×600 (bilgisayarda). Film katmanı (şeritler, kenar kararması, yazının
altındaki koyu geçiş) yalnız film ya da konuşma sürerken vardır ve 2 çizim çağrısı, 8 üçgen ekler. Filmlerin kendisi
eskisinden ağır değil (açılışın ilk dört çekimi 664–688 → 532–606 çağrı; hangar 606–682 → 524–669; lastik aynı).
Yeni ışık, doku, model ya da ses yok. Ayrıntı: `docs/art/SINEMATIK.md`. Telefonda henüz ölçülmedi.

3.0.23 (nesne yenileme), Ultra, 1300×600 (bilgisayarda), aynı yer ve aynı bakış, 3.0.22 → 3.0.23. Çizim çağrısı
artmadı (ölçümden ölçüme ±2 oynar), üçgen ±%0,7 içinde kaldı; yeni ışık, doku ya da malzeme yok. Ayrıntı: `docs/art/PROPS.md`. Telefonda henüz ölçülmedi.

| Sahne | Çizim çağrısı | Üçgen |
|---|---|---|
| Köy içi | 797 → 798 | 2.699.254 → 2.719.204 |
| Meydan | 990 → 989 | 2.472.912 → 2.465.200 |
| Orman içi | 480 → 481 | 2.423.168 → 2.422.948 |
| Eşyası tam kamp | 941 → 941 | 2.261.994 → 2.273.294 |

3.0.22 (Adım 2), Ultra, 1300×600 (bilgisayarda), aynı yer ve aynı bakış, önce → sonra. Aynı anda yalnız bir rastlantı
vardır; hiçbiri yeni ışık ya da yeni ses eklemez. Sayılar gölge geçişlerini de içerir.

| Sahne | Çizim çağrısı | Üçgen |
|---|---|---|
| Yola devrilen çam (gövde, dallar) | 898 → 908 (+10) | 2.290.650 → 2.294.474 (+3.824) |
| Yoldan geçen sürü (7 koyun, çoban) | 898 → 908 (+10) | 2.290.650 → 2.294.942 (+4.292) |
| Çamura saplanan araç (gövde, çamur, sahibi) | 855 → 873 (+18) | 2.343.236 → 2.344.472 (+1.236) |
| Akdağ'da kar yığını ve bariyer (iş alınmadan) | 539 → 542 (+3) | 2.159.500 → 2.161.576 (+2.076) |

Koyunlar vadinin kendi sürü ağını (tek MultiMesh) kullanır. Akdağ yığını önceden de vardı; yalnız artık işe değil
havaya bağlı duruyor. Telefonda henüz ölçülmedi.
