# Renkli Hava İstasyonu

Sıcaklık ve nem renkli ekranda yazı ve çubukla gösterilir; hava ısındıkça çubuk maviden kırmızıya döner. Sensörü seçip sürgüleri oynat.

## Devre

```devre
esp = esp32-devkit
ekran = tft-st7735
hava = sht40

esp.3V3 > [ekran.VCC, ekran.BL, hava.VCC]
esp.GND > [ekran.GND, hava.GND]
esp.D18 > ekran.SCK
esp.D23 > ekran.MOSI
esp.D4 > ekran.RST
esp.D2 > ekran.DC
esp.D5 > ekran.CS
esp.D21 > hava.SDA
esp.D22 > hava.SCL
```

## Kod

```cpp
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <Adafruit_SHT4x.h>
#include <SPI.h>

Adafruit_ST7735 tft(5, 2, 4);  // CS, DC, RST
Adafruit_SHT4x hava;

void setup() {
  Serial.begin(115200);
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(1);
  tft.fillScreen(ST77XX_BLACK);
  tft.fillRoundRect(4, 4, 152, 20, 6, ST77XX_BLUE);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(32, 10);
  tft.print("Hava Istasyonu");
  if (!hava.begin()) Serial.println("Sensör bulunamadı");
}

void satir(int y, const char *ad, float deger, const char *birim, float oran, uint16_t renk) {
  oran = constrain(oran, 0, 1);
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE, ST77XX_BLACK);
  tft.setCursor(8, y);
  tft.print(ad);
  tft.setTextSize(2);
  tft.setCursor(70, y - 4);
  tft.print(deger, 1);
  tft.print(birim);
  tft.print(" ");
  int en = oran * 142;
  tft.fillRect(9, y + 18, en, 10, renk);
  tft.fillRect(9 + en, y + 18, 142 - en, 10, ST77XX_BLACK);
  tft.drawRect(8, y + 17, 144, 12, ST77XX_WHITE);
}

void loop() {
  sensors_event_t nem, sicaklik;
  hava.getEvent(&nem, &sicaklik);
  float t = sicaklik.temperature, n = nem.relative_humidity;
  float isi = constrain((t + 10) / 50.0, 0, 1);  // -10 mavi, 40 kırmızı
  satir(40, "Sicaklik", t, "C", isi, tft.color565(255 * isi, 60, 255 * (1 - isi)));
  satir(86, "Nem", n, "%", n / 100, ST77XX_CYAN);
  Serial.print(t, 1);
  Serial.print(" C  %");
  Serial.println(n, 0);
  delay(500);
}
```

## Senaryo

```senaryo
ayarla hava.sicaklik 31.5
ayarla hava.nem 62
bekle 1200ms
kontrol seri "31.5 C  %62"
ayarla hava.sicaklik -4
bekle 1sn
kontrol seri "-4.0 C"
kontrol hata yok
```
