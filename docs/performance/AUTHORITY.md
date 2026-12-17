# G1 • Yetki ve tekrar oynatma incelemesi

17 Aralık 2026 · Multiplayer v1.0 §§1–8, 13–14 · World v1.1 §§14–19  
[Kaynak sürüm 9630edd](https://github.com/batuhanue/wildter/tree/9630eddc86e1b9c4a0e8d8c01d4f197e36ea959e). Bu belge M0 öncesi incelemedir. Sunucu açılmadı, protokol uygulanmadı ve kalıcı veri yazılmadı.

## Yetki haritası

| Kaynak | Bugün kim yazıyor? | Çevrimiçi sınır |
|---|---|---|
| src/simulation/game.ts 25–55 | Game kurucusu tek statik arazi trimesh'i, engel kutuları, 8 dinamik sandık, CCD şasi, kabin, iki tampon ve tek dört teker kontrolcüsü oluşturur. | Sunucu aynı sürüm ve oluşturma sırasıyla oluşturmalı. Rapier handle yalnız o süreç içinde geçerli. |
| game.ts 58–99 | setLoad gerçek collider ekler veya kaldırır. select/reset aracı, kutu deneyinde bir kutuyu da yeniden konumlandırır. | Bunlar yerel deney ayrıcalıklarıdır. İstemcinin keyfî konum, yük, pist veya kurtarma emri yetki oluşturmaz. |
| game.ts 101–116 ve drive.ts 50–119 | Komut temizlenir. Kontrolcü süspansiyonu, kuvvetleri ve frenleri uygular. Dünya ilerler, kuvvetler temizlenir. Geçersiz konumda kurtarma yapılır. | Girdiyi doğrulayan tek simülasyon sahibi gerekir. İstemci tahmini varsa geçicidir. Sürücü yalnız komut verme yetkisine sahiptir. |
| src/main.ts, src/client/panel.ts, src/client/view.ts | DOM olayları, odak, HUD, tanılama, kamera ve çizim yereldir. Panel seçimi aktarmayı ve yükü değiştirir. | Kamera, harita ve panel komutlarını sunucuya oynanış eylemi diye iletme. Panelin JSON kaydı ağ protokolü değildir. |
| src/world.ts | Metre, Y yukarı, +Z araç ileri. Aynı grid çizim ve çarpışma için kullanılır. Yüzey X/Z ile sınıflanır. | Ortak örnekleyici, collider malzeme kimliği, dünya sürümü ve yerleşim kimliği P2 öncesi belirlenmeli. Seed tek başına yükleme sırası bağımsızlığını sağlamaz. |

## Saat ve durum eksikleri

- core.ts içindeki 60 Hz istemci saati 150 ms kare sınırı ve altı adımlık bütçeyle fazla süreyi atabilir. Tarayıcı odak kaybında durur. Otoriter saat için aşım, giriş yaşı, eksik komut, yeniden eşitleme ve güvenli duruş politikaları ayrı ölçülmelidir.
- Game ve Drive, DOM veya render nesnesine bağımlı değil. Three matematik yardımcıları ve Rapier WASM kullanıyorlar. Node testleri bu yolu çalıştırdı. Bu sonuç gerçek bir oda sunucusuna veya ağ üzerinden eşleşmeye kanıt oluşturmaz.
- EntityRegistry araç ve sandıklar için yerel kimlik tutuyor. Statik engeller ve ağaçlar için kalıcı yerleşim kimliği yok. worldId, worldVersion, generation, revision ve ağ şeması ayrı kavramlar olmalı. Çizim LOD'u kalıcı kimliği değiştirmemeli.
- Game.snapshot pozisyon, quaternion ve doğrusal hız taşıyor. Açısal hız, son işlenmiş girdi numarası, sahiplik, koltuklar, yük, vites oranı, direksiyon filtresi, önceki teker temasları ve aktarma iç durumu eksik. G1 testi açısal hız ve telemetriyi yalnız karşılaştırma için kaydeder. Bu kayıt, fizik çözücüsünü ara adımdan geri yükleyebilen bir kayıt formatı değildir.
- Panel yalnız açıkken 1.800 adımı saklar. Uzun testin girdisi panelden alınmaz. Aynı başlangıçtan tekrar, hareketli kutunun geçmişi bilinmeden yalnız aracı geri sarmaktan farklıdır.

## Mevcut testlerin sınırı

G1 her senaryoyu aynı seed ve 90 hazırlık adımıyla kurar. 360 adım boyunca komutları, şasi hareketini, temasları, yükleri ve tahmini kaymayı kaydeder. Her rotanın SHA-256 özeti bu diziyi, son dünya görüntüsünü, gövdelerin açısal hızlarını ve araç telemetrisini kapsar. Kutu testinde crate-7 yer değiştirmelidir. Bu özet fizik motorunun bütün gizli durumunu kapsamaz. F02 ve V03 son pozisyon denetimlerini tamamlar. Farklı işlemci, farklı WASM derlemesi ve ağ gecikmesi altında eşdeğerlik **NOT RUN**.

## Sonraki kararlar

1. **G2 / M0 için ayrı onay**. Aynı araç, iki test kimliği, aynı komutlar ve aynı başlangıçla Native WebSocket ve Colyseus karşılaştırılacak. Çerçeve, bölge, sağlayıcı ve bütçe seçilmedi.
2. M0 ölçümleri için 20/80/150 ms RTT, jitter ve uygulama mesajı kaybı ayrı koşullar. Sunucu adım p50/p95/p99, aşım, kuyruk yaşı, bağlantı başına byte/s, düzeltme büyüklüğü ve yeniden bağlanma kaydedilmeli. Yetkisiz sürüş, geçersiz komut, sıra tekrarı, eski nesil, bağlantı kopması ve süreç kapanışı ayrı testlerdir.
3. M1–M4 kimlik, araç, tahmin ve atomik koltuk geçişi. M5–M6 etkileşim ve dayanıklı olay/checkpoint. M7 ağ ilgi alanı, M8 yük ve işletim. Görsel görünürlük, fizik aktivasyonu ve ağ aboneliği farklı ömürler taşır. Kalıcılık için tekrar güvenliği, onay anı ve kurtarma hedefleri tanımlanmadan Neon yazımı yapılmayacak.
