import type { PartDef } from './types'
import { LIBS } from './mcu/libspec'
import { ekOzet, KUTUPHANE_OZET } from './mcu/kutuphane'
import { WIRE_COLORS } from './dsl'
export interface Bekleyen { id: string; ad: string; en?: string; pin?: string; girdi?: string }
const T = '```'
/** Yapay zekâya verilecek rehber. Kurulu parça kütüphanesinden üretildiği için hep günceldir. */
export function rehber(parts: PartDef[], bekleyen: Bekleyen[] = []): string {
  const pin = (d: PartDef) => d.id === 'breadboard' ? 'a1…a30, …, j1…j30, `ust+` `ust-` `alt+` `alt-`' : [...new Set(d.pins.map(p => p.g === 'GND' ? 'GND' : p.n))].join(' ')
  const kat = new Map<string, PartDef[]>(); for (const p of parts) if (!p.board) kat.set(p.kat, [...(kat.get(p.kat) ?? []), p])
  const prop = (d: PartDef) => Object.entries(d.props).map(([k, p]) => p.tip === 'secim' ? `${k}=${p.sec!.join('/')}` : `${k} (${p.birim || p.tip}, varsayılan ${p.def})`).join('; ')
  return `# DevreLab Yapay Zekâ Rehberi

Bu belgeyi okuyan yapay zekâ: Kullanıcı senden bir devre istediğinde **tek bir Markdown dosyası** üret. Dosya DevreLab uygulamasına yüklenince devre otomatik çizilir, kablolar otomatik düzenlenir, kod simülasyonda çalışır ve PCB üretilebilir. Koordinat, kablo yolu veya çizim **yazma**; uygulama bunları kendisi yapar.

## Yanıt biçimi

Yanıtını bir program okur. Dosyanın dışında hiçbir şey yazma.

- İlk satır ${'`# Proje adı`'} olsun. Önüne selamlama, "İşte devren" gibi bir giriş ya da düşünme metni koyma.
- Son satır, son bloğun kapanışı olsun. Sonrasına özet, öneri ya da soru yazma.
- Kullanıcıya söyleyeceklerini (nasıl çalışır, yaptığın varsayım, güvenlik uyarısı) başlığın altına 1-4 kısa cümleyle yaz.
- Satıra özel notu yorum olarak yaz: ${'`devre`'}, ${'`senaryo`'} ve ${'`python`'} bloklarında ${'`# not`'}, ${'`cpp`'} bloğunda ${'`// not`'}. ${'`kart`'}, ${'`parca`'} ve ${'`pcb`'} bloklarına yorum yazma.
- Blok adlarını aşağıdaki tablodaki gibi yaz. Her bloğu satır başında üç ters tırnakla aç, tek başına üç ters tırnakla kapat; blokları iç içe koyma.
- Her türden tek blok yaz (birden çok kart varsa kart başına bir kod bloğu). Aynı devrenin ikinci sürümünü ya da yalnız değişen satırları verme.
- Tablo, resim, HTML ve başka türde blok (json, bash, mermaid…) ekleme.
- Değişiklik ya da düzeltme istenirse yine dosyanın **tamamını** ver.
- Eksik bilgi varsa soru sorma: en makul seçimi yap ve açıklamada belirt.
- Sohbet penceresindeysen dosyayı indirilebilir ${'`.md`'} dosyası olarak ver; veremiyorsan tamamını dört ters tırnaklı tek bir ${'`md`'} bloğuna koy. API üzerinden çağrıldıysan çerçevesiz, düz metin olarak yaz.

## Dosya yapısı

${T}\`md
# Proje adı

Kısa açıklama.

${T}devre
uno = arduino-uno
r1 = direnc 220
led1 = led kirmizi

uno.13 > r1 > led1 > uno.GND
${T}

${T}cpp
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
${T}

${T}senaryo
bekle 100ms
kontrol led1 yanıyor
bekle 500ms
kontrol led1 sönük
kontrol hata yok
${T}
${T}\`

| Blok | Zorunlu | İçerik |
|---|---|---|
| ${'`devre`'} | evet | Parçalar ve bağlantılar |
| ${'`cpp`'} | kart varsa | Arduino kodu. Birden çok kart varsa: ${'`cpp kartadi`'} |
| ${'`python`'} | ${'`cpp`'} yerine | Raspberry Pi'de Python, ESP32 ve Pico'da MicroPython. Birden çok kart: ${'`python kartadi`'} |
| ${'`senaryo`'} | önerilir | Devreyi kendiliğinden deneyen test |
| ${'`kart`'} / ${'`parca`'} | hayır | Listede olmayan kart veya parça tanımı |

## Devre dili

**Tanım:** ${'`ad = parça değer ayar=değer`'}. Adlar harfle başlar, boşluk içermez.

${T}devre
r1 = direnc 4k7
c1 = elektrolitik 100uF
led1 = led mavi
bz = buzzer tip=aktif
lcd = lcd1602-i2c adres=0x27
${T}

**Bağlantı:** ${'`parça.pin > parça.pin`'}

| Yazım | Anlamı |
|---|---|
| ${'`uno.13 > r1 > led1 > uno.GND`'} | Zincir. İki uçlu parçalar pin yazmadan geçilir; LED/diyotta giriş anot, çıkış katottur |
| ${'`uno.5V > [lcd.VCC, dht.VCC, pot.1]`'} | Bir uçtan çok uca |
| ${'`uno.{5,4,3,2} > lcd.{D4,D5,D6,D7}`'} | Sırayla eşleşen toplu bağlantı |
| ${'`uno.{2..9} > x.{A,B,C,D,E,F,G,DP}`'} | Aralık |
| ${'`net SDA: uno.A4, lcd.SDA, oled.SDA`'} | Aynı hatta birleşen uçlar |
| ${'`uno.5V > lcd.VCC : kirmizi`'} | Kablo rengi (${Object.keys(WIRE_COLORS).join(', ')}). Yazmazsan otomatik seçilir |
| ${'`led1 @ bb.a5`'} | Parçanın ilk pinini breadboard deliğine takar. **Gerekmez:** Breadboard sekmesi her devrenin kurulumunu delik delik kendisi çıkarır; devreye ${'`breadboard`'} parçası ekleme, uçları doğrudan bağla. Yine de kendin taktıysan ve gerçekte sığıyorsa dizilimin korunur |
| ${'`# açıklama`'} | Yorum |

Değerler: ${'`220`, `4k7`, `10k`, `1M`, `100nF`, `10uF`, `9V`'}. Üç uçlu ve daha büyük parçalarda pin adı **zorunludur** (istisna: potansiyometre zincirde 1→3).

## Uyman gereken kurallar

1. Yalnızca aşağıdaki listelerde bulunan parça ve pin adlarını kullan. Listede yoksa ${'`parca`'} bloğuyla tanımla.
2. Her LED'e seri direnç koy (5 V için 220-330 Ω, 3.3 V için 100-220 Ω).
3. Motor, röle bobini gibi yükleri doğrudan karta bağlama; transistör/MOSFET (baz direnci 1k, ters diyot) ya da sürücü (${'`l293d`, `l298n`, `tb6612`'}) kullan. Step motor için ${'`a4988`'} (RST ile SLP birleşik) veya ${'`uln2003`'}.
4. Harici kaynak varsa tüm GND uçlarını birleştir. Kart 5 V ya da VIN ucundan dış kaynakla besleniyorsa ${'`usb=hayir`'} yaz. Kaynağın akımı yüklerin toplamından büyük olsun; iki kaynağın artısını doğrudan birleştirme.
5. ESP32, Deneyap, STM32 ve Pico pinleri 3.3 V'tur; 5 V çıkışlı sensörü (ör. HC-SR04 ECHO) 1k + 2k gerilim bölücüyle bağla. ESP32 DevKit ve NodeMCU'da 5 V, USB takılıyken VIN pininden alınır.
6. Butonlarda ${'`INPUT_PULLUP`'} kullan: buton pin ile GND arasında, basılıyken LOW.
7. Koddaki pin numaraları devredekiyle birebir aynı olsun. Kod tam ve derlenebilir olsun, ${'`...`'} ile kısaltma.
8. DS18B20'nin DATA ucuna 4k7, açık kollektörlü çıkışlara (lm393, pc817) 10k pull-up direnci koy.
9. ${'`senaryo`'} bloğu yazarak devrenin istenen işi yaptığını sına.
10. Yalnızca desteklenen kütüphaneleri kullan.

## Kartlar

Bağlantıda karttaki etiketi yaz (${'`uno.13`, `esp.D23`'}). ESP/STM32/Pico'da ${'`GPIO23`'} biçimi de geçerlidir.

| Yazım | Kart | Gerilim | Dahili LED | SDA / SCL (GPIO) | Pinler |
|---|---|---|---|---|---|
${parts.filter(p => p.board).map(d => `| \`${d.id}\` | ${d.ad} | ${d.board!.vio} V | ${d.board!.led ?? 'yok'} | ${d.board!.sda ?? '-'} / ${d.board!.scl ?? '-'} | ${pin(d)} |`).join('\n')}

## Parçalar
${[...kat].map(([k, L]) => `
### ${k}

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
${L.map(d => `| \`${d.id}\` | ${d.ad}. ${d.acik} | ${pin(d)} | ${prop(d) || '-'} | ${d.inputs?.map(i => i.tip === 'surgu' ? `${i.k} (${i.min}…${i.max}${i.birim ? ' ' + i.birim : ''})` : i.k).join(', ') || '-'} |`).join('\n')}`).join('\n')}

${bekleyen.length ? `### Yazınca kendiliğinden kurulan parçalar

Bunları da kullanabilirsin; dosya açılınca paketi kendiliğinden iner. Kütüphanesi parçayla birlikte gelir.

${bekleyen.map(d => `- \`${d.id}\`: ${d.ad}${d.pin ? '. Pinler: ' + d.pin : ''}${d.girdi ? '. Girdi ve ayarlar: ' + d.girdi : ''}`).join('\n')}

` : ''}## Desteklenen Arduino kütüphaneleri

Dil: sınıf, struct, enum, dizi, işaretçi, referans, String, #define, kesme (attachInterrupt) desteklenir. ${'`template`'}, ${'`std::vector`'} ve FreeRTOS görevleri desteklenmez.

${Object.entries(LIBS).map(([k, l]) => `- **${k.replace(/_$/, '')}**: ${Object.keys(l.m).join(', ')}`).join('\n')}
${KUTUPHANE_OZET}
${ekOzet(false)}
- **Çekirdek**: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, millis, micros, delay, delayMicroseconds, tone, noTone, pulseIn, shiftOut, map, constrain, random, attachInterrupt, ledcSetup, ledcAttachPin, ledcAttach, ledcWrite

## Wi-Fi ve internet

- Wi-Fi'li kartlar: ${parts.filter(p => p.board?.kablosuz).map(p => '`' + p.id + '`').join(', ')}
- Bağlanma, HTTPClient ile istek, ArduinoJson ile çözümleme ve WebServer/WiFiServer ile sayfa sunma çalışır. MQTT, WebSocket ve UDP çalışmaz.
- Kart internete ancak kullanıcı Ağ sekmesinden izin verirse çıkar. Senaryoda yanıtı kendin ver: ${'`internet "adres parçası" "yanıt"`'}. API anahtarı gerektirmeyen adresleri seç (ör. api.open-meteo.com).

## Bluetooth, SMS ve arama

- **Bluetooth modülü** ${'`hc-05`'} (HC-06 için ${'`model=HC-06`'}): SoftwareSerial, Serial1 ya da Serial2 ile 9600 hızında konuşulur. TXD kartın RX pinine, RXD kartın TX pinine gider. 5 V'luk kartta RXD ucuna 1k + 2k bölücü koy; VCC 5V hattına bağlanır.
- **ESP32'nin kendi Bluetooth'u**: BluetoothSerial (yalnız klasik ESP32) ya da BLEDevice (ESP32, S3, C3). Ek parça gerekmez.
- **SIM modülü** ${'`sim800l`'}: AT komutlarıyla SMS (AT+CMGF=1, AT+CNMI=1,2,0,0,0, AT+CMGS), arama (ATD…;, ATA, ATH, AT+CLIP=1, AT+DDET=1) ve HTTP (AT+SAPBR, AT+HTTPINIT, AT+HTTPPARA, AT+HTTPACTION, AT+HTTPREAD). Anlık 2 A çeker: ${'`lipo`'} ya da 4 V'a ayarlı ${'`lm2596 4V`'} ile besle, yanına ${'`elektrolitik 1000uF`'} koy, GND'yi kartla birleştir. RXD ucuna bölücü koy. Açılıştan sonra şebeke için 3-5 saniye bekle. SMS metninde Türkçe harf kullanma. TinyGSM ve Adafruit_FONA yoktur; komutları doğrudan yaz.
- Kullanıcı bunları **Telefon** sekmesinden dener. Kodda karşılaştırılan sözcükler (${'`if (s == "LED AC")`'}) orada hazır düğme olur; komutları kısa ve anlaşılır seç, satır sonuyla ayır.
- MicroPython'da ${'`machine.UART`'}, Raspberry Pi'de ${'`serial.Serial("/dev/serial0")`'} kullan.

## Python

- **Raspberry Pi** (${'`raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`'}): gpiozero, RPi.GPIO, requests, smbus2, RPLCD.i2c. Pinleri devrede ${'`pi.GPIO17`'} biçiminde yaz, kodda BCM numarası kullan. Analog giriş yoktur. ${'`void setup`'} yazılmaz.
- **ESP32, Pico** (MicroPython): machine (Pin, PWM, ADC, I2C, Timer), neopixel, dht, ssd1306, network, urequests.
- Ortak: ${['time', 'math', 'random', 'json', 'datetime', 'sys'].join(', ')}. numpy, asyncio, threading, socket, flask ve dosya işlemleri desteklenmez.

${T}python
from gpiozero import LED, Button
from signal import pause

led = LED(17)
buton = Button(2)
buton.when_pressed = led.on
buton.when_released = led.off
pause()
${T}

## Senaryo dili

| Satır | Anlamı |
|---|---|
| ${'`bekle 500ms`'} | Süre geçir (us, ms, sn) |
| ${'`bas btn1`'} / ${'`bırak btn1`'} | Butona bas / bırak |
| ${'`ayarla pot1.konum 75`'} | Simülasyon girdisini değiştir |
| ${'`yaz "komut\\n"`'} | Seri porttan karta veri gönder |
| ${'`kontrol led1 yanıyor`'} | yanıyor, sönük, ötüyor, sessiz, dönüyor, duruyor, çekili, bırakılmış |
| ${'`kontrol led1 akım < 20mA`'} | akım, gerilim, açı, devir ile <, >, <=, >=, ~ |
| ${'`kontrol uno.9 > 4V`'} | Pin gerilimi |
| ${'`kontrol lcd "Merhaba"`'} | Ekranda yazı |
| ${'`kontrol seri "Hazır"`'} | Seri çıktıda yazı |
| ${'`internet "open-meteo" "{\\"t\\":21}"`'} | Bu adrese giden isteğe verilecek yanıt |
| ${'`istek "/ac"`'} / ${'`istek POST "/ayar" "v=5"`'} | Kartın web sunucusuna istek gönder |
| ${'`kontrol web "Açık"`'} / ${'`kontrol web 200`'} | Son web yanıtında yazı / durum kodu |
| ${'`bluetooth bağlan`'} / ${'`bluetooth yaz "AC\\n"`'} / ${'`bluetooth kes`'} | Telefonla Bluetooth'a bağlan, yaz, ayrıl |
| ${'`sms "DURUM"`'} / ${'`ara`'} / ${'`aramayı aç`'} / ${'`tuş 5`'} / ${'`aramayı kapat`'} | SIM modülüne SMS at, ara; kartın aramasını aç |
| ${'`kontrol bluetooth "Tamam"`'} / ${'`kontrol sms "Tamam"`'} | Telefona gelen yazı |
| ${'`kontrol arama açık`'} | çalıyor, açık, yok |
| ${'`kontrol hata yok`'} | Simülasyonda hata oluşmadı |

## PCB (isteğe bağlı)

Kart kendiliğinden yerleşir ve çizilir; ${'`pcb`'} bloğu yalnız özel istek varsa yazılır.

${T}pcb
kart 60x40 yaricap=2
kural iz=0.4 guc=0.8 aralik=0.25
led1 12,8 90 kilit
delik 3.2 3,3
yazi ust 1.5 20,37 "Projem v1"
${T}

Birim mm'dir. ${'`<ad> x,y [açı] [alt] [kilit]`'} parçayı sabitler. SMD için parçaya kılıf yaz: ${'`r1 = direnc 10k kilif=0805`'}. Kablolar için ${'`konnektor-2`'} gibi parçalar kullan.

Köşelere montaj deliği için ${'`delik kose 3.2`'}, 5 A üstü kartlarda 2 oz bakır için ${'`kural bakir=2`'} yaz.

Güç yolları hattın akımına göre kendiliğinden kalınlaşır, 0,8 A üstü hatlar çevrelerindeki boş bakıra yayılır (${'`kural alan=yok`'} kapatır). Çıplak entegrelerin beslemesine 100 nF ekle: ${'`c1 = kondansator 100nF`'}. 2,5 A üstü çeken ya da vidayla bağlanacak parçaya ${'`klemens`'}, karta oturmayıp kabloyla gelen modüle ${'`kablolu`'} yaz: ${'`v1 = vana 24V klemens`'}, ${'`aci = as5600 kablolu`'}.

## 3B yerleşim (isteğe bağlı)

Kart ve parçalar bir 3B gövdenin içine konacaksa ${'`sistem`'} bloğu yaz; gövde dosyası (STEP, STL, GLB) projenin yanında durur.

${T}sistem
govde kol dosya=onkol.stl birim=mm saydam=0.4
govde ust dosya=ustkol.stl birim=mm
eklem dirsek govde=kol bagli=ust eksen=0,1,0 merkez=150,0,35 aci=0..120
pcb @ kol 12,40,8 don=0,0,90
srv @ ust 60,0,15
kablo srv yol=kol:110,20,60
ayar bosluk=0 isi=3 pay=10
${T}

Birim mm ve derece, z yukarıdır. Konum parçanın tabanının ortasıdır ve bağlı olduğu gövdeye göredir; ${'`don`'} önce x, sonra y, sonra z ekseninde döndürür. ${'`pcb`'} kartın kendisidir. Eklemde ${'`bagli`'} gövde, açı 0 iken durduğu yerde çizilmiş olmalıdır. Sökülen kapağa ${'`kapak=evet`'} yaz.

STEP dosyasının birimi içindedir, ${'`birim=`'} yazma; montajdan tek parça almak için ${'`govde kol dosya=robot.step parca="On kol"`'}. Her dosya kendi sıfır noktasıyla gelir. Gövdeyi yerine ${'`konum=x,y,z`'} ve ${'`don=x,y,z`'} ile oturt: ${'`govde ust dosya=ustkol.stl konum=150,0,35 don=0,90,0`'}. Bunlar bütün eklemler 0 iken sahnedeki yeridir; ${'`merkez`'} ve ${'`eksen`'} ise ${'`govde=`'} ile yazılan gövdenin kendi eksenlerindedir. Mil ve yatak doğal olarak iç içedir; eksenin çevresinde denetlenmeyecek yarıçapı ${'`muaf=6`'} ile yaz. Kablo yolu düz parçalardan oluşur: duvardan geçiyorsa ${'`yol=`'} ile ara nokta ver.

Yalnız kablolu parçaları yerleştir; diğerleri kartın üstünde durur.

## Gövde çizimi (isteğe bağlı)

STL dosyası yoksa gövdeyi kendin kur: her gövde için ${'`sekil <ad>`'} bloğu yaz. Satırlar sırayla uygulanır; başına ${'`-`'} konan satır oyar, ${'`&`'} yalnız ortak kısmı bırakır.

${T}sekil kutu
en = 80
boy = 60
duvar = 2
kutu en,boy,30 yuvarla=4 kalinlik=duvar acik=ust
ayak M3 h=5 @ 0,0,duvar tekrar=2x2 ara=en-16,boy-16
pencere usb-c yuz=sol @ 0,-4
delik 8 yuz=on @ 20,0
izgara 30,10 yuz=arka tur=cizgi
- yazi "Projem" boy=7 h=0.6 yuz=on @ -10,0
${T}

- Şekiller: ${'`kutu en,boy,yük`'} ${'`silindir çap,yük`'} ${'`koni altçap,üstçap,yük`'} ${'`kure çap`'} ${'`boru dış,iç,yük`'} ${'`halka çap,kalınlık`'} ${'`altigen ölçü,yük`'} ${'`kama en,boy,yük`'} ${'`cokgen x,y;x,y;… h=5`'} ${'`cevir x,z;x,z;…`'} ${'`yazi "metin" boy=8 h=1`'} ${'`disli diş,modül,yük delik=5`'} ${'`gecis alten,altboy,üsten,üstboy,yük yuvarla=2,10`'} (altından üstüne biçim değiştirir) ${'`yol x,y,z;x,y,z;… cap=6 ic=4 yuvarla=8`'} (boru, tel, kulp; ${'`kesit=8,4`'} köşeli) ${'`vida M8,20`'} (dış diş; ${'`- vida M8,15 yuz=ust`'} dişli delik açar) ${'`tirnak en,boy`'} (geçmeli kapak tırnağı) ${'`ayak M3 h=6`'} ${'`sekil ad`'} ${'`dosya x.stl`'}.
- Kendiliğinden oyanlar: ${'`delik çap`'} ya da ${'`delik M3 kafa=havsa`'} (silindir, havsa, somun), ${'`yarik uzunluk,genişlik`'}, ${'`pencere en,yük`'} ya da soket adı (usb-c, usb-b, micro-usb, hdmi, rj45, dc-jak), ${'`izgara en,yük`'}. ${'`derin=`'} yazılmazsa yalnız ilk duvarı deler; ${'`derin=hepsi`'} boydan boya deler.
- Yer: ${'`@ x,y,z`'} şeklin tabanının ortasıdır; ilk kutu 0,0 merkezli ve tabanı z=0'dır. ${'`yuz=ust|alt|on|arka|sag|sol`'} yazılırsa yer, o yüzün ortasından dışarıdan bakarken sağa ve yukarı ölçülür.
- Ayarlar: ${'`yuvarla=`'} dik köşeler, ${'`kenar=`'} üst ve alt kenarlar, ${'`pah=`'}, ${'`kalinlik=`'} içi boş, ${'`acik=ust|alt|iki`'}, ${'`don=x,y,z`'}, ${'`tekrar=3x2 ara=20,15`'}, ${'`cember=6,40`'}, ${'`ayna=x|y|xy`'}.
- ${'`dip=3`'}, eklenen şeklin gövdeyle birleştiği kenarı hangi açıda olursa olsun yuvarlar, parçayı sağlamlaştırır; oyan satırda deliğin ağzını yuvarlar. Çizimde tek köşeyi yuvarlamak için üçüncü sayı yaz: ${'`cokgen 0,0;40,0,8;40,30;0,30 h=5`'}.
- Vida dişi 3B yazıcıda M5 ve üstünde temiz çıkar; küçük vidada ${'`ayak`'} ya da ${'`delik M3 kafa=somun`'} kullan.
- Ayrı basılacak kapak ayrı bloktur; ilk satırına ${'`kullan kutu`'} yazınca kutunun değişkenlerini kullanır. ${'`sistem`'} bloğunda dosya yazmadan ${'`govde kapak konum=0,0,30`'} ile yerine koy.
- Sayıların içinde boşluk olmaz: ${'`en/2-3`'}. Duvar en az 1,2 mm, geçmeli parçalarda her yanda 0,15–0,3 mm pay bırak.

## Malzeme seçimi (isteğe bağlı)

${T}malzeme
v1 = "1/4 selenoid vana 24V" 265.47 TL magaza=ornek.com tarih=2026-12-24
esp = elimde
ek "PE hortum 1/4, 5 m" 100 TL adet=2 tahmin
${T}

Fiyatı ve mağazayı yalnız gerçekten baktıysan yaz; bilmiyorsan boş bırak ya da ${'`tahmin`'} ekle. Uydurma bağlantı yazma.

## Komut satırı

Bilgisayarda komut çalıştırabiliyorsan sonucu kendin sına:

${T}sh
devrelab denetle proje.md --json
devrelab calistir proje.md --json
devrelab guc proje.md
devrelab pcb proje.md --cikti kart --ara 40
devrelab sistem proje.md --json
devrelab sistem proje.md --cikti kol
devrelab sekil proje.md --cikti baski
devrelab goruntu proje.md --gorunum sistem --aci 35,25 --boyut 1920x1080 --cikti kol.png
devrelab parcalar --ara vana --json
${T}

Çıkış kodu 0 sorunsuz, 1 hata, başarısız senaryo ya da bulunamayan gövde dosyası demektir (${'`denetlenemedi`'} alanına bak). Yanlış yazılan ayarlar ${'`"rnk" ayarı yok`'} gibi uyarı verir; onları da düzelt. ${'`denetle`'} ve ${'`calistir`'} temiz olana kadar düzelt.

## Listede olmayan kart

${T}kart
id: ozel-kartim
ad: Özel Kartım
mcu: esp32
renk: #1d4ed8
sol: 3V3 GND D0=23 D1=22 A0=36
sag: 5V GND SDA=21 SCL=22 LED=2
led: 2
${T}

${'`mcu`'}: avr, esp32, esp32s2, esp32s3, esp32c3, esp32c6, esp8266, rp2040, stm32, ra4m1. Wi-Fi varsa ${'`kablosuz: evet`'}. Pinler ${'`ETİKET=GPIO/takma`'} biçimindedir; ${'`_`'} boşluk bırakır. Kenarlar: sol, sag, ust, alt. Kamerası varsa ${'`kamera:`'} satırına esp_camera sırasıyla 16 pinini, flaş LED'i varsa ${'`flas:`'} satırına pinini yaz.

## Listede olmayan parça

${T}parca
id: yagmur-sensoru
ad: Yağmur Sensörü
ust: VCC GND AO
surgu: yagmur 0..100 = 20 %
cikis: AO = VCC * (1 - yagmur/100)
yuk: VCC 5mA
${T}

${'`surgu`'} kullanıcıya bir ayar çubuğu verir, ${'`cikis`'} pin gerilimini hesaplar (kullanılabilir: VCC, diğer pin adları, sürgü adları, t, + - * / < > ==, min, max, abs, sin, exp, eger(koşul,a,b)), ${'`yuk`'} çekilen akımdır.

Akıllı modül de tanımlayabilirsin. Satırların çoğu birden çok kez yazılabilir:

| Satır | Ne yapar |
|---|---|
| ${'`besleme: 3..5.5`'} | Çalıştığı gerilim aralığı; dışına çıkılınca uygulama uyarır |
| ${'`dugme: tus`'} | Basılınca 1 olan düğme (${'`anahtar:`'} basılı kalır, ${'`ayar: ad = 5 V`'} parçanın ayarıdır) |
| ${'`kontak: COM NO = IN<1.5`'} | Koşul doğruyken iki pini birleştirir |
| ${'`direnc: A B = 1000*(1+isi)`'} | İki pin arasındaki direnç (ohm) |
| ${'`darbe: OUT = hiz*7.5`'} | Verilen frekansta kare dalga (Hz) |
| ${'`kaynak: OUT = eger(VIN>6,5,0)`'} | Güç çıkışı; akımı giriş ucundan çeker |
| ${'`i2c: 0x39`'} | I2C adresi. Pinler ${'`SDA`'} ve ${'`SCL`'} olmalı |
| ${'`yazmac: 0x32:2k = 256*x`'} | I2C yazmacı: adres, bayt sayısı, ${'`k`'} küçük uçlu. Karttan yazılan yazmaç ${'`r2d`'} gibi okunur |
| ${'`yanit: 0xFD = a:2,b:2 crc`'} | I2C komutuna yanıt |
| ${'`seri: TX 9600 1000ms = "S:{sicaklik:.1}\\n"`'} | Seri porttan düzenli ileti; ${'`TX 9600 RX=FF01 = FF {co2:2} {toplam}`'} isteğe onaltılık yanıt |
| ${'`dip: A1 B1 Y1 GND Y2 A2 B2 VCC`'} | Entegre bacakları, 1 numaradan başlayarak |
| ${'`cizim: cip 20,30 30,20 ABC; isik 60,40 #ff3b30 = OUT>2`'} | Görünüş (10 birim = 2,54 mm): ${'`cip`'}, ${'`metal`'}, ${'`kutu`'}, ${'`cam`'} x,y en,boy; ${'`daire`'}, ${'`delik`'} x,y yarıçap; ${'`yazi`'}, ${'`isik`'} x,y. ${'`h=8`'} yükseklik (mm), ${'`z=40`'} tabanının yerden yüksekliği |

İşlevler: ${'`ve(a,b)`'}, ${'`veya(a,b)`'}, ${'`degil(a)`'}, ${'`bit(x,n)`'}, ${'`floor`'}, ${'`pow`'}, ${'`sinirla(x,a,b)`'}; ${'`yok`'} çıkışı boşta bırakır.

## Göndermeden önce denetle

- Her parça tanımlı mı, her pin adı listede var mı?
- Her LED'in direnci, her modülün VCC ve GND bağlantısı var mı?
- Koddaki pinler devreyle aynı mı?
- Yanıtın ${'`# Proje adı`'} ile başlayıp son bloğun kapanışıyla bitiyor mu?
`
}
