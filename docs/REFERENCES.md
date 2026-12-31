# Referans kaynaklar

İncelenen açık kaynak depolar ve Wildter için çıkarılan dersler. Fikir ve yöntem kaynağıdırlar.
Kod satır satır alınacaksa lisans metni `THIRD_PARTY.md` içine eklenir. Oyunun kendisi
three.js 0.180 `WebGLRenderer` + Rapier kullanır; motor değiştirme planı yoktur.

| Depo | Lisans | Durum |
|---|---|---|
| jrouwe/JoltPhysics | MIT | Araç modeli için referans |
| TokisanGames/Terrain3D | MIT | Zemin gölgelendirici ve performans referansı |
| Zylann/godot_heightmap_plugin | depodaki lisansa bak | Detay katmanı (ot) referansı |
| jorgefsb/proceduralterrains | MIT | Su, gölgelendirici derleme, kalite kademesi referansı |
| askalice/threejs-worldgen (grass) | Apache-2.0 | Ot seyreltme yöntemi. Paket WebGPU ister, doğrudan kurulamaz |
| dgreenheck/ez-tree | MIT | Derleme anında ağaç üretmek için aday |
| zeux/meshoptimizer | MIT | Kullanımda (`tools/valley-*.mjs`) |
| donmccurdy/glTF-Transform | MIT | Kullanımda (`tools/valley-*.mjs`) |
| GPUOpen-Effects/FidelityFX-SPD | MIT tarzı | Kullanılamaz: compute shader ister, WebGL2'de yok |

## Araç (JoltPhysics, `Jolt/Physics/Vehicle`)

- Sınırlı kaydırmalı diferansiyel: `alpha = min((wMax/wMin - 1) / (oran - 1), 1)`; tork `alpha`
  kadar yavaş dönen tekere kayar. Varsayılan oran 1.4. Aynı formül akslar arasında da uygulanır.
- Tekerler kayarken vites büyütülmez (`inCanShiftUp`). Vites sonrası debriyaj 0.3 s'de kavrar,
  yeni vites için 0.5 s beklenir.
- Kayma oranının paydası hız sıfıra yaklaşırken sınırlanır. Bizde de duruşta oran yerine kayma
  *hızı* kullanılır (`dynamics.mjs` çekiş kontrolü).

## Zemin (Terrain3D)

- Makro değişim: iki farklı ölçekte iki gürültü okumasıyla renk çarpanı. Döşeme tekrarını çok
  ucuza gizler.
- Çift ölçek: 100-170 m arasında dokunun UV'si 0.3'e küçültülmüş haline geçilir. Uzakta yalnızca
  tek okuma kalır.
- Harmanlama ağırlığı `exp2(keskinlik * log2(w + yükseklik)) * w`: taş çimenin üstüne çıkar.
- Kendi rehberindeki öncelik sırası: mipmap ve sıkıştırma, sonra bitki örtüsü (LOD, uzak LOD'da
  gölge kapalı), sonra zemin ağı.

## Ot (threejs-worldgen/grass, Zylann `detail.gdshader`)

- Her örneğin 0-1 arası bir sırası vardır; uzaklık arttıkça sırası büyük olanlar küçülerek kaybolur.
  Karo sınırında sıçrama olmaz.
- Seyreldikçe kalan otlar `1/sqrt(yoğunluk)` kadar genişler (en çok 2.4-2.8 kat), örtü hissi korunur.
- Ot normalini zeminden alır, dip kısmı koyulaşır, rengi zemine karışır.
- En büyük maliyet yoğunluk, ikincisi gölge: ot gölgesi 20 m ile sınırlı.

## Su (`src/client/water.ts`, `waterRings.ts`, `src/simulation/afloat.ts`; Android'de `water.gdshader`, `water_rings.gd`, `afloat.gd`)

