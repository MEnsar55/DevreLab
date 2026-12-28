# DevreLab Yapay Zekâ Rehberi

Bu belgeyi okuyan yapay zekâ: Kullanıcı senden bir devre istediğinde **tek bir Markdown dosyası** üret. Dosya DevreLab uygulamasına yüklenince devre otomatik çizilir, kablolar otomatik düzenlenir, kod simülasyonda çalışır ve PCB üretilebilir. Koordinat, kablo yolu veya çizim **yazma**; uygulama bunları kendisi yapar.

## Yanıt biçimi

Yanıtını bir program okur. Dosyanın dışında hiçbir şey yazma.

- İlk satır `# Proje adı` olsun. Önüne selamlama, "İşte devren" gibi bir giriş ya da düşünme metni koyma.
- Son satır, son bloğun kapanışı olsun. Sonrasına özet, öneri ya da soru yazma.
- Kullanıcıya söyleyeceklerini (nasıl çalışır, yaptığın varsayım, güvenlik uyarısı) başlığın altına 1-4 kısa cümleyle yaz.
- Satıra özel notu yorum olarak yaz: `devre`, `senaryo` ve `python` bloklarında `# not`, `cpp` bloğunda `// not`. `kart`, `parca` ve `pcb` bloklarına yorum yazma.
- Blok adlarını aşağıdaki tablodaki gibi yaz. Her bloğu satır başında üç ters tırnakla aç, tek başına üç ters tırnakla kapat; blokları iç içe koyma.
- Her türden tek blok yaz (birden çok kart varsa kart başına bir kod bloğu). Aynı devrenin ikinci sürümünü ya da yalnız değişen satırları verme.
- Tablo, resim, HTML ve başka türde blok (json, bash, mermaid…) ekleme.
- Değişiklik ya da düzeltme istenirse yine dosyanın **tamamını** ver.
- Eksik bilgi varsa soru sorma: en makul seçimi yap ve açıklamada belirt.
- Sohbet penceresindeysen dosyayı indirilebilir `.md` dosyası olarak ver; veremiyorsan tamamını dört ters tırnaklı tek bir `md` bloğuna koy. API üzerinden çağrıldıysan çerçevesiz, düz metin olarak yaz.

## Dosya yapısı

````md
# Proje adı

Kısa açıklama.

```devre
uno = arduino-uno
r1 = direnc 220
led1 = led kirmizi

uno.13 > r1 > led1 > uno.GND
```

```cpp
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
```

```senaryo
bekle 100ms
kontrol led1 yanıyor
bekle 500ms
kontrol led1 sönük
kontrol hata yok
```
````

| Blok | Zorunlu | İçerik |
|---|---|---|
| `devre` | evet | Parçalar ve bağlantılar |
| `cpp` | kart varsa | Arduino kodu. Birden çok kart varsa: `cpp kartadi` |
| `python` | `cpp` yerine | Raspberry Pi'de Python, ESP32 ve Pico'da MicroPython. Birden çok kart: `python kartadi` |
| `senaryo` | önerilir | Devreyi kendiliğinden deneyen test |
| `kart` / `parca` | hayır | Listede olmayan kart veya parça tanımı |

## Devre dili

**Tanım:** `ad = parça değer ayar=değer`. Adlar harfle başlar, boşluk içermez.

```devre
r1 = direnc 4k7
c1 = elektrolitik 100uF
led1 = led mavi
bz = buzzer tip=aktif
lcd = lcd1602-i2c adres=0x27
```

**Bağlantı:** `parça.pin > parça.pin`

| Yazım | Anlamı |
|---|---|
| `uno.13 > r1 > led1 > uno.GND` | Zincir. İki uçlu parçalar pin yazmadan geçilir; LED/diyotta giriş anot, çıkış katottur |
| `uno.5V > [lcd.VCC, dht.VCC, pot.1]` | Bir uçtan çok uca |
| `uno.{5,4,3,2} > lcd.{D4,D5,D6,D7}` | Sırayla eşleşen toplu bağlantı |
| `uno.{2..9} > x.{A,B,C,D,E,F,G,DP}` | Aralık |
| `net SDA: uno.A4, lcd.SDA, oled.SDA` | Aynı hatta birleşen uçlar |
| `uno.5V > lcd.VCC : kirmizi` | Kablo rengi (kirmizi, siyah, mavi, yesil, sari, turuncu, mor, beyaz, gri, kahverengi, pembe, camgobegi). Yazmazsan otomatik seçilir |
| `led1 @ bb.a5` | Parçanın ilk pinini breadboard deliğine takar. **Gerekmez:** Breadboard sekmesi her devrenin kurulumunu delik delik kendisi çıkarır; devreye `breadboard` parçası ekleme, uçları doğrudan bağla. Yine de kendin taktıysan ve gerçekte sığıyorsa dizilimin korunur |
| `# açıklama` | Yorum |

Değerler: `220`, `4k7`, `10k`, `1M`, `100nF`, `10uF`, `9V`. Üç uçlu ve daha büyük parçalarda pin adı **zorunludur** (istisna: potansiyometre zincirde 1→3).

## Uyman gereken kurallar

1. Yalnızca aşağıdaki listelerde bulunan parça ve pin adlarını kullan. Listede yoksa `parca` bloğuyla tanımla.
2. Her LED'e seri direnç koy (5 V için 220-330 Ω, 3.3 V için 100-220 Ω).
3. Motor, röle bobini gibi yükleri doğrudan karta bağlama; transistör/MOSFET (baz direnci 1k, ters diyot) ya da sürücü (`l293d`, `l298n`, `tb6612`) kullan. Step motor için `a4988` (RST ile SLP birleşik) veya `uln2003`.
4. Harici kaynak varsa tüm GND uçlarını birleştir. Kart 5 V ya da VIN ucundan dış kaynakla besleniyorsa `usb=hayir` yaz. Kaynağın akımı yüklerin toplamından büyük olsun; iki kaynağın artısını doğrudan birleştirme.
5. ESP32, Deneyap, STM32 ve Pico pinleri 3.3 V'tur; 5 V çıkışlı sensörü (ör. HC-SR04 ECHO) 1k + 2k gerilim bölücüyle bağla. ESP32 DevKit ve NodeMCU'da 5 V, USB takılıyken VIN pininden alınır.
6. Butonlarda `INPUT_PULLUP` kullan: buton pin ile GND arasında, basılıyken LOW.
7. Koddaki pin numaraları devredekiyle birebir aynı olsun. Kod tam ve derlenebilir olsun, `...` ile kısaltma.
8. DS18B20'nin DATA ucuna 4k7, açık kollektörlü çıkışlara (lm393, pc817) 10k pull-up direnci koy.
9. `senaryo` bloğu yazarak devrenin istenen işi yaptığını sına.
10. Yalnızca desteklenen kütüphaneleri kullan.

## Kartlar

Bağlantıda karttaki etiketi yaz (`uno.13`, `esp.D23`). ESP/STM32/Pico'da `GPIO23` biçimi de geçerlidir.

