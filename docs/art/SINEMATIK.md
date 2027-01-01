# Sinematik dili: filmler ve konuşmalar (3.0.24)

Oyundaki bütün filme alınmış anlar ve konuşma sahneleri tek tek çekildi, bir yönetmen gözüyle bakıldı ve ışık,
renk, açı, konum ve günün saati bakımından baştan düzenlendi. Hikâyenin metni ve kurgusu değişmedi; o iş sonra.

Kaynak: `godot/scripts/cinema.gd` (film dili ve konuşma kamerası), `prologue.gd` (üç film), `sheet.gd`
(konuşma yazısı), `director.gd` (yolda rastlanan kişinin sözü), `main.gd` (ilk menünün arkası, çekim aracı).

## Kapsam

| An | Önce | Sonra |
|---|---|---|
| Açılış filmi | 09:00, düz ışık, çayıra yukarıdan bakış, ortada yazı, 10 sn | 05:48, güneş gölün üstünde, 5 çekim, 15 sn |
| Hangar filmi | Araç küçük, lambalardan önce içerisi görünüyor, ortada yazı | İçeriden açılan kapı, müziğin vuruşlarında 4 çekim, her çekime ayrı ışık |
| Patlak lastik filmi | Bir kare ağaç gövdesinin içinde boş, ortada dev yazı | Engel görünce yaklaşan kamera, yazı boş tarafta, kriko müziğin notalarında |
| Köylüyle konuşma | Ekranın ortasında konuşanı örten 850×396 kutu | Kamera konuşana döner, yazı boş yarıda |
| Komşuyla konuşma | Aynı kutu | Aynı film dili |
| Yolda rastlanan kişi | Yalnız küçük bir bildirim yazısı | Kamera ona döner, adı ve sözü alt üçte birde, kendiliğinden biter |
| İlk menünün arkası | 09:00 | Hikâyenin açıldığı sabah (05:48) |

Oyunda başka filme alınmış an yok: `cinema.play` yalnız bu üç filmden çağrılır.

## Film dili

1. **Perde oranı ekrana göre hesaplanır.** Resim 2,55:1 olsun diye üstte ve altta birer şerit kalır:
   `şerit = sınırla((1 − (en / boy) / 2,55) / 2, %8,5, %15)`. 16:9 ekranda %15, 20:9 telefonda %8,5.
   Eskiden her ekranda %11,5'ti; geniş telefonda resim gereksiz daralıyor, dar ekranda sinema hissi vermiyordu.
2. **Yazı boş tarafa, alt üçte bire.** Büyük satır kendi tarafından kayarak gelir, altında kehribar bir çizgi
   uzar, küçük satır ondan sonra yükselir. Ortada dev başlık yok. Yazı çentiğin ve yuvarlak köşenin içinden başlar.
3. **Kenar kararması yalnız filmde ve konuşmada.** Çok hafif (en çok %34, yalnız köşelerde); oyun sırasında yok.
4. **Kesmeler sese göre.** Yeni müzik yapılmadı. Hangar filmi eldeki ezginin üç vuruşunda (3,05 · 5,55 · 7,55 sn),
   kriko bölümü eldeki ezginin bas notalarında kesilir.
5. **Işık sayısı değişmez.** Hangarın tek lambası çekimden çekime yer değiştirir: önce aracın yüzüne yukarıdan,
   sonra yüzün karşı yanından, sonra uzak omzunun üstünden. Yeni ışık eklenmedi.
6. **Kamera hiçbir şeyin içine girmez.** Baktığı şeyle arasında gövde ya da duvar varsa (`free`) hemen yaklaşır,
   sonra yavaşça geri açılır. Göz suyun ve toprağın en az 16 cm üstünde kalır.
7. **İlk resim yavaş gelir.** Filmin ilk çekimi karanlıktan çekime göre 0,7–1,7 saniyede açılır (`rise`).

## Günün saati

Yeni oyun artık **05:48**'de başlar (eskiden 09:00). O saatte güneş 12° yüksekte, tam doğuda: kamptan bakınca
gölün ve karşı kıyıdaki köyün üstünde. Su pırıldar, köy pusun içinde siluet kalır, kampa alçak altın ışık düşer.
İlk günün sabahı havası hep açıktır (hava ilk gün 05:30–10:00 arası yağmur vermez). Oyunda saat ilerler; oyuncu
kataloğa vardığında sabah olmuştur.

