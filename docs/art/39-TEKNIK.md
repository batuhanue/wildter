# Wildter · Alp köyleri, araçlar ve yüzeyler

28 Aralık 2026 · İncelenen sürüm `e79d70a` (3.0.7). Kaynaklar **WILDTER Grafik ve Modelleme Teknikleri**, sayfa 1–8, **3.0.1 Sanatsal Bütünlük** ve **3.0.7 Raporu**. PDF'deki 09 ile 22 ayrı satırlarda korundu.

## Görsel kararlar

Köyün ayırt edici ayrıntısı, ön kapılarda karşılıklı kesilmiş altı yapraklı oyma. Küçük, camsız kapılarda üstte, camlı kapılarda altta. Ahşap lifleri, sıvadaki mala izleri, taşın kırıkları ve demirin çekiç izleri farklı yönlerden ışık alıyor. Gölgede kalan oyuklar hafif soğuk, yüksek noktalar daha sıcak. Çatılarda, toprakta ve araçta aynı rengi tekrarlamadan ışığın rengini paylaşıyorlar.

## 39 başlığın kod incelemesi

Önce sütunu 3.0.7 kaynak kodundaki durumu anlatıyor. Kısmi, belirli bir varlıkta veya eşdeğer bir yöntemle bulunan özelliği gösteriyor. Her satır ayrı bir cihaz testi anlamına gelmiyor. Web yolları `src/client/`, yerel sürüm yolları `godot/scripts/` ve `godot/shaders/`, model üretimi `tools/godot/art/` altında.

