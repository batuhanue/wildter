# Vehicle D • Teker teması ve süspansiyon

18 Aralık 2026 · Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6 (T03–T06, T08) ve 8 D, Terrain Interaction Roadmap v1 §5.3 ve ADR 0002. Referans [Vehicle C](https://github.com/batuhanue/wildter/tree/a1d9f8d67d5bd7ea426af6dea95fb72bfcb7e9a3). [Sayısal sonuçlar](../../reports/vehicle-d.json).

## Oyunda deneme

T panelindeki Temas listesinden D · Tek ışın, D · Beş ışın veya D · Küre seçin. D seçenekleri deneysel Vehicle C lastiğini açar. Denge çubuğunu açıp kapatarak aynı pist, yük ve nemde deneyin. Araç dinamikleri kutusu yay, amortisör ve denge kuvvetlerini gösterir. Mod veya çubuk değişiminden önce JSON kaydını indirin. Değişim aracı ve kayıt geçmişini sıfırlar. Lastik menüsünden Standart seçildiğinde Rapier süspansiyonu geri gelir. İlk açılışta standart sürüş kullanılır.

## Model

- Tek ışın teker merkezinden aşağı bakar. Beş ışın merkezi, lastik yayını izleyen ön ve arka örnekleri ve iki yan noktayı kullanır. En kısa geçerli mesafe seçilir. Küre, 0,43 m yarıçap ile taranır. Şasi ve sensörler sorgudan çıkarılır. Dik yan yüzeylerde normal ile yukarı ekseninin skaler çarpımı 0,35 veya altındaysa destek reddedilir.
- D modunda Rapier araç güncellemesi atlanır. Şasi ve sahne çarpışmaları Rapier'de kalır. Yay ve amortisör bağıl temas hızına göre normal darbe üretir. Dinamik desteğe karşı darbe uygulanır. Bu etkileşim için ayrı hareketli platform deneyi yapılmadı. Lastik çözümü güncel yükü kullanır.
- Yay 38.000 N/m, sıkışma 3.200 ve açılma 2.100 N·s/m. Çubuk ön 2.400, arka 1.680 N/m. Sıkışan tarafta yük artar, karşı tarafta aynı miktarda azalır. Tekerlerden biri yük taşımıyorsa aktarım yapılmaz. Tek teker sınırı 11.500 N. Kuvvet büyüklüklerinin toplamı korunur. Farklı zemin normallerinde bileşke yönü değişebilir.
- miss, en az bir tekerde geometrik isabet bulunmayan adım sayısıdır. loss, en az bir tekerin yük taşımadığı adım sayısıdır. longest, bu durumun en uzun kesintisiz süresidir. Çarpışma sorgusunun başarılı olması tek başına yük taşındığı anlamına gelmez.

## Deney düzeni

30 cm boşluk ve 16 cm basamak üzerinde 401 sorgu konumu kullanıldı. Süreler iki ısınmadan sonra on taramanın sıralanmış altıncı örneğinin sorgu başına ortalamasıdır. Bunlar CI işlemci süreleridir. 11 ayar × 3 yöntem × 4 rota = 132 kalibrasyon koşusu. Seçilen profil basamak ve slalom arasında bir deney tercihidir. Tüm rotalarda en iyi olduğu iddia edilmiyor.

Karşılaştırmada sağ ve sol basamak, kayalık, slalom, karma fren, asfalt fren ve 120 kg üst yüklü slalom var. Her koşuda 90 hazırlık ve 250 kayıt adımı, seed 84 ve 60 Hz fizik kullanıldı. Slalom ve fren başlangıcı 25 km/sa. İki nem profili ve sekiz kombinasyon ile 112 iz oluşturuldu. Standart ve Vehicle C yolları önceki sürümle, tüm yollar kendi 30/60/120 Hz komut zamanlamalarıyla karşılaştırıldı. D modunda standart araç çözücüsü çağrılırsa test durur.

## Sonuç

[Vehicle D koşusu](https://github.com/batuhanue/wildter/actions/runs/50215501660) · [112 ham iz](https://github.com/batuhanue/wildter/actions/runs/50215501660/artifacts/17191226013) · [Genel kabul](https://github.com/batuhanue/wildter/actions/runs/50146946995)

336 zamanlama koşusu kendi senaryo özetleriyle eşleşti. Standart ve C toplam 28 referans eşleşmesi verdi. Chrome'da tek ışın, beş ışın ve küre sırasıyla 180, 162 ve 168 satır dışa aktardı. Standart lastiğe dönüldüğünde denge kontrolü devre dışı kaldı.

Tek ışın 401 konumda 39 geometrik destek kaçırdı. Beş ışın ve küre boşluğu geçti. Sorgu başına süreler aynı sırayla 2,71 / 8,64 / 6,36 mikrosaniye. Örnekleme başarısı hareketli aracın yerle teması koruyacağını garanti etmedi.

| Islak koşul | Sağ basamakta yüksüz adım | Kayalıkta yüksüz adım | Slalom tepe yatış ° | 120 kg yüklü yatış ° | Karma fren tepe yön sapması ° |
|---|---:|---:|---:|---:|---:|
| Standart | 5 | 9 | 0.25 | 0.27 | 5.14 |
| Vehicle C | 0 | 3 | 2.06 | 2.31 | 59.34 |
| Tek ışın | 1 | 6 | 2.90 | 3.86 | 59.34 |
| Tek ışın + çubuk | 7 | 6 | 2.56 | 3.39 | 59.18 |
| Beş ışın | 27 | 15 | 1.19 | 1.75 | 60.77 |
| Beş ışın + çubuk | 32 | 15 | 1.07 | 1.50 | 60.77 |
| Küre | 0 | 13 | 2.68 | 3.56 | 58.59 |
| Küre + çubuk | 8 | 13 | 2.40 | 3.13 | 58.57 |

Küre ve çubukla slalomda yatış azaldı, aynı ayar sağ basamakta 8 adım yük kaybı getirdi. Beş ışın geometrik boşluğu yakalasa da yük kaybı daha uzundu. Karma frenlemede temas yöntemini değiştirmek tek başına C sapmasını düzeltmedi. Bu sonuç tek başına temel nedeni kanıtlamaz. Deneysel modeli varsayılan yapmadan önce birleşik frenleme ve kayma ayrıca incelenmeli.

Yerel donanım serisi ortam değişiminde yarıda kaldığı için FPS sonucu yayımlanmadı. Mobil, uzun sürüş ve oyuncu değerlendirmesi açık.

## Tekrar

Node 24 ve Chrome ile tam geçmişe sahip temiz kopyada çalıştırılır.

```sh
npm ci
npm run build
npm test
npm run soak
npm run ui -- --benchmark
mkdir .vehicle-d-base
git archive a1d9f8d67d5bd7ea426af6dea95fb72bfcb7e9a3 src | tar -x -C .vehicle-d-base
node tests/vehicle-d/probe.mjs
node tests/vehicle-d/sweep.mjs
node tests/vehicle-d/compare.mjs
node tests/vehicle-d/browser.mjs
```
