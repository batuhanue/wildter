# Nesneler: tek elden çıkan eşya (3.0.23)

Evler, yapılar, araçlar ve karakterler dışında vadideki bütün 3B nesneler baştan üretildi. Amaç: hiçbir şey
"kutu" gibi durmasın, bir köşe ayrıntılı öbürü boş kalmasın, her şey aynı elden çıkmış görünsün.

Kaynak: `tools/godot/art/atelier.ts` (parça kiti), `parts.ts` (ortak parçalar), `made_*.ts` (modeller),
`hand.ts` (oyunun bildiği adlarla liste), `cars/camper.mjs` (karavan içi mobilyası).

## Kapsam

| Küme | Dosya | Ne var |
|---|---|---|
| Kamp | `made_camp.ts` | çadır ve içi, tente, uyku tulumu, kilim, sandık, katlanır masa, kamp masası, sandalye, ocak, ateş yeri, sacayağı ve tencere, fener ve fener direği, hamak, buzluk, su bidonu ve fıçısı, bidon, odun istifi ve kasası, kütük, kesme kütüğü, balta, tokmak, sırt çantası, tabela, tütsü askısı, kamp güvertesi |
| Mutfak | `made_kitchen.ts` | cezve, moka, demlik, filtre sürahisi, tava, ızgara teli ve sacı, konserve, kupa, çay bardağı, kahvaltı tabağı, kâse |
| Köy | `made_village.ts` | arı evi ve kovanlar, bank, ağaç bankı, süt güğümleri ve sehpası, çöp kabı, meyve kasaları, ot askısı, posta kutusu, değirmen taşı, ağ askısı, varil, piknik masası, kalas, çuval, kızak, taş bloklar, yalak, su deposu |
| Çiftlik ve avlu | `made_farm.ts` | çamaşır ipi, bayrak direği, çeşme, bahçe yatağı, gaz tankı, saman balyası, sırası ve yığını, ot arabası, kayak askısı, ilan panosu, palet, şemsiye, çiçeklik, tezgâh, lastik yığını, kuyu, yün, koni |
| Yol kenarı | `made_road.ts` | elektrik direği, çit ve tel çit, bariyer, beton bariyer, devrik kütükler, kütük dipleri, taş duvar, taş kule, moloz, direk, yol tabelası, göl korkuluğu |
| Yerden toplanan | `made_tools.ts` | odun, hurda, çalı çırpı |
| İş | `made_work.ts` | yük kasası (tahta ve camlı), gergi kayışı, erzak sandığı, arsa kazığı, yol kapalı bariyeri, korkuluk, kapı direği, üç renk sinyal feneri, heyelan kayası, kar yığını |
| Karavan içi | `cars/camper.mjs` | tezgâhlı dolap (evye, ocak, çaydanlık, kupa), oturma sediri, yatak ve altındaki çekmeceli kaide |

Dokunulmayanlar: evler ve yapılar, araçların kendisi, karakterler (insan ve hayvan), ağaç, çalı ve çiçekler,
doğadaki kayalar, mekanik el aletleri (motorlu testere, fiş aleti). Bunlar zaten ayrı bir elden çıkıyor
ve kendi içinde tutarlı.

## Kurallar

1. **Keskin kenar yok.** Her tahta, blok ve sac kenarı kırılmıştır (`r`), normalleri kenarda yuvarlanır.
   Yuvarlak yüzeyler yumuşak ışık alır; kırık çizgi yalnız 38–50° üstü açılarda kalır.
2. **Üç ayrıntı katı.** Büyük biçim (uzaktan okunan siluet), orta parçalar (ayak, kapak, kuşak, kulp),
   ince iz (çivi başı, dikiş, perçin, ip düğümü). Üçü de her nesnede vardır; biri eksikse nesne ya kutu
   ya da kalabalık görünür. İnce iz yalnız yakın modelde çizilir (`fine()`).
3. **Renk parça başına değişir, üçgen başına değil.** İki tahta aynı tonda olmaz (`tone()`), ama bir
   tahtanın içi tek tondur. Gölge köşelere pişirilir (`dusk()`, taban .5).
4. **Tek boya kutusu.** Ahşap `W`, metal `M`, emaye `E`, kumaş `C`, taş `S`, doğa `N`. Kutuda olmayan
   renk kullanılmaz. Ana dörtlü: emaye yeşili `3f5a4a`, krem `e3d5b4`, kök boya kırmızısı `a8432f`,
   çivit `3b4f6b`; yün beyazı `e9e3d3`. Karavan içleri aynı renkleri kullanır.
