# Physics Lab 0.1A · 17 Aralık 2026

Araç kabul kapısı V01–V08 geçti. Paket 0.1.0-a.1. Fizik ölçümleri 08b605e, Foundation ana dal kaydı 75e0a2f. Son kontrolde CPU çizimi, 50 m işaretleri ve ek pist regresyonları eklendi.

- 15 pist, birleşik gövde, gerçek tavan yükü, 2H / 4H / 4L, beş ileri oran, Ackermann ve teker bazlı zemin tepkisi.
- 0–30 km/sa 2,067 s. 25 km/sa civarında fren mesafesi asfalt 2,353 m, çamur 6,400 m. [Kabul ve ölçüm raporu](docs/VEHICLE-ACCEPTANCE.md).
- Tekrar için Node 24 ve Chrome ile `npm ci && npm run build && npm test && npm run soak && npm run ui -- --benchmark`.
- 20 dakika hızlandırılmış fizik zamanı ölçüldü. Gerçek zamanlı uzun tarayıcı testi, fiziksel GPU ve mobil bekliyor. Tek ışınlı teker, devir ve kayma tahmini mevcut sınırlardır.
- Vercel ve Neon değişmedi. Dünya etkileşimi ve karakter aşaması 03_PHYSICS_LAB_0.1_B_WORLD_INTERACTION.md ayrı onay bekliyor.

---

# Wild Terrain · 17 Aralık 2026

**Foundation 0.0 PASS** · paket 0.0.2 · doğrulanan oyun kodu [60cb94f](https://github.com/batuhanue/wildter/commit/60cb94f2c805fab08272c16c25429983932785ad).

- Başlangıç kaynağı 100bc04. Sabit saat, giriş, varlık kayıtları, dünya ve Rapier simülasyonu ayrıldı. Geçici modeller collider verisinden bağımsız.
- F00–F05 ve F07 geçti. F02 konum farkı 0 m, F04 kutu hareketi 7,481 m. F06 WebGL 2 yazılımsal ve CPU doğrulandı. Fiziksel GPU ile F09 gerçek mobil testi yapılmadı.
- F08 CPU 800 × 600 durgun araç ölçümü 60,02 s, 3.604 tick ve sıfır kayıp. [Rapor ve sınırlamalar](docs/ACCEPTANCE.md).
- Tekrar için Node 24 ve Chrome ile `npm ci && npm run build && npm test && npm run ui -- --benchmark`.
- Vercel yayını, Neon, sunucu, karakter, kamp ve final sanat çalışması uygulanmadı.
- **Tarihsel kayıt.** 02_PHYSICS_LAB_0.1_A_VEHICLE.md için ayrı kullanıcı onayı bekleniyor.