- Renk, gerçek derinliğe göre Beer-Lambert emilimiyle koyulaşır (proceduralterrains `src/engine/water`). Göller gerçek
  kıyıyı izleyen ağlardır; her nokta altındaki derinliği `aShore` ile taşır (Android'de `UV.x`), dereler buna 100 ekler.
- Bakış alçaldıkça ışık daha çok sudan geçer: ufka bakınca renk, ayağa bakınca taban görünür.
- Köpük kıyı derinliğine bağlı ince, kesik bir çizgidir ve su soludukça gelip gider. Karşı kıyının ağaçları yansımada
  gürültüden bir çizgiyle durur, dalga onları dikey fırça izlerine böler. İkinci çizim (gerçek yansıma) yoktur.
- Dalga normalleri uzaklıkla yumuşar, yoksa parıltı lekesi oluşur. 14 metrenin içinde ince dalga eklenir, yoksa yüzerken
  su bulanık durur. `smoothstep` kenarları hep küçükten büyüğe yazılır; tersi GLSL'de tanımsızdır.
- Halkalar (ayak, teker, şamandıra, balık) tek çizim çağrısıdır ve su sakinken çizilmez.
- Araç, dört köşesi ayrı hesaplanan delikli bir kutudur (`dynamics.mjs` `wade`): kaldırma ve karesel sürükleme. Kaput 1,3 sn
  su altında kalınca motor boğulur, gövde 26 sn'de dolar ve batar. Sürükleme bir adımda köşeyi durduracağından fazla olmaz.
- Oyuncu 1,28 m derinlikte yüzer. Nehir doğuya 1,25 m/s akar; yalnızca yüzeni ve aracı iter.

## Olta (`src/simulation/angling.ts`, `fishView.ts`, `fishHud.ts`; Android'de `angling.gd`, `fish_view.gd`, `fish_bar.gd`)

- Tek düğme: basılı tut ve bırak (atış), şamandıra batınca çek, sonra gerilimi yeşilde tut. Dişleyen balığa erken çekilmez.
- Gerilim ikinci dereceden bir sistemdir: el ve balık ivme verir, sönüm yavaşlatır. Balık koşar, dinlenir ve yorulur.
- Kurallar motora çağrı yapmaz ve kendi rastgele sayısını kullanır. `godot/tests/water_test.gd` aynı el hareketiyle
  aynı balığı aynı karede bekler; `angling.ts` değişirse `angling.gd` ve testteki iz de değişir.
- Kamış 14 parçadır ve her parça uca doğru biraz daha çok döner. Misina göze dönük şerittir: 1 piksellik çizgi yoğun
  ekranda kaybolur. Olta eldeyken 6 çizim, değilken 0.

## Yükleme (proceduralterrains `docs/PERFORMANCE.md`)

- Windows'ta açılış donmasının ana sebebi gölgelendirici çevirisidir (ANGLE, ana iş parçacığında).
  Çözüm: malzemeleri kare kare derlemek, `KHR_parallel_shader_compile` ile beklemek
  (`renderer.compileAsync`), yükleme ekranını derleme bitince kapatmak.
- Düşük kademe ekran kartını ada bakarak tanı. Çözünürlük ve kalite kendiliğinden düşürülmez: her ayar ekranın
  tam çözünürlüğünde çizer. Kare süresi yetmezse çizim çağrısı, görünmeyen geometri ve işlemci yükü azaltılır.

## Modeller (meshoptimizer, glTF-Transform)

- Sadeleştirmeden önce kaynak (`weld`). Dikişli düşük poligon modellerde sadeleştirici takılır:
  `Permissive` seçeneği + öznitelik ağırlıkları, `simplifySloppy`'den belirgin iyi sonuç verir.
- Sıra: `dedup` → `weld` → `simplify` → `reorder` → `quantize` → meshopt; dokular WebP/KTX2.
- Aynı malzemeli küçük parçalar `palette` + `join` ile tek çizime iner.

## Çevre sesleri (yalnız Godot, `tools/godot/sounds/make.py`)

- Kaynak: [earshot](https://github.com/Leonxlnx/earshot) (MIT). Sesleri kamu malı (CC0) gerçek kayıtlardan öğrenmiştir; kayıtların listesi oradaki
  `earshot/data/*/CREDITS.md` dosyalarındadır, bir kısmı [Openverse](https://github.com/WordPress/openverse) ile bulunmuştur. Oyuna yeni kayıt eklenirse
  yalnız CC0 ya da kamu malı olanı alınır.
- Dokunulmayanlar: `public/audio` içindeki teker ve çayır kayıtları, alım ezgileri.
- **Teker** bir döngüdür: o zemine basan ayağın yüzlerce parçası, hızın istediği sıklıkta serpilir, altına gövdenin uğultusu konur. Kaydı olan zeminde
  yeni hızlar o kaydın frekans dengesine çekilir (`like`), böylece hızlanırken ses renk değiştirmez. Dokuz zemin ve ahşap köprü, her biri üç hızda.
  Islak yolda `tire_wet` üste biner; boşa dönen teker zeminine göre `spin_mud`, `spin_loose` ya da `spin_snow` çalar.
- **Adım**: on bir zemin, beşer ayrı adım; aynısı art arda gelmez. Ağaç altı (`wooded`) yaprak ve dal, iskele ve veranda (`sole`) tahta sesi verir.
- Döngünün dikişi yoktur: sonu aşan parça baştan sürer, süzgeçler döngünün çevresinde döner.
- Yükseklik `levels.json` içindedir: her ses, yerini aldığı sesin kulağa göre ağırlıklı düzeyindedir. Oyundaki kazançlar bu yüzden değişmedi.
- Devrilen ağacın yere vuruşu 1.84. saniyededir; görüntü de o anda vurur.
- Test: `godot/tests/nature_test.gd`.

## Hava ve rüzgâr (`src/client/air.ts`)

- Tek rüzgâr: `WIND_GLSL` içindeki esinti cepheleri ot, çalı, ağaç, kumaş, uzak ağaç kartı ve zemindeki
  açık bandı birlikte hareket ettirir. Aynı esintinin işlemci kopyası (`windAt`, Godot'ta `Day.wind`) rüzgâr
  sesini sürer; biri değişirse öteki de değişmeli.
- Rüzgâr sesi ince ve karanlıktır, kabarıp sönmez; kabaran eski ses dalgadır ve yalnız göle 110 m'den itibaren
  yaklaştıkça artar (`shoreOf`, `surf`). Sinek ve arı yürürken, gündüz, çayırda, rüzgâr azken 22-62 saniyede bir geçer.
- Sis katmanlıdır (alçakta yoğun), gün saatine bağlıdır. Bulut gölgesi güneş ışığını böler, `clouds` ile ayarlanır.
- Yaprak arkadan ışık alınca parlar (`LEAF_GLSL`). Güneş huzmeleri (`beams.ts`) en az 6 ağaçlı hücrelerde
  toplamalı düzlemlerdir, düşük ayarda yoktur.
- Godot metni elle yazılmaz: GLSL değişince `node tools/godot/airshaders.mjs`.
- Bitki örtüsü sıklığı artarsa üçgeni sıklıktan değil uzak modelden kıs: `node tools/valley-lod.mjs id=üçgen`.
  Örtü veya model değişince Godot dünyası yeniden pişirilir.

## Ağaç (ez-tree)

- Ön ayarlar (pine, aspen, oak, ash, bush) dal seviyesi, açı ve yaprak sayısıyla tanımlıdır.
  Çalışma anında üretmek yerine derleme anında GLB'ye çevirip LOD zincirimize sokmak daha ucuz.

## Motor mimarisi raporundan alınanlar

Kullanıcının verdiği "World Engine Architecture" raporundan oyuna uygulananlar ve sıradakiler.

Uygulandı:
- **Zemin en son çizilir** (`renderOrder` 900/901). three.js opak nesneleri malzeme numarasına göre
  sıralar; en pahalı gölgelendirici ilk çizilip üstü kapanıyordu. Tek başına %24 kazanç.
- **Katman ağırlıkları önce hesaplanır**, üstü tamamen kapanan doku hiç okunmaz (`terrainMaterial.ts`).
- **Uzak orman 128 m hücrelere bölündü**; bakış dışındaki ve sisin arkasındaki ağaçlar hiç gönderilmez.
- **Nesne sınırı dolarsa en uzaktakiler düşer**, rastgele hücreler değil. Hızlı dönüşte liste beklemez.
- **Ot mesafeyle seyrelir**, kalanlar genişler; geometri kare başına 1,5 ms'lik dilimlerle hazırlanır.
- **İşlemci ve ekran kartı süresi ayrı ölçülür** (`profiler.ts`). Ekran kartı boştaysa çözünürlük düşürülmez.
- **Gölgelendiriciler yükleme ekranında derlenir** (`view.warm`).

Kurallar:
- Önce ölç: `renderer.info` üçgen sayısı ile kare süresi aynı şey değildir. Ot ve gölge ucuz, zemin pahalı çıktı.
- Yazılımsal çizimle ölçülen sayı yalnızca oran verir, gerçek FPS değildir.
- Kesilen ağaç gibi durum değişiklikleri nesne kimliğine bağlıdır; çizim listesi yenilenince geri gelmemeli.
- Three, fizik ve çizim hattı aynı anda yükseltilmez.

Sırada: bina ve ağaçlarda KTX2 denemesi, ekran hatasına göre arazi LOD'u (yalnızca ölçüm gerektirirse).
Gerek yok: WebGPU'ya geçiş, Jolt'a geçiş, voxel arazi.

## Sanat yönü: boyanmış facetli düşük poligon

Ana hedef, kullanıcının verdiği referans görsellerdir (göl kenarında kamp, facetli çam, mor çiçek
kümeleri, karlı dağlar). Palet: çayır `#87914C`, orman `#52613A`, kaya `#A49B86`, toprak `#94754D`,
su `#526F7C`, kanvas `#D4C7AB`.

- Modeller: `tools/valley-paint.mjs <kaynak klasör> [id…]`. Yalnız renk dokusu taşınır; yakın ve uzak
  ağ aynı dokuyu kullanır, köşe rengi pişmiş gölgedir. Boyutlar `reports/valley.json` içinde.
  Duvarı eksik kaynak evler (Stone Cottage, Nordic House) kullanılmaz; yerlerini
  `src/client/houses.ts` alır.
- Zemin: `tools/terrain-paint.mjs`, 9–13. katmanları üçgen facetlerle yeniden boyar, yollar aynı kalır.
- Bitki örtüsü: `src/cover.ts` 32 m'lik hücreleri kamera yaklaşınca eker. Yalnız görseldir, fiziğe
  ve haritaya girmez. Aynı hücre her zaman aynı çıkar.
- Uzak dağlar ve bulutlar: `src/client/vista.ts`, ikisi birer çizim çağrısı.
- Işık: Khronos Neutral ton eşleme, hafif doygunluk düşüşü (`src/client/grade.ts`).

## Çarpışma ve iniş

Kaynak: kullanıcının `WILDTER World Physics Lab v2` dosyası. Kod: `src/simulation/impact.ts`, `src/simulation/kick.ts`;
aynı formüller Godot'ta `godot/scripts/impact.gd` ve `kick.gd`. Biri değişirse öteki de değişir.

- **Ağırlık:** 1800 kg, ağırlık merkezi 0,83 m, dönme direnci 2950 / 3250 / 990 kg·m². Akslar ayrı cisim olduğu için
  gövde 1536 kg'dır. Yük binince ikisi de artar.
- **İniş sertliği** = zemine dik hız × √(ağırlık / 1800) × zeminin yumuşaklığı. Yokuş aşağı iniş yumuşak, düz yola iniş
  serttir; çamur ve kar bir kısmını yutar.
- **Çarpışma:** lastiklerin, yer çekiminin ve vincin açıklamadığı ani yatay hız değişimi. 150 ms izlenir.
- **Gövde sürtünmesi** lastiğinkinin %65'i, sekmesi sert zeminde 0,08, yumuşakta 0,03; yağışta düşer.
- **Havada** gaz burnu kaldırır, fren indirir (teker başına 2,4 kg·m²).
- **Zemin ağı `FIX_INTERNAL_EDGES` ile kurulur.** Yoksa düz yolda bile lastik, iki üçgenin görünmeyen kenarına takılıp
  488 kN'luk yan darbe alıyor ve araç takla atıyordu. Ek maliyet sayfa başına 0,14 ms.
- **Kamera:** uçuşta çatının üstüne yatar ve inilecek yeri gösterir, konunca ufka döner. Sarsıntı gerçek darbeden gelir.
- **Takip kamerası** (`src/simulation/chase.ts`, `godot/scripts/chase.gd`): araç yan yatınca ya da burnu dikilince yön
  aracın burnundan değil kaydığı yönden okunur, tekerleri basınca saniyede en çok 150° döner. Engel ışını aracın
  akslarını saymaz. Yer yoksa kamera çatının üstüne çıkar, **araç asla gizlenmez**: farlar aracın çocuğudur, gizlenirse
  ışık sayısı değişir ve bütün gölgelendiriciler yeniden derlenir (oyun donuyordu). Tekerleri havada ama yere değen
  araç "uçuyor" sayılmaz.
- Alınmadı: labın viraj çubuğu sertliği (arazide aks çaprazını öldürüyor), hareket bulanıklığı (telefonda pahalı).
- Testler: `tests/landing.test.mjs`, `tests/kick.test.mjs`, `godot/tests/kick_test.gd`.

## Yumuşak lastik (`src/simulation/softTyre.ts`, `godot/scripts/soft_tyre.gd`)

Kaynak: kullanıcının gönderdiği lastik videosu (yalnız davranış alındı) ve Li, Zhang, Goldman, *Science* 339 (2013),
"A terradynamics of legged locomotion on granular media": yumuşak zeminde her yüzey parçasına derinlikle artan direnç.
Hesap her tikte, dört teker için, bütün sürüşte yapılır; iki sürümün farkı `tyretrace.mjs` ile ölçülür (< 1e-5).

- **Ezilme.** Yay sertliği `65 + 4,8·psi` kN/m; 125 mm'den sonra yanak janta dayanır (900 kN/m). Duran araçta 14 psi'de
  31–36 mm, 8 psi'de 40–45, 30 psi'de 20–22; sert inişte 120–146 mm.
- **Isı.** Lastik esneme, kayma ve darbeyle ısınır, rüzgâr ve ıslak zeminle soğur; içindeki havanın basıncı sıcaklıkla artar.
  Sıcak lastik daha sert, ılık lastik biraz daha iyi tutar, 85 °C üstü kaybeder.
- **Zemin.** Yassı taban ve yukarı kıvrılan sekiz parça ayrı ayrı taşır. Duran aracın battığı derinlik `ruts` değerleridir;
  yük arttıkça, basınç arttıkça derinleşir. İz derinliği ve yuvarlanma direnci buradan gelir.
- **Yayla birlikte çözülür.** Fizik topu yuvarlak kalır, ezilme süspansiyona seri ikinci yaydır ve iki kiriş adımıyla yayla
  aynı anda bulunur. Topun yarıçapını her tik değiştirmek denendi: temas darbeleri hafif aksı fırlatıyordu (4,2 m/s sekme).
  Aynı sebeple eklemin katı sınırı tampondan 12 cm öteye alındı, son 20 mm sert kauçuk oldu.
- **Şasi.** Çapraz yük farkı gövdeyi burkar: 2600 N·m/°, en çok 2,9°.
- **Görüntü.** Yalnız köşe gölgelendiricisi: zeminin altında kalan taban düzleşir, yanak yana ve öne arkaya şişer. Çizim
  çağrısı ve üçgen eklemez, bir malzeme ekler.

## Yakıt (`src/simulation/fuel.ts`, `godot/scripts/fuel.gd`)

- Tüketim motorun yaptığı işten hesaplanır: rölantide 1,1 L/saat, üstüne kWh başına 0,3 L (dizel motorun
  yaklaşık 250 g/kWh özgül tüketimi). Vadi küçük olduğu için bir saatlik sürüş 12 saatlik yakar (`pace`).
  60 L ile rölantide 4–5 saat, 60 kW'ta 15 dakika kadar gidilir.
- 0,4 L'nin altında gaz kesik kesik gelir, bitince motor durur ve marş boşa döner. Kurtarma en az 10 L bırakır.
- Mazot üç benzinlikte satılır (4₺/L). Tabanca pompadan alınır, 7 m hortumu arkasından gelir, depo ağzına ya da
  yan raftaki 20 L'lik bidona takılır; dolunca kendi atar. Araç kalkarsa tabanca yerine asılır.
- Çizim: araçta raf ve ağız bir çizim, bidon bir çizim; pompadaki askı yalnız 45 m içindeki en yakın pompada,
  tabanca ve hortum yalnız kullanılırken çizilir. Hortum yalnız ucu oynayınca yeniden kurulur.
- Tek yol boyundaki köyler (`shelf`, `src/valley.ts`) yolun kendi yüksekliğine oturur. Önceden evler doğal
  zemindeydi: Güneykaya'da benzinlik yolun 8 m altında kalıyordu.

## Kurtarma takımı (`src/simulation/gear.ts`, `godot/scripts/gear.gd`)

Modeller `src/client/gearModels.ts` içinde koddan yapılır ve Android'e pişirmeyle geçer. Kompresör 2614, levha 968, tıkaç
takımı 632 üçgendir. Kullanılmayan parça çizilmez. Ultra'da aynı karede ölçülen ek yük:

| | Web | Android |
|---|---|---|
| Sahne | 517 çizim, 1,34 M üçgen | 712 çizim, 2,66 M üçgen |
| Tavandaki levhalar | sahneye dahil, 1 çizim | +4 çizim, +3872 üçgen |
| Çalışan kompresör ve hortumlar | +2 çizim, +3998 üçgen | +3 çizim, +6588 üçgen |

Aynalanmış parçalar (sağ kapı) pişirilirken üçgen yönü ters çevrilmez; yoksa Godot dış sacı arka yüz sayıp çizmez.

- **Yanak yırtığı, kriko, stepne** (`simulation/spare.ts`, `spare.gd`). Kayayı 6 m/s üstünde alan lastiğin yanağı yırtılır, tıkaç
  tutmaz. İş dört basıştır: bijon, kriko, tekerlek, indirme. Kriko tampon köşesinin altında bir yay ve sönümdür (150 kN/m, en çok
  16 kN); aracı gerçekten kaldırır, tekerin yerden kesilmesi fizikten gelir. Eğim %21'i geçerse başlanmaz, araç kayarsa iş baştan
  alınır. Yeni lastik, kasaba ve benzinlikteki lastik yığınından tanesi 140 ₺. Işık eklenmez; iş sürerken en çok +4 çizim.
- **Kürekli kayık** (`simulation/rowing.ts`, `client/boatView.ts`; Android'de `rowing.gd`, `boat.gd`). Göllerdeki kayıklar kullanılır.
  Kürek 1,5 sn'de bir çeker, suda kalma payı %45, kürek başına 300 N; direnç suya göredir, dere kayığı taşır. Gövdenin altı noktası
  su ister (28 cm su çekimi + 12 cm pay), yoksa kıyıya oturur. Kıyıdaki kayık 20 m'ye kadar suya itilir. İniş yalnız ayak basılacak
  yer bir adım uzaktaysa. Açıkta atılan olta büyük balığa iner. Web ve Godot aynı girdide 1e-6 içinde aynı (`godot/tests/boat_test.gd`).
  Maliyet: kayıktayken 3 çizim, iskele yakınında 1, başka yerde 0; kare Ultra'da web 661 çizim / 1,31 M üçgen, Godot 789 / 2,25 M.
- **Motorlu testere** (`simulation/saw.ts`, `client/sawModel.ts`, `client/sawView.ts`; Android'de `saw.gd`, `saw_view.gd`). Baltanın aynı
  göstergesi; ibre bu kez motor devridir. Bastırınca kılavuz ağaca girer ve devir düşer, bırakınca toparlar. 0,42–0,80 arası en hızlı
  keser, 0,17'nin altında 1,1 sn sıkışır. 6 birimlik gövde: devri tutan 6,2 sn, hep bastıran 13,3 sn ve 6 boğulma. Ağaç başına deponun %7–17'si.
  Ses 110 patlama/sn'lik tek döngüdür, perdesi devri izler. Web ve Godot aynı girdide 1e-6 içinde aynı (`godot/tests/saw_test.gd`).
  Maliyet: iş sürerken gövde ve zincir için 2 çizim, gölgeleriyle; iş yokken 0.
- **Boyalı parçaların gölgesi** (`painted.gdshader`). Ortam ışığını oyunun gölgelendiricileri verdiği için motorun hazır malzemesi gölgede
  simsiyah kalır. Araca bağlı boyalı parçalar (tavan yükü, dingiller, yaylar) artık aynı gök ışığını alır; web'deki değerlerle (pürüz 0,69, metal 0,4).
- **Radyo** (`weather.ts` `forecast`). Motor çalışınca, en çok üç oyun saatinde bir, önümüzdeki 24 saatin yağmurunu söyler.
- **Kompresör.** Her lastiğin kendi soğuk basıncı vardır. Şişirme 0,9, indirme 1,6 psi/s; duraklar 8, 11, 14, 18, 22, 28 psi.
- **Patlama.** Kayada 146 mm'den fazla ezilen lastik kesilir; 9,5 psi altındaki lastiği 150 mm'den sonra her sert zemin sıkıştırır.
  Hava 1,5 psi/s kaçar. 6 psi altında karkas yarı sertliğe katlanır, tutuş yarıya iner, yuvarlanma direnci büyür.
- **Levha.** Tekerin altına giren levhada zemin sert sayılır, iz ve batma sıfırdır. Ölçüm (`2H`, çamura 6 sn patinaj sonrası
  %70 gaz, 4 sn): levhasız 0,27 m, 8 psi ile 4,1 m, levhayla 8,4 m.
- Testler: `tests/gear.test.mjs`, `godot/tests/camp_test.gd`, `tyretrace.mjs` (inen lastik dahil).

## Oyuncu isteğiyle değişenler (yalnız Android, 2.5)

- **Vites kapısı** (`gate.gd`). 2H, 4H, 4L alt alta, R 4H'den sağa ayrılan yolun ucunda: geri vites ayrı bir düğme değil, aynı
  kolun bir yeridir. Aralık seçmek geriden çıkarır. Topuz yay ile yol boyunca gider (sertlik 260, sönüm 22; uçta 5 birim taşar), hızıyla uzar,
  geldiği yol söner, oturduğu yerde halka açılır ve telefon tıklar. Durunca yeniden çizilmez. Parmak kapının içinde sürüklenebilir.
- **Kucak** (`camp.gd` `armful`). Odun, çalı ve boru çantasız taşınır, en çok 6 parça. Odunluk, ateş, tavan, bagaj, inşaat ve kamp
  parçaları önce kucaktan alır; bırakınca tek tek yere dizilir ve kayda girer. Çanta doluyken düğme doğrudan "Kucakla" olur.
- **Çadırın içi** (`camp.enter`). Otur, uzan, uyu; yüz kapıya döner. İçeride yağmur ıslatmaz, damlalar çizilmez, brandaya vuran ses duyulur.
- **Beyaz nokta.** Yalnız bakılan şeyle bir iş yapılabiliyorsa görünür.
- **Görev koşulları** (`story.gd` `HELD`). Balta, branda, alınan iş, yük ve odunluk sırası gelmeden yapıldıysa sayılır; eski kayıtlar da düzelir.
- **Sudan çıkarma.** Araç suya girmeden son durduğu kuru yere döner, yoksa 200 m içindeki en yakın düz ve boş kıyıya. Vinç motor ölünce aküyle
  0,55 katı hızda çeker (ölçüm: 12 sn'de 3,2 m).
- **El freni.** İnik bırakılan araç durana kadar kayar, 1,5 sn kıpırdamazsa yerinde kalır. Kayıttan ve yeni oyunda sabit başlar.
- **Yalnız çizgi** (`lines.gd`, `gate.gd`, `hud.gd` `Pad`). Vites, direksiyon, yürüme çubuğu, gaz ve fren camsız, tek çizgidir. Gazın okları
  basış kadar sırayla yanar, geride aşağı döner. Düğmeler yayla basılır, dokununca halka yayılır, durumu değişince zıplar. Tik halkasızdır.
- **Nesnenin üstündeki ikon** (`prompts.gd`). 5,5 m içindeki en çok 6 şey kendi ikonunu taşır. Bakılanın ikonu büyür, eylemleri yanından kayarak
  açılır; ikona ya da yazıya dokunmak eylemi yapar. Yerler 12 fizik adımında bir taranır, çizim yalnız bir şey görünürken sürer.
- **Kontrolcü** (`joy.gd`). Web'in düzenini izler. Sürüş: RT gaz, LT fren, sol çubuk direksiyon, yön tuşları vites kolu, B el freni, X vinç,
  A çek/kurtar/çalıştır, LB/RB kilit ve kamera (düz viteste küçült/büyüt), L3 far, R3 yakın kamera, Y in. Yürüyüş: X eylem, B ikinci eylem,
  A zıpla, L3 koş, LB fener, RB çanta, yukarı görevler, Y bin. View kısa kamera, uzun harita. Kontrolcü tutulurken dokunma düğmeleri çekilir,
  yazıların önünde tuşun harfi durur; ekrana dokununca geri gelirler. Godot 4.7'de `ui_accept` için kontrolcü tuşu yoktur, A elle eklenir.
- **Haritanın yönü** (`big_map.gd`). Büyük harita hep kuzey yukarıda açılıyordu; güneye bakan oyuncunun sağı solda kalıyordu. Artık bakılan yön
  yukarıda açılır, kuzey düğmesi durur. Yol çizgisi geride kalan yol noktasına dönmez, oyuncunun yanından başlar (`route.gd`).
- Testler: `godot/tests/hands_test.gd`, `hud_test.gd`, `joy_test.gd` (iki harita dört yönde gerçek kamerayla karşılaştırılır).

## Elle yerleşen kamp eşyası (yalnız Android; `outfit.gd`, `camp.gd`, `tools/godot/art/gear.ts`)

- **Yeni bir eşya eklemek**: modeli `gear.ts` içine, ölçüsünü `apply.mjs` · `SIZE` içine, türünü `things.gd` · `KINDS` içine,
  çanta adını `bag.gd` · `ITEMS` ve fiyatını `freight.gd` · `SHOP` içine, ölçü satırını `outfit.gd` · `KIT` içine yaz. Simge `icons.gd`.
- **Yön kuralı**: eşya oyuncunun baktığı yöne konur, önü (−Z) oyuncuya bakar. Hamak kendi X ekseni boyunca uzanır.
- **Eşya bir "thing"dir** (`things.gd`): kayıt, gölge, uzak görünüm ve çarpışma oradan gelir; `camp.kit` yalnız kurulu eşyanın listesidir.
- **Zemin**: `campsite_view.gd` · `_tread` eşyanın oturduğu yerde bitkiyi kaldırır (`Cover.trodden`, `rx`/`rz`); çim kalır.
- `gear.gd` başka bir şeydir: lastik pompası, tamir ve kurtarma levhaları.
- Test: `godot/tests/outfit_test.gd`.

## Hangar, katalog, sinematik ve prolog (yalnız Android; `hangar.gd`, `catalogue.gd`, `cinema.gd`, `prologue.gd`)

- **Araç alınan yer** Çamlıgöl'deki hangardır (`tools/godot/art/hangar.ts`). Sahiplik `camp.hangar.owned` listesindedir. Kayıtta liste yoksa
  (3.0.5 öncesi) oyuncunun aracı vardır ve prolog bitmiş sayılır.
- **Yeni bir aracı açmak**: katalogdaki sayfası, `Catalogue.take()` ve hangara konacak model. Kalan sayfalar şimdilik yalnız bakılır.
- **Sayfa** (`page.gdshader`) düz bir ızgaradır; bükülme köşe gölgelendiricisindedir. Dönüş eğrisi kullanıcının videosundan kare kare ölçüldü.
  Bellekte yalnız açık sayfa ve iki yanı durur. Katalog açıkken vadi çizilmez.
- **Sinematik** (`cinema.gd`): çekim listesi (süre, göz, hedef, görüş açısı) ve saatli olaylar. Biten ya da geçilen film aynı `then` işlevini
  çağırır; oyunun durumu yalnız orada kesinleşir, bu yüzden film geçilince hiçbir şey eksik kalmaz.
- **Alım ezgileri**: `tools/godot/cheers/` içine konan mp3, ogg ya da wav dosyaları yerleşik beş ezginin yerini alır; şu an oyuncunun kendi altı ezgisi var
  (`node tools/godot/stage.mjs`, sonra `godot --headless --path godot --script res://tools/sound.gd`). Aynı ezgi art arda çalmaz.
- Testler: `godot/tests/prologue_test.gd`, `anew_test.gd`, `hangar_test.gd`.

## Görevler ve barınak (`src/simulation/story.ts`, `shelter.ts`, `guide.ts`; Android'de aynı adlı `.gd` dosyaları)

Bölüm, görev ve adımlar tek veri dosyasındadır: `src/simulation/chapters.json`. Android bire bir aynı kopyayı okur
(`godot/data/chapters.json`; web testi eşitliği denetler). Prolog yalnız Android'dedir ve ayrı durur: `godot/data/prologue.json`. Yeni görev eklemek için kod gerekmez, yeni bir olay adı gerekiyorsa oyunun onu bildirmesi yeter.

- **Adım türleri.** `on`: oyunun bildirdiği olay (`plant`, `boil`, `deliver`), `n` kez. `has`: ölçülen durum (para, arsa, seviye).
  `at`: yön işaretinin arayacağı yer; bulmayı `guide` yapar. Adımlar sırayla ilerler, görev bitince sıradaki açılır.
- **Sıra.** Önce barınma, su, yemek; sonra köy, iş, para ve toprak. Her görev bir sonrakinin
  aracını ya da parasını verir. Yeni bir hareket ilk kez tek başına, acele ettirmeden sorulur.
- **Barınak.** Dört direk elle dikilir, branda köşeden tutulup çekilir. Branda 8×7 noktalı Verlet kumaşıdır; yalnız çekilirken ve
  bağlandıktan sonra durulana kadar hesaplanır. Biten barınağın altında ot ve eğrelti çizilmez, taşlar kalır.
- **Su.** Bidonun seviyesi içtikçe iner. Göl suyu tencerede ateşte kaynamadan bidona girmez.
- **Yakındaki işin önceliği.** Barınağın direk yeri ve yerdeki buluntu, yanındaki taştan önce seçilir (`camp.ts` hedef puanı).

Aynı karede ölçülen ek yük (web Yüksek, Android Orta):

| | Web | Android |
|---|---|---|
| Barınaksız | 359 çizim, 1,54 M üçgen | 405 çizim, 2,257 M üçgen |
| Bitmiş barınak ve yatak | +3 çizim, üçgen farkı yok (kalkan otlar dengeler) | +12 çizim, +1,3 bin üçgen |

## Balta ve odun (`src/simulation/chop.ts`, `chopView.ts`, `chopHud.ts`; Android'de `chop.gd`, `chop_view.gd`, `chop_arc.gd`)

Üç iş tek zamanlama oyunudur: ağacı devir, gövdenin dallarını temizle, kütüğü odun yap. İbre yarım dairede gidip gelir,
vuruş yalnız boyalı alandayken keser.

- **Sayılar.** İbre ±74°, gidiş dönüş 3,1 s; boyalı alan devirmede 32°, dalda 36°, odunda 28°. Üst üste her temiz vuruş ibreyi
  %5 hızlandırır (en çok %20). Orta üçte bir devirmede iki vuruş sayılır. Iska yalnız zaman kaybettirir. Yorgunken alan %20 daralır.
  Rastgelelik kendi LCG üretecinden gelir, iki platform aynı diziyi kullanır.
- **Halka ve çentik.** Kesim yüksekliğinde ağacın kendi yüzeyine içeriye ışın atılır, en içteki yüz gövdedir; medyan yarıçap ve
  19×3 noktalı yüzey bulunur. Çentik bu yüzeye oturan açık renkli bir mercektir. Ağaç modeli değişmez.
- **Devrilen ağaç.** Kök, eğime yatan gövde ve 4–6 dal bırakır (`things.ts felled`). Dallar bitince gövde 2 m'lik kütüklere bölünür;
  kütükten her temiz vuruş 65 cm eksiltir ve 2 odun verir. Eğim kayıtta ve çarpışmada da vardır.
- **Maliyet.** İş sürerken en çok 3 ek çizim (halka, çentik, uçan odunlar), iş yokken sıfır.

## Android performans raporu (`godot/scripts/report.gd`)

- Ayarlar → Oyun → "Performans raporu". Açıkken her 10 saniyede bir satır, ayar başına özet ve en kötü tek kareler tutulur;
  "Raporu indir" hepsini İndirilenler'e tek JSON olarak yazar. Kapalıyken yalnızca açılıştaki sıcaklık okunur.
- Okuma sırası: `ayarlar` (hangi ayarda fps, %1, %0,1, hedefi kaçıran kare, pil sıcaklığı) → `takilmalar` (`gpu_ms`,
  `oyun_ms`, `fizik_ms`, `yeni_golgelendirici`: takılmanın nereden geldiği) → `satirlar` (zamanla ısınma, konuma göre yük).
- `gpu_ms` hedefin altındayken fps düşükse darboğaz işlemcidir. `isi_payi` 1'e yaklaşınca telefon kendini yavaşlatır.
- Satırlar aynı anda `user://report.jsonl` dosyasına yazılır; oyun atarsa bir sonraki rapor `onceki_oturum` ve
  Android'in verdiği `kapanmalar` sebebiyle gelir.

## Oyuncunun kampı (`src/simulation/campsite.ts`, `campsiteView.ts`, `campsiteModels.ts`; Android'de `campsite.gd`, `campsite_view.gd`)

Kamp dört seviyedir: Kamp yeri → İlk kamp (ocak, çadır, odunluk) → Yerleşik kamp (masa, fener direği, tütsü rafı) →
Ana kamp (teras, su fıçısı, tente). Ardından ahşap ev gelir. Görev zinciri ve kurma sırası aynı listeden okunur.

- **Yer seçimi.** Bez çantadayken 6,6 m ileride kampın planı görünür. Yol (2,2 m), su, engel, eğim, satılık arsa, başka kamp (30 m)
  ve evler (24 m) kampı engeller; sebep ekranda yazar. Dere, orman açıklığı ve yayla serbesttir.
- **Üç kurma işi.** Taş elle dizilir; bez basılı tutarak gerilir; ahşap parça baltadaki ibreyle çakılır (boyalı alan 30°).
  Malzeme önce elden, sonra araç 18 m içindeyse bagaj ve tavandan alınır.
- **Yarım parça.** Modelin üçgenleri yüksekliğe göre sıralanır, malzeme ve çivi payı kadarı çizilir: iskelet yerden yükselir.
  Biten parça dünyanın toplu çizimine geçer ve kurulum görünümünde yer kaplamaz.
- **İşlev.** Tütsü 4 oyun saati sürer; tütsülenmiş balık bozulmaz, 45 ₺ eder ama susatır. Fıçı 40 L süzülmüş su tutar.
  Fener direği sabit ışık havuzunu kullanır, ışık sayısı değişmez.
- **Taşıma.** Tabeladan toplanır; malzeme durur, yeni yerde yalnız son çivi çakılır.
- **Ezilmiş zemin (Android).** Ot, 16×16 m'lik iki alan için tek 160×80 piksel R8 resme bakar (12,5 KB, yalnız kamp değişince yazılır).

Aynı karede ölçülen yük (web Yüksek): parçalardan önce 444 çizim, 1.538.631 üçgen; yarısı kurulmuşken 448 ve 1.538.395;
dört seviye bitince 411 ve 1.450.705. Kalkan otlar parçaların üçgeninden fazladır.

## Bitki örtüsü ve çizim sırası (`impostors.ts`, `landscape.ts`, `bigTerrain.ts`, `cover.ts`; Android'de `scenery.gd`)
- Kural: `docs/performance/QUALITY_CONTRACT.json`. Hız kazandıran değişiklik aynı karede piksel piksel karşılaştırılır.
- three 0.180 opak sıralaması: `renderOrder` → malzeme numarası → derinlik. Malzeme numarası yüklenme sırasına bağlıdır, o yüzden
  aynı derinlikteki iki yüzeyde kimin göründüğü de öyledir. Sıra değiştirirken listeyi tersten dizip `LessDepth` kullanmak eşitlikleri korur.
- Sıra: yakın modeller (0) → uzak modeller (0,4) → arazi (900/901) → uzak ağaç kartları (950) → uzak dağlar ve bulutlar (998/999) → gök (1000).
- Tampon yüklemede `markRange`: çizilmemiş eski aralık yeni aralıkla birleştirilir, yoksa kaybolur.
- Godot: `MultiMesh.custom_aabb` verilmezse her `buffer` atamasında bütün kopyalar dolaşılır. Paketli diziler başvuruyla taşınır,
  saklanan liste boyutlandırılmadan önce `duplicate()` ister.
- Ölçüm araçları: `tools/perf/capture.mjs` + `compare.py` (piksel farkı), `shading.mjs` (parça sayısı), `repack.mjs` (liste yenileme ve liste özeti),
  `tools/foliage/overdraw.mjs`. Android'de aynı kareyi iki kez çekmek için `--shot={"clock":100,…}` rüzgârı durdurur.

## 3B canlı harita (`overview.ts`, `bigMap.ts`, `mapTrees.ts`; Android'de `overview.gd`, `big_map.gd`)
- Harita ayrı bir resim değil, oyunun kendi sahnesidir: aynı arazi, yol, kasaba, su; kamera yukarıdan 22° mercekle bakar.
  Uzaktayken 54°, yaklaşınca 38° eğim. Işık sayısı değişmez, yalnız değerleri değişir; kapanınca oyunun karesi kendini yeniden kurar.
- Yalnız oyuncunun çevresi için çizilenler (çim, uzak kartlar, gök, tozlar) ada göre gizlenir (`OWN`).
- Ağaçlar yukarıdan kart gibi görünemez: tür başına ~40 yüzlü hafif ağaç, yaklaşınca oyunun tam modeli. Arazi uzakta 36 karede çizilir.
- Gölge haritası her karede değil, bakış payını aşınca yenilenir (`shadowMap.needsUpdate`).
- Gündüz saat oyunun saati, gece 17.24'te durur: karanlıkta arazi okunmaz.
- Dokunma süresi olayın kendi saatiyle ölçülür (`e.timeStamp`), yavaş kare dokunuşu yutmasın.
- Ölçülen yük (Yüksek, 1280×720): bütün harita 176 çizim, 1,31 M üçgen; yakınlık 1,1'de 375 ve 1,85 M; 7'de 712 ve 3,51 M; telefon, 844×390 ×2, 287 ve 4,74 M.
- Android: eşik ve ölçüler `CSS = 1.85` ile web'in piksellerine bağlıdır. Arazi 36 karede 5 m, yakında en ince parçalar (`land.spread`).
  Ağaç gölgesi uzakta 4–15 yüzlü gövdeden, yakında modelin kendisinden düşer; Godot gölgeyi her karede yeniden çizdiği için bu,
  kasaba ölçeğinde 10,0 M üçgeni 5,2 M'ye indirdi. Kare listeleri arka planda dizilir (bu makinede 8–21 ms), oyunun listelerine dokunulmaz.
- Android'de ölçülen yük (Ultra, 1600×720, gölge dahil): bütün harita 755 çizim, 4,04 M üçgen; kasaba 242 ve 5,19 M; yakın 221 ve 1,81 M.
  Aynı yerde oyunun kendi karesi 993 çizim ve 3,38 M'dir. Dokunulmayan harita saniyede en çok 30 kare çizer.

## Android kare ritmi (Swappy): ayara dokunma

`display/window/frame_pacing/android/swappy_mode` varsayılanda (2) kalmalı. Godot 4.7 belgesi kip 2'yi "otomatik FPS", kip 0'ı "sabit" diye
anlatır; 4.7.2 kaynağı tersini yapar (`rendering_device_driver_vulkan.cpp`, `swap_chain_resize`): kip 2 `SwappyVk_setAutoSwapInterval(false)`,
kip 0 ve 1 `true` çağırır. `swappyVk.h`'ye göre `true`, hedef kare hızını kendiliğinden düşürebilen kiptir; bizde hiçbir ayar hızı kendiliğinden
düşürmez. Hedef, `Engine.max_fps` ile verilir ve ekran tazelemesinden hızlı olamaz (`swap_chain_set_max_fps`). Bu, kaynaktan okundu; telefonda
ölçülmedi. Godot sürümü değişince yeniden bak.

## Birleşik kayma ve direksiyon (`src/simulation/dynamics.mjs`, `drive.ts`; Android'de `dynamics.gd`, `truck.gd`)
- Bir lastiğin tek bir tutuş bütçesi var (sürtünme çemberi, Pacejka "Tire and Vehicle Dynamics", birleşik kayma). Boyuna kayma `k` ile yana
  kayma `ta`, kendi tepe değerlerine bölünür; ikisinin boyu `u` eğriye girer, kuvvet kaymanın tersine bölüşülür (`shear`). Gaz, arka lastiğin
  yan tutuşunu bu yüzden azaltır: 2H'de arka kayar, 4H'de dört teker birden açılır.
- Sert zeminde tepe açısının tanjantı `side` (asfalt .17, kaya .19, çakıl ve çayır .26, buz .11, ıslak .20), sürüklenen lastikte kalan pay `scrub`.
- Boyuna kuvvet, tekerin dönüşüyle birlikte çözülür: bir önceki kuvvetten başlayan regula falsi, en çok 12 bakış. İkiye bölme burada
  yuvarlama hatasını büyütüyordu; iki sürümün farkı 3e-4'ten 3e-12'ye indi. Android'de adım başına süre 611 → 380 µs.
- Direksiyon açısı sabit bir hız tablosundan gelmez. `steerAim`, ön lastiğin en iyi tuttuğu açıyı ön dingilin gerçek gidişine ekler: tam
  direksiyonda ön tekerler sürtünmez, arka kayınca ters direksiyona yer kalır. 3–6 m/sn arasında tam kilide geçer.
- Ölçü (düz model, çayır tutuşu, tam direksiyon): ilk savrulma 57/86/108 km/sa'te 0,17/0,25/0,33 → 0,15/0,15/0,17 sn. Çayırda dönüşü artık
  zemin (yaklaşık 0,5 g), asfaltta devrilme sınırı (yaklaşık 0,8 g) belirler.

## Hava durumu ve yağmur (`src/simulation/weather.ts`, `src/client/rainView.ts`; Android'de `weather.gd`, `rain.gd`)
- Hava, saatin bir işlevidir (`weatherAt(gün, dakika)`): kayıt tutulmaz, iki sürümde aynı gün aynı sağanak yağar, `nextRain` hava tahminini
  aynı işlevden okur. İlk sabah açıktır, ilk sağanak birinci gün 14.30'da başlar. 300 günde zamanın %15'i yağmurlu, %21'i kapalıdır.
- Sıra gerçekteki gibidir: önce bulut toplanır, sonra yağar, yer yağmurdan sonra saatlerce kurur. Tutuş yer ıslaklığına bakar
  (`groundOf`), gökyüzüne değil. Islak toprak, çamur ve ot kayganlaşır; ıslak kaya ve asfalt eğrisini `dynamics` içinden alır.
- Damlalar tek çizimdir: gözün çevresindeki kutuda sabit konumlar, zamanla aşağı kayıp kutuda döner (Tatarchuk, "Artist-Directable
  Real-Time Rain Rendering", 2006'daki iz çizgisi fikri). Yere düşenlerin tacı ve olukların suyu da birer çizim.
- Su birikintisi ayrı bir yüzey değildir: zemin gölgelendiricisi çukur payını, asfaltta tekerlek izini kullanır; kıyısı kırık, çevresi koyu,
  üstünde damla halkaları olur ve gökyüzünün iki rengini yansıtır.
- Oluklar evin çatısında gerçekte olduğu yerdedir ve su iniş borusunun ağzından akar (`houses.ts` `gutters`).
- Işık sayısı değişmez; şimşek yalnız sestir. Kuru havada yağmurun çizimleri kapalıdır.

## Ambarlar, çatı fırıldakları ve batı deresi (`src/simulation/barn.ts`, `barnView.ts`, `ventView.ts`; Android'de `barn.gd`, `barn_view.gd`, `vent_view.gd`)
- Kapı raylıdır, dışa açılmaz: önündeki araca, kar yığınına ya da şeve takılmaz. İki kanat arka arkaya itilir, 2,1 saniyede yol alır.
  Kapı aralığında araç ya da oyuncu varken kapanmaz.
- Ambarın tek kutuluk çarpışması, duvarlar ve bir kapı kutusuyla değişir. Zemin haritası, ot ve saçılan eşya hâlâ eski kutuya bakar
  (`Block.plot`), bu yüzden dünyanın geri kalanında hiçbir şey yer değiştirmez.
- Duran kanat vadinin öteki eşyaları gibi listeden çizilir; yalnız yürürken ayrı bir çizimi olur. İç mekân (7.753 üçgen) yalnız kapı açıkken
  ya da göz içerideyken listededir. Model ölçüleri ile çarpışma sayıları `tests/barn.test.mjs` içinde karşılaştırılır.
- Yağmur damlası, ortası ambarın çatısı altına düşüyorsa çizilmez (`dryAt`). Karar damlanın ortasına göre verilir: köşe köşe bakılınca yarısı
  gizlenen çizgi ekran boyunca uzuyordu.
- Fırıldaklar rüzgârla dönen havalandırma başlıklarıdır; sırtın en yüksek yerinde durur, çünkü sıcak hava orada toplanır. Yakındakilerin
  hepsi tek çizimdir, dönüş köşe gölgelendiricisindedir. Hız rüzgârı birkaç saniye geriden izler.
- Çamlıgöl'ün batı deresi dünya kurulduktan sonra eklenir (`late`): ormanın rastgele dizisi bozulmasın diye. Yalnız dere yatağında kalan 19
  nesne kalktı, 139 dere taşı geldi.

## Elli araç (yalnız Android; `cars.gd`, `truck_view.gd`; üretici `tools/godot/art/cars/`)
- **Kaynak**: kullanıcının verdiği katalog, marka rehberi ve teknik rapor. Rapor gerçek araçların ölçülerini verir; markalar, adlar, amblemler
  oyunundur. Görsellerdeki gerçek logoların yerine 12 yeni amblem çizildi (`marks.mjs`).
- **Model**: `wNN.mjs` bir aracın ölçülerini ve kendine özgü parçalarını yazar. `shape.mjs` bunlardan yüzeyi kurar; `shell` gövde, `inside` iç,
  `under` şasi ve aktarma, `wheel` tekerlek üretir. Wildter ile aynı 47 hareketli parça ve aynı iki malzeme kullanılır: araç değişince yeni
  gölgelendirici derlenmez. `lint.mjs` iç içe geçen parçayı, `leak.mjs` gövdeden sızan gün ışığını arar.
- **Sıra**: `make.mjs` → `godot/tools/truck.gd` → `godot/world/cars/NN.res`. `truck.gd` araç listesi olmadan çalışırsa Wildter'ın kendi dosyasını yazar.
- **Boya**: soğuk renklerin doygunluğu %32, sıcakların %13 kısılır (`calm`). Oyunun akşam ışığında ölçülüp verilen görsellerle karşılaştırıldı.
- **Fizik**: tek kaynak yine `dynamics.mjs`. `drive.mjs` rapordaki güç, tork, devir, ağırlık, dişli, dönüş çapı ve kilitleri; modelden ölçülen iz,
  dingil ve yüksekliği aynı denklemin sayılarına çevirir (`godot/data/cars.json`). Wildter listede yoktur; son basamağına kadar eskisi gibi sürülür.
  Bağımsız süspansiyonda tekerlekler ayrı, rijit aksta birlikte yürür. ABS, çekiş denetimi ve sınırlı kaymalı diferansiyel yalnız raporda varsa çalışır.
- **Ses**: her aracın motoru ayrı ayrı engine-sim (MIT, `docs/SOURCES.md`) ile çalıştırılır (`voices.mjs`): silindir dizilişi, torktan bulunan hacim, devir
  sınırı ve egzoz boyu aracın kendi sayılarından gelir. Makinenin tıkırtısı ve hışırtısı earshot'ın CC0 motor kayıtlarındandır (`sounds/engine.py`).
- **Eller**: göz, depo kapağı, kaput, bagaj, çekme noktası, kriko yeri ve stepne modelden okunur (`spots.mjs`), elle yazılmaz.
- **Karavanlar** (25, 41, 50): açılır tavan ya da tavan çadırı kurulunca içinde uyunur, sürülünce kapanır.
- **Sınama**: `godot/tests/fleet_test.gd` (sürüş), `car_test.gd` (her araç oyunun içinde).
