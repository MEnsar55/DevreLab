# DevreLab

Devreni metinle yaz; çizilsin, kablolansın, çalışsın, test edilsin, PCB'si üretilsin.

**English:** Write your circuit as text; DevreLab draws, wires, simulates and tests it, then makes the PCB. Connect your own AI key (Gemini, Claude, OpenAI, OpenRouter or a local server) and describe the circuit you want. The whole app is available in English. [Download for Windows](https://github.com/MEnsar55/DevreLab/releases/latest) · [AI guide](docs/AI_GUIDE.md) · [License](#lisans)

![Trafik ışığı devresi simülasyonda çalışıyor](docs/gorseller/devre.png)

| | |
|---|---|
| ![PCB görünümü](docs/gorseller/pcb.png)<br>Otomatik yerleşen ve yolları çizilen PCB | ![3B görünüm](docs/gorseller/3b.png)<br>Aynı devrenin 3B görünümü |
| ![Sistem görünümü](docs/gorseller/sistem.png)<br>Devre kendi kutusunda, simülasyonla canlı | ![Dağıtılmış görünüm](docs/gorseller/dagit.png)<br>Kapak, parçalar ve kutu ayrılmış hâlde |
| ![Breadboard kurulumu](docs/gorseller/breadboard.png)<br>Devrenin breadboard'a kurulumu, adım adım | ![Baskı denetimi](docs/gorseller/denetim.png)<br>Sipariş öncesi baskı denetimi |
| ![Osiloskop](docs/gorseller/osiloskop.png)<br>NE555 devresi ve osiloskop | ![English interface](docs/gorseller/english.png)<br>İngilizce arayüz / English interface |

```devre
uno = arduino-uno
r1 = direnc 220
led1 = led kirmizi

uno.13 > r1 > led1 > uno.GND
```

Bağlantı işareti `>`; eski `->` ve `→` de okunur.

## Başlatma

**Masaüstü (Windows 10/11):** [Sürümler](https://github.com/MEnsar55/DevreLab/releases/latest) sayfasından `DevreLab-Kurulum-….exe` dosyasını indirip çalıştır. Yönetici izni ve Node.js gerekmez. `.devre` uzantılı projeler çift tıklayınca açılır; `.md` ile içeriği aynıdır. Program imzasız olduğu için Windows SmartScreen uyarısı çıkabilir. Windows'un kendi WebView2 bileşenini kullanır; eksikse kurulum indirir.

Kurulum dosyasını yeniden üretmek için Node.js, [Rust](https://rustup.rs) ve Visual Studio C++ Derleme Araçları gerekir: `npm install`, `npm run kurulum`.

**Tarayıcı:** `DevreLab.bat` (Node.js gerekir). Geliştirme: `npm run dev`. Masaüstü ve tarayıcı sürümleri verilerini ayrı saklar; projeyi dosya olarak kaydedip diğerinde aç.

## Dil

Sağ üstteki **EN / TR** düğmesi arayüzü değiştirir; ilk açılışta bilgisayarın dili kullanılır. Devre metni, senaryo ve kart tanımları iki dilde de yazılabilir (`direnc` ya da `resistor`, `kontrol led1 yanıyor` ya da `check led1 on`), dosyalar her iki dilde açılır.

Kaynaktaki metinler Türkçedir. Yeni bir metin ekleyince İngilizcesini `src/core/en.txt` dosyasına `Türkçe ⇒ İngilizce` satırı olarak yaz; eksik kalırsa `npm test` hangisi olduğunu söyler. Devre dilinin sözcükleri `src/core/ingilizce.ts` içindedir. İngilizce ekran denetimi: `node scripts/dil.mjs`.

## Yapay zekâ ile kullanım

**API anahtarınla (uygulamanın içinden):** **Yapay zekâ → Yapay zekâ ile yap**. Sağlayıcını seç (Google Gemini, Claude, OpenAI, OpenRouter ya da Ollama gibi OpenAI uyumlu kendi sunucun), anahtarını yapıştır, istediğin devreyi yaz. Gelen devre doğrudan açılır, denenir; hata çıkarsa yapay zekâya bildirilip en çok iki kez düzelttirilir. Açık devreyi değiştirtmek de mümkündür; parçaların yeri korunur ve tek tıkla geri alınır.

- Anahtar masaüstünde Windows Kimlik Bilgileri Yöneticisi'nde, tarayıcıda yalnız o sekme açıkken durur; proje dosyasına yazılmaz. İsteğin (değiştirirken açık proje de) seçtiğin sağlayıcıya gider; ücreti ve kotası oradaki hesabına aittir.
- Rehber uzundur: yerel modellerde bağlamı en az 32.000 token yap.

**Anahtarsız (herhangi bir sohbet uygulamasıyla):**

1. Uygulamada **Yapay zekâ → Rehberi kopyala** (dosya hâli: `docs/YAPAY_ZEKA_REHBERI.md`).
2. Rehberi yapay zekâya ver, istediğin devreyi anlat.
3. Gelen `.md` dosyasını uygulamaya sürükle, **Yanıt dosyasını aç** ya da **Yanıtı panodan yapıştır**. Dosyanın önündeki ve sonundaki sohbet cümleleri, dış kod çerçevesi ve ilgisiz bloklar ayıklanır; kurallar rehberin **Yanıt biçimi** bölümündedir.
4. Sorun çıkarsa **Projeyi sorunlarıyla kopyala** ile yapay zekâya geri ver.

## Neler var

| Bölüm | Kapsam |
|---|---|
| Devre dili | Zincir, liste, toplu bağlantı, hat; satır numaralı hata ve öneri |
| Otomatik çizim | Yerleştirme ve birbirinin üstüne binmeyen dik açılı kablolar, otomatik şema |
| Devre çözücü | Düğüm analizi + Newton; diyot, transistör, MOSFET, op-amp, 555, motor, RC/RL |
| Kod | Derleyici kurmadan Arduino C++; 16/32 bit davranışı, kesme, PWM, I2C, seri haberleşme |
| Python | Raspberry Pi'de gpiozero/RPi.GPIO, ESP32 ve Pico'da MicroPython |
| Wi-Fi | HTTP istekleri (isteğe bağlı gerçek internet), kartın web sayfası uygulama içinde, ArduinoJson |
| Kartlar | Arduino (Uno, Nano, Mega, Pro Micro, Nano Every, Nano ESP32), ESP32, S2, S3, C3, C6, ESP8266, D1 mini, ESP32-CAM, XIAO, Pico ve Pico 2, RP2040-Zero, STM32, Deneyap, Raspberry Pi |
| Modüller | RFID, LoRa, nRF24L01, GPS, BLE, RS485; renkli TFT ekranlar, NeoPixel; renk, CO2, toz, lidar, termokupl, pusula, akım sensörleri; röle kartları, motor ve adım sürücüler, MP3, pin çoğaltıcılar, güç kartları. TFT'nin dokunmatiği fareyle çalışır, telsizlerin menzili mesafe ve duvara göre değişir. Sık kullanılan Arduino kütüphaneleriyle, gerçek veri yolu üzerinden çalışır; yanlış kablo söylenir |
| Kamera | ESP32-CAM'in gördüğünü sen seçersin: deneme görüntüsü, kendi fotoğrafın ya da bilgisayarının kamerası. Kod gerçek JPEG alır, kartın web sayfasında gösterir |
| Bluetooth ve SIM | HC-05/HC-06, ESP32'nin kendi Bluetooth'u (BluetoothSerial, BLE) ve SIM800L. **Telefon** sekmesinden bağlan, yaz, SMS at, ara; masaüstünde QR kodla aynı ekran gerçek telefonunda açılır. Kodunda aranan komutlar kendiliğinden düğme olur. SIM modülünün 2 A'lık darbeleri devreye gerçekten yüklenir, yetersiz besleme söylenir |
| Denetim | Kısa devre, dirençsiz LED, aşırı akım/gerilim, ortak GND, dizi taşması…; bir kısmı tek tıkla düzelir |
| Senaryo | Devreyi kendiliğinden sınayan testler |
| Ölçüm | Osiloskop, seri çizici, canlı değişkenler, kablo gerilimleri |
| Gerçek kart | USB'den tek tuşla yükleme (Arduino, ESP32/8266, Deneyap, Pico; STM32 için ST-Link), Türkçe derleme hataları, gerçek seri monitör |
| PCB | Otomatik yerleşim ve yol, hattın akımına göre yol genişliği, daha iyi yerleşim arama, elle çizim (canlı kural denetimiyle), SMD, toprak ve güç alanları, yazı, montaj deliği; siparişten önce baskı denetimi, akım ve ısı haritası; Gerber X2, delik, malzeme ve dizgi listesi, evde baskı |
| Breadboard | Devrenin breadboard'a kurulmuş hâli: hangi bacak hangi deliğe, hangi kablo nereden nereye; adım adım kurulum, gereken kablolar, simülasyonla canlı. Parçalar gerçek boyundadır; `@` ile kendin dizdiysen dizilimin korunur |
| 3B | Devre, breadboard ve PCB, simülasyonla birlikte canlı; **Taşı** ile parçaları ve kabloları fareyle yerleştirme; kart GLB ve STL olarak dışa aktarılır |
| Sistem | Kartı, motorları ve algılayıcıları kendi 3B gövdenin (STEP, STL, GLB) içine yerleştirme ve gerçek görünüşüyle görme; dağıtılmış görünüm, adım adım montaj, baskı tablası; gövde–gövde ve parça–gövde çarpışması eklemin bütün aralığında, başladığı açıyla; kapalı soket, ulaşılmayan vida, sıcak parça ve duvardan geçen kablo denetimi; kablo boyu, kesiti, kesim listesi, açı–boşluk tablosu |
| Güç | Her besleme hattının ortalama ve en yüksek akımı, kaynağın payı, pil süresi, gereken PCB yolu |
| Malzeme | Alınacak ürün, mağaza, TL fiyat, elindekiler, muadiller ve toplam; CSV olarak iner |

## Baskıya hazır PCB

![Baskı denetimi](docs/gorseller/denetim.png)

- **Güç dağıtımı:** 0,8 A üstü hatlar çevrelerindeki boş bakıra yayılır, sıkışan hat öbür yüze de geçer, yüklü geçişin yanına yenileri konur, dar kalan GND'nin iki yüzü dikilir.
- **Akım ve ısı:** Kartın gerçek bakırı (yol, geçiş, ped, alan) direnç ağı olarak çözülür. Her hattın akımı, en dar yerin sınıra oranı, yüklere kadar gerilim düşümü ve kartın ısı haritası gösterilir.
- **Baskı denetimi:** Bağlantı, aralık, akım, sıcaklık, konnektör, besleme kondansatörü, üretici sınırları, lehim köprüsü ve montaj deliği denetlenir. Üretim dosyaları geri okunup devreyle karşılaştırılır. Önerilerin çoğu tek tuşla düzelir.
- **Paket:** Gerber X2, iş dosyası, delik dosyaları, malzeme listesi ve sipariş bilgileri; yüzey montaj parça varsa dizgi dosyaları da.

## Gövde çizme

STL dosyan yoksa gövdeyi DevreLab'da çiz: **Sistem → Yeni gövde çiz**.

- **Karta göre kutu:** PCB'ne ya da seçtiğin karta göre kutuyu kapağı, vida ayakları, soket açıklıkları ve havalandırmasıyla hazırlar. Ekran, düğme, LED, mil ve sensörler için kapağı, kabloyla bağlanan parçalar için en yakın duvarı açar; yönünü bilmediği sensörü söyler. Pil, servo, ekran ve sensör gibi kablolu parçaları da alır: ağır olanlar tabanda yuvasına, dışarı bakanlar kapağın altındaki çerçevesine oturur. Devre değişince **Var olan kutuyu yenile**: senin eklediğin satırlar korunur.
- **Karttan al:** kendi çizdiğin gövdeye, içindeki kartın istediği fiş deliklerini, vida ayaklarını ve pencereleri tek tıkla ekler.
- **Hepsine yer bul:** parçaları kendi gövdenin (çizim ya da STL) tabanına, birbirine ve direklere değmeden dizer.
- **Fareyle:** paletten şekli seç, gövdenin yüzüne tıkla; turuncu noktalardan tutup boyutlandır, oklarla ya da şekli tutup sürükleyerek taşı. Başka şeklin kenarına ve ortasına yapışır, kılavuz çizgisi görünür (Alt kapatır). *Çizim* ile köşelere tıklayarak serbest biçim çizilir. Kendi STL dosyana da delik ve yazı eklenir.
- **Birden çok şekil:** Shift ile tıklayıp seç; hizala, eşit aralıkla dağıt, birlikte taşı, aynala, çoğalt.
- **Zor işler hazır:** vida dişi (dış ve iç), geçmeli kapak tırnağı, yol boyunca boru ve kulp, biçim değiştiren geçiş, birleşen kenarları yuvarlama, köşe başına yarıçap, dişli. Vidalı kavanoz, tırnaklı kutu, fan adaptörü gibi hazır gövdeler kapağıyla gelir.
- **Kısayollar:** G taşı, R döndür, ok tuşları 1 mm (Shift ile 0,1), Ctrl+D çoğalt, Delete sil, M ölç, Esc vazgeç. Tutamaçta Shift ince ayar, Alt iki yana büyütür.
- **Ölçüler birbirine bağlanabilir:** `duvar = 2` yazıp her yerde `duvar` kullan; `kullan kutu` satırı kapağa kutunun ölçülerini verir.
- **Baskı ve CAD:** 3MF, STL ya da CAD programları için STEP olarak alınır. STEP'te düzlem, silindir, koni, küre ve kavisler gerçek yüzeydir, delikler yazdığın çaptadır; dosya yazıldıktan sonra geri okunup hacmi karşılaştırılır, tutmazsa daha sade yüzlerle yeniden yazılır. Gövde her zaman kapalıdır; ince duvar, ayrı parça, boşa giden delik ve destek isteyen yüzeyler gösterilir. **Baskı tablası** gövdeleri en az destek isteyecek yönde yazıcının tablasına dizer, yaklaşık filamenti söyler.
- **Montaj:** parçaların hangi sırayla, kaç vidayla takılacağını adım adım gösterir; **Dağıt** her şeyi ayırıp içini gösterir. Hazır örnek: **Kutulu Mesafe Ölçer**.

```sekil kutu
duvar = 2
kutu 80,60,30 yuvarla=4 kalinlik=duvar acik=ust
ayak M3 h=5 @ 0,0,duvar tekrar=2x2 ara=64,44
pencere usb-c yuz=sol
```

## 3B gövdeye yerleştirme

**Sistem** sekmesinde gövde dosyanı aç, parçaları fareyle taşı ya da `sistem` bloğuna yaz; ikisi aynı metni değiştirir. Hazır örnek: **Robot Eklemi (3B gövde)**. Gövde dosyası projenin içine yazılmaz, yalnız yolu tutulur; dosya yoksa proje yine açılır ama denetim "denetlenemedi" der ve komut satırı 1 döner.

CAD programından STEP ver: ölçü birimi dosyanın içindedir, yüzeyler en çok 0,03 mm sapmayla açılır. Montaj dosyasındaki parçaları tek gövde ya da ayrı gövdeler olarak ekleyebilirsin (`govde kol dosya=robot.step parca="On kol"`); ayrı gövdeler arasına eklem konur. STEP şekil düzenleyicisinde de açılır, üstüne delik ve ayak eklenir.

Her dosya kendi sıfır noktasıyla gelir: gövdeyi panelde adına tıklayıp fareyle ya da `konum=0,0,-120 don=0,90,0` yazarak yerine oturt. Mil ve yatak için eklem satırına `muaf=6` yaz. Eklem açıları sabit adımla denenmez: her duruşta gerçek boşluk ölçülür, uçtaki nokta o boşluktan fazla ilerletilmez; boşluk kalmayan yerde adım tek eklemde 1 mm, çok eklemde en çok 3 mm'dir. Süre yetmezse kullanılan adım uyarıyla yazılır.

## Komut satırı

```
npm install
npm run komut
node dist-cli/devrelab.mjs --help
```

| Komut | İş |
|---|---|
| `denetle proje.md` | Devre, kod, güç ve yerleşim hataları |
| `calistir proje.md` | Senaryoyu koşar; başarısızsa çıkış kodu 1 |
| `pcb proje.md --cikti kart` | Baskı denetimi, akım ve ısı özeti; Gerber, delik, malzeme listesi, GLB, STL. `--duzelt` önerileri projeye yazar |
| `malzeme` · `guc` · `sistem` | Alışveriş toplamı · akım payları · çarpışma ve kablolar (`--cikti` ile `kablolar.csv` ve `aciklar.csv`) |
| `sekil proje.md --cikti baski` | Çizilen gövdelerin ölçüsü, denetimi, STL, 3MF ve STEP dosyaları |
| `goruntu proje.md --gorunum sistem --aci 35,25 --boyut 1920x1080` | Resim (Chrome ya da Edge gerekir) |
| `parcalar --ara vana` · `rehber` | Parça ve pin adları · yapay zekâ rehberi |

Hepsinde `--json` ve `--en` vardır; İngilizce komut adları da çalışır (`check`, `run`, `system`…). Çıkış kodu: 0 sorunsuz, 1 hata ya da bulunamayan gövde dosyası, 2 yanlış kullanım.

## Gerçek karta yükleme

**Karta yükle** sekmesi masaüstü sürümünde çalışır (`src-tauri/src/kart.rs`, kart eşlemeleri `src/core/yukle.ts`). Derleyici uygulamayla gelmez: ilk kullanımda Arduino'nun resmî `arduino-cli` aracı (sabit sürüm, SHA-256 ile doğrulanır) ve yalnız seçilen kart ailesi iner.

- ESP32'nin resmî dizini 11 çipin dosyalarını birlikte kurar (yaklaşık 2,4 GB). DevreLab dizinden kullanılmayan çip ve hata ayıklama araçlarını çıkarıp yaklaşık 0,6 GB indirir. Kalan dosyaların adresi ve doğrulama özeti değişmez.
- Derleyiciler Türkçe harfli klasörlerde çalışmadığı için kurulum yeri buna göre seçilir ve değiştirilebilir (`…\DevreLab-Araclar`). O klasörü silmek her şeyi kaldırır.
- Kodun kullandığı kütüphaneler Arduino kütüphane listesinden kendiliğinden kurulur.
- MicroPython ve Raspberry Pi kodları buradan yüklenmez.

## Paketler ve sunucu

Kartlar, sensörler ve modüller `public/paketler/*.md` dosyalarıdır; aranınca ya da devrede adı geçince iner. Paket, parçanın pinlerini, davranışını, görünüşünü ve Arduino kütüphanesinin benzetimini birlikte taşır; yazım kuralları [yapay zekâ rehberinde](docs/YAPAY_ZEKA_REHBERI.md#listede-olmayan-parça). Yeni paket eklemek için dosyayı koyup `npm run paketler` çalıştır. Sunucu sıradan bir statik sitedir; `.github/workflows/yayin.yml` elle başlatılınca GitHub Pages'e ücretsiz yayınlar. Başka bir adres için derlemede `VITE_PAKET_URL` ver.

Deneyap kartlarının pin sırası resmî [deneyapkart/fritzing-parts](https://github.com/deneyapkart/fritzing-parts) deposundan, GPIO eşlemesi [arduino-esp32](https://github.com/espressif/arduino-esp32) çekirdeğinden alınmıştır. Öteki kartların GPIO eşlemesi [arduino-esp32](https://github.com/espressif/arduino-esp32), [arduino-pico](https://github.com/earlephilhower/arduino-pico) ve [ArduinoCore-avr](https://github.com/arduino/ArduinoCore-avr) çekirdeklerinden, pin sıraları üreticilerin pin şemalarından ve [wokwi-boards](https://github.com/wokwi/wokwi-boards) ölçülerinden doğrulanmıştır.

## Bilinen sınırlar

- Paketlerdeki modüller kütüphanenin sık kullanılan işlevlerini benzetir. ESP32-CAM'de `esp_http_server` ile kesintisiz video yayını yoktur; fotoğraf `WebServer` ile sunulur. Telsizlerin menzili, açık alan ve duvar için tipik değerlerle hesaplanır; gerçek yerde ölçmeden kesin sayma.
- Kod, işlemci komutu düzeyinde değil dil düzeyinde çalıştırılır; mikrosaniyelik zamanlama yaklaşıktır.
- `template`, `std::vector`, FreeRTOS ve listede olmayan kütüphaneler desteklenmez. Python tarafında numpy, asyncio, threading, socket ve dosya işlemleri yoktur.
- Wi-Fi yalnızca HTTP içindir; MQTT ve WebSocket yoktur. Bluetooth ve SIM tarafında karşı uç DevreLab'ın telefonudur: gerçek bir baz istasyonuna ya da gerçek Bluetooth yayınına çıkılmaz, iki modül birbirine bağlanamaz, aramada ses taşınmaz. Raspberry Pi'nin Linux'u değil, GPIO kullanan Python programları benzetilir.
- Sensör kütüphaneleri (BME280, MPU6050, RTClib, HX711, IRremote, INA219, PCA9685…) gerçek arayüzleriyle yeniden yazılmıştır; en sık kullanılan işlevleri içerir. ACS712 akımı devreden değil sürgüden alır.
- `tests/dogruluk.test.ts` RC, RLC, 555, bölücü ve op-amp sonuçlarını formülle karşılaştırır (sapma %1'in altında). Diyot ve transistör değerleri tipiktir; parçadan parçaya değişir.
- Mega'nın çift sıralı yan başlığında iç sıranın kabloları dış pinlerin üstünden geçer.
- Mega, ESP32 DevKit ve NodeMCU'nun PCB pin aralıkları üreticiye göre değişir; üretimden önce elindeki kartla ölç.
- Sistem denetimi parçaları kutu, kabloları düz parçalar olarak ele alır; esneme ve üretim payı hesaba katılmaz. Çarpışma sayılması için 0,15 mm'den fazla iç içe geçme gerekir. "Tahmini ölçü" yazan parçayı kumpasla ölçüp `olcu:` ile düzelt.
- Çizilen gövdede kenar yuvarlama kutu, silindir, altıgen ve içe girintisi olmayan çizimlerde yapılır; şekillerin birleştiği kenar `dip` ile her açıda yuvarlanır; yarıçap sığmıyorsa küçülür ve söylenir. Vida dişi yazıcıda M5 altında çıkmaz; tek tıkla ısıl somun ya da vida deliğine çevrilir. Filament miktarı yaklaşıktır. Gerçek görünüşteki modeller ölçüye göre ayarlanmış temsildir. STEP çıktısında vida dişi, geçişli şekil ve eğik birleşimin kavisi küçük yüzlerden oluşur. Yazıcının geçme payını **Deneme parçası** ile ölç. Vida ve soket ölçüleri standart değerlerdir; yazıcının payına göre bir deneme parçası bas.
- Güç hesabındaki akımlar tipik değerlerdir; motorların kalkış akımı modele göre değişir.
- PCB akım hesabı bütün yüklerin aynı anda en yüksek akımı çektiğini sayar. Isı haritası yalnız bakırda doğan ısıyı gösterir; regülatör ve transistör gibi parçaların kendi ısısı dahil değildir. Sınırlar IPC-2221'e göre 10 °C ısınmadır.
- `tests/gerber.test.ts` üretilen Gerber dosyalarını devreyle ayrıca karşılaştırır (kısa devre ve kopukluk), `tests/gucrastgele.test.ts` rastgele yüksek akımlı kartları zorlar. Hiçbir kart henüz bir üreticide bastırılıp denenmedi. Yine de Gerber dosyalarını sipariş vermeden önce üreticinin önizlemesinde denetle.

## Kartların internet erişimi

Varsayılan olarak kapalıdır ve her yeni projede yeniden kapanır. Ağ sekmesinden açılınca istekler, masaüstü uygulamasında ya da `DevreLab.bat` ile çalışırken bilgisayardaki küçük bir köprüden (masaüstünde `src-tauri/src/ag.rs`, tarayıcıda `scripts/ag.mjs`) geçer. Köprü yalnızca uygulamanın kendisinden istek kabul eder, ev ağındaki cihazlara ve bu bilgisayara erişmez. Uygulama bir web sitesinde yayınlanırsa köprü yoktur; yalnız tarayıcı erişimine izin veren adresler çalışır.

Kart bir web sayfası sunuyorsa **Ağ → Tarayıcıda aç** ile Chrome, Edge gibi gerçek bir tarayıcıda açılır (masaüstü sürümü, `http://kart.localhost:8042`). Sayfaya yalnızca bu bilgisayardan erişilir, simülasyon durunca kapanır. **Telefonda aç** dersen aynı sayfa ev ağına da açılır: QR koddaki rastgele anahtarı bilmeyen giremez, kapatınca ya da program bitince erişim sona erer. Kart hem kendi ağını kurabilir (`WiFi.softAP`) hem var olan bir ağa bağlanabilir (`WiFi.begin`).

## Neden TypeScript?

`node scripts/olcum.mts` ile ölçüldü: tipik devrede 1 saniyelik simülasyon yaklaşık 85 ms, 61 parçalı devrede 475 ms sürer (AVR komut süreleri gerçeğe yaklaştırıldığı için `loop()` daha çok döner). Darboğaz dil değil algoritmaydı; seyrek matris çözümü en ağır durumu 4 kat hızlandırdı. İleride yüzlerce düğümlü devreler gerekirse yalnızca `src/core/sim/solver.ts` WebAssembly'ye taşınabilir, geri kalan değişmez.

## Yapı

`src/core` arayüzden bağımsız çekirdek (dil, yerleşim, çözücü, derleyici, PCB), `src/ui` arayüz, `src-tauri` masaüstü penceresi (Tauri; kullanıcı istemedikçe sunucu ve açık port yok), `tests` birim ve uçtan uca testler, `scripts/tauri.mjs` ve `scripts/tarayici.mjs` masaüstü testleri ile `scripts/karttest.mjs` (yükleme ve telefon; önce `npm run deneme-derle`), `scripts/yztest.mjs` (sahte sunucuyla yapay zekâ akışı), `scripts/etkilesim.mjs`, `scripts/pcbtest.mjs` ve `scripts/sistemtest.mjs` gerçek tarayıcı testleri.

## Yol haritası

1. HEX yükleme ve komut düzeyinde AVR benzetimi (avr8js)
2. KiCad'e aktarma
3. Parça paketleri: Deneyap modülleri, parmak izi okuyucu, Ethernet
4. Ağ üzerinden paylaşma ve ortak düzenleme

## Lisans

DevreLab'ı kendi bilgisayarında ücretsiz kullanabilir, kodunu inceleyebilirsin; yaptığın devreler senindir. Uygulamanın kopyasını ya da değiştirilmiş hâlini yayınlamak için önceden yazılı izin gerekir. Ticari ürüne dönüştürmek yalnızca hak sahibiyle birlikte, yazılı anlaşmayla mümkündür. Tam metin: [LICENSE](LICENSE). İzin için: [@MEnsar55](https://github.com/MEnsar55).

**English:** Free to use on your own computers. Publishing a copy or a modified version requires prior written permission, and commercial products are possible only together with the copyright holder. See [LICENSE](LICENSE).

Kullanılan açık kaynak parçalar / third-party components: [UCUNCU_TARAF_LISANSLARI.txt](UCUNCU_TARAF_LISANSLARI.txt) (`npm run lisanslar`). STEP okuyucusu (occt-import-js, Open CASCADE Technology) LGPL-2.1 lisanslıdır ve derlemede ayrı dosyadır; `node_modules/occt-import-js/dist` içindekini değiştirip yeniden derleyerek kendi sürümünü kullanabilirsin.