| No | Teknik | Önce | Oyundaki kullanım ve değişiklik |
|---|---|---|---|
| 01 | Procedural Noise | Var | `noiseTexture.ts`, `ground.mjs`. Dört malzeme için tohumlu yüzey üretimi. Metalde üst üste binen çekiç darbeleri eklendi. |
| 02 | Normal Mapping | Var | `vehicleSkin.ts` normal haritasını denetliyor. `scenery.gdshaderinc` ve yeni `villageFinish.ts` kabartıyı yüzey yönüne taşıyor. |
| 03 | Specular / PBR Response | Var | `common.gdshaderinc` ve `wildter.gdshader` içinde GGX. Demirin yansıma rengi ve gökyüzü payı ayrıldı. |
| 04 | Ambient Occlusion | Var | `occlusion.mjs`, `stand.gd`, `groundContact.ts`. Yeni mikro örtülme dolaylı ışığı etkiliyor. |
| 05 | Soft Directional Shadows | Var | `view.ts` PCF, `main.gd` ve `quality.gd` yönlü gölge filtresi. Gölge çözünürlüğü korundu. |
| 06 | Subsurface Scattering | Kısmi | `air.ts` ve `air.gdshaderinc`. İnce yapraklar için yeşilimsi geniş saçılma ve güneşe doğru kehribar ışık. Tam hacimli cilt saçılması uygulanmadı. |
| 07 | Atmospheric Scattering | Var | `airMist`, `airGlow`, `sky.ts`, `sky.gdshader`. Yüksekliğe göre sis yoğunluğu ve güneş çevresi saçılması. |
| 08 | Fresnel / Rim Lighting | Var | `scenery.gdshaderinc` pencere, `wildter_glass.gdshader` araç camları, `water.ts` su. |
| 09 | Emission & Bloom | Kısmi | `effects.gd` ve `halo.gdshader` ışık halesi. Web sokak lambalarına ve kamp fenerlerine gece çalışan, derinlik kontrollü hale eklendi. |
| 10 | ACES Tone Mapping | Kısmi | `grade.ts` özel eğri kullanıyor, `grade.gd` önce motorun ACES dönüşümünü geri alıyordu. İki tarafta da parlak yüzeylerde ACES payı 0–%32 arasında artıyor. Mobilde renk tablosuna pişiriliyor. |
| 11 | Day / Night Cycle | Var | `day.gd`, `view.ts`, `fade.ts`. Güneş, gökyüzü, pencere ışıkları ve sokak lambaları gün saatine bağlı. |
| 12 | PBR Composite | Var | `terrainMaterial.ts`, `ground.gdshaderinc`. Yükseklik, renk, normal ve pürüzlülük harmanı korunuyor. |
| 13 | Noise Displacement | Var | `terrainMaterial.ts`, `patch.gdshader`, `grid.gdshaderinc`. Yakındaki iz geometrisi ve arazi biçimi korunuyor. Ek ince tane ışığı değiştiriyor, tekerin temas yüksekliğini değiştirmiyor. |
| 14 | Procedural Modeling | Var | `village.ts`, `homes.ts`, `craft.ts`. Kapı ölçüsünü ve camı dikkate alan simetrik oyma eklendi. |
| 15 | Instanced Foliage | Var | `landscape.ts`, `scenery.gd`, `grass.gdshader`. Aynı bitki örnekleri ve uzak orman kartları kullanılıyor. Cephe dokusu çimlerde çalışmıyor. |
| 16 | PBR Materials | Var | `wildter/kit.mjs` malzeme tablosu, `wildter.gdshader` deri, vernik, döşeme ve ahşap. |
| 17 | Shadow Mapping | Var | `view.ts`, `shadowLod.ts`, `main.gd`. Işık geçişi gölge siluetlerini değiştirmiyor. |
| 18 | Water Shader | Var | `water.ts`, `water.gdshader`, `ground.mjs`. Dalga eğimi, kıyı, sığlık, yüzey yansıması ve küçük dalgalar var. |
| 19 | Volumetric Lighting | Kısmi | `beams.ts`, `sunbeam.gdshader` ve `airMist`. Görüş boyunca üç örnekle sis, ormanda yönlü ışık kartları kullanılıyor. Tam ekran hacim taraması yok. |
| 20 | Sky Lighting | Var | `day.gd`, `common.gdshaderinc`, `vehicleLook.ts`. Gökyüzü ve yer ayrı dolgu ışığı sağlıyor. |
| 21 | Particle Systems | Var | `motes.ts`, `wheelSpray.ts`, `rainView.ts`, `effects.gd`. Yağış, toz, sıçrama ve ateş parçacıkları korunuyor. |
| 22 | Bloom | Kısmi | 09 ile ortak. Web tarafında `streetLights.ts` tek örneklemeli grup kullanıyor. Gündüz görünmez. Parlak piksel arayan tam ekran zincir yok. |
| 23 | Proportions | Var | `cars/specs.mjs`, `wildter/truck.mjs`, `village.ts`. Araç ölçülerine ve bina sınırlarına dokunulmadı. |
| 24 | Separate Parts | Var | `wildter/kit.mjs` hareketli parçaları, `vehicleSkin.ts` bağımsız teker ve kapıları yönetiyor. Aşınma ayrı parçaların arasından geçmiyor. |
| 25 | Rounded Edges / Bevel / Chamfer | Var | `wildter/kit.mjs` kıvrımlı paneller ve pahlar, `craft.ts` yumuşatılmış ahşap. |
| 26 | Screws & Seams | Var | `cars/gear.mjs`, `cars/inside.mjs`, `cars/tail.mjs`. Bağlantılar, iç dikişler ve panel aralıkları. |
| 27 | Real Materials | Var | `skins.mjs` ve `wildter.gdshader`. Seçilmiş koyu donanımlar artık dövme demir sınıfında. Kumaş ve derin boşluklar ayrı kalıyor. |
| 28 | Shine / Specular & Roughness | Var | `relief.mjs`, `scenery.gdshaderinc`. Pürüzlülük oyukta artıyor, sürtünen sırtta azalıyor. |
| 29 | Worn Edges | Kısmi | Önce pas, kir ve solma vardı. Yeni `curvature.mjs` gövde kıvrımlarını ölçüyor. Web GLB modeli için `vehicleLook.ts` yüzey normalinin değişiminden yaklaşık eğrilik çıkarıyor. |
| 30 | Engraving | Var | `cars/marks.mjs` kabartma yazı üretiyor. Köy kapılarında da yakın modele 12 üçgenlik oyma eklendi. |
| 31 | Moving Parts | Var | `wildter.gdshaderinc` ve `vehicleSkin.ts`. Kapı, direksiyon, teker ve aks hareketleri korunuyor. |
| 32 | Normal Map Baking | Kısmi | `relief.mjs` 1024 kare yükseklik yüzeyinin dört yerel normalini 512 kare dokuya aktarıyor. Bu düz UV yüzeyi için bir pişirme yöntemi. Serbest biçimli heykel ağı aktarımı değil. |
| 33 | Curvature Mapping | Yok | `wildter/curvature.mjs` ortak kenardaki yüzlerden işaretli eğrilik. Dış panelde UV.y kullanılıyor. Duvarlarda yükseklik farklarından ayrı eğrilik kanalı. |
| 34 | Baked Ambient Occlusion | Var | `wildter/kit.mjs` ışın testi, `occlusion.mjs` arazi. Dört bitiş için sekiz yönde iki mesafeli mikro örtülme eklendi. |
| 35 | Weighted Normals | Var | `wildter/kit.mjs` içindeki `normals` eşik içindeki yüzleri alanlarıyla ağırlıklandırıyor. Keskin birleşimler korunuyor. |
| 36 | Texture Atlas | Var | 15 arazi katmanına ek olarak `public/art/craft.png` dört yüzey ve periyodik kenar payı taşıyor. Godot karşılığı dört katmanlı diziler. |
| 37 | ORM Texture Packing | Kısmi | Önceden araçta metal ve pürüz, arazide yükseklik ve eğimler paketlenmişti. Godot yapılarında yeni `skins_orm.png` kanalları R örtülme, G pürüz, B metal, A eğrilik. Web Lambert yüzeylerde örtülme ve eğrilik renge pişiriliyor. |
| 38 | Mesh LOD | Var | `landscape.ts`, `forest.gdshader`, `shadowLod.ts`. Oyma yalnızca yakın modele giriyor. Uzak araçta eğrilik nötr. |
| 39 | Detail Normal Mapping | Kısmi | Suda ikinci eğim vardı. Artık arazi, yol, avlu ve iz yüzeylerine döndürülmüş ek normal katmanı geliyor. 4–14 m arasında sönüyor ve su birikintisinde bastırılıyor. |

