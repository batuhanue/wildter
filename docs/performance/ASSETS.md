# G1 • Meshy kaynak envanteri

17 Aralık 2026 · Meshy v1 §1–§6 ve §9 A · [Makine çıktısı](../../reports/asset-inventory.json)

İki ZIP salt okunur açıldı. Her üyenin tipi ve boyutu sınırlandı. FBX 7400 poligon indeksleri, GLB üçgen indeksleri, konumlar, düğümler, materyal bağlantıları ve görüntü başlıkları okundu. Orijinaller değiştirilmedi ve depoya yüklenmedi. Üretim için dönüşüm onayı verilmedi.

| Ölçüm | Araç parçaları | Kasaba binaları |
|---|---:|---:|
| Kaynak | 9 FBX | 10 GLB |
| Geometri konum girdisi | 51.814 | 33.513 |
| Üçgen eşdeğeri | 99.790 | 28.113 |
| Görüntü | 36 harici PNG | 30 gömülü görüntü |
| Boyut | 2048 × 2048 | 2048 × 2048 |
| Materyal | parça başına 1 | model başına 1 |

FBX için her n köşeli yüz n−2 üçgen olarak sayıldı. Kapalı yüz işareti ve indeksler kontrol edildi. Bu sayı son GLB çıktısındaki vertex veya çizilen üçgen sayısını garanti etmez. GLB için üçgen listesi ve gerçek index sayısı kullanıldı. Sayılar model başına bir kopya içerir.

## Parça dağılımı

| Kaynak | Üçgen eşdeğeri |
|---|---:|
| Vehicle Chassis Frame | 15.697 |
| Offroad Vehicle Tire | 14.917 |
| Vehicle Roof Rack | 14.699 |
| Vehicle Front Door | 13.993 |
| Vehicle Steering Wheel | 13.931 |
| Vehicle Seat | 13.809 |
| Offroad Vehicle Body | 4.496 |
| Vehicle Tailgate | 4.359 |
| Vehicle Rear Door | 3.889 |
| Balcony Townhouse | 3.248 |
| Village Cottage | 3.055 |
| Two Story House | 2.974 |
| Village Bakery Shop | 2.876 |
| Wooden Cabin | 2.873 |
| Stone House | 2.825 |
| Village Gas Station | 2.672 |
| Village Church | 2.588 |
| Village Garage | 2.557 |
| Village Barn | 2.445 |

## Görsel entegrasyon öncesi bulgular

- **Araç ölçeği.** Gövdenin uzun ekseni ve tek lastiğin çapı yerel koordinatlarda yaklaşık 1 birim. Her ikisinin düğüm ölçeği 100. Fizik profilinde gövde 4,04 m, teker çapı 0,86 m. Parçaların ortak ölçekle hizalanacağı varsayılamaz. Lastik yerel ince ekseni Z, araç şablonunda aks X yönünde. Döndürme yönü ve pivot montaj öncesi kontrol edilmeli.
- **Maliyet.** Tek lastik 14.917 üçgen eşdeğeri, gövde 4.496. Aynı lastiğin dört kez kullanıldığı varsayımsal düzende yalnız lastikler 59.668 üçgen eder. Örnekler geometri paylaşabilir. Bu, çizim maliyetini sıfırlamaz.
- **FBX doku bağı.** Dört bağlantı DiffuseColor, NormalMap, ShininessExponent ve ReflectionFactor. FBX içindeki texture_0 adları ile yan klasörlerdeki Meshy adları birebir eşleşmedi. Video → Texture bağlantıları izlendiğinde 36 gömülü PNG'nin tamamı kendi dizinindeki tek bir PNG ile SHA-256 düzeyinde eşleşti. Dosya adı farklı olsa da görüntü baytları mevcut. Parlaklık ve yansıma kanallarını glTF roughness ve metallic olarak doğrulamadan bağlama.
- **Binalar.** On modelde de konum, normal ve UV girdileri ile baseColor, normal, metallicRoughness görüntü bağlantıları bulundu. Hepsi çift taraflı ve opak. Tanjant girdisi yok. En uzun yerel boyutlar yaklaşık bir birim. Gerçek kapı yüksekliği, geçiş boşluğu, normal yönleri ve arka yüzlerin gerekliliği henüz doğrulanmadı.
- **Bellek.** 66 görüntünün her biri RGBA8 ve 2048² açılırsa mipsiz 1.056 MiB, tam mip zinciriyle yaklaşık 1.408 MiB hesaplanır. Hesap aynı anda tüm görüntülerin açık tutulduğu bir varsayımdır. VRAM ölçümü veya mobil bütçe değildir.
- **Kapsam dışında.** Lisans ve kaynak istemi doğrulaması, Blender montajı, PBR piksel incelemesi, görsel kalite, UV taşması, gerçek ölçü, dönüştürme, KTX2/Meshopt, LOD ve runtime kabulü açık. Bitki varlığı bu iki arşivde yok. Meshy B ayrı onay gerektirir.

## Yeniden üretim

Python 3.11 ile orijinalleri değiştirmeden yeni çıktı alın.

```sh
python tools/asset_inventory.py Meshy_models_20261217_105808.zip Meshy_models_20261217_111456.zip --out test-results/g1/asset-inventory.json
```

Arşiv SHA-256 değerlerini karşılaştırın. tests/asset-inventory.test.mjs depodaki raporun yapısını ve toplamlarını denetler. CI özel ZIP dosyalarını açmaz.
