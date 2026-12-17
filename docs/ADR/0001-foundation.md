# ADR 0001 · Foundation 0.0
17 Aralık 2026 · Kabul edilen teknik kararlar

## Simülasyon

Arşivdeki tek ana döngü yerine src/simulation/core.ts saati, giriş kaydını ve varlık kimliklerini taşır. Birim metre, kilogram, saniye ve newton. 60 Hz sabit adım, 150 ms kare sınırı ve kare başına altı adım bütçesi kullanılır. Uzun karelerde atılan süre ve en büyük kuyruk telemetride izlenir. Arka planda geçen süre fizik zamanı sayılmaz.

src/simulation/game.ts Rapier dünyasının tek yazarıdır. Giriş tick, gaz, direksiyon, fren ve eylem bitlerinden oluşur. Hareket dört raycast tekeri ve zemin direncinden doğar. Pozisyon yazımı kurtarma ve test düzeniyle sınırlıdır. +Z ileri, +Y yukarıdır. Gövde yarı boyutları 0,89 × 0,34 × 1,83 m, dingil aralığı 2,5 m ve teker çapı 0,86 m. Kabin ve ağaç taçları geçici görseldir. Aracın temas hacmi şasiyle sınırlıdır.

## Dünya ve görünüm

src/world.ts içinde 84 tohumu, arazi yüksekliği, yüzey profilleri ve engellerin ölçüleri üretilir. 180 × 180 hücrenin 64.800 üçgeni GPU ve Rapier ile paylaşılır. CPU aynı yükseklik fonksiyonunu 72 × 72 hücrede örnekler. İstasyon, levha direkleri, 49 kaya ve 540 ağaç gövdesi sabit çarpışma hacimleri taşır. Dış dağlar ve göl diski dekordur. Sudaki direnç bir yüzey katsayısıdır.

src/client/view.ts görselleri kararlı kimliklerle bağlar. Fizik handle değerleri oturuma özeldir. Görüş ışını kamera ile araç arasındaki engellerde kamerayı yaklaştırır. Kenarları kapsayan hacim taraması yapılmaz. Harita ve telemetri fizik verisini okur. DOM dinleyicileri tek AbortController ile kapatılır. Hata ve yeniden deneme sırasında RAF, Rapier dünyası, gölgeler, materyaller ve geometri serbest bırakılır.

## Sürüm ve dağıtım

Yerel bağlantı sorunu nedeniyle ara kontrolde önbellekteki Rapier 0.12.0, Three 0.181.2 ve Vite 8.2.1 kullanıldı. Çalışma zamanındaki API ve sürüş farklarını önlemek için özgün kilitteki Rapier 0.19.3, Three 0.180.0, Vite 7.3.8, TypeScript 5.9.3 geri alındı. @types/three 0.181.0 altındaki Rapier 0.12 yalnızca tip bağımlılığıdır.

Snapshot tipi ve varlık kimlikleri ilerideki sunucu sınırını tanımlar. Ağ veya depolama adaptörü etkin değildir. İstemci dağıtım hedefi Vercel, kalıcı veri hedefi Neon. Üretim yayını, ücretli sunucu ve şema değişikliği bu kararın kapsamında değildir. Geri dönüş için test edilmiş commit yeniden derlenebilir. İlk kaynak 100bc04 içinde korunur.

## Varlık kaydı

Kutu, silindir, koni, göl diski, arazi ve harita proje kodundan üretilir. Kaynak başlangıç paketi ve bu projedeki düzenlemelerdir. Harici model, doku, ses veya referans paketinden alınan varlık yoktur. Projeye ayrıca bir dağıtım lisansı atanmadı.
