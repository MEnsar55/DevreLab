# Dokunmatik Lamba

Ekrandaki düğmeye dokununca lamba yanar, yine dokununca söner. Simülasyon çalışırken ekrana fareyle bas.

## Devre

```devre
esp = esp32-devkit
ekran = tft-ili9341
r1 = direnc 220
lamba = led sari

esp.3V3 > [ekran.VCC, ekran.BL]
esp.GND > ekran.GND
# Ekran ile dokunmatik aynı SPI hattını paylaşır
esp.D18 > [ekran.SCK, ekran.T_CLK]
esp.D23 > [ekran.MOSI, ekran.T_DIN]
esp.D19 > ekran.T_DO
esp.D5 > ekran.CS
esp.D4 > ekran.RST
esp.D2 > ekran.DC
esp.D33 > ekran.T_CS
esp.D32 > ekran.T_IRQ
esp.D26 > r1 > lamba > esp.GND
```

## Kod

```cpp
#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>
#include <XPT2046_Touchscreen.h>

Adafruit_ILI9341 tft(5, 2, 4);    // CS, DC, RST
XPT2046_Touchscreen dok(33, 32);  // T_CS, T_IRQ
const int LED = 26;
bool acik = false, basili = false;

void ciz() {
  uint16_t renk = acik ? tft.color565(240, 170, 30) : tft.color565(60, 68, 78);
  tft.fillRoundRect(60, 70, 200, 100, 16, renk);
  tft.setTextColor(acik ? ILI9341_BLACK : ILI9341_WHITE);
  tft.setTextSize(3);
  tft.setCursor(124, 108);
  tft.print(acik ? "ACIK" : "KAPALI");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED, OUTPUT);
  tft.begin();
  tft.setRotation(1);
  tft.fillScreen(ILI9341_BLACK);
  tft.setTextColor(ILI9341_WHITE);
  tft.setTextSize(2);
  tft.setCursor(20, 20);
  tft.print("Lambaya dokun");
  dok.begin();
  dok.setRotation(1);
  ciz();
}

void loop() {
  bool var = dok.tirqTouched() && dok.touched();
  if (var && !basili) {
    TS_Point p = dok.getPoint();
    int x = map(p.x, 200, 3700, 0, 320);  // ham değer → ekran noktası
    int y = map(p.y, 240, 3800, 0, 240);
    Serial.printf("%d,%d\n", x, y);
    if (x > 60 && x < 260 && y > 70 && y < 170) {  // düğmenin üstü
      acik = !acik;
      digitalWrite(LED, acik);
      ciz();
    }
  }
  basili = var;
  delay(20);
}
```

## Senaryo

```senaryo
bekle 1sn
kontrol lamba sönük
ayarla ekran.dokunX 119
ayarla ekran.dokunY 160
bas ekran
bekle 100ms
bırak ekran
bekle 200ms
kontrol lamba yanıyor
bas ekran
bekle 100ms
bırak ekran
bekle 200ms
kontrol lamba sönük
ayarla ekran.dokunY 20
bas ekran
bekle 100ms
bırak ekran
kontrol lamba sönük
kontrol hata yok
```