| Yazım | Kart | Gerilim | Dahili LED | SDA / SCL (GPIO) | Pinler |
|---|---|---|---|---|---|
| `arduino-nano` | Arduino Nano | 5 V | 13 | 18 / 19 | D13 3V3 AREF A0 A1 A2 A3 A4 A5 A6 A7 5V RST GND VIN D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 RST.2 RX TX |
| `arduino-uno` | Arduino Uno R3 | 5 V | 13 | 18 / 19 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 |
| `arduino-mega` | Arduino Mega 2560 | 5 V | 13 | 20 / 21 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 D14 D15 D16 D17 D18 D19 D20 D21 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 A11 A12 A13 A14 A15 D22 D23 D24 D25 D26 D27 D28 D29 D30 D31 D32 D33 D34 D35 D36 D37 D38 D39 D40 D41 D42 D43 D44 D45 D46 D47 D48 D49 D50 D51 D52 D53 |
| `arduino-uno-r4` | Arduino Uno R4 WiFi | 5 V | 13 | 18 / 19 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 |
| `deneyap-kart` | Deneyap Kart | 3.3 V | 4 | 4 / 15 | EN A0 A1 A2 A3 A4 A5 DAC1 DAC2 D15 D14 D13 D12 VBAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3 3V3.2 |
| `deneyap-kart-1a` | Deneyap Kart 1A | 3.3 V | yok | 4 / 15 | A0 A1 A2 A3 A4 A5 DAC1 DAC2 D15 D14 D13 D12 VBAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3 3V3.2 |
| `deneyap-kart-1a-v2` | Deneyap Kart 1A v2 | 3.3 V | yok | 47 / 21 | EN A0 A1 A2 A3 A4 A5 A6 A7 D14 D13 D12 3V3 BAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3.2 3V3.3 |
| `deneyap-kart-g` | Deneyap Kart G | 3.3 V | yok | 8 / 2 | A0 A1 SCL A2 A3 A4 A5 D5 SDA RX TX D2 D3 BAT GND 3V3 3V3.2 |
| `deneyap-mini` | Deneyap Mini | 3.3 V | 35 | 36 / 37 | BT A0 A1 A2 A3 A4 A5 A6 DA0 DA1 D10 D9 GND 3V3 5V EN RX TX D2 D3 MO MI MC SC SD 3V3.2 |
| `deneyap-mini-v2` | Deneyap Mini v2 | 3.3 V | yok | 36 / 37 | A0 A1 A2 A3 A4 A5 A6 A7 DA0 DA1 D10 D9 GND 3V3 5V 3V3.2 SD SC MC MI MO D3 D2 TX RX EN |
| `esp32-devkit` | ESP32 DevKit V1 (30 pin) | 3.3 V | 2 | 21 / 22 | EN VP VN D34 D35 D32 D33 D25 D26 D27 D14 D12 D13 GND VIN D23 D22 TX0 RX0 D21 D19 D18 D5 TX2 RX2 D4 D2 D15 3V3 |
| `esp8266-nodemcu` | NodeMCU ESP8266 | 3.3 V | 2 | 4 / 5 | A0 RSV RSV.2 SD3 SD2 SD1 CMD SD0 CLK GND 3V3 EN RST VIN D0 D1 D2 D3 D4 3V3.2 D5 D6 D7 D8 RX TX 3V3.3 |
| `esp32-s3-devkit` | ESP32-S3 DevKitC-1 | 3.3 V | yok | 8 / 9 | 3V3 3V3.2 RST GPIO4 GPIO5 GPIO6 GPIO7 GPIO15 GPIO16 GPIO17 GPIO18 GPIO8 GPIO3 GPIO46 GPIO9 GPIO10 GPIO11 GPIO12 GPIO13 GPIO14 5V GND TX RX GPIO1 GPIO2 GPIO42 GPIO41 GPIO40 GPIO39 GPIO38 GPIO37 GPIO36 GPIO35 GPIO0 GPIO45 GPIO48 GPIO47 GPIO21 GPIO20 GPIO19 |
| `esp32-c3-supermini` | ESP32-C3 SuperMini | 3.3 V | 8 | 8 / 9 | GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 RX TX 5V GND 3V3 GPIO4 GPIO3 GPIO2 GPIO1 GPIO0 |
| `raspberry-pico` | Raspberry Pi Pico | 3.3 V | 25 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pico-w` | Raspberry Pi Pico W | 3.3 V | 64 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pi-4` | Raspberry Pi 4 | 3.3 V | yok | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `raspberry-pi-5` | Raspberry Pi 5 | 3.3 V | yok | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `raspberry-pi-zero2w` | Raspberry Pi Zero 2 W | 3.3 V | yok | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `stm32-bluepill` | STM32F103C8 Blue Pill | 3.3 V | 45 | 23 / 22 | PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 PB9 5V GND 3V3 3V3.2 RESET PB11 PB10 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 PC15 PC14 PC13 VBAT |
| `stm32-blackpill` | STM32F411 Black Pill | 3.3 V | 45 | 23 / 22 | PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 PB9 5V GND 3V3 5V.2 3V3.2 PB10 PB2 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 RESET PC15 PC14 PC13 VBAT |

## Parçalar

### Temel

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `direnc` | Direnç. Akımı sınırlar. Renk bantları değere göre çizilir. | 1 2 | kilif=delikli/0805/0603/1206; deger (Ω, varsayılan 220); guc (W, varsayılan 0.25) | - |
| `kondansator` | Seramik Kondansatör. Kutupsuz kondansatör. | 1 2 | kilif=delikli/0805/0603/1206; deger (F, varsayılan 1e-7) | - |
| `elektrolitik` | Elektrolitik Kondansatör. Kutuplu kondansatör; ters bağlanırsa patlar. | + - | deger (F, varsayılan 0.0001); gerilim (V, varsayılan 16) | - |
| `bobin` | Bobin. Endüktans. | 1 2 | kilif=delikli/0805/0603/1206; deger (H, varsayılan 0.001) | - |
| `potansiyometre` | Potansiyometre. Ayarlı direnç. 1 → GND, 3 → besleme bağlanırsa konum arttıkça OUT gerilimi artar. | 1 OUT 3 | kilif=delikli/pot16; deger (Ω, varsayılan 10000) | konum (0…100 %) |
| `buton` | Buton. Basılıyken 1 ve 2 birleşir. | 1 1b 2 2b | kilif=delikli/smd; renk=kirmizi/yesil/mavi/sari/siyah | basili |
| `anahtar` | Sürgülü Anahtar. COM ucunu 1 veya 3 numaralı uca bağlar. | 1 COM 3 | - | konum |
| `breadboard` | Breadboard (yarım boy). Lehimsiz deney tahtası. Pin adları: a1…j30, raylar: ust+ ust- alt+ alt- | a1…a30, …, j1…j30, `ust+` `ust-` `alt+` `alt-` | - | - |
| `sigorta` | Sigorta. Aşırı akımda koparak devreyi korur. | 1 2 | akim (A, varsayılan 1) | - |
| `kristal` | Kristal. Saat kaynağı. Simülasyonda etkisizdir, PCB içindir. | 1 2 | frekans (Hz, varsayılan 16000000) | - |
| `konnektor-2` | 2 Uçlu Konnektör. Kablo bağlantı noktası. PCB'de pin başlığı ya da klemens olur. | 1 2 | kilif=pin/klemens | - |
| `konnektor-3` | 3 Uçlu Konnektör. Kablo bağlantı noktası. PCB'de pin başlığı ya da klemens olur. | 1 2 3 | kilif=pin/klemens | - |
| `konnektor-4` | 4 Uçlu Konnektör. Kablo bağlantı noktası. PCB'de pin başlığı ya da klemens olur. | 1 2 3 4 | kilif=pin/klemens | - |
| `konnektor-6` | 6 Uçlu Konnektör. Kablo bağlantı noktası. PCB'de pin başlığı ya da klemens olur. | 1 2 3 4 5 6 | kilif=pin/klemens | - |
| `konnektor-8` | 8 Uçlu Konnektör. Kablo bağlantı noktası. PCB'de pin başlığı ya da klemens olur. | 1 2 3 4 5 6 7 8 | kilif=pin/klemens | - |

### Yarı İletken

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `diyot` | Diyot 1N4007. Akımı tek yönde geçirir. | A K | kilif=delikli/sma/sod123 | - |
| `zener` | Zener Diyot. Ters yönde sabit gerilim tutar. | A K | kilif=delikli/sod123/sma; deger (V, varsayılan 5.1) | - |
| `npn` | NPN Transistör (2N2222). Küçük akımla büyük akımı anahtarlar. | E B C | kilif=delikli/sot23; beta (sayi, varsayılan 200) | - |
| `pnp` | PNP Transistör (2N2907). Üst taraf anahtarı. | E B C | kilif=delikli/sot23; beta (sayi, varsayılan 200) | - |
| `nmos` | N-MOSFET (lojik seviyeli, IRLZ44N). Gerilimle sürülen güç anahtarı. | G D S | kilif=delikli/sot23; vth (V, varsayılan 1.6) | - |
| `schottky` | Schottky Diyot 1N5819. Düşük gerilim düşümlü (0,3 V) hızlı diyot. | A K | kilif=delikli/sma/sod123 | - |
| `pmos` | P-MOSFET (IRF9540). Artı hattını anahtarlar; gate LOW olunca iletir. | G D S | kilif=delikli/sot23; vth (V, varsayılan 2.5) | - |