## Çekim listeleri

### Açılış · "Araçsız bir sabah" · 15,0 sn

| # | Süre | Ne | Mercek |
|---|---|---|---|
| 1 | 4,2 | Suyun 40 cm üstünden göl, karşıda güneş ve köy. Yavaş açılır, kamera kıyı boyunca kayar. Yazı sağda. | 32 |
| 2 | 2,5 | Kamp göl tarafından: sacayağı, sandalye, kütük altın ışıkta; kimse yok. | 34 |
| 3 | 2,8 | Göle bakan boş sandalye, arkasında sacayağı ve pırıltı. | 30 |
| 4 | 2,1 | Soğuk ateşin üstündeki tencere, arkası pırıldayan su. | 26 |
| 5 | 3,6 | Yataktan ayağa: göz oyuncunun kendi gözüne yükselir ve oyun oradan başlar. | 60 → 70 |

### Hangar · aracın teslimi · 12,6 sn

| # | Süre | Ne | Mercek |
|---|---|---|---|
| 1 | 3,05 | Hangarın içinden, aracın arkasından: kapılar açılır, içeri gün girer. Lambalar kapalı. | 40 |
| 2 | 2,5 | Dışarıdan tam ortadan: lambalar titreyip yanar, farlar açılır. | 44 → 38 |
| 3 | 2,0 | Alçaktan aracın yüzü: ızgara, farlar, vinç. | 36 |
| 4 | 5,05 | Ön çaprazdan geri çekilen kamera; adı ve modeli solda. | 33 |

Kapı 0,35. saniyede açılmaya başlar (eskiden 0,9), lamba sesi 3,33'te, farlar 5,0'da, ad 8,3'te (eskiden 10,1).

### Patlak lastik · kampa varış · 13,6 sn

| # | Süre | Ne | Mercek |
|---|---|---|---|
| 1 | 2,7 | Alçaktan sol ön teker, araçla birlikte gider; 0,85'te lastik yırtılır. | 38 → 34 |
| 2 | 2,3 | Önden araç durur; "Lastik patladı · Sol ön lastik" solda. | 40 |
| 3 | 2,65 | Karartıdan: yırtık lastik yakından. | 46 → 42 |
| 4 | 2,2 | Kriko yerine oturur, alçaktan. | 46 → 42 |
| 5 | 3,75 | Araç kalkar, kamera geri açılır. | 44 |

Olay zamanları (fren, yırtılma, yazı, durma) değişmedi; testler onları saniyesine bakarak denetliyor.

## Konuşma sahneleri

- Konuşma açılınca göz oyuncunun başından 0,55 saniyede konuşanın yanına geçer, bitince 0,36 saniyede geri döner.
  Mercek 38. Oyuncu yerinden oynamaz; yalnız bakış taşınır.
- Kamera konuşandan 1,9–2,6 m uzakta, oyuncunun durduğu çizgiden 26° yana açılır. **Önce güneşin olmadığı
  tarafı dener** (gündüz): böylece ışık konuşanın arkasından ve yanından gelir. Orada duvar varsa yer olduğu kadar
  açılır ya da öbür yana geçer; iki yan da kapalıysa oyuncunun kendi gözünde kalır.