5. **Hafif tombul.** Ayak, kulp, ip, direk gerçeğinden biraz kalındır; ince çubuk telefonda titrer.
   Ölçüler gerçek kalır: sandalye oturağı 43 cm, masa 72 cm, fıçı 90 cm.
6. **Yüzey kodu açık yazılır.** Ahşap, taş ve demir yakında kabartı alır (`WOOD`, `STONE`, `IRON`);
   kumaş ve emaye düz kalır (`NONE`). Yerin rengiyle boyanmaması gereken parça `own()` ile işaretlenir.
7. **Nesne gerçekte nasıl duruyorsa öyle durur.** Kapak menteşeli, ip düğümlü, çadır kazıklı, tencere
   zincire asılı. Havada duran, içine giren, yere gömülen parça yok.
8. **Yakın ve uzak ikizi.** Her model iki kez üretilir; uzak olan ince izleri atar, biçimi korur.
   Uzak model sayısı ve çizim çağrısı eskisiyle aynıdır.

## Parça kiti

`plank` (kenarı kırık tahta), `box`, `slab`, `board`/`beam` (iki nokta arası), `lathe` (torna: fıçı,
güğüm, kupa, fener camı), `tube`/`rod` (eğik boru, ip, sap), `skin`/`loft`/`sheet` (gergi kumaş, branda,
yastık), `pod` (tombul yumuşak biçim), `rock` (yontulmuş taş), `band` (kuşak, kayış), `torus`, `drum`,
`stud` (çivi, perçin). Hepsi aynı kenar kırma, aynı normal yuvarlama ve aynı gölge pişirme kuralından geçer;
tek elden çıkma duygusu buradan gelir.

`made(tohum, f, ölçü)` çizilen nesneyi birim kutuya oturtur (x ±.5, y 0..1, z ±.5); oyun onu gerçek
ölçüsüne gerer. Ölçü verilmezse `boxes.json` içindeki eski kutuya oturur, böylece haritadaki yerleşim,
çarpışma ve etkileşim noktaları değişmez.

## Oyunla bağlar (değişmedi)

- Oturma yükseklikleri: bank .47, kamp sandalyesi .43, kütük .55, piknik masası .46, kamp masası .44, kilim .05.
- Katlanır masa üstü .72, sandık üstü .41; ocak gözü `(0, .115, −.01)`.
- Hamak: uzanma .78, oturma 1.12, baş .45. Buzluk yazısı kapağın üstünde.
- Fener direğinin camı (+.32, 1.806); çadır fenerinin camı (0, 1.664, 1.22). Işık sayısı değişmedi.
- Çadır kapısı +z, tabela yüzü +z, balta sapı +x. Elektrik direğinin izolatörleri eski yerinde; teller kopmadı.
- Devrik kütükler ve yerden toplananlar eskisi gibi oyun içinde gerilir.

## Kutu nesnelerin yerine

`trade_view.gd` içinde kodla üretilen kutular gerçek modele çevrildi: arsa kazıkları, tavan bagajındaki
yük kasaları ve kayışı, depo ve pazardaki mallar, heyelan kayaları ve kar yığını, yol kapalı bariyeri,
hemzemin geçit direkleri, korkulukları ve sinyal fenerleri. Hepsi `scenery.add()` ile tek ağa eklenir;
çizim çağrısı sayısı eskisiyle aynıdır (`scenery.WORK` listesi).

Mahalle sakinlerinin gölgelendiricisi (`neighbors.gdshader`) gökten ve güneşten ışık almıyordu; gölgede
simsiyah kalıyorlardı. Hayvanlarla aynı ışık hesabına bağlandı. Figürlerin biçimi değişmedi.

## İkinci geçiş: önce/sonra karelerinde çıkanlar

İlk gönderimden sonra aynı on altı sıra nesne eski ve yeni sürümde yan yana çekildi; beş kusur çıktı ve düzeltildi:

- **Beton bariyer:** yol servisinin kırmızı uyarı bantları düşmüş, yerine istenmemiş iki sarı plaka gelmişti.
  Bantlar eski dizilişle geri geldi (iki yüzde dörder bant, yalnız yakın hâlde). 256 → 264 üçgen.
