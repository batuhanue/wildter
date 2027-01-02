# İnsanlar: tanışıklık defteri, Feride, Seher ve ateş başı (3.0.25)

Yol haritasının üçüncü adımı. Vadinin adı olan insanları oyuncuyu tanır, yaptığı iyiliği ve verdiği sözü unutmaz.
İki yeni ana karakterin kendi derdi vardır; dert haritada bekler, yük taşıma değildir ve vadide kalıcı bir iz bırakır.
Hiçbir yerinde aşk, sevgi ya da romantik ilişki yoktur (Yön · 5): bağlar komşuluk, tanışıklık, iyilik ve tutulan sözdür.
İnsan figürleri hâlâ kutu; yeniden tasarım Adım 7'de.

## 1. Tanışıklık defteri (`godot/scripts/bonds.gd`)

On dört kişi için tutulur: on iki eski ana karakter, Feride ve Seher. Zar yoktur; aynı iş hep aynı sonucu verir.

| Ne | Puan | Not |
|---|---|---|
| Konuşulan gün | 1 | Günde bir kez sayılır, en çok 3 gün |
| İyilik | 2 | Her iyilik türü bir kez |
| Vaktinde tutulan söz | 3 | |
| Vakti geçmiş, hâlâ bekleyen söz | −3 | Söz kapanınca kalkar |

| Basamak | Koşul | Market indirimi |
|---|---|---|
| Yabancı | hiç konuşulmadı | yok |
| Tanış | konuşuldu | yok |
| Ahbap | 4 puan | %5 |
| Güvenilen | 8 puan ve bekleyen söz yok | %10 |

- **Fiyat**: bir markete girildiğinde, o marketin 350 m çevresinde çalışan kişiler içinde en iyi basamak geçerlidir.
  İçlerinden birine söz borcu varsa o markette indirim olmaz. Market başlığında sekmelerin altındaki satır nedenini yazar:
  "Feride ahbabın · %5 indirim", "Seher sana güveniyor · %10 indirim" ya da "Feride sözünü bekliyor · indirim yok".
- **Söz**: bir iş için, bir saate kadar verilir (defterde "Söz: … · yarın 20.00"). Vaktinde yapılırsa tutulmuş sayılır.
  Vakti geçerse haber düşer, kişi ilk sözünde bunu söyler. Geç de olsa yapılırsa borç kapanır ama puan gelmez.
- **Tutulmayan söz**: iş başkası tarafından yapılırsa söz artık tutulamaz. Bir iyilik unutturur; yoksa beş gün sonra
  konuşulmaz olur.
- **İyilikler** (oyun saniyede bir bakar): Cem Usta kereste paylaşımı, köye ayrılan odun, ilk kamp ateşi; Murat geçit;
  Yusuf ve Bekir Karadere köprüsü; İbrahim ve Osman tünel; Ali ve Kemal Gölbaşı iskelesi; deposu eksik bir yere
  getirilen erzak, o yerde yiyen herkes için günde bir iyilik. Salih ve Orhan'ın iyiliği Adım 4'te gelir.
- **Nerede görünür**: konuşma ekranında adın altında (görev · yer · basamak), İşler > Kişiler sayfasında her kişinin
  satırında (basamak, iyilik sayısı, tutulan söz, bekleyen söz), market başlığında.
- Eski ana karakterlerden deposu iki akşamdır boş olan biriyle konuşulurken "Söz, yarın akşama gelir" düğmesi çıkar.
  O yere ertesi akşam 18.00'e kadar kasa gelirse söz tutulur.

## 2. İki ana karakter

| | Feride | Seher |
|---|---|---|
| Görev | Kamp şefi | İskele sorumlusu |
| Yer | Karadere Kampı (kampın kuzeyinde) | Gölhisar kıyısı |
| Mesai | 05.00–20.30 | 05.30–21.30 |
| Sakin numarası | 481 | 507 |

İkisi de köyün 500 sakininden biridir; adı, görevi ve mesaisi `population.gd` içindeki `LEADS` ile verilir.
Kalabalıkta dışarıda kalmazlar: görüş alanındaki sakin sayısı sınıra dayansa da adı olan kişi her zaman çizilir.
Kişiler sayfasında "Yol göster" ile yerleri haritada işaretlenir.