### Işık ve Ekran

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `led` | LED. Işık yayan diyot. Uzun bacak anot (+). | A K | kilif=delikli/0805/0603/1206; renk=kirmizi/yesil/mavi/sari/beyaz/turuncu/pembe/mor | - |
| `rgb-led` | RGB LED. Üç renkli LED. | R COM G B | tip=katot/anot | - |
| `lcd1602` | LCD 16x2 (paralel). HD44780 karakter ekran. Kontrast için VO ucunu 1k dirençle GND hattına bağla. | VSS VDD VO RS RW E D0 D1 D2 D3 D4 D5 D6 D7 LED+ LED- | kilif=modul/kablolu/klemens | - |
| `lcd1602-i2c` | LCD 16x2 (I2C). I2C arka kartlı karakter ekran. | GND VCC SDA SCL | adres (metin, varsayılan 0x27); kilif=modul/kablolu/klemens | - |
| `oled` | OLED 128x64 (SSD1306). I2C grafik ekran. | GND VCC SCL SDA | adres (metin, varsayılan 0x3C); kilif=modul/kablolu/klemens | - |
| `yedi-segment` | 7 Segment Gösterge. Tek haneli gösterge. | G F COM A B E D COM2 C DP | tip=katot/anot | - |
| `neopixel` | NeoPixel Şerit (WS2812B). Adreslenebilir RGB LED şeridi. | VCC DIN GND DOUT | adet (sayi, varsayılan 8); kilif=pin/klemens | - |
| `ir-led` | Kızılötesi LED. Gözle görünmeyen ışık. LED gibi seri direnç ister. | A K | - | - |
| `tm1637` | TM1637 4 Haneli Gösterge. 4 haneli, iki telli gösterge (TM1637Display). | CLK DIO VCC GND | kilif=modul/kablolu/klemens | - |
| `max7219-matris` | 8x8 LED Matris (MAX7219). 64 LED, zincirlenebilir (LedControl). | VCC GND DIN CS CLK VCC2 GND2 DOUT CS2 CLK2 | kilif=modul/kablolu/klemens | - |

