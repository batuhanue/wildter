# G1 • Ortak ölçüm tabanı

17 Aralık 2026 · [Oyun referansı 9630edd](https://github.com/batuhanue/wildter/tree/9630eddc86e1b9c4a0e8d8c01d4f197e36ea959e) · [Sayısal sonuçlar](../../reports/performance-baseline.json)

**Masaüstü ölçümleri tamamlandı.** Fiziksel masaüstü için önerilen p95 ≤ 16,67 ms hedefi karşılanmadı. Gerçek mobil cihaz NOT RUN. Ölçüm altyapısının kabulü ile oyun performansı hedefi ayrı değerlendirilir.

## 1. Fiziksel GPU

Intel Core Ultra 5 226V, Intel Arc 130V, sürücü 32.0.101.8860, Windows 26340, Chrome 159 headless, Direct3D 11, WebGL 2, 1920 × 1080, DPR 1. Yerel npm kayıt sunucusuna erişilemediği için verilen Foundation derlemesindeki Three r180 ve Rapier 0.19.3 modülleriyle mevcut TypeScript kaynakları çalıştırıldı. Sürüm numaraları çalışma anında kontrol edildi. Üretim paketiyle birebir aynı derleme olduğu iddia edilmiyor.

| Süre (s) | FPS | Kare p50 / p95 / p99 (ms) | Fizik p95 (ms) | Çizim CPU p95 (ms) | GPU p95 (ms) | 33,3 ms üstü kare | Atılan süre (s) |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1200,0 | 59,98 | 16,70 / 16,90 / 17,10 | 2,40 | 4,20 | 11,39 | 10 | 0,000 |
| 15,0 | 60,00 | 16,70 / 17,00 / 17,10 | 1,70 | 3,00 | 8,23 | 0 | 0,000 |
| 15,0 | 60,00 | 16,70 / 16,90 / 17,10 | 1,10 | 2,80 | 9,80 | 0 | 0,000 |
| 15,0 | 59,94 | 16,70 / 17,00 / 17,20 | 1,40 | 3,10 | 9,63 | 1 | 0,000 |

Intel Arc 130V uzun sürüşünde 72000 adım ve 10,703 km. Kare p95 16,90 ms, p99 17,10 ms. GPU p95 11,39 ms. Toplam atılan süre 0,000 s.

Üç kısa sürüşte 900'er adımda aynı 122,21 m boyuna yol alındı. Yaklaşık birer saniyelik örneklerde 75–137 çizim çağrısı ve 78.652–79.598 üçgen görüldü. İlk koşu yeni Chrome sürecinde, diğerleri aynı süreçte yeniden oluşturulan sahnelerde çalıştı. Bu sayılar görünürlük optimizasyonu kazancı veya açık dünya garantisi sağlamaz.

**Kesinti kaydı.** İlk yerel oturumda bağlantı kesildi. Diske ulaşan önceki uzun kayıtta tek kare aralığı 3.414.607,1 ms, toplam 4.206.484,1 ms ve yalnızca 47.460 adım vardı. 11,27 FPS ortalaması kesintili olarak ayrıldı. Ham dosya kimliği korunur. Beş saniye ve üzeri kare boşluğu, gizlenme, boyut değişimi, bağlam kaybı veya yetersiz süre yeni denetimde karşılaştırmayı geçersiz kılar. Beş saniye eşiği bu laboratuvara ait bir kesinti kuralıdır. Yavaş kareler silinmez. Resmî bir performans limiti değildir.

## 2. Ortak koşullar ve regresyonlar

[Son kontrol #24](https://github.com/batuhanue/wildter/actions/runs/50076065714) ile kesinti denetimi dahil 21 Node testi ve tarayıcı paketi geçti.

- Aynı simülasyon kaynakları, dünya profili 2, seed 84, aktarma profili 1, boş araç, 4H, 60 Hz. 300 × 300 m pistte 90 hazırlık adımı ve 8 ısınma karesinden sonra 0,7 gaz ile z = −70 ve −127 m eşiklerinde yön değişir. Kamera 240 adımda bir takip, kabin ve uzak modları arasında geçer.
- Ölçüm sayfası doğrudan Game, FixedClock ve createView kullanır. HUD ve kullanıcı etkileşimleri ayrı Foundation tarayıcı testinde kalır. Oyun renderer referansını döndürür. Fizik, kontroller, gölgeler ve model değişmedi.
- Her kare ve adım ayrı saklanır. Yüzdelik için sıralı dizide üst sıra seçilir. GPU sorguları asenkron okunur. Geçersiz ve tamamlanmamış sorgular ayrı sayılır. JS heap ve kaynak adetleri VRAM ölçüsü değildir. Sıcaklık alınamadı. İlk çizim süresi CPU tarafında başlatma dahil ilk gönderime kadardır.
- [#17 gerçek zamanlı CPU sürüşü](https://github.com/batuhanue/wildter/actions/runs/50057349473/artifacts/17118919691) · 73d8083, Chrome 159, 800 × 600 Canvas. 1.200,002 s, 72.000 adım, 123 yön değişimi, 10,703 km, 0 otomatik kurtarma ve 0 s zaman kaybı. Kare p95/p99 16,7/16,8 ms. Fizik p95 0,5 ms.
- [#21 kısa CI kayıtları](https://github.com/batuhanue/wildter/actions/runs/50061716170/artifacts/17119717879) · 792aae1, Node 24.22.3, AMD EPYC 9V45, Chrome 158. Üç Canvas koşusunda yaklaşık 60 FPS. 1080p SwiftShader p95 233,4 ms ile yaklaşık 4,7 FPS. Yazılımsal WebGL süre kaybettiği için diğer modlarla aynı yol uzunluğunu tamamlamadı. Çözünürlük ve çizim yükü farklıdır.
- V09 hızlandırılmış Node testi 72.000 adımı 11,37 s içinde tamamladı. Fizik p95 0,2385 ms. Bu süre 20 dakika gerçek tarayıcı sürüşünden bağımsızdır. F05/F07, WebGL 2 ve CPU modlarında harita, kamera, kurtarma, odak, resize, reload ve hata sonrası yeniden denemeyi denetler. Gerçek cihazda 20 dakika içinde bütün bu olayların birlikte uygulanması ölçülmedi.

## 3. Vehicle A ve Terrain T0

F01–F04 ve V01–V08 korundu. 0–30 km/sa 2,067 s. Yaklaşık 25 km/sa fren testi asfalt 2,353 m, çamur 6,400 m. Bunlar kurgu araç için regresyon değerleridir.

11 rota ayrı ayrı 90 hazırlık ve 360 giriş adımıyla çalıştı. 30, 60 ve 120 FPS taklitlerinde her rotanın kayıt özeti eşleşti. Komutlar, her adımın teker ve şasi ölçümleri, son dünya görüntüsü, gövdelerin açısal hızları ve son araç telemetrisi karşılaştırıldı. Hareketli sandık da test edildi. Farklı cihazlarda veya ağda bit düzeyinde eşitlik varsayılmıyor.

| Rota | En yüksek yatay hız (km/sa) | Temassız teker örneği | Aynı adımda farklı zemin |
|---|---:|---:|---:|
| asphalt | 58,99 | 0 | 0 |
| gravel | 55,77 | 0 | 0 |
| dirt | 53,54 | 0 | 0 |
| mud | 21,45 | 0 | 0 |
| split | 24,02 | 0 | 360 |
| step | 28,20 | 41 | 0 |
| rock | 35,94 | 46 | 0 |
| grade | 42,18 | 0 | 0 |
| water | 11,11 | 0 | 0 |
| crossing | 43,66 | 0 | 193 |
| box | 46,46 | 0 | 0 |

Temassız örnekler teker başına sayılır. Gaz ve geometri farklı olduğundan bu tablo tek değişkenli hız karşılaştırması değildir.

- Yüzey geçişlerinin 6/6'sında teker kontrolcüsü önceki temasın tutuş değerini kullandı. 60 Hz'de bu bir adım, yaklaşık 16,67 ms eder. Bu G1 gözlemidir. T1 ve T2 için açık risk olarak korunuyor.
- Split rotasında toprak ve çamur ayrımı ölçüldü. Asfalt/çamur TI-03 ayrı senaryodur. Tek teker çıkıntısı asfalt olarak etiketleniyor. Köprü ve platformlarda X/Z sorgusu tek başına yeterli olmayabilir.
- Water rotası mevcut su etiketini doğruladı. Nem, su derinliği ve deformasyon bu sürümde yok.

## 4. Fren biriminin doğrulanması

[JavaScript 0.19.3](https://github.com/dimforge/rapier.js/blob/v0.19.3/src.ts/control/ray_cast_vehicle_controller.ts#L299) ve [WASM sarmalayıcısı](https://github.com/dimforge/rapier.js/blob/v0.19.3/src/control/ray_cast_vehicle_controller.rs#L204-L207) parametreyi doğrudan aktarır. [Kilit dosyası](https://github.com/dimforge/rapier.js/blob/v0.19.3/Cargo.lock#L1219-L1222) rapier3d 0.30.1 kullanır. [Rust çözümü](https://github.com/dimforge/rapier/blob/v0.30.1/src/control/ray_cast_vehicle_controller.rs#L610-L629) motor kuvvetini dt ile çarpar. Motor isteği sıfırken fren parametresini [darbe sınırı](https://github.com/dimforge/rapier/blob/v0.30.1/src/control/ray_cast_vehicle_controller.rs#L755-L769) olarak uygular.

Yalıtılmış düz zemin testinde 8 m/s ve 180 N talep ile 1/30, 1/60 ve 1/120 s için teker başına −6, −3 ve −1,5 N·s ölçüldü. Talep iki katına çıktığında sınırlar da iki katına çıktı. FIXED_DT çarpanı korunuyor. Test ABS, kilitlenme veya gerçek araç kalibrasyonunu doğrulamaz.

## 5. Tekrar çalıştırma

```sh
npm ci
npm run build
npm test
npm run soak
npm run ui -- --benchmark
npm run g1 -- --cpu
node tests/g1/check-page.mjs
npm run g1 -- --software
npm run g1
npm run g1 -- --long
```

Son iki komut donanım denemesidir. Gerçek adaptör adı rapordan kontrol edilir. Son komuta --cpu eklenirse uzun Canvas sürüşü çalışır. Ham kayıtlar test-results/g1 dizinindedir. Çevrimdışı HTML, ZIP açıldıktan sonra Chrome ile çalışır ve JSON verisini yerel olarak kaydeder. CI ham arşivleri sürelidir.

[Yetki ve ağ sınırları](AUTHORITY.md) · [Meshy envanteri](ASSETS.md) · [Önceki kabul raporu](../VEHICLE-ACCEPTANCE.md)

## 6. Donanım koşusu için ek denetim

Kayıt kimliği 9bff33b407d5158e7c9b957028eead723203b479d8bdb5b4e0cf5f41a3f4efdf. Geometri sayısı 156–160, doku sayısı 1–1. Bellek değerleri tarayıcının yaklaşık JS heap ölçümleridir. Tek sürüş bellek sızıntısı olmadığını kanıtlamaz.

- minutes 0 5 MB min, median, max 19.14 23.07 45.43 geometries [156, 157, 159, 160] textures [1] dropped 0
- minutes 5 10 MB min, median, max 19.48 23.04 27.66 geometries [160] textures [1] dropped 0
- minutes 10 15 MB min, median, max 20.43 25.7 30.46 geometries [160] textures [1] dropped 0
- minutes 15 20 MB min, median, max 21.12 27.09 35.77 geometries [160] textures [1] dropped 0
