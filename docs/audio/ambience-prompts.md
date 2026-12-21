# Çevre sesi prompt paketleri

Bu promptlar ElevenLabs Sound Effects (veya benzeri) için yazıldı. Hepsi döngüye (loop) uygun ses üretmek için tasarlandı. Promptlar İngilizce, çünkü üreticiler İngilizce promptla daha tutarlı sonuç veriyor.

## Oyuna eklenenler

Sesler `assets/ambience-src/` klasörüne konur. `node tools/ambience/build.mjs` komutu bu dosyaları `public/audio/world/` altında dikişsiz döngülere çevirir.

| Paket | Eklendi | Eksik |
|---|---|---|
| 1 Teker | asfalt (yavaş, orta, hızlı), çakıl (yavaş, orta), toprak, çimen, çamur (yavaş), kaya (orta), kar (yavaş) | çakıl hızlı, toprak/çimen/çamur orta, kaya yavaş, parke, su, su birikintisi |
| 2 Patinaj | çamur | asfalt, çakıl, toprak, çimen, kar |
| 4 Gündüz | çayır | diğerleri |
| 5 Gece | akşam çayırı (gece de bu çalıyor) | diğerleri |

Eksik hızlar, en yakın kaydın hıza göre perdelenmesiyle karşılanıyor. Sığ suda şimdilik çamur sesi çalıyor, tüm patinajlarda da çamur patinajı.

## Genel ayarlar (her ses için)

| Ayar | Değer |
|---|---|
| Loop / Seamless | **Açık** |
| Süre | Tabloda yazan süre (çoğu 12–20 sn) |
| Prompt influence | 0.6–0.7 |
| Format | WAV 48 kHz (yoksa MP3 192k+) |

Her sesten **2–3 varyasyon** üret ve en temizini seç; seçemediklerini de at, ben karşılaştırırım.

Prompt sonundaki ortak kurallar:
- `no music, no voices` : müzik ve insan sesi olmasın
- `constant` / `steady` : ses dalgalanıp aniden bitmesin, loop dikişi belli olmasın

Bazı sesler oyunda hıza göre birbirine geçecek; motor seslerinde yaptığımız gibi. Bunlar tabloda `yavaş / orta / hızlı` olarak işaretli. Hepsini aynı ayarla üret ki tonları birbirini tutsun.

Dosya adlarını tablodaki gibi koyarsan doğrudan oyuna bağlarım.

---

## Paket 1: Teker yuvarlanma (zemine göre)

Mono olsun; ses araca bağlanacak. Motor sesi istemiyoruz, sadece lastik ve zemin.

| Dosya | Süre | Prompt |
|---|---|---|
| `tire_asphalt_slow.wav` | 12 sn | `Close-up tire rolling slowly on smooth asphalt, soft hum, no engine, steady, no music, no voices` |
| `tire_asphalt_mid.wav` | 12 sn | `Off-road tire rolling on asphalt at medium speed, rubber road hum, no engine, steady, no music, no voices` |
| `tire_asphalt_fast.wav` | 12 sn | `Knobby tire roaring on asphalt at highway speed, loud road noise, no engine, steady, no music, no voices` |
| `tire_gravel_slow.wav` | 12 sn | `Tire rolling slowly on loose gravel, stones crunching and popping, no engine, steady, no music, no voices` |
| `tire_gravel_mid.wav` | 12 sn | `Tire rolling on gravel road at medium speed, dense crunch, small stones flicking, no engine, steady, no music, no voices` |
| `tire_gravel_fast.wav` | 12 sn | `Tire driving fast on gravel, continuous rumble and stone spray, no engine, steady, no music, no voices` |
| `tire_dirt_slow.wav` | 12 sn | `Tire rolling slowly on dry dirt track, soft crackle, no engine, steady, no music, no voices` |
| `tire_dirt_mid.wav` | 12 sn | `Tire rolling on packed dirt road, low rumble with light grit, no engine, steady, no music, no voices` |
| `tire_dirt_fast.wav` | 12 sn | `Tire driving fast on dirt road, deep rumble, dust and pebbles, no engine, steady, no music, no voices` |
| `tire_grass_slow.wav` | 12 sn | `Tire rolling slowly over grass, soft swishing and brushing, no engine, steady, no music, no voices` |
| `tire_grass_mid.wav` | 12 sn | `Tire rolling through meadow grass, steady swish and soft thump, no engine, no music, no voices` |
| `tire_grass_fast.wav` | 12 sn | `Tire driving fast through tall grass, strong swishing, no engine, steady, no music, no voices` |
| `tire_mud_slow.wav` | 12 sn | `Tire rolling slowly through thick mud, squelching and sucking, no engine, steady, no music, no voices` |
| `tire_mud_mid.wav` | 12 sn | `Tire driving through wet mud, splattering and squelch, no engine, steady, no music, no voices` |
| `tire_rock_slow.wav` | 12 sn | `Tire crawling slowly over rocks, creaking rubber and stone knocks, no engine, steady, no music, no voices` |
| `tire_rock_mid.wav` | 12 sn | `Tire rolling on rocky trail, grinding stones and hard bumps, no engine, steady, no music, no voices` |
| `tire_cobble_mid.wav` | 12 sn | `Tire rolling on cobblestone street, rhythmic rumble, no engine, steady, no music, no voices` |
| `tire_snow_slow.wav` | 12 sn | `Tire rolling slowly on packed snow, crisp creaking crunch, no engine, steady, no music, no voices` |
| `tire_snow_mid.wav` | 12 sn | `Tire driving on snowy road, steady crunch and hiss, no engine, no music, no voices` |
| `tire_water_wade.wav` | 12 sn | `Truck tire wading through shallow river, water rushing and splashing, no engine, steady, no music, no voices` |
| `tire_puddle_mid.wav` | 12 sn | `Tire driving through wet puddles, continuous water spray, no engine, steady, no music, no voices` |