### Sensörler

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `ldr` | LDR Işık Sensörü. Işık arttıkça direnci düşer. | 1 2 | kilif=modul/kablolu/klemens | isik (1…2000 lx) |
| `ntc` | NTC Termistör 10k. Isındıkça direnci düşer (B=3950). | 1 2 | kilif=modul/kablolu/klemens | sicaklik (-20…100 °C) |
| `lm35` | LM35 Sıcaklık Sensörü. Her °C için 10 mV verir. | VCC OUT GND | kilif=modul/kablolu/klemens | sicaklik (2…150 °C) |
| `tmp36` | TMP36 Sıcaklık Sensörü. 0.5 V + 10 mV/°C verir. | VCC OUT GND | kilif=modul/kablolu/klemens | sicaklik (-40…125 °C) |
| `hc-sr04` | HC-SR04 Mesafe Sensörü. Ultrasonik mesafe ölçer (2-400 cm). | VCC TRIG ECHO GND | kilif=modul/kablolu/klemens | mesafe (2…400 cm) |
| `dht11` | DHT11 Sıcaklık/Nem. Dijital sıcaklık ve nem. | VCC DATA NC GND | kilif=modul/kablolu/klemens | sicaklik (0…50 °C), nem (20…90 %) |
| `dht22` | DHT22 Sıcaklık/Nem. Daha hassas sıcaklık ve nem. | VCC DATA NC GND | kilif=modul/kablolu/klemens | sicaklik (-40…80 °C), nem (0…100 %) |
| `pir` | PIR Hareket Sensörü. Hareket algılayınca 3.3 V verir. | VCC OUT GND | kilif=modul/kablolu/klemens | hareket |
| `toprak-nem` | Toprak Nem Sensörü. Nem arttıkça çıkış gerilimi artar. | VCC GND AO | kilif=pin/klemens | nem (0…100 %) |
| `gaz-mq2` | MQ-2 Gaz Sensörü. Duman ve yanıcı gaz. DO, %50 üstünde LOW olur. | VCC GND DO AO | kilif=modul/kablolu/klemens | gaz (0…100 %) |
| `joystick` | Joystick Modülü. İki eksen ve buton. | GND VCC VRX VRY SW | kilif=modul/kablolu/klemens | x (-100…100), y (-100…100), basili |
| `keypad` | 4x4 Tuş Takımı. Matris tuş takımı. | R1 R2 R3 R4 C1 C2 C3 C4 | kilif=modul/kablolu/klemens | tus |
| `ds18b20` | DS18B20 Sıcaklık Sensörü. Tek telli dijital sıcaklık. DATA ile VCC arasına 4,7k direnç şart. | GND DATA VCC | kilif=modul/kablolu/klemens | sicaklik (-55…125 °C) |
| `bmp280` | BMP280 Basınç/Sıcaklık. Hava basıncı, sıcaklık, yükseklik. Adresi çoğu modülde 0x76. | VCC GND SCL SDA | adres (metin, varsayılan 0x76); kilif=modul/kablolu/klemens | sicaklik (-40…85 °C), basinc (300…1100 hPa) |
| `bme280` | BME280 Basınç/Sıcaklık/Nem. BMP280 gibi, ayrıca nem ölçer. | VCC GND SCL SDA | adres (metin, varsayılan 0x76); kilif=modul/kablolu/klemens | sicaklik (-40…85 °C), basinc (300…1100 hPa), nem (0…100 %) |
| `mpu6050` | MPU6050 İvme ve Jiroskop. Eğim ve dönme (GY-521). Adres 0x68. | VCC GND SCL SDA XDA XCL AD0 INT | adres (metin, varsayılan 0x68); kilif=modul/kablolu/klemens | yatis (-90…90 °), yunuslama (-90…90 °), donus (-250…250 °/s), sicaklik (-40…85 °C) |
| `bh1750` | BH1750 Işık Şiddeti. Işığı doğrudan lüks olarak verir. | VCC GND SCL SDA ADDR | adres (metin, varsayılan 0x23); kilif=modul/kablolu/klemens | isik (0…54000 lx) |
| `hx711` | HX711 + Yük Hücresi (Tartı). 5 kg yük hücresi bağlı ağırlık modülü. Kalibrasyon katsayısı 420. | GND DT SCK VCC | kilif=modul/kablolu/klemens | agirlik (0…5000 g) |
| `encoder` | Döner Kodlayıcı (KY-040). Sonsuz dönen düğme; her tıkta CLK ve DT sırayla değişir. | CLK DT SW VCC GND | kilif=modul/kablolu/klemens | konum (-100…100 tık), basili |
| `aht20` | AHT20 Isı ve Nem. Küçük ve hassas I2C sıcaklık/nem sensörü (Adafruit_AHTX0). | VCC GND SCL SDA | kilif=modul/kablolu/klemens | sicaklik (-40…85 °C), nem (0…100 %) |
| `sht31` | SHT31 Isı ve Nem. Çok hassas sıcaklık ve nem (Adafruit_SHT31). | VCC GND SCL SDA | adres (metin, varsayılan 0x44); kilif=modul/kablolu/klemens | sicaklik (-40…125 °C), nem (0…100 %) |
| `vl53l0x` | VL53L0X Lazer Mesafe. Lazerle 3-120 cm arası milimetrik mesafe. | VCC GND SCL SDA XSHUT INT | kilif=modul/kablolu/klemens | mesafe (30…1500 mm) |
| `ir-alici` | Kızılötesi Kumanda Alıcısı. TV kumandası sinyalini okur (IRremote). Tuş kodunu seç, Gönder ile yolla. | OUT GND VCC | kilif=modul/kablolu/klemens | kod (0…255), gonder |
| `max6675` | MAX6675 + K Tipi Isıl Çift. Fırın ve havya gibi yüksek sıcaklıklar (0-1024 °C). | GND VCC SCK CS SO | kilif=modul/kablolu/klemens | sicaklik (0…1000 °C) |
| `basinc-sensoru` | Basınç Sensörü (0,5-4,5 V). Vidalı sıvı/hava basınç sensörü. 5 V ile beslenir; sıfır basınçta 0,5 V, tam basınçta 4,5 V verir. | VCC GND OUT | aralik (bar, varsayılan 12); kilif=pin/klemens | basinc (0…100 %) |
| `as5600` | AS5600 Manyetik Açı Sensörü. Mıknatısın açısını 12 bit ölçer. I2C adresi hep 0x36; OUT ucu açıyı gerilim olarak da verir. | VCC GND SCL SDA DIR OUT GPO | kilif=modul/kablolu/klemens | aci (0…360 °) |
| `alev-sensoru` | Alev Sensörü (KY-026). Alevin kızılötesi ışığını görür. Alev varken DO LOW olur. | VCC GND DO AO | kilif=modul/kablolu/klemens | alev (0…100 %) |
| `ses-sensoru` | Ses Sensörü (KY-038). Ses şiddeti. Gürültüde DO LOW olur, AO dalgalanır. | VCC GND DO AO | kilif=modul/kablolu/klemens | ses (0…100 %) |
| `engel-sensoru` | Kızılötesi Engel Sensörü. 30 cm içinde engel varsa OUT LOW olur. | VCC GND OUT | kilif=modul/kablolu/klemens | mesafe (1…80 cm) |
| `cizgi-sensoru` | Çizgi Sensörü (TCRT5000). Siyah çizgide DO HIGH, beyaz zeminde LOW. | VCC GND DO AO | kilif=modul/kablolu/klemens | siyah (0…100 %) |
| `cizgi-sensoru-5` | 5 Kanal Çizgi Sensörü. Çizgi izleyen robot için. Çizginin altındaki kanal HIGH olur. | VCC GND S1 S2 S3 S4 S5 | kilif=modul/kablolu/klemens | cizgi (-100…100 %) |
| `yagmur-sensoru` | Yağmur Sensörü. Islandıkça AO düşer. | VCC GND DO AO | kilif=modul/kablolu/klemens | yagmur (0…100 %) |
| `su-seviye` | Su Seviye Sensörü. Su yükseldikçe çıkış artar. | VCC GND S | kilif=modul/kablolu/klemens | su (0…100 %) |
| `hall-sensoru` | Hall (Manyetik) Sensör. Mıknatıs yaklaşınca OUT LOW olur. | VCC GND OUT | kilif=modul/kablolu/klemens | miknatis (0…100 %) |
| `titresim-sensoru` | Titreşim Sensörü (SW-420). Sarsıntıda DO hızla açılıp kapanır. | VCC GND DO | kilif=modul/kablolu/klemens | titresim (0…100 %) |
| `egim-sensoru` | Eğim Anahtarı (SW-520D). 45 derecenin üstünde konum değiştirir. | VCC GND DO | kilif=modul/kablolu/klemens | egim (0…90 °) |
| `dokunmatik` | Dokunmatik Düğme (TTP223). Dokununca SIG HIGH olur. | VCC GND SIG | kilif=modul/kablolu/klemens | dokunma (0…1) |
| `mq135` | MQ-135 Hava Kalitesi. CO2, amonyak, duman. Isınması gerekir, çok akım çeker. | VCC GND DO AO | kilif=modul/kablolu/klemens | kirlilik (0…100 %) |
| `mq3` | MQ-3 Alkol Sensörü. Nefesteki alkol. | VCC GND DO AO | kilif=modul/kablolu/klemens | alkol (0…100 %) |
| `mq7` | MQ-7 Karbonmonoksit. Karbonmonoksit gazı. | VCC GND DO AO | kilif=modul/kablolu/klemens | co (0…100 %) |
| `uv-sensoru` | UV Sensörü (GUVA-S12SD). Her UV indeksi için 0,1 V. | VCC GND OUT | kilif=modul/kablolu/klemens | uv (0…11) |
| `nabiz-sensoru` | Nabız Sensörü. Her kalp atışında çıkışta tepe oluşur. | VCC GND S | kilif=modul/kablolu/klemens | nabiz (40…180 atım/dk) |
| `sharp-mesafe` | Sharp Kızılötesi Mesafe (10-80 cm). Uzaklaştıkça gerilim eğri biçimde düşer. | VCC GND OUT | kilif=modul/kablolu/klemens | mesafe (10…80 cm) |
| `gerilim-sensoru` | Gerilim Ölçme Modülü (0-25 V). VIN gerilimini 5e böler. Ölçülen devreyle GND ortak olmalı. | VCC GND S VIN | kilif=modul/kablolu/klemens | - |
| `akim-sensoru` | Akım Sensörü ACS712 (benzetim). Sıfır akımda VCC/2, amper başına 185 mV. Akım sürgüyle verilir. | VCC GND OUT | kilif=modul/kablolu/klemens | akim (-5…5 A) |
| `fsr-modul` | Kuvvet Sensörü (FSR). Bastıkça çıkış artar. | VCC GND AO | kilif=modul/kablolu/klemens | kuvvet (0…100 N) |
| `esneklik-sensoru` | Esneklik (Flex) Sensörü. Büküldükçe çıkış düşer. | VCC GND AO | kilif=modul/kablolu/klemens | bukulme (0…90 °) |
| `ph-sensoru` | pH Sensörü. pH 7 iken 2,5 V; asitte yükselir. | VCC GND PO | kilif=modul/kablolu/klemens | ph (0…14) |
| `tds-sensoru` | TDS Su Kalitesi. Sudaki çözünmüş madde. | VCC GND A | kilif=modul/kablolu/klemens | tds (0…1000 ppm) |
| `bulaniklik` | Bulanıklık Sensörü. Su bulandıkça gerilim düşer. | VCC GND A | kilif=modul/kablolu/klemens | bulanik (0…100 %) |
| `mikrodalga-hareket` | Mikrodalga Hareket (RCWL-0516). Duvar arkasından bile hareket algılar. | VCC GND OUT | kilif=modul/kablolu/klemens | hareket (0…1) |
| `lazer-modul` | Lazer Modülü (KY-008). Kırmızı lazer. Göze tutma. | VCC GND S | kilif=modul/kablolu/klemens | - |
| `mq4` | MQ-4 Doğalgaz (Metan). Doğalgaz arttıkça AO gerilimi yükselir. Gerçekte 24 saat ön ısıtma ister. | VCC GND DO AO | kilif=modul/kablolu/klemens | gaz (0…100 %) |
| `mq9` | MQ-9 Karbonmonoksit ve Yanıcı Gaz. Gaz arttıkça AO gerilimi yükselir. | VCC GND DO AO | kilif=modul/kablolu/klemens | gaz (0…100 %) |
| `ldr-modul` | Işık Sensörü Modülü (LDR). Işık arttıkça AO düşer; DO karanlıkta HIGH olur. | VCC GND DO AO | kilif=modul/kablolu/klemens | isik (0…100 %) |
| `kapasitif-nem` | Kapasitif Toprak Nem Sensörü. Paslanmaz. Nem arttıkça gerilim düşer. | GND VCC AOUT | kilif=modul/kablolu/klemens | nem (0…100 %) |
| `mikrofon-max4466` | Mikrofon Modülü (MAX4466). Ses dalgasını besleme geriliminin yarısı çevresinde verir. | VCC GND OUT | kilif=modul/kablolu/klemens | ses (0…100 %) |
| `hall-analog` | Analog Hall Sensörü (49E). Mıknatıs yokken VCC/2; kutba göre artar ya da azalır. | VCC GND OUT | kilif=modul/kablolu/klemens | alan (-100…100 mT) |
| `ntc-modul` | NTC Sıcaklık Modülü. 10k NTC ve 10k dirençli gerilim bölücü. Sıcaklık arttıkça çıkış düşer. | VCC GND AO | kilif=modul/kablolu/klemens | sicaklik (-20…100 °C) |
| `manyetik-kapi` | Manyetik Kapı Sensörü Modülü. Kapı kapalıyken OUT LOW, açılınca HIGH olur. | VCC GND OUT | kilif=modul/kablolu/klemens | acik (0…1) |