## 3. İki dert (`godot/scripts/troubles.gd`)

Her biri üç adım. Oyuncu zincirden çıkınca (serbest dolaşım) haritada işaretli bekler; gidilmezse bir şey olmaz.
Dert anlatıldıktan üç gün sonra vadi kendi işini görür.

### Sırt patikası (Feride)

1. **Dinle.** Fırtınada bir çam kampın batısındaki patikaya devrilmiş. Cevaplar: "Söz, yarın akşama açılır",
   "Bir bakarım", "Şimdi olmaz". Çam oyunun ilk gününden beri patikada yatar; konuşmadan önce görülürse Feride bunu bilir.
2. **Aç.** Baltayla ya da testereyle altı dal temizlenir; gövde kütüklere ayrılır ve patika açılmış sayılır. Dal ve
   odun oyuncuda kalır. Hiç konuşmadan da açılabilir.
3. **Karar ver.** Feride kalan odunu sorar: **ocağa gitsin** (her akşam 18.00–21.00 arası kampta günde bir tabak sıcak
   yemek, açlık +45) ya da **bank olsun** (patikanın başına bank çakılır, "Patika başı" haritaya işlenir).
   Kalan kütükler yoldan kalkar.

Açılmazsa üç gün sonra, oyuncu 60 m'den uzaktayken testereciler açar; teşekkür de bank da yemek de olmaz.

### Kıyı feneri (Seher)