## Paket 2: Patinaj ve kayma

Mono olsun. Teker boşta dönerken veya kayarken çalacak.

| Dosya | Süre | Prompt |
|---|---|---|
| `spin_asphalt.wav` | 10 sn | `Tire skidding on asphalt, steady rubber squeal, no engine, no music, no voices` |
| `spin_gravel.wav` | 10 sn | `Wheel spinning on gravel, stones spraying constantly, no engine, no music, no voices` |
| `spin_dirt.wav` | 10 sn | `Wheel spinning on loose dirt, dirt spraying, gritty hiss, no engine, no music, no voices` |
| `spin_grass.wav` | 10 sn | `Wheel spinning on wet grass, tearing turf, slippery squeal, no engine, no music, no voices` |
| `spin_mud.wav` | 10 sn | `Tire spinning in deep mud, mud flinging, wet slapping, no engine, no music, no voices` |
| `spin_snow.wav` | 10 sn | `Tire spinning on snow, icy hiss and crunch, no engine, no music, no voices` |

## Paket 3: Araç gövdesi ve rüzgâr

| Dosya | Süre | Kanal | Prompt |
|---|---|---|---|
| `body_rattle_rough.wav` | 12 sn | Mono | `Old truck cabin rattling on rough road, loose panels and tools clinking, no engine, steady, no music, no voices` |
| `body_creak_offroad.wav` | 12 sn | Mono | `Truck suspension and chassis creaking off-road, slow metal groans, no engine, no music, no voices` |
| `roof_load_creak.wav` | 12 sn | Mono | `Roof rack straps and wood logs creaking softly, no engine, steady, no music, no voices` |
| `wind_cabin_slow.wav` | 15 sn | Stereo | `Inside car cabin, light wind noise at low speed, steady, no engine, no music, no voices` |
| `wind_cabin_mid.wav` | 15 sn | Stereo | `Inside car cabin, wind rushing at medium speed, steady, no engine, no music, no voices` |
| `wind_cabin_fast.wav` | 15 sn | Stereo | `Inside truck cabin, loud wind buffeting at high speed, steady, no engine, no music, no voices` |
| `wind_window_open.wav` | 15 sn | Stereo | `Wind roaring through open truck window while driving, steady, no engine, no music, no voices` |

## Paket 4: Gündüz doğa ambiyansları

Stereo olsun, 20 saniye. Konuma göre birbirine geçecekler.