### Hareket ve Ses

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `servo` | Servo Motor. 0-180° konum motoru. Modeli akımını, hızını ve ölçüsünü belirler. | GND VCC SIG | model=SG90/MG90S/MG996R/DS3225; kilif=pin/klemens | - |
| `dc-motor` | DC Motor. Doğrudan Arduino pinine bağlanmaz. | 1 2 | direnc (Ω, varsayılan 10); rpm (rpm, varsayılan 6000); gerilim (V, varsayılan 6); kilif=pin/klemens | - |
| `buzzer` | Buzzer. aktif: gerilim verince öter. pasif: tone() ister. | + - | tip=pasif/aktif; kilif=modul/kablolu/klemens | - |
| `role` | Röle Modülü 5V. IN aktifken COM-NO birleşir. | VCC GND IN NO COM NC | tetik=HIGH/LOW; kilif=pin/klemens | - |
| `step-motor` | Step Motor + ULN2003. 2048 adım/tur redüktörlü motor ve sürücüsü. | IN1 IN2 IN3 IN4 GND VCC | kilif=pin/klemens | - |
| `l298n` | L298N Motor Sürücü Modülü. İki motoru iki yönde sürer (2 A). ENA/ENB boşsa sürekli açık. | 12V GND 5V ENA IN1 IN2 IN3 IN4 ENB OUT1 OUT2 OUT3 OUT4 | kilif=modul/kablolu/klemens | - |
| `tb6612` | TB6612FNG Motor Sürücü. Verimli, küçük motor sürücü (1,2 A). | VM VCC GND AO1 AO2 BO2 BO1 PWMA AIN2 AIN1 STBY BIN1 BIN2 PWMB | kilif=modul/kablolu/klemens; sira (mm, varsayılan 17.78) | - |
| `a4988` | A4988 Step Motor Sürücü. STEP her yükselişte bir adım atar. RST ile SLP birbirine bağlanmalı. | EN MS1 MS2 MS3 RST SLP STEP DIR VMOT GND 2B 2A 1A 1B VDD | kilif=modul/kablolu/klemens; sira (mm, varsayılan 12.7) | - |
| `nema17` | NEMA17 Step Motor. 200 adım/tur, iki bobinli. A4988 gibi sürücü ister. | 1A 1B 2A 2B | kilif=pin/klemens | - |
| `pca9685` | PCA9685 16 Kanal Servo Sürücü. İki telle 16 servo ya da LED. VCC mantık, servoların beslemesi ayrı olmalı. | GND OE SCL SDA VCC V+ P0 P1 P2 P3 P4 P5 P6 P7 P8 P9 P10 P11 P12 P13 P14 P15 | adres (metin, varsayılan 0x40); kilif=modul/kablolu/klemens | - |
| `drv8833` | DRV8833 Motor Sürücü. Küçük robotlar için iki motorlu sürücü (1,5 A, 3-10 V). | IN1 IN2 IN3 IN4 GND VM OUT1 OUT2 OUT3 OUT4 | kilif=modul/kablolu/klemens; sira (mm, varsayılan 12.7) | - |
| `l9110s` | L9110S Motor Sürücü. Ucuz iki motorlu sürücü (0,8 A). | A-1A A-1B B-1A B-1B VCC GND OA1 OA2 OB1 OB2 | kilif=modul/kablolu/klemens | - |
| `vana` | Selenoid Vana. Elektrik verilince açılan vana (normalde kapalı). Transistör ya da röle ile sürülür, bobini koruma diyodu ister. | 1 2 | gerilim (V, varsayılan 24); akim (A, varsayılan 0.27); kilif=pin/klemens | - |
| `pompa` | Diyaframlı Pompa. Basınç yükseldikçe daha çok akım çeker. Akım değeri en yüksek basınç içindir. | 1 2 | gerilim (V, varsayılan 24); akim (A, varsayılan 1); rpm (rpm, varsayılan 3000); kilif=pin/klemens | basinc (0…100 %) |
| `yuk` | Genel Yük. Listede olmayan iki uçlu her yük: gerilimini ve akımını yaz. bobin=evet ise koruma diyodu istenir. | 1 2 | gerilim (V, varsayılan 12); akim (A, varsayılan 0.5); bobin (bool, varsayılan false); kilif=pin/klemens | - |
| `can-motor` | CAN'li Robot Motoru (RMD-X). Sürücüsü içinde olan motor. RMD-X iletileriyle (0x140 + kimlik) hız ve konum alır. | V+ GND CANH CANL | kimlik (sayi, varsayılan 1); gerilim (V, varsayılan 24); akim (A, varsayılan 3); kilif=pin/klemens | - |

### Entegreler

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `ne555` | NE555 Zamanlayıcı. Zamanlayıcı / osilatör. | GND TRIG OUT RESET CTRL THR DIS VCC | kilif=delikli/soic | - |
| `lm358` | LM358 Op-Amp (çiftli). İki işlemsel yükselteç. | 1OUT 1IN- 1IN+ GND 2IN+ 2IN- 2OUT VCC | kilif=delikli/soic | - |
| `74hc595` | 74HC595 Kaydırmalı Yazmaç. 3 pinden 8 çıkış. | QB QC QD QE QF QG QH GND QH2 MR SHCP STCP OE DS QA VCC | kilif=delikli/soic | - |
| `74hc08` | 74HC08 VE Kapısı. Dört adet 2 girişli VE. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | kilif=delikli/soic | - |
| `74hc32` | 74HC32 VEYA Kapısı. Dört adet 2 girişli VEYA. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | kilif=delikli/soic | - |
| `74hc00` | 74HC00 VE DEĞİL Kapısı. Dört adet NAND. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | kilif=delikli/soic | - |
| `74hc86` | 74HC86 ÖZEL VEYA Kapısı. Dört adet XOR. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | kilif=delikli/soic | - |
| `74hc04` | 74HC04 DEĞİL Kapısı. Altı adet evirici. | 1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC | kilif=delikli/soic | - |
| `l293d` | L293D Motor Sürücü. İki DC motoru iki yönde sürer. | EN1 IN1 OUT1 GND OUT2 IN2 VS EN2 IN3 OUT3 OUT4 IN4 VCC | - | - |
| `uln2003` | ULN2003 Darlington Dizisi. 7 kanal, role ve step motor için akım yükseltici. | 1B 2B 3B 4B 5B 6B 7B GND COM 7C 6C 5C 4C 3C 2C 1C | kilif=delikli/soic | - |
| `lm393` | LM393 Karşılaştırıcı (çiftli). İki gerilimi karşılaştırır. Çıkışı açık kollektör: pull-up direnci ister. | 1OUT 1IN- 1IN+ GND 2IN+ 2IN- 2OUT VCC | kilif=delikli/soic | - |
| `pc817` | PC817 Optokuplör. Işıkla yalıtım: iki devreyi elektriksel olarak ayırır. | A K E C | - | - |
| `74hc165` | 74HC165 Paralel-Seri Yazmaç. 3 pinle 8 giriş okur. | PL CP D4 D5 D6 D7 Q7N GND Q7 DS D0 D1 D2 D3 CE VCC | kilif=delikli/soic | - |
| `74hc138` | 74HC138 3-8 Kod Çözücü. 3 bitle 8 çıkıştan birini LOW yapar. | A0 A1 A2 E1 E2 E3 Y7 GND Y6 Y5 Y4 Y3 Y2 Y1 Y0 VCC | kilif=delikli/soic | - |
| `cd4017` | CD4017 Onlu Sayıcı. Her darbede sıradaki çıkış HIGH olur; yürüyen ışık için ideal. | Q5 Q1 Q0 Q2 Q6 Q7 Q3 GND Q8 Q4 Q9 CO CE CLK RST VCC | kilif=delikli/soic | - |
| `cd4051` | CD4051 Analog Çoklayıcı. 3 pinle 8 analog girişten birini seçer. | Y4 Y6 Z Y7 Y5 INH VEE GND S2 S1 S0 Y3 Y0 Y1 Y2 VCC | kilif=delikli/soic | - |