- **Meydan bayrağı:** kırmızı-krem-kırmızı şeritler gerçek bir ülke bayrağına benziyordu. Eskisi gibi düz kırmızı,
  eski ölçüsünde (1,5 × 0,95 m, yatay).
- **Bayrak direğinin yeri:** eski modelde direk kutunun solunda, bayrak sağındaydı; yenisinde direk ortadaydı ve
  dünyada 0,6 m kaymıştı (çarpışma duvarı boş yerde kalıyordu). Direk ve taş ayağı eski yerine alındı.
- **Balık ağı:** ipler 9 mm idi, yoldan bakınca boş çerçeve gibi duruyordu. Yakın hâlde 22 mm, uzak hâlde 40 mm.
- **Kuru taş duvar (313 yerde):** koyu bir çekirdeğe yapışmış iri kayalar gibi duruyordu. Üç sıra alıştırılmış taş,
  şaşırtmalı derzler, üstte yosunlu kapak taşları. 884 → 1.068 üçgen (uzak 252 → 300); ölçüsü ve kutusu aynı.

Kural: yeniden üretilen nesne eskisinin **ne olduğunu** ve **nerede durduğunu** değiştirmez. Uyarı rengi, bayrak,
yazı gibi anlam taşıyan parçalar eski kaynağa bakılarak korunur; gerçek ülke, marka ya da kurum simgesi kullanılmaz.
Ölçüsü yazılı her nesnenin yeni kutusu eski kutuyla `node tools/godot/art/boxcheck.mjs` ile karşılaştırılır
(74 nesne; kalan altı fark bilinçli: baltasız kütük alçak, ateş ve kütük yığını biraz küçük, korkuluk ince).
Her nesne sürümden önce eski ve yeni hâliyle yan yana çekilip gözle karşılaştırılır.

## Ölçüm (3.0.23)

Ultra, 1300×600 (bilgisayarda), aynı yer ve aynı bakış, 3.0.22 → 3.0.23. Sayılar gölge geçişlerini de içerir.
Telefonda henüz ölçülmedi.

| Sahne | Çizim çağrısı | Üçgen |
|---|---|---|
| Köy içi (−81, 430) | 797 → 798 | 2.699.254 → 2.719.204 (+%0,7) |
| Meydan (20, −26) | 990 → 989 | 2.472.912 → 2.465.200 (−%0,3) |
| Orman içi (338, 811) | 480 → 481 | 2.423.168 → 2.422.948 (≈0) |
| Eşyası tam kamp (4 sıra eşya) | 941 → 941 | 2.261.994 → 2.273.294 (+%0,5) |

- Çizim çağrısı artmadı (yeni sürüm üç ayrı ölçümde köyde 796–798, ormanda 478–481 verdi; bu oynama sürü, kuş ve
  parçacık gibi hareketli şeylerden gelir): her nesne eskisi gibi tek malzeme, tek ağ; aynı türler tek toplu çizimde.
- 129 nesnenin yakın hâli toplam 115.296 üçgen (yenilenenlerin eskisi 89.525), uzak hâli 41.824. En çok
  dizilen türler ucuzladı ya da yerinde kaldı: korkuluk 704 → 284, yol tabelası 298 → 184, tel çit 241 → 164,
  yarılmış odun 1.995 → 972, bahçe yatağı 1.656 → 620. Kütük, devrik kütük ve çit türlerinin yakın hâli
  10–200 üçgen arttı (uzak hâlleri ayrı tutuldu).
- Kutudan modele çevrilenler tek ağ olarak kalır: heyelan (14 parça + 2 bariyer) ≈ 3.200 üçgen, tavan yükü
  (6 kasa + 2 kayış) ≈ 3.500 üçgen, birer çizim çağrısı. Yalnız iş sürerken ve yakındayken çizilir.
- Yeni ışık, yeni doku, yeni malzeme yok. Işık sayısı değişmedi.

## Yeni nesne eklemek

1. `made_*.ts` içine `export const ad=made(tohum, ()=>[...parçalar], [en, boy, derinlik])`.
2. Önizleme: `node tools/godot/art/preview.mjs out.png made_camp.ts:ad --zoom=1.3`.
3. Pişirme: `QUICK=1 node tools/godot/art/apply.mjs .cache/godot-bake`, sonra `godot/tools/cook.gd`.
4. Oyunda yan yana bak: en az bir eski komşusuyla aynı karede dursun. Ayrı duruyorsa kurallardan biri eksik.