| Dosya | Prompt |
|---|---|
| `amb_meadow_day.wav` | `Open meadow on a sunny day, distant songbirds, light breeze, insects, steady, no music, no voices` |
| `amb_forest_day.wav` | `Dense pine forest daytime, birdsong, woodpecker far away, wind in trees, steady, no music, no voices` |
| `amb_birch_forest.wav` | `Birch forest with rustling leaves, chirping small birds, steady, no music, no voices` |
| `amb_lake_shore.wav` | `Calm lake shore, gentle water lapping, ducks far away, light wind, steady, no music, no voices` |
| `amb_river.wav` | `Mountain river flowing over rocks, constant rushing water, steady, no music, no voices` |
| `amb_stream_small.wav` | `Small forest stream trickling and babbling, steady, no music, no voices` |
| `amb_swamp_day.wav` | `Swamp daytime, frogs croaking, buzzing insects, still water, steady, no music, no voices` |
| `amb_mountain_wind.wav` | `High mountain pass, cold whistling wind, empty and open, steady, no music, no voices` |
| `amb_snow_alpine.wav` | `Snowy alpine area, soft wind, quiet and muffled, steady, no music, no voices` |
| `amb_village_day.wav` | `Small rural village far away, dog barking distantly, rooster, light wind, steady, no music, no voices` |
| `amb_farm_day.wav` | `Countryside farm, distant cows and sheep, birds, breeze, steady, no music, no voices` |
| `amb_quarry.wav` | `Empty stone quarry, hollow wind echo, occasional pebbles falling, steady, no music, no voices` |

## Paket 5: Akşam ve gece

Stereo, 20 saniye.

| Dosya | Prompt |
|---|---|
| `amb_dusk_meadow.wav` | `Meadow at dusk, crickets starting, few last birds, calm, steady, no music, no voices` |
| `amb_night_forest.wav` | `Forest at night, crickets, distant owl hooting, soft wind, steady, no music, no voices` |
| `amb_night_meadow.wav` | `Open field at night, dense crickets, very calm, steady, no music, no voices` |
| `amb_night_lake.wav` | `Lake at night, frogs croaking, gentle water, crickets, steady, no music, no voices` |
| `amb_night_swamp.wav` | `Swamp at night, loud frog chorus, insects, steady, no music, no voices` |
| `amb_night_wind.wav` | `Cold night wind in trees, eerie and empty, steady, no music, no voices` |

## Paket 6: Hava durumu

Stereo, 20 saniye.

| Dosya | Prompt |
|---|---|
| `rain_light.wav` | `Light rain falling on grass and leaves, steady, no thunder, no music, no voices` |
| `rain_heavy.wav` | `Heavy rain pouring in forest, steady, no thunder, no music, no voices` |
| `rain_on_roof_car.wav` | `Rain drumming on metal car roof from inside, steady, no thunder, no music, no voices` |
| `rain_on_tent.wav` | `Rain pattering on tent fabric from inside, steady, no thunder, no music, no voices` |
| `wind_storm.wav` | `Strong storm wind gusting through trees, steady, no music, no voices` |

## Paket 7: Kamp ve iş sesleri

| Dosya | Süre | Kanal | Prompt |
|---|---|---|---|
| `campfire_small.wav` | 15 sn | Mono | `Small campfire crackling and popping softly, steady, no music, no voices` |
| `campfire_big.wav` | 15 sn | Mono | `Large bonfire roaring and crackling, steady, no music, no voices` |
| `winch_motor_pull.wav` | 10 sn | Mono | `Electric truck winch motor pulling under load, steady whine and gear grind, no music, no voices` |
| `winch_motor_free.wav` | 10 sn | Mono | `Electric winch motor running without load, steady whirr, no music, no voices` |
| `winch_cable_strain.wav` | 10 sn | Mono | `Steel winch cable under heavy tension, creaking and straining, steady, no music, no voices` |
| `sawmill_distant.wav` | 20 sn | Stereo | `Distant sawmill working, saw blade cutting wood, steady, no music, no voices` |
| `generator_idle.wav` | 12 sn | Mono | `Small gas generator running, steady hum, no music, no voices` |

---

## Öncelik sırası

Hepsini birden üretmen gerekmiyor. Oyuna en çok fark katacakları sırayla:

1. **Paket 1 + 2:** Teker ve patinaj. Araç sesini en çok bunlar gerçekçi yapar.
2. **Paket 4:** Gündüz ambiyansı. Dünya canlanır.
3. **Paket 3:** Kabin rüzgârı ve gövde tıkırtısı.
4. **Paket 5 + 7:** Gece ve kamp sesleri.
5. **Paket 6:** Yağmur. Oyunda henüz yağmur yok; sesler, yağmur eklenince lazım olacak.

## Loop kontrolü

Dinlerken dikkat et:
- Ses başında ve sonunda aynı yoğunlukta mı? Başı sessiz, sonu yüksekse dikiş belli olur.
- Ortada tek, belirgin bir olay var mı? Örneğin çok yüksek bir kuş ya da tek bir taş çarpması. Varsa her döngüde aynı yerde duyulur ve tekrar fark edilir. Böyle varyasyonları ele.

Dikişi ben de içeri alırken çapraz geçişle (crossfade) yumuşatacağım. Yine de üreticinin loop seçeneği açık olsun.
