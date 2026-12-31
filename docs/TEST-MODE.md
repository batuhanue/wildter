# Android dayanıklılık testi

Godot sürümünde **Ayarlar → Oyun → Test modu → Başlat**. Test, prologdan başlayan ayrı bir oyun oynar. Normal kayıt `save.json`, test kaydı `save-test.json` dosyasındadır. Demo parası testte kapalıdır. Ekran açık tutulur. Uygulama arka plana alınırsa test duraklar; geri gelince devam eder. Uygulama kapanırsa son dakikalık test kaydı ve en son ara raporla sürdürülür.

Bot görevleri oyun eylemleriyle ilerletir: yürüme/sürüş, envanter, barınak, su, kesme, balık, nakliye ve yapı işleri. Yol ağına göre sürer. İlerleme yoksa geri manevra yapar, sonra kurtarma uygular. Devrilme/su/fizik hatasında araçtan inip yedek aracı getirir. Görev akışından sonra köyleri, seyir noktalarını, yolları ve haritanın 120 metrelik kuru hücrelerini süresiz tarar; araç ve kamerayı değiştirir. Yakındaki kayıklarda su yüzeyi koşuları ve aralıklı GPU katman ölçümleri de yapar. Yeni turlarda ziyaret edilmemiş hücrelere öncelik verir. Testi yalnız kullanıcı durdurur.

**Bu bir dayanıklılık sürücüsüdür; bütün görevlerin hatasız oynanabildiğine dair otomatik kabul testi değildir.** Bir görev adımı 240 saniye ilerlemezse `GR-03` olayı ve gerçek sayacı kaydedilir, adım açıkça destekli geçilir. Tükenen malzemenin test düzeneğinden sağlanması `GR-04` olarak kaydedilir. Destekli görevlerin durumu `destekli`, eylemlerle bitenlerin `bitti` olur. Rapor bu ikisini ayırır. Kurtarmayla taşınan aralıklar sürülmüş mesafeye eklenmez; kapsama yalnız gerçekten bulunulan hücrelerden oluşur.

**Durdur ve rapor** testi bitirir. JSON dosyası Android 10+ üzerinde MediaStore aracılığıyla `İndirilenler/Wildter` klasörüne yazılır. Bu yol kullanılamazsa oyunun yerel klasörüne yazılır ve panoya kopyalama düğmesi sunulur. **Normal oyuna dön** normal kaydı açar. **Ara raporu kaydet** yerel test klasöründe ara rapor ve kontrol noktası oluşturur. Veriler kendiliğinden internete gönderilmez. Bu test APK’sında release hata yığınlarını da alabilmek için GDScript çağrı yığını izleme açıktır; ölçülen FPS bu maliyeti de içerir.

## Rapor

- Gerçek toplam kare/süre üzerinden ortalama FPS; sensör okuma maliyeti bu ortalamaya dahildir. Ölçüm kareleri dışındaki ayrı FPS de tutulur.
- p50/p95/p99, %1/%0,1 düşük FPS, en kötü kare, bütçe aşımı, takılmalar, CPU/GPU/oyun/fizik süreleri, pahalı kod bölümleri ve yeni shader derlemeleri.
- Görev, hareket, araç, yüzey, bölge, gün saati, hava, kamera, kalite ve sıcaklık durumuna göre ayrı histogramlar; 120 metrelik hücreler ve dakika özetleri.
- Çizim/gölge/arayüz çağrıları, üçgenler, GPU/doku/tampon belleği, RSS/PSS/yerel heap, boş RAM, nesne/kaynak/düğüm/yetim düğüm ve fizik sayaçları.
- Pil yüzdesi, sıcaklık, voltaj, anlık/ortalama akım, şarj sayacı, şarj durumu; şarjsız tüketim, tahmini güç, ısıl durum ve kısma başlangıcı. Ömür tahmini için en az yüzde 1 tüketim ve üç dakika şarjsız ölçüm gerekir.
- Dosya/satır/işlev/yığın ve durum bilgisiyle kararlı hata kodları; tekrar ve taşma sayıları; Android'in erişime izin verdiği önceki süreç kapanmaları ve bu uygulamanın son sistem uyarıları.
- Bot olayları, görev adımları, destek müdahaleleri, gerçek yol ve hücre kapsaması; sensör/raporlamanın kendi maliyeti ve önceki kesilen oturumlar.

Android'in erişime izin vermediği sensörler `null` kalır. GPU frekansı/yükü, ayrıcalık olmadan her telefonda okunamaz. CPU yüzdesi Linux `USER_HZ=100` varsayımıyla hesaplanır ve çok çekirdekte %100'ü aşabilir. Histogram 40 ms altında 0,25 ms, üstünde 1 ms çözünürlüklüdür; 2000 ms üzeri son kovaya girer. GPU timer sonucu 0 ise desteklenmiyor olabilir. Isınmanın nedenini tek başına korelasyon kanıtlamaz.

Bellekteki zaman serileri, hata çeşitleri ve en kötü kare listesi sınırlıdır. Günlük parçaları beş dakikalık atomik ara raporla birlikte korunur. Son raporda bu sınırlar ve kaydedilemeyen hata türlerinin sayısı bulunur. Bir işletim sistemi çökmesini çalışan GDScript her zaman yakalayamaz; son ara kayıt ve Android kapanma kayıtları bunun için tutulur.

## Geliştirici doğrulaması

Önce `tools/godot/README.md` ve Android workflow'u ile varlıkları hazırlayın. Node 24, Godot 4.7.2 ve Android SDK gerekir. Testleri oyuncu kayıtlarından ayrı bir `XDG_DATA_HOME` altında çalıştırın.

```sh
godot --headless --path godot res://tests/telemetry_test.tscn
godot --headless --path godot --fixed-fps 60 res://tests/bot_test.tscn -- --bot-manual --quality=low
godot --headless --path godot --fixed-fps 60 -- --bot --bot-seconds=90 --quality=low
godot --headless --path godot --fixed-fps 60 -- --bot --bot-roam --bot-seconds=90 --quality=low
```

Son iki komut son raporu yazıp çıkar. Bunlar masaüstünde fonksiyonel kontrollerdir; telefonun FPS/pil/ısı testi yerine geçmez. `--bot-manual` entegrasyon testi içindir; kullanıcı menüsünden başlayan testte kullanılmaz.

## Raporu inceleme

[Çevrimdışı rapor okuyucuyu](../tools/godot/test-report.html) bilgisayarda açıp telefondan aldığın JSON'u seçebilirsin. FPS, pil sıcaklığı, bellek ve CPU/GPU/fizik grafikleri; görev, hata kodu, pahalı bölge ve iş tabloları gösterilir. Tablo başlıkları sıralama yapar. Zaman serisi CSV olarak indirilebilir. Okuyucu bir oyun istemcisi değildir; rapor dosyalarını yerel olarak işler.
