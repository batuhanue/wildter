# Wildter araç giydirmesi · 18 Aralık 2026

[Ön görünüm](front.png) · [Arka görünüm](rear.png) · [Sürüş](drive.png)

## Çalıştırma

Node 24 ve Chrome ile npm ci, ardından npm run dev. WebGL 2 ile normal girişte araç kendiliğinden yüklenir. Graybox karşılaştırması için /?vehicle=graybox kullanın. Yazılım çizicisi graybox olarak kalır. Model veya doku çözücü yüklenemezse fizik durmadan graybox korunur. Takip kamerası ve uzak kamera için C kullanın. Mevcut birinci şahıs modu aracı gizler.

## Montaj

9 ayrı FBX ve adlandırılmış 36 PNG, G1 arşiv özetiyle doğrulandı. Ham dosyalar depoda yok. Y yukarı, +Z ileri, metre. Gövde 1,84 × 1,60 × 4,04 m. Camlar açık pencere boşluklarına eklendi. Bagaj üstü tavan eğimine göre düzeltildi. Lastik geometrisi stepnede de kullanılır. Aks aralığı 2,50 m, iz genişliği 1,62 m, lastik yarıçapı 0,43 m. Teker göbekleri fizik pivotlarının konumu ile direksiyon ve yuvarlanma dönüşlerini kopyalar. Gövde, rack ve stepne ek collider üretmez. Bu nedenle çıkıntılarda görsel temas sapabilir. Kapı ve bagaj menteşeleri görsel hiyerarşidedir. Açma etkileşimi ve kapı animasyonu test edilmedi.

## Üretim

1. Onaylı arşivi depo dışında açın. Basis Universal 1.16.3 ile node tools/vehicle-textures.mjs <klasör> <basisu-yolu> çalıştırın. FBX Phong eşlemesi kullanılmaz. Roughness yeşil, metalness mavi kanalda. Renk sRGB, diğer haritalar lineer. KTX2 UASTC ve mip zinciri kullanılır. Gövde renk ve normal haritası 2048, diğer dış parçalar 1024, koltuk ve direksiyon 512, paketlenmiş yüzey haritaları 512 pikseldir.
2. node tools/vehicle-build.mjs <klasör> komutu Three FBXLoader, glTF Transform, MikkTSpace ve Meshopt ile iki LOD üretir. Yakında kaynak üçgenleri korunur. Uzak geometri için normal dikişleri birleştirilir ve sadeleştirme uygulanır. 14 m üzerinde uzak, 12 m altında yakın model seçilir. İki seviye doku paylaşır. Dinamik gölgeyi yalnızca yakın model üretir.
3. node tools/vehicle-pack.mjs --pack ile aktarım parçalarını yenileyin. npm run dev, npm run build ve npm run skin öncesinde SHA-256 doğrulamasıyla 38 parçadan tek GLB hazırlanır. Tarayıcı tek GLB ister. Aktarım boyutu 28.442.360 bayt, kaynak ZIP 158.552.857 bayt. Bu karşılaştırma VRAM ölçümü değildir.
4. npm run skin ile montaj, tek teker için sentetik açı ve hareket, LOD eşikleri, kaynakların bırakılması, sürüş ve zorunlu yükleme hatası denenir. npm run build sonrasında tests/skin-perf.mjs sabit sahnede 1920×1080, DPR 1, 2,5 saniye ısınma ve koşu başına 360 requestAnimationFrame örneği kullanır. [Ölçümler](../../reports/skin-perf.json)

## Kabul sınırı

GLB doğrulayıcısı 0 hata ve 54 uyarı verdi. Bu sürüm KTX2 görüntü türünü ve Meshopt uzantısını tam olarak doğrulayamıyor. Chrome WebGL 2 üzerinde 27 doku yüklendi. Model tek başına 18 çizim çağrısı, yakın 191.132 ve uzak 53.437 üçgen. Tek kaldırma sonrası renderer.info sayaçları 0 geometri ve 0 doku gösterdi. Bu veri sürekli yükleme testi değildir. Dinamik sürüşte p99, soğuk yükleme, mobil uyumluluk, uzun oturum, detaylı cam/kapı boşlukları ve kullanıcı görsel kabulü açık.