### Güç

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `pil-9v` | 9V Pil. 9 V kare pil. | + - | gerilim (V, varsayılan 9); icdirenc (Ω, varsayılan 1.7); kapasite (mAh, varsayılan 500); kilif=pin/klemens | - |
| `pil-aa4` | 4xAA Pil Yuvası (6V). Dört adet AA pil. | + - | gerilim (V, varsayılan 6); icdirenc (Ω, varsayılan 0.6); kapasite (mAh, varsayılan 2000); kilif=pin/klemens | - |
| `lipo` | LiPo Pil 3.7V. Tek hücre lityum pil. | + - | gerilim (V, varsayılan 3.7); icdirenc (Ω, varsayılan 0.08); kapasite (mAh, varsayılan 2000); kilif=pin/klemens | - |
| `guc-kaynagi` | Ayarlı Güç Kaynağı. Akım sınırlı laboratuvar kaynağı. | + - | gerilim (V, varsayılan 5); akim (A, varsayılan 1); kilif=pin/klemens | - |
| `7805` | 7805 5V Regülatör. 7-25 V girişten 5 V üretir. | IN GND OUT | - | - |
| `lm317` | LM317 Ayarlı Regülatör. Çıkış = 1,25 × (1 + R2/R1). R1 OUT-ADJ, R2 ADJ-GND arasında. | ADJ OUT IN | - | - |
| `ams1117` | AMS1117 Regülatör. 5 V hattından 3,3 V üretir. | GND OUT IN | cikis=3.3/5/1.8; kilif=delikli/sot223 | - |
| `lm2596` | LM2596 Düşürücü Modül. Yüksek gerilimi verimli biçimde düşürür (3 A). | IN+ IN- OUT+ OUT- | cikis (V, varsayılan 5); kilif=modul/kablolu/klemens | - |
| `xl4015` | XL4015 Düşürücü Modül. Yüksek gerilimi düşürür (5 A). 3 A üstünde soğutucu ve hava akışı ister. | IN+ IN- OUT+ OUT- | cikis (V, varsayılan 5); kilif=modul/kablolu/klemens | - |
| `mt3608` | MT3608 Yükseltici Modül. Pil gerilimini yükseltir (2 A). | IN+ IN- OUT+ OUT- | cikis (V, varsayılan 9); kilif=modul/kablolu/klemens | - |
| `usb-guc` | USB 5V Güç. USB adaptör veya powerbank. | + - | gerilim (V, varsayılan 5); icdirenc (Ω, varsayılan 0.15); kilif=pin/klemens | - |
| `adaptor-12v` | 12V Adaptör. 12 V 2 A adaptör. | + - | gerilim (V, varsayılan 12); icdirenc (Ω, varsayılan 0.2); akim (A, varsayılan 2); kilif=pin/klemens | - |
| `pil-18650x2` | 2x18650 Pil (7.4V). Seri iki lityum pil. | + - | gerilim (V, varsayılan 7.4); icdirenc (Ω, varsayılan 0.1); kapasite (mAh, varsayılan 2600); kilif=pin/klemens | - |
| `pil-cr2032` | CR2032 Düğme Pil (3V). Küçük pil; birkaç mA verir. | + - | gerilim (V, varsayılan 3); icdirenc (Ω, varsayılan 15); kapasite (mAh, varsayılan 220) | - |
| `irf520-modul` | IRF520 MOSFET Modülü. Küçük sinyalle motor, şerit LED gibi yükleri açıp kapatır. V+ ile VIN aynı hattır. | SIG VCC GND V+ V- VIN | kilif=modul/kablolu/klemens | - |
| `tp4056` | TP4056 Lityum Pil Şarj Modülü. 5 V USB ile tek lityum pili 1 A akımla şarj eder. | IN+ IN- OUT+ BAT+ BAT- OUT- | kilif=modul/kablolu/klemens | - |
| `seviye-cevirici` | Seviye Çevirici. 5 V ve 3,3 V kartları çift yönlü bağlar. I2C ile de çalışır. | LV1 LV2 LV GND LV3 LV4 HV1 HV2 HV HV3 HV4 | kilif=modul/kablolu/klemens; sira (mm, varsayılan 10.16) | - |
| `adaptor-24v` | 24V Adaptör. 24 V anahtarlamalı adaptör. Akım sınırını üstündeki etikete göre yaz. | + - | gerilim (V, varsayılan 24); icdirenc (Ω, varsayılan 0.15); akim (A, varsayılan 3); kilif=pin/klemens | - |

### Ölçüm

| Yazım | Parça | Pinler | Ayarlar | Simülasyon girdileri |
|---|---|---|---|---|
| `voltmetre` | Voltmetre. İki nokta arasındaki gerilim. Paralel bağlanır. | + - | kilif=modul/kablolu/klemens | - |
| `ampermetre` | Ampermetre. Seri bağlanır, akımı ölçer. | + - | kilif=modul/kablolu/klemens | - |
| `sinyal-uretec` | Sinyal Üreteci. Sinüs, kare, üçgen. | OUT GND | dalga=sinus/kare/ucgen; frekans (Hz, varsayılan 100); genlik (V, varsayılan 2.5); ofset (V, varsayılan 2.5); kilif=modul/kablolu/klemens | - |
| `ds3231` | DS3231 Hassas Saat (RTC). Pilli saat; bilgisayarın saatiyle başlar. | 32K SQW SCL SDA VCC GND | kilif=modul/kablolu/klemens | sicaklik (-40…85 °C) |
| `ds1307` | DS1307 Saat (RTC). Pilli saat, 5 V ile çalışır. | SQ DS SCL SDA VCC GND | kilif=modul/kablolu/klemens | - |
| `ads1115` | ADS1115 16 Bit ADC. Dört kanal, 16 bit gerilim ölçer (Adafruit_ADS1X15). | VCC GND SCL SDA ADDR ALRT A0 A1 A2 A3 | adres (metin, varsayılan 0x48); kilif=modul/kablolu/klemens | - |
| `ina219` | INA219 Akım/Gerilim Ölçer. Yükle seri bağlanır; gerilim, akım ve gücü I2C ile verir. | VCC GND SCL SDA VIN+ VIN- | adres (metin, varsayılan 0x40); kilif=modul/kablolu/klemens | - |
| `can-alici` | CAN Alıcı-Verici (SN65HVD230). ESP32'nin CAN denetleyicisini iki telli CAN hattına bağlar. Hattın iki ucunda 120 Ω olmalı. | VCC GND CTX CRX CANH CANL | kilif=modul/kablolu/klemens | - |

## Desteklenen Arduino kütüphaneleri

Dil: sınıf, struct, enum, dizi, işaretçi, referans, String, #define, kesme (attachInterrupt) desteklenir. `template`, `std::vector` ve FreeRTOS görevleri desteklenmez.