## Yeniden üretme ve maliyet

Web dokusunu yenilemek için depo kökünde şu komut çalıştırılır.

```sh
node --input-type=module -e "import {mkdirSync} from 'node:fs'; import {skins,webRelief} from './tools/godot/art/ground.mjs'; mkdirSync('.cache/finish',{recursive:true}); await skins('.cache/finish'); await webRelief('.cache/finish','public/art/craft.png')"
```

Godot tarafında mevcut `tools/godot/textures.mjs` pişirme adımı iki doku dizisini oluşturuyor. Her ikisi de mip seviyeli. Araçlar için `tools/godot/bake.mjs` → `art/apply.mjs` → `wildter/make.mjs` ve `cars/make.mjs` yolu kullanılıyor. Kaynak arşiv veya hazır APK bu değişikliğe eklenmedi.

- Web atlası 518.613 bayt. Yakın, işaretli cephelerde bir ek doku örneği. Doku 9–28 m arasında sönüyor. Web lamba grubu gece bir ek çizim çağrısı isteyebilir.
- Godot yüzey dizilerinin her biri 512 × 512 × 4. Dört yüzeyin yeni paketli veri haritası, yükseklik örneklerini oyun sırasında hesaplama gereğini ortadan kaldırıyor. Gerçek GPU belleği, APK boyutu ve kare süresi cihaz üzerinde ölçülmeli.
- Araç aşınması için yeni malzeme veya ayrı çizim yok. Godot'ta dış boyanın UV.y değerine yazılıyor. Web'de kaporta, ön, arka ve bagaj yüzeylerinde türev kullanılıyor.

## Doğrulama

- `npm run build` tamamlandı. Vite 500 kB üstü parçalar için uyarı verdi.
- `node --test tests/materials.test.mjs tests/terrain-tiles.test.mjs tests/terrain.test.mjs` ile 9/9 geçti. Ana aracın boyasında 14.313 dışbükey ve 2.550 içbükey üçgen köşesi eşik üstünde. Bunlar benzersiz nokta sayısı değil.
- `node tests/materials-browser.mjs` Chrome WebGL2 ile 900 × 630 yakın dağ evi, 13.244 üçgen, tek çizim çağrısı. Aynı ışık ve kamerada atlas açık ve kapalı kareler arasında kırmızı kanalı 3 düzeyden fazla değişen 161.665 piksel var. Panel, sokak lambası ve dört arazi malzemesinin derleme kontrolleri de çalıştı.
- `godot --headless --path godot --script res://tests/materials_test.gd` ile Godot 4.7 kaynak denetiminde 28 gölgelendirici ve 1.001 gri düzeyinde ton eğrisi kontrol edildi. Bu test Android GPU derlemesinin yerini tutmaz.
- `node tools/godot/art/cars/normals.mjs 01 12 50` ile sırasıyla 248.321, 273.442 ve 246.439 üçgende geçersiz, sıfır veya ters normal bulunmadı. Tüm filo için görsel onay verilmedi.
- Tam yerel içe aktarım ve daha geniş arazi/araç regresyon koşusu ortamın telemetri isteği engellenince yarıda kaldı. Tam tur, fiziksel Android'de gündüz/gece, ısınma ve FPS açık kabul maddeleri.
