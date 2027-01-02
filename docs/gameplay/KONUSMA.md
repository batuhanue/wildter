# Konuşma: sakinler ne söyler, neden onu söyler (3.0.26)

Yanına gidilen kişi kendini tanıtmaz, işini ve mesaisini saymaz. Aklındakini söyler: oyuncu sırılsıklamsa onu,
arabası değişmişse onu, yoksa kendi işini, derdini, havayı. Kimse iki kez aynı şeyi söylemez, kimse bir başkasının
ağzıyla konuşmaz. Rastgelelik yoktur: aynı gün, aynı kişi, aynı hâl aynı sözü verir. Hiçbir satırda aşk ya da
romantik ilişki geçmez (Yön · 5); bunu bir test satır satır denetler.

## 1. Kim kimdir (`godot/scripts/folk.gd`)

Beş yüz sakinin her biri, çalıştığı yere ve numarasına göre bir kez sınıflanır. Sınıflama kayda yazılmaz; her
açılışta aynı çıkar.

| Sınıf | Kaç kişi | Alt sınıflar |
|---|---|---|
| İşçiler | 331 | Manav, pazarcı, bakkal, kasap · kaportacı, lastikçi, motor ustası, oto elektrikçi · demirci, kaynakçı, marangoz, nalbant · çiftçi, bahçıvan, arıcı, sütçü · çoban, seyis, peynirci · depocu, harmancı, hamal · pompacı, şoför · hızarcı, doğramacı, oduncu · hancı, fırıncı, aşçı · balıkçı, saz işçisi, kayıkçı (33) |
| Yaşlılar | 84 | Emekli esnaf, emekli usta, eski çiftçi, eski çoban, emekli şoför, eski oduncu, eski hancı, eski balıkçı (8) |
| Gençler | 65 | Çırak, tezgâhtar, öğrenci, yamak, garson (5) |
| Gezginler | 18 | Yürüyüşçü, fotoğrafçı, kuş gözlemcisi, kamyon şoförü, kampçı, olta meraklısı, seyyar satıcı (7) |
| Tanıdıklar | 14 | Adı olan on dört kişi (Cem, Murat, Salih, Orhan, Vedat, Halil, Yusuf, Bekir, İbrahim, Osman, Ali, Kemal, Feride, Seher) |

Her yerde o yerin bütün alt sınıflarından en az bir kişi bulunur; gerisi orantıyla dağılır. Gezgin yalnız gezginin
bulunduğu yerde olur: handa misafir, pompada kamyoncu, göl kıyısında kampçı, çarşıda seyyar.

Sınıfın üstüne üç şey daha biner:

- **Aile**: alt sınıfın ait olduğu iş kolu (esnaf, oto, zanaat, toprak, hayvan, yol, orman, han, su; gezginde turist
  ya da yolcu). Aile için yazılan söz o ailenin bütün mesleklerince söylenir. Yaşlı ve öğrenci aile sözü söylemez:
  dükkân onların değildir.
- **Mizaç** (altı tane): konuşkan, ketum, şakacı, huysuz, meraklı, ağırbaşlı. Hem ne söylediğini hem ne kadar
  konuştuğunu belirler: konuşkan ve meraklı dört, şakacı ve ağırbaşlı üç, huysuz ve ketum iki söz söyler, sonra
  vedalaşır. Aynı gün ikinci kez gelene bir söz eksik söylenir.
- **Hayat** (kişi başına iki iz): ağrıyan diz, şehirdeki çocuk, borç, kayıp köpek, bahçe, çay, radyo, tavla, olta,
  eski motor, kışlık odun, saz, kitap, telefon, top. Söyleyecek başka şey kalmayınca bunlar gelir.

Yabancıya hitap sınıfa göredir ("usta", "evlat", "kaptan", "hemşerim"); hiçbiri oyuncunun kadın ya da erkek
olduğunu söylemez. Gezgin "siz" der, köylü "sen".

## 2. Söz nasıl seçilir (`godot/scripts/chatter.gd`)

Söz kitabı `godot/data/talk/` altındaki on dosyadır: 814 kural, 966 söyleniş. Her satır bir kuraldır:

```json
["alt=kaynakci hava=yagmur", "Islak yerde kaynak yapılmaz. Çarpılmak istemiyorum bugün."]
["tanis>=2 yeni_arac=1 mizac=huysuz", "Yine araba almışsın. Eskisinin nesi vardı?"]
["n=0 gun<4 tek", "Seni ilk görüyorum. Yeni mi geldin vadiye?", "Yüzün yabancı. Yolcu musun, kalıcı mı?"]
```

İlk parça koşuldur, gerisi aynı sözün söylenişleri. Koşulda `anahtar=değer`, `a|b`, `!=`, `>=`, `<` kullanılır;
`bir` bir kişiye bir kez söylenir, `tek` selamsız tek başına açılış sözüdür, `+2` ek ağırlıktır.

Biri konuşacağı zaman o anın gerçekleri çıkarılır ve kitap onlara karşı okunur. Koşulu tutan kurallardan ağırlığı en
yüksek olan söylenir. Ağırlık koşulların toplamıdır: kişiye özel söz (3) alt sınıf sözünden (2,5), o da aile
sözünden (1,5) önce gelir; ıslak, üşümüş, aç, yorgun ya da yeni araçlı oyuncu (3–3,5) havadan (1) önce konuşulur.

**Gerçekler (54 anahtar):**