- **Serial**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
- **SoftwareSerial**: begin, available, read, peek, listen, flush, readString, readStringUntil, parseInt, setTimeout
- **Servo**: attach, write, writeMicroseconds, read, readMicroseconds, detach, attached, setPeriodHertz
- **LiquidCrystal**: begin, clear, home, setCursor, createChar, blink, noBlink, cursor, noCursor, display, noDisplay, scrollDisplayLeft, scrollDisplayRight, autoscroll, noAutoscroll
- **LiquidCrystal_I2C**: init, begin, backlight, noBacklight, setBacklight, clear, home, setCursor, createChar, blink, noBlink, cursor, noCursor, display, noDisplay, scrollDisplayLeft, scrollDisplayRight
- **Adafruit_SSD1306**: begin, display, clearDisplay, setTextSize, setTextColor, setCursor, drawPixel, drawLine, drawRect, fillRect, drawCircle, fillCircle, drawTriangle, fillTriangle, drawRoundRect, fillRoundRect, drawFastHLine, drawFastVLine, drawBitmap, fillScreen, width, height, setRotation, invertDisplay, dim, setTextWrap, getCursorX, getCursorY, cp437
- **Adafruit_NeoPixel**: begin, show, setPixelColor, setBrightness, getBrightness, clear, numPixels, Color, ColorHSV, gamma32, fill, getPixelColor
- **DHT**: begin, readTemperature, readHumidity, computeHeatIndex
- **OneWire**: reset, skip, select, search, reset_search
- **DallasTemperature**: begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution, setWaitForConversion, isConversionComplete, getDS18Count
- **TwoWire**: begin, beginTransmission, endTransmission, requestFrom, available, read, setClock
- **EEPROM**: begin, read, write, update, commit, length, end
- **Stepper**: setSpeed, step
- **Keypad**: getKey, waitForKey, setDebounceTime
- **SPI**: begin, end, transfer, setBitOrder, setDataMode, setClockDivider
- **WiFi**: begin, status, localIP, gatewayIP, mode, disconnect, reconnect, isConnected, RSSI, SSID, macAddress, setHostname, hostname, setAutoReconnect, persistent, setSleep, softAP, softAPIP, softAPgetStationNum, scanNetworks, waitForConnectResult
- **WiFiClient**: available, read, peek, readString, readStringUntil, connected, stop, flush, setTimeout, setInsecure, setCACert
- **WiFiServer**: begin, available, accept, end, setNoDelay
- **HTTPClient**: begin, addHeader, GET, POST, PUT, DELETE, getString, getSize, end, errorToString, setTimeout, setReuse, setFollowRedirects, setUserAgent, setAuthorization
- **WebServer**: begin, on, onNotFound, handleClient, send, send_P, sendHeader, arg, argName, args, hasArg, uri, method, stop, close, setContentLength, sendContent
- **JsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **JsonVariant**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **DeserializationError**: c_str, f_str
- **WiFiClientSecure**: available, read, peek, readString, readStringUntil, connected, stop, flush, setTimeout, setInsecure, setCACert
- **ESP8266WebServer**: begin, on, onNotFound, handleClient, send, send_P, sendHeader, arg, argName, args, hasArg, uri, method, stop, close, setContentLength, sendContent
- **StaticJsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **DynamicJsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **JsonObject**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **JsonArray**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **Adafruit_BMP280 / Adafruit_BME280**: begin(0x76), setSampling, readTemperature, readPressure (Pa), readAltitude, readHumidity (yalnız BME280)
- **Adafruit_MPU6050** (+ Adafruit_Sensor): begin, setAccelerometerRange, setGyroRange, setFilterBandwidth, getEvent(&a, &g, &t)
- **MPU6050**: initialize, testConnection, getMotion6, getAcceleration, getRotation, getTemperature. Wire ile yazmaç okumak da çalışır
- **RTClib** (RTC_DS3231, RTC_DS1307, DateTime): begin, adjust, now, lostPower, isrunning, getTemperature; year, month, day, hour, minute, second, dayOfTheWeek, unixtime
- **BH1750**: begin, readLightLevel
- **HX711**: begin(DT, SCK), set_scale, tare, get_units, read, read_average, is_ready
- **TM1637Display**: setBrightness, showNumberDec, showNumberDecEx, setSegments, encodeDigit, clear
- **LedControl** (MAX7219): shutdown, setIntensity, clearDisplay, setLed, setRow, setColumn, setDigit
- **AccelStepper**: setMaxSpeed, setAcceleration, setSpeed, moveTo, move, run, runSpeed, runToPosition, distanceToGo, currentPosition, stop
- **IRremote** (ir-alici): IrReceiver.begin(pin), decode(), decodedIRData.command, resume(); eski IRrecv + decode_results da çalışır
- **Adafruit_PWMServoDriver** (pca9685): begin, setPWMFreq(50), setPWM(kanal, 0, 0-4095), writeMicroseconds, setPin
- **Adafruit_INA219**: begin, getBusVoltage_V, getCurrent_mA, getPower_mW, getShuntVoltage_mV. **Adafruit_ADS1115** (Adafruit_ADS1X15.h): begin, setGain, readADC_SingleEnded, computeVolts
- **VL53L0X**: init, setTimeout, startContinuous, readRangeContinuousMillimeters, readRangeSingleMillimeters. **Adafruit_VL53L0X**: begin, rangingTest(&m, false), readRange
- **Adafruit_AHTX0** (aht20): begin, getEvent(&nem, &sicaklik). **Adafruit_SHT31**: begin(0x44), readTemperature, readHumidity. **max6675.h**: MAX6675(SCK, CS, SO), readCelsius
- **AS5600** (as5600, + Wire.h): begin, isConnected, detectMagnet, rawAngle, readAngle (0-4095), getCumulativePosition; derece = readAngle() * AS5600_RAW_TO_DEGREES
- **CAN** (CAN.h, ESP32 + can-alici): CAN.setPins(rx, tx), begin(500E3), beginPacket(kimlik), write, endPacket, parsePacket, packetId, available, read
- **NewPing** (hc-sr04): ping_cm, ping_median, convert_cm. **Bounce2**: Bounce, attach, interval, update, fell, rose. **PID_v1**: PID(&giris, &cikis, &hedef, Kp, Ki, Kd, DIRECT), SetMode, Compute, SetOutputLimits
- **OneWire + DallasTemperature** (DS18B20): begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution
- **Çekirdek**: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, millis, micros, delay, delayMicroseconds, tone, noTone, pulseIn, shiftOut, map, constrain, random, attachInterrupt, ledcSetup, ledcAttachPin, ledcAttach, ledcWrite

## Wi-Fi ve internet

- Wi-Fi'li kartlar: `arduino-uno-r4`, `deneyap-kart`, `deneyap-kart-1a`, `deneyap-kart-1a-v2`, `deneyap-kart-g`, `deneyap-mini`, `deneyap-mini-v2`, `esp32-devkit`, `esp8266-nodemcu`, `esp32-s3-devkit`, `esp32-c3-supermini`, `raspberry-pico-w`, `raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`
- Bağlanma, HTTPClient ile istek, ArduinoJson ile çözümleme ve WebServer/WiFiServer ile sayfa sunma çalışır. MQTT, WebSocket, UDP ve Bluetooth çalışmaz.
- Kart internete ancak kullanıcı Ağ sekmesinden izin verirse çıkar. Senaryoda yanıtı kendin ver: `internet "adres parçası" "yanıt"`. API anahtarı gerektirmeyen adresleri seç (ör. api.open-meteo.com).

## Python

- **Raspberry Pi** (`raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`): gpiozero, RPi.GPIO, requests, smbus2, RPLCD.i2c. Pinleri devrede `pi.GPIO17` biçiminde yaz, kodda BCM numarası kullan. Analog giriş yoktur. `void setup` yazılmaz.
- **ESP32, Pico** (MicroPython): machine (Pin, PWM, ADC, I2C, Timer), neopixel, dht, ssd1306, network, urequests.
- Ortak: time, math, random, json, datetime, sys. numpy, asyncio, threading, socket, flask ve dosya işlemleri desteklenmez.

```python
from gpiozero import LED, Button
from signal import pause

led = LED(17)
buton = Button(2)
buton.when_pressed = led.on
buton.when_released = led.off
pause()
```

## Senaryo dili

| Satır | Anlamı |
|---|---|
| `bekle 500ms` | Süre geçir (us, ms, sn) |
| `bas btn1` / `bırak btn1` | Butona bas / bırak |
| `ayarla pot1.konum 75` | Simülasyon girdisini değiştir |
| `yaz "komut\n"` | Seri porttan karta veri gönder |
| `kontrol led1 yanıyor` | yanıyor, sönük, ötüyor, sessiz, dönüyor, duruyor, çekili, bırakılmış |
| `kontrol led1 akım < 20mA` | akım, gerilim, açı, devir ile <, >, <=, >=, ~ |
| `kontrol uno.9 > 4V` | Pin gerilimi |
| `kontrol lcd "Merhaba"` | Ekranda yazı |
| `kontrol seri "Hazır"` | Seri çıktıda yazı |
| `internet "open-meteo" "{\"t\":21}"` | Bu adrese giden isteğe verilecek yanıt |
| `istek "/ac"` / `istek POST "/ayar" "v=5"` | Kartın web sunucusuna istek gönder |
| `kontrol web "Açık"` / `kontrol web 200` | Son web yanıtında yazı / durum kodu |
| `kontrol hata yok` | Simülasyonda hata oluşmadı |

## PCB (isteğe bağlı)

Kart kendiliğinden yerleşir ve çizilir; `pcb` bloğu yalnız özel istek varsa yazılır.

```pcb
kart 60x40 yaricap=2
kural iz=0.4 guc=0.8 aralik=0.25
led1 12,8 90 kilit
delik 3.2 3,3
yazi ust 1.5 20,37 "Projem v1"
```

Birim mm'dir. `<ad> x,y [açı] [alt] [kilit]` parçayı sabitler. SMD için parçaya kılıf yaz: `r1 = direnc 10k kilif=0805`. Kablolar için `konnektor-2` gibi parçalar kullan.

Köşelere montaj deliği için `delik kose 3.2`, 5 A üstü kartlarda 2 oz bakır için `kural bakir=2` yaz.

Güç yolları hattın akımına göre kendiliğinden kalınlaşır, 0,8 A üstü hatlar çevrelerindeki boş bakıra yayılır (`kural alan=yok` kapatır). Çıplak entegrelerin beslemesine 100 nF ekle: `c1 = kondansator 100nF`. 2,5 A üstü çeken ya da vidayla bağlanacak parçaya `klemens`, karta oturmayıp kabloyla gelen modüle `kablolu` yaz: `v1 = vana 24V klemens`, `aci = as5600 kablolu`.

## 3B yerleşim (isteğe bağlı)

