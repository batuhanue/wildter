# Vehicle C/D • Fren dengesi

Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6 T02/T03/T06/T08 ve 8 C–D, Terrain Roadmap v1 §§5, 8–9 TI-02/03 ve ADR 0002. Referans 8b68e4a, test edilen sürüm a1e0019. Standart Rapier sürüşü varsayılan kaldı.

- [Fren kabulü](https://github.com/batuhanue/wildter/actions/runs/50216513699) 62 önce/sonra çifti ve 124 iz, sıfır karşılaştırma hatası. 76 Vehicle C, 112 Vehicle D izi ve iki modun tarayıcı kontrolleri geçti.
- [Genel kabul](https://github.com/batuhanue/wildter/actions/runs/50216513655) 24/24 Node, derleme, hızlandırılmış fizik, CPU, WebGL, kurtarma ve çevrimdışı kayıtlar geçti. Ayrı endurance işi atlandı.
- Islak asfalt–çamur, 25 km/sa, deneysel C. Tepe yön sapması 59,34° → 5,08°, kilitli adım 67 → 0. Duruş yolu 4,81 → 9,95 m, en yüksek yanal yer değiştirme 19,5 → 33,1 cm. Denge kazancı duruş mesafesini uzattı. Varsayılan kullanıma geçiş önerilmedi. Yeni fiziksel cihaz, mobil ve uzun sürüş ölçümü yok.

## Uygulama

T panelinde deneysel lastik veya D temas yöntemlerinden birini seçin. Araç dinamikleri altında teker başına fren talebi azaltımı ve kilit önleme alt adımları gösterilir. JSON alanları brakeProfile, pressureReductionN ve patch.releases. Azaltım N cinsinden kuvvet eşdeğeridir.

Mevcut teker yükleri aynı fizik adımında hazırlanır. Yüksek tutuşlu tarafta izin verilen fren talebi karşı tekerin kapasitesi artı kapasite farkının ön aksta %26, arkada %6 payıyla sınırlanır. Havadaki karşı teker frenlemeyi kesmez. 0,75 m/s üzerindeki hızlarda %23 kayma hedefiyle fren torku azaltılır. Yanal kuvvete elipsin yanal kapasitesinin en fazla %88'i ayrılır. Boyuna kuvvet kalan alanla sınırlıdır. Direksiyona veya şasiye ek yönlendirme kuvveti uygulanmaz.

## Islak karma zemin

25 km/sa başlangıç, yüksüz, düz direksiyon ve tam fren. Yol, yatay hız ilk kez 0,1 m/s altına inene kadar araç merkezinin izlediği yatay mesafedir. Eski raporlardaki yalnız Z yer değiştirmesiyle farklılık gösterebilir. Bir fizik adımında en az bir teker kilit adayı ise o adım bir kez sayılır.

| Profil | Tepe açı ° | Kilitli adım | Duruş yolu m | Yanal sapma m |
|---|---:|---:|---:|---:|
| Standart | 5,14 → 5,14 | 0 → 0 | 3,89 → 3,89 | 0,09 → 0,09 |
| Vehicle C | 59,34 → 5,08 | 67 → 0 | 4,81 → 9,95 | 0,20 → 0,33 |
| D tek ışın | 59,18 → 5,07 | 67 → 0 | 4,81 → 9,95 | 0,19 → 0,33 |
| D beş ışın | 60,77 → 4,90 | 69 → 0 | 4,81 → 10,03 | 0,21 → 0,32 |
| D küre | 58,57 → 5,05 | 67 → 0 | 4,81 → 9,96 | 0,19 → 0,33 |

28 ayar tarandı. Islak C için %23 kayma hedefinde ön/arka 0,70/0,18 ayarı 9,75° ve 6,99 m verdi. İki tarafı tam eşitlemek 0,06° ve 13,63 m verdi. Seçilen ayar standart modelin açısına yakın kaldı. Duruş mesafesi ve yanal kayma hâlâ açık risk.

120 kg üst yük ve aracı 180° çevirerek yapılan ters yüzey denemeleri dahil 24 deneysel karma çiftte kilitli adım sıfırlandı. Islakta tepe sapma 4,90–5,13°, kuruda 3,54–3,73°. 30/60/120 Hz giriş zamanlamaları aynı 60 Hz fizik özetini üretti. Deney için kabul sınırları eski sapmanın dörtte birinin altı, sıfır kilitli adım, en fazla 0,60 m yanal sapma ve 12 m duruş yoluydu. Bunlar gerçek yol güvenliği ölçütleri değildir.

Vehicle D'nin önceki sürümle birebir eşitlik kontrolünden yalnız deneysel controller stop ve split fren izleri çıkarıldı. Bu iki davranış önce/sonra testiyle sınandı. Zamanlama ve standart sürüm denetimleri korundu. Yerel Node 24 koşusunda 17.600 motorsuz tek teker kombinasyonunda enerji artışı veya tolerans dışı elips aşımı görülmedi.

## Tekrar

Node 24 ve tam Git geçmişiyle temiz klonda çalıştırın. Genişletilmiş C/D testlerinin komutları .github/workflows/brakes.yml içindedir.

```sh
npm ci
npm run build
npm test
mkdir .brake-base
git archive 8b68e4a51bf2f3a230b17c4e4ea43522433894fe src | tar -x -C .brake-base
node tests/brakes/sweep.mjs
node tests/brakes/compare.mjs
```
