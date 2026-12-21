# Çamlıgöl’de tekerlek izleri

## Oyunda deneme

[Çamurlu yolda başla](https://wildter.vercel.app/?at=-700,-650). Oyna düğmesine bas, I ile motoru çalıştır ve aracı birkaç metre ilerlet. Önce kuru zeminde sür, sonra Y ile nemli ve yağmurlu yüzeye geç. Aynı kanala geri gir ve aracın eğimini kontrol et. [Yağmurlu başlangıç](https://wildter.vercel.app/?weather=rain&at=-700,-650) aynı yolu kullanır. Kayıt için yaklaşık iki saniye bekle ve aynı tarayıcı profilinde sayfayı yenile. Gizli pencere kapandığında tarayıcı kaydı silebilir.

## Hangi değer nereden geliyor?

- [GIANTS geliştirici röportajı](https://www.farming-simulator.com/newsArticle.php?country=ie&lang=en&news_id=569) 12,5 cm ızgara ve seyrek depolamayı anlatıyor. Wildter 25 cm kullanıyor. Her 32 m parçada değişen noktalar yerel sıra numarası ve işaretli milimetre olarak saklanıyor. Bir kayıt çifti dört bayt. Bu sayı dosya sistemi ve çalışma belleği maliyetini içermiyor.
- [Project Chrono SCMTerrain](https://api.projectchrono.org/10.0.0/classchrono_1_1vehicle_1_1_s_c_m_terrain.html) içindeki GetModifiedNodes ve etkin bölge yaklaşımı yerel güncellemelere örnek oldu. Wildter'ın teker modeli oyun için kalibre edilen bir yaklaşım. SCM denklemleri ve gerçek toprak ölçümleri kullanılmadı.
- [THREE.Terrain](https://github.com/IceCreamYou/THREE.Terrain) malzeme karışımı için incelendi. Projenin mevcut yükseklik karışımı, normal, pürüzlülük ve paralaks katmanları korunuyor. TerraWorks videosundaki dökülen malzeme ve yağmur görsel referans olarak kullanıldı. Uygulamanın kendi algoritması doğrulanamadı.

## Simülasyon

Ana harita 2 × 2 km. Değişmeyen yüzey 2,5 m aralıklı yükseklik verisini kullanır. Yük, lastik genişliği, hız, kayma, yön, nem ve yüzey türü tekerin etkisini belirler. Taban pozitif, kenar birikintisi negatif derinlik taşır. Bir tekerlek izinin derinliği iki kez süspansiyondan çıkarılmaz. Rapier'in isabet ettiği gerçek üçgen, araç ve diğer cisimlerin ortak temas yüzeyidir. Yumuşak zeminde yokuş desteği gaz verildikçe 0,4 saniye içinde kademeli serbest kalır.

Asfalt ve kaya sabit kalır. Kar ve göl kıyısındaki kum, çayırın yerel alt türleridir. Çamur, sığ su, toprak, çayır ve çakıl farklı oranlarda şekil değiştirir. Islak kanaldaki ek su derinliği izin %65'i ile sınırlıdır ve 8 cm'yi aşmaz. Bu miktar çekişi azaltır. Suyun eğimde akışı, kuruma, erozyon ve toprak kütlesinin korunumu simüle edilmez. Çamur parçaları ve sıçrayan su görsel parçacıklardır.

| Katman | Uygulama |
| --- | --- |
| Çarpışma | 40 m sabit sayfalar. Araç ve oyuncu etrafında 3 × 3 sayfalık bölgelerde yalnız değişen 2,5 m kareler 25 cm'ye bölünür. Kirlenen sayfalar altı fizik adımında bir yenilenir. |
| Görüntü | Sekiz metreye yuvarlanan merkezden her eksende ilk 24 m boyunca 25 cm, 24–36 m arası 50 cm, 36–48 m arası 1 m. Kenarda kabartı yumuşar. Dışarıda 192 m genişliğindeki doku penceresinin sonuna kadar normal ve renk izleri devam eder. |
| Depolama | IndexedDB içinde harita tohumu ve şema sürümüyle ayrılan kayıt. 7 × 7 parça ve bekleyen değişiklikler bellekte kalır. Depolama engellenirse bu oturumdaki izler bellekte tutulur. |
| Ağ | M1 konum doğrulamasından sonra aracın 5 m çevresinden bildirim başına en çok 64 mutlak nokta. Odada en son güncellenen 96 parça, oyuncu başına 5 × 5 ilgi alanı ve yayın başına en çok 128 nokta. |

Kayıtlar aynı nokta için daha derin kanalı, kanal yoksa daha yüksek kenarı korur. Tekrar gelen paket ikinci kez çukur açmaz. Yoğun trafikte sınırlı kuyruklar eski güncellemeleri düşürebilir. Oda belleği sunucu yeniden başlarsa kaybolur. Sunucu oyuncunun bildirdiği temasın fiziksel doğruluğunu yeniden hesaplamaz. Önceki M1 sunucusu ek alanı yok sayar. Paylaşım için ayrı WebSocket sunucusu da bu sürümle çalışmalıdır.

## Tekrar

- `npm ci` ve `npm run build` ile varlıkları, tipleri ve üretim paketini kontrol et.
- `npm test` ile regresyon ve zemin testlerini çalıştır. `node --test tests/soil.test.mjs` sadece zemin ve oda testlerini çalıştırır.
- Playwright Chromium yüklüyken `node tests/soil-browser.mjs` WebGL ve sayfa yenileme denetimini ayrı tarayıcı profilinde çalıştırır. Tarayıcı sürücüsü oyun için 5189 numaralı yerel portu açar.
- Laboratuvar `?world=lab` ile ayrı kalır. Orada deformasyon ve zemin kaydı etkin değildir.