Kart ve parçalar bir 3B gövdenin içine konacaksa `sistem` bloğu yaz; gövde dosyası (STEP, STL, GLB) projenin yanında durur.

```sistem
govde kol dosya=onkol.stl birim=mm saydam=0.4
govde ust dosya=ustkol.stl birim=mm
eklem dirsek govde=kol bagli=ust eksen=0,1,0 merkez=150,0,35 aci=0..120
pcb @ kol 12,40,8 don=0,0,90
srv @ ust 60,0,15
kablo srv yol=kol:110,20,60
ayar bosluk=0 isi=3 pay=10
```

Birim mm ve derece, z yukarıdır. Konum parçanın tabanının ortasıdır ve bağlı olduğu gövdeye göredir; `don` önce x, sonra y, sonra z ekseninde döndürür. `pcb` kartın kendisidir. Eklemde `bagli` gövde, açı 0 iken durduğu yerde çizilmiş olmalıdır. Sökülen kapağa `kapak=evet` yaz.

STEP dosyasının birimi içindedir, `birim=` yazma; montajdan tek parça almak için `govde kol dosya=robot.step parca="On kol"`. Her dosya kendi sıfır noktasıyla gelir. Gövdeyi yerine `konum=x,y,z` ve `don=x,y,z` ile oturt: `govde ust dosya=ustkol.stl konum=150,0,35 don=0,90,0`. Bunlar bütün eklemler 0 iken sahnedeki yeridir; `merkez` ve `eksen` ise `govde=` ile yazılan gövdenin kendi eksenlerindedir. Mil ve yatak doğal olarak iç içedir; eksenin çevresinde denetlenmeyecek yarıçapı `muaf=6` ile yaz. Kablo yolu düz parçalardan oluşur: duvardan geçiyorsa `yol=` ile ara nokta ver.

Yalnız kablolu parçaları yerleştir; diğerleri kartın üstünde durur.

## Gövde çizimi (isteğe bağlı)

STL dosyası yoksa gövdeyi kendin kur: her gövde için `sekil <ad>` bloğu yaz. Satırlar sırayla uygulanır; başına `-` konan satır oyar, `&` yalnız ortak kısmı bırakır.

```sekil kutu
en = 80
boy = 60
duvar = 2
kutu en,boy,30 yuvarla=4 kalinlik=duvar acik=ust
ayak M3 h=5 @ 0,0,duvar tekrar=2x2 ara=en-16,boy-16
pencere usb-c yuz=sol @ 0,-4
delik 8 yuz=on @ 20,0
izgara 30,10 yuz=arka tur=cizgi
- yazi "Projem" boy=7 h=0.6 yuz=on @ -10,0
```

- Şekiller: `kutu en,boy,yük` `silindir çap,yük` `koni altçap,üstçap,yük` `kure çap` `boru dış,iç,yük` `halka çap,kalınlık` `altigen ölçü,yük` `kama en,boy,yük` `cokgen x,y;x,y;… h=5` `cevir x,z;x,z;…` `yazi "metin" boy=8 h=1` `disli diş,modül,yük delik=5` `gecis alten,altboy,üsten,üstboy,yük yuvarla=2,10` (altından üstüne biçim değiştirir) `yol x,y,z;x,y,z;… cap=6 ic=4 yuvarla=8` (boru, tel, kulp; `kesit=8,4` köşeli) `vida M8,20` (dış diş; `- vida M8,15 yuz=ust` dişli delik açar) `tirnak en,boy` (geçmeli kapak tırnağı) `ayak M3 h=6` `sekil ad` `dosya x.stl`.
- Kendiliğinden oyanlar: `delik çap` ya da `delik M3 kafa=havsa` (silindir, havsa, somun), `yarik uzunluk,genişlik`, `pencere en,yük` ya da soket adı (usb-c, usb-b, micro-usb, hdmi, rj45, dc-jak), `izgara en,yük`. `derin=` yazılmazsa yalnız ilk duvarı deler; `derin=hepsi` boydan boya deler.
- Yer: `@ x,y,z` şeklin tabanının ortasıdır; ilk kutu 0,0 merkezli ve tabanı z=0'dır. `yuz=ust|alt|on|arka|sag|sol` yazılırsa yer, o yüzün ortasından dışarıdan bakarken sağa ve yukarı ölçülür.
- Ayarlar: `yuvarla=` dik köşeler, `kenar=` üst ve alt kenarlar, `pah=`, `kalinlik=` içi boş, `acik=ust|alt|iki`, `don=x,y,z`, `tekrar=3x2 ara=20,15`, `cember=6,40`, `ayna=x|y|xy`.
- `dip=3`, eklenen şeklin gövdeyle birleştiği kenarı hangi açıda olursa olsun yuvarlar, parçayı sağlamlaştırır; oyan satırda deliğin ağzını yuvarlar. Çizimde tek köşeyi yuvarlamak için üçüncü sayı yaz: `cokgen 0,0;40,0,8;40,30;0,30 h=5`.
- Vida dişi 3B yazıcıda M5 ve üstünde temiz çıkar; küçük vidada `ayak` ya da `delik M3 kafa=somun` kullan.
- Ayrı basılacak kapak ayrı bloktur; ilk satırına `kullan kutu` yazınca kutunun değişkenlerini kullanır. `sistem` bloğunda dosya yazmadan `govde kapak konum=0,0,30` ile yerine koy.
- Sayıların içinde boşluk olmaz: `en/2-3`. Duvar en az 1,2 mm, geçmeli parçalarda her yanda 0,15–0,3 mm pay bırak.

## Malzeme seçimi (isteğe bağlı)

```malzeme
v1 = "1/4 selenoid vana 24V" 265.47 TL magaza=ornek.com tarih=2026-12-24
esp = elimde
ek "PE hortum 1/4, 5 m" 100 TL adet=2 tahmin
```

Fiyatı ve mağazayı yalnız gerçekten baktıysan yaz; bilmiyorsan boş bırak ya da `tahmin` ekle. Uydurma bağlantı yazma.

## Komut satırı

Bilgisayarda komut çalıştırabiliyorsan sonucu kendin sına:

```sh
devrelab denetle proje.md --json
devrelab calistir proje.md --json
devrelab guc proje.md
devrelab pcb proje.md --cikti kart --ara 40
devrelab sistem proje.md --json
devrelab sistem proje.md --cikti kol
devrelab sekil proje.md --cikti baski
devrelab goruntu proje.md --gorunum sistem --aci 35,25 --boyut 1920x1080 --cikti kol.png
devrelab parcalar --ara vana --json
```

Çıkış kodu 0 sorunsuz, 1 hata, başarısız senaryo ya da bulunamayan gövde dosyası demektir (`denetlenemedi` alanına bak). Yanlış yazılan ayarlar `"rnk" ayarı yok` gibi uyarı verir; onları da düzelt. `denetle` ve `calistir` temiz olana kadar düzelt.

## Listede olmayan kart

```kart
id: ozel-kartim
ad: Özel Kartım
mcu: esp32
renk: #1d4ed8
sol: 3V3 GND D0=23 D1=22 A0=36
sag: 5V GND SDA=21 SCL=22 LED=2
led: 2
```

`mcu`: avr, esp32, esp32s2, esp32s3, esp32c3, esp8266, rp2040, stm32, ra4m1. Wi-Fi varsa `kablosuz: evet`. Pinler `ETİKET=GPIO/takma` biçimindedir; `_` boşluk bırakır. Kenarlar: sol, sag, ust, alt.

## Listede olmayan parça

```parca
id: yagmur-sensoru
ad: Yağmur Sensörü
ust: VCC GND AO
surgu: yagmur 0..100 = 20 %
cikis: AO = VCC * (1 - yagmur/100)
yuk: VCC 5mA
```

`surgu` kullanıcıya bir ayar çubuğu verir, `cikis` pin gerilimini hesaplar (kullanılabilir: VCC, diğer pin adları, sürgü adları, t, + - * / < > ==, min, max, abs, sin, exp, eger(koşul,a,b)), `yuk` çekilen akımdır.

## Göndermeden önce denetle

- Her parça tanımlı mı, her pin adı listede var mı?
- Her LED'in direnci, her modülün VCC ve GND bağlantısı var mı?
- Koddaki pinler devreyle aynı mı?
- Yanıtın `# Proje adı` ile başlayıp son bloğun kapanışıyla bitiyor mu?