- Konuşan resmin bir üçte birinde durur ve boş tarafa bakar. **Yazı öbür yarıdadır** (en çok ekranın %44'ü):
  ad (34), kehribar çizgi, meslek ve yer (20), söz (25), altında yanıt düğmeleri. Altına koyu bir geçiş iner.
- Uzun söz kesilmez: 144 pikseli aşarsa harfler 19'a kadar küçülür.
- Yolda rastlanan kişi konuşunca aynı bakış kurulur; sözü uzunluğuna göre 3,2–6 saniye durur, bir dokunuşla da
  biter. O sırada göstergeler gizlenir, bitince geri gelir.
- Şeritler ve kenar kararması konuşmada da açılır; göstergeler konuşma boyunca görünmez.

## Maliyet

Ultra, 1300×600 (bilgisayarda), oyunun kendi sayacı. Filmlerde önce ve sonra aynı anlarda alınan karelerin en düşük
ve en yüksek değeri; konuşmada aynı yerde, aynı köylüyle.

| An | Çizim çağrısı (önce → sonra) | Üçgen (önce → sonra) |
|---|---|---|
| Açılış filmi, ilk dört çekim | 664–688 → 532–606 | 1,72–1,78 M → 1,26–1,64 M |
| Açılış filmi, son çekim (oyuncunun kendi gözü) | 821–844 → 818–858 | 2,23–2,27 M → 2,24–2,33 M |
| Hangar filmi | 606–682 → 524–669 | 1,99–2,27 M → 1,91–2,20 M |
| Patlak lastik filmi | 575–734 → 580–733 | 2,04–2,25 M → 2,03–2,27 M |
| Köylüyle konuşma (aynı yer) | 893 → 638 | 2,58 M → 1,91 M |

- Film katmanının kendisi (iki şerit, kenar kararması, yazının altındaki koyu geçiş) konuşma sırasında **2 çizim
  çağrısı ve 8 üçgen** ekler: katman açıkken 638, kapalıyken 636. Yalnız film ya da konuşma sürerken vardır.
- Piksel yükü: kenar kararması tam ekran bir saydam geçiş, koyu geçiş ekranın alt %60'ı. Oyun sırasında ikisi de yok.
- Konuşmada sayı düşüyor, çünkü kamera sokağın uzunluğuna değil konuşana ve arkasındaki duvara bakıyor.
- Açılışın son çekimi oyuncunun kendi bakışı; filmle gelen bir yük değil. Saat 09:00 yerine 05:48 olduğu için
  aynı bakışta 14 çağrı ve %2,6 üçgen oynuyor.
- Yeni ışık, doku, model ya da ses dosyası yok. Işık sayısı aynı; hangar lambası yalnız yer değiştiriyor.
- Çözünürlük, gölge, görüş mesafesi ve bitki yoğunluğu ayarlarına dokunulmadı.
- Telefonda henüz ölçülmedi.

## Testler

Filmlerin ve konuşmaların kuralları `godot/tests/prologue_test.gd`, `population_test.gd`, `residents_test.gd`,
`chapter_test.gd`, `hud_test.gd`, `joy_test.gd` içinde. Sonuç: bütün zincir 56 test, 11.556 denetim, 0 hata
(prolog 53, hangar 94, köylüler 59, nüfus 175, gösterge 834).

İki test yeni saate ve makinenin hızına göre düzeltildi; oyunun davranışı değişmedi:

- `hud_test`: oyunun duvar saatiyle ölçtüğü iki şeyi (performans raporu, haritayı açan dokunuşun 150 milisaniyesi)
  kare sayarak bekliyordu. Makine boşken kareler çok hızlı geçtiği için ana dalda da düşüyordu; artık gerçek süre bekliyor.
- `camp_test`: "sabah yediye kadar uyu" denetimi saatin yediden sonra olduğunu varsayıyordu; yeni oyun altıdan önce
  açıldığı için test saati önce dokuza alıyor.

## Bilinen sınırlar

- İnsan figürleri hâlâ kutu (Adım 3'te yenilenecek). Yakın çekim bunu gizlemiyor; sahne kuruluşu hazır, figür gelince
  aynı kamera onu gösterecek.
- İki film ezgisi (`score_reveal`, `score_jack`) eski, sentezle üretilmiş ezgiler. Yeni sentez ses yapılmadı;
  gerçek kayıt bulununca değiştirilmeli.
- Telefonda henüz ölçülmedi.
- Yeni oyunun 05:48'de başlaması yalnız Godot'ta; web sürümüne dokunulmadı.

## Çekim aracı

`--shot=<json>` ile açılan geliştirici çekiminde iki komut var: `eye` (göz, baktığı yer, mercek, süre: durağan bir
bakış; yükseklik toprağın ya da suyun üstünden ölçülür) ve `meet` (bir köylünün, komşunun ya da rastlanan kişinin iki
adım önüne geçip ona bakar). Önce/sonra kareleri bununla alındı.
