# Gönderilen kaynaklar: nerede kullanıldı, kullanılmadıysa neden

Yöntem alındı; aksi yazmıyorsa kod kopyalanmadı. Ayrıntılı dersler `REFERENCES.md`, ölçümler `performance/ENGINEERING.md` içinde.

## Mesaja yapıştırılan kılavuzlar

Metinleri okundu. İçlerindeki bağlantılar (Qualcomm, Samsung, Arm, Unity, Unreal sayfaları) ayrıca açılmadı.

| Kılavuz | Uygulanan | Uygulanmayan ve neden |
|---|---|---|
| Qualcomm güç kılavuzu | Fazla boyamayı azaltmak, menüde 30 kare, seçilen kare hızından fazlasını çizmemek, uzun ölçüm (`report.gd`) | Isınınca efekt kısmak ve küçük çizip büyütmek: kalite kuralına ters. Snapdragon Profiler: telefonun bilgisayara bağlı olmasını ister |
| Qualcomm darboğaz kılavuzu | Raporda işlemci ve ekran kartı süreleri ayrı; "Kartı ölç" pahalı işi bulur | |
| Samsung OpenGL ES önerileri | Önce kesmesiz, sonra kesmeli, en son saydam yüzeyler; görünmeyeni göndermemek; dokular yüklemede | OpenGL'e özgü tampon önerileri: oyun Vulkan kullanır |
| Vulkan karo tabanlı çizim | Godot'un mobil çizicisi, kenar yumuşatma karo belleğinde | Yükle/sakla ayarları motorun içinde, elle değiştirilmedi |
| Android işlemci ve ekran kartı ipuçları | `discard` içermeyen ayrı malzemeler (`*_solid.gdshader`), önden arkaya sıra, ASTC doku, kapalı biçimlerde arka yüzü çizmemek | Perfetto ve Simpleperf: bağlı telefon ister |

## Depolar

| Depo | Durum | Nerede ya da neden |
|---|---|---|
| snapdragon-gsr | Kullanılmadı | Görüntüyü düşük çözünürlükten büyütür; çözünürlükten ödün yok kuralına ters |
| adreno-neural-fusion | Kullanılmadı | Gösterilen kareyi yapay olarak artırmaya yönelik; kare üretimi kurallarda yasak |
| adreno-gpu-vulkan-code-sample-framework | Kullanılmadı | Sıfırdan Vulkan uygulaması iskeleti; Godot'un kendi çizicisi var |
| meshoptimizer, glTF-Transform | Kullanılıyor (paket) | `tools/valley-*.mjs`, `tools/vehicle-build.mjs` |
| Khronos KTX kılavuzu | Kullanılıyor | Aracın dokuları KTX2/UASTC (`tools/vehicle-textures.mjs`, `src/client/vehicleSkin.ts`) |
| Spector.js | Kullanılmadı | Yerine sayımı kendisi yapan araçlar var (`tools/perf`, `tools/foliage`) |
| JoltPhysics | Kullanılıyor | Android'in fizik motoru, araç modelinin karşılaştırma kaynağı |
| Terrain3D, godot_heightmap_plugin, proceduralterrains, threejs-worldgen, ez-tree | Yöntem alındı | `REFERENCES.md` |
| FidelityFX-SPD | Kullanılamadı | Hesaplama gölgelendiricisi ister, WebGL2'de yok |
| engine-sim ve ses çıkarıcısı | Kullanıldı | Motor kayıtları bununla üretildi (`tools/engine-sim`) |
| GTA VI esinli gösterge | Yalnız sadelik fikri | Simgeler Wildter için çizildi (`tools/godot/ui.mjs`); görsel ya da kod alınmadı |
| awesome-gamedev-agent-skills | Kuruldu | `.claude/skills` |

## Ek dosyalar

| Dosya | Nerede |
|---|---|
| Dünya motoru, bitki örtüsü ve başarım belgeleri | `REFERENCES.md`, `performance/ENGINEERING.md` |
| Fizik laboratuvarları ve sürüş videoları | `src/simulation/dynamics.mjs`, çarpışma ve iniş, yumuşak lastik |
| Sanat yönü görselleri, Meshy modelleri | Renk paleti ve biçim dili; uygun modeller doğrudan oyunda |