1. **Dinle.** Kıyı feneri sönmüş; kayıklar gün batmadan dönmek zorunda. Direk suyun başında, sönük durur.
2. **Fener bul.** Dört yol: kendi gaz lambanı ver (konuşmada ya da direğin başında "Fenerini as"), yarın akşama söz ver,
   90 ₺ bırak (ertesi gün 12.00'de asılır), ya da "şimdi olmaz".
3. **Yak.** Fener asıldıktan sonra akşam 18.30'dan sonra direğe gidip yakılır. O geceden sonra her akşam kendiliğinden
   yanar, sabah söner. İlk yakan oyuncuysa Seher her gün akşam balığından bir pay ayırır.

O gece gidilmezse sabah 05.30'da Seher kendi yakar (balık payı olmaz). Fener hiç bulunmazsa üç gün sonra Kemal Kaptan
karşıdan bir tane yollar.

Fener direği yeni bir ışık eklemez: kamptaki fener direğiyle aynı cam parlamasını ve aynı tek ortak ışığı kullanır.

### Yedi soru

| Soru | Sırt patikası | Kıyı feneri |
|---|---|---|
| Oyuncu neden istesin | Odun, sıcak yemek ya da bank, Karadere marketinde indirim | Günlük balık, Gölhisar çevresinde indirim, geceleri yanan kıyı |
| Gerçek karar var mı | Söz ver ya da verme; odun ocağa mı banka mı | Lambanı ver, para ver, söz ver ya da bırak |
| Anlam mekanikten mi | Balta ve dal temizleme | Eldeki gaz lambası, para, akşam saati |
| Dünya değişiyor mu | Çam kalkar; bank çakılır ya da kazan kaynar | Kıyıda her gece yanan fener |
| Bir saat sonra hatırlanır mı | Her akşam tabak ya da her geçişte bank | Her gece ışık, her gün balık |
| Birden fazla yol | Söz · söz vermeden · hiç sormadan · ekibe bırak | Lamba · para · söz · kaptana bırak |
| Eldeki mekaniklerle | Ağaç kesme, konuşma, harita | Eşya taşıma, market parası, gün saati |

## 4. Konuşma verisi (`godot/data/people.json`, `godot/scripts/talk.gd`)

Konuşmalar kod değil veridir. Bir düğüm ya yönlendirir (`route`: koşulu tutan ilk yol) ya konuşur (`line`, ardından
`choices`, `next` ya da `end`). Koşullar `değişken işleç sayı` biçimindedir ve beyaz listeden okunur; dosyadan ifade
çalıştırılmaz. Etkiler (`do`) `troubles.gd` içindeki adlardan biridir. Bedel her zaman cevabın üstündedir; aynı satır
yeniden gösterilince bir daha ödenmez.

`Talk.problems()` dosyayı denetler: olmayan hedef, çıkışı olmayan düğüm, ulaşılamayan düğüm, tanımsız değişken ya da
etki. `bonds_test` ayrıca dünyanın olabileceği 53.248 hâlin her birinde her cevabı sırayla seçer: her konuşma bir şey söyler
ve biter. Aynı test bütün satırları yasak sözcükler (aşk, sevgili ve benzerleri) için tarar.

## 5. Ateş başı sohbeti (`godot/scripts/hearth.gd`)

Cem Usta akşam ilk kampta ateş başındayken artık sabit bir cümle söylemez; o gün ne olduysa onu, en ağırından başlayarak
anlatır: geciken söz, açılan patika, yanan fener, yetişen erzak, yolda edilen yardım, tutulan söz, aç kalan köy, bulunan
seyir yeri, tutulan balık, kesilen ağaç, yapılan sefer, yağmur. Hiçbiri olmadıysa sakin bir gün olduğunu söyler.
Her konuşmada sıradakini söyler; bitince "bugünlük bu kadar" der. Geçidi tamamlayınca söylediği ilk akşam sözü ve ona
bağlı görev adımı aynen durur.

## 6. Kayıt

Kayıt dosyasına üç alan eklendi: `bonds`, `troubles`, `hearth`. Eski kayıtlar açılır; çam o kayıtta ilk kez serilir.
Fener direği ve bank dünyanın eşyasıdır, kayda eşya olarak girmez; durumdan yeniden kurulur. Bozuk alanlar reddedilir.

## 7. Ölçüm

Masaüstü yazılım çizicisinde, Ultra, 1300×600, aynı bakış, nesne varken ve kaldırılmışken (karenin bütün geçişleri,
gölge geçişleri dahil). Fiziksel Android ölçümü: henüz ölçülmedi.

| Nesne | Çizim çağrısı | Üçgen | Not |
|---|---|---|---|
| Patikadaki çam (gövde + 6 dal) | 867 → 869 (fark ölçüm oynaması içinde) | +11.129 | Yalnız patika açılana kadar |
| Patika başı bankı | +7 | +11.632 | Yalnız bank seçilirse |
| Kıyı fener direği (sönük) | +4 | +2.634 | Kalıcı |
| Kıyı feneri yanarken | +2 | +616 | Cam parlaması; yeni ışık yok |

Işık sayısı oyun boyunca aynı kalır (`people_test` fener yanmadan önce ve sonra sayar). Defter, konuşma ve ateş başı
saniyede bir kez çalışan birkaç karşılaştırmadır; kare süresine ölçülebilir bir yük getirmez.

## 8. Testler

- `godot/tests/bonds_test` (66 denetim): defter kuralları, söz (tutulan, geciken, tutulamayan, unutulan), fiyat, kayıt,
  konuşma verisinin denetimi, yasak sözcük taraması, bütün hâllerde konuşmaların yürütülmesi.
- `godot/tests/people_test` (137 denetim): oyunun içinde iki ana karakter, iki derdin bütün yolları, market indirimi,
  Kişiler sayfası, harita işaretleri, ateş başı, kayıt ve geri yükleme. Son üç denetim kuralları elle çağırmaz:
  oyunun kendi saniyelik sayacının defteri, feneri ve ateş başını işlettiğini sınar.
- Bütün zincir (3.0.25): 58 test, 11.761 denetim, 0 hata. Önceki sürümde 56 test, 11.556 denetim.
- Üç eski test yeni dünyaya uyduruldu, beklediği davranış değişmedi: `camp_test` ve `trouble_test` yerde kalan
  gövde ve dalları sayarken patikadaki çamı saymaz; `trade_test` odunluk süresini tam dakikadan başlatır (saat kare
  sürelerinin toplamıdır, kesirli başlangıçta son basamak oynuyordu).