- Konuşan: sınıf, alt sınıf, aile, mizaç, hayat, kasaba, o an ne yaptığı (iş, mola, yolda, dönüş).
- Tanışıklık: bu kişiyle kaçıncı konuşma, kaç ayrı gün, bugün kaçıncı; tanıdıklarda defterdeki basamak ve söz borcu.
- Oyuncunun ilerlemesi: gün, oynanan saat, para, seviye, sefer sayısı, yolda yapılan yardım.
- Varlığı: araç (hangisi, fiyatı, ağır mı, garajda kaç tane, bu kişinin son gördüğünden farklı mı, çamuru), arsa, biten
  ev, kamp seviyesi; evi ya da kampı bu kişinin iş yerine 380 m'den yakınsa komşu.
- Hâli: ıslak, üşümüş, aç, susuz, yorgun, kirli, yaya.
- Dünya: saat ve vakit, hava (açık, kapalı, ıslak, yağmur, kar), sis, köprü, geçit, tünel, iskele, o kasabada kıtlık,
  Akdağ yolu, sırt patikası, kıyı feneri.
- Gezdiği yer: bulunan seyir ve kamp yeri, görülen hayvan, çekilen fotoğraf.

**Konuşmayı konuşma yapan dört kural:**

1. **Bellek.** Her kişi son 32 sözünü ve son 4 selamını hatırlar, onları yeniden söylemez. Vadide az önce
   söylenmiş bir söz (son 12) başkasının ağzına da geç gelir.
2. **Gidip gelme.** Oyuncuya dair bir sözden sonra kişi kendi işine, derdine döner; kendinden söz ettikten sonra
   oyuncuya döner. Konuşma, oyuncu hakkında bir gözlem listesi olmaz.
3. **Bir konu bir kez.** Yağmur, çamur, para gibi o ana ait bir konu bir konuşmada bir kez geçer.
4. **Tanışıklık.** İlk karşılaşmada yabancıya yabancı gibi konuşulur; ikincide "Geçen konuşmuştuk" denir; üç ayrı
   günden sonra ahbap ağzı, altı günden sonra takılma başlar. Tanış olunan kişinin adı da o zaman öğrenilir:
   tanışmadan önce kâğıtta yalnız mesleği yazar.

Adı olan on kişinin (Salih … Kemal) her birinin kendi ilk sözü ve beş–yedi kişisel sözü vardır; depo, köprü, iskele
gibi kendi işlerinin haberi ilk "Başka ne var?" sorusunda gelir. Feride ile Seher'in dertleri ayrı bir konuşma
grafiğidir (`INSANLAR.md`); onların da tanışma sözü artık kendini tanıtmaz.

Ekranda: konuşma kâğıdında "Başka ne var?" ve "Görüşürüz". Kişi diyeceğini bitirince kendi vedasını eder.

## 3. Metin temizliği

Aynı elden geçen öteki metinler:

- **Katalog**: elli aracın levha sözü ve açıklaması baştan yazıldı (`tools/godot/art/cars/book.mjs`), elli sayfa
  yeniden basıldı. Eski: "Kırkların ruhu, dağların atı · Kısa, sert, dürüst. Yaprak yaylarıyla her taşı sana anlatır,
  sonra da üstünden geçer." Yeni: "Kısa şasili eski arazi aracı · Kısa gövde, dört yaprak yay. Serttir, her taşı
  hissettirir; dar yerden geçer." Açıklama artık aracın ne olduğunu ve yolda nasıl davrandığını söyler.
- **Kendini tanıtan sözler** kaldırıldı: on iki eski karakterin `intro` alanları, "Ben Cem", "Ben Murat", "Ben
  Feride", "Ben Seher" açılışları, mesai saati sayan boş sözler.
- **Haber sözleri** (`population.gd`): "Depoda 11 kasa var. Öğlen sevkiyatının kapasitesi 1 kasa." gibi rapor
  cümleleri konuşma diline çevrildi.
- **Yol rastlantıları** (`data/encounters.json`): "Bu yoldan her geçişimde seni hatırlayacağım" gibi süslü
  teşekkürler sadeleşti.
- **Arayüz açıklamaları**: tanışıklık, kamp eşyası, mutfak, dürbün, fotoğraf makinesi, yıldız sayfası kısaldı.

## 4. Kayıt

Kayda yalnız bellek girer: kişi başına konuşma sayısı, gün sayısı, son gün, son görülen araç, söylenen sözlerin
numaraları; vadide son söylenen 12 söz; oynanan süre. Sınıflama ve söz kitabı kayda girmez.

## 5. Ölçüm

Konuşma yalnız oyuncu biriyle konuşunca çalışır; kare başına işi yoktur. Bir söz seçmek bilgisayarda (başsız, hata
ayıklama derlemesi) 1 ms sürer: 814 kural bir kez okunur. Çizim çağrısı, üçgen, ışık, doku, ses eklemez. 498 kişiyle
ilk kez konuşulduğunda 305 ayrı ilk söz ve 488 ayrı konuşma çıkar. Telefonda henüz ölçülmedi.

## 6. Testler

`godot/tests/chatter_test.gd` (823 denetim): her alt sınıfın vadide bulunması, her sınıf ve alt sınıfın kendi sözü,
kitabın sağlamlığı (bilinmeyen anahtar, boş söz, 150 harften uzun söz), yasak sözcükler, "Ben …" kalıbı, oyuncunun
hâline göre söz, bellek, bir konunun bir kez geçmesi, mizaca göre konuşma uzunluğu, kayıt, kâğıt, süre.
`-- --ornek` ile çalıştırınca her alt sınıftan dört günün konuşmasını okumak için yazar.
