# Touch Lamp

Touch the button on the display to light the lamp, touch it again to turn it off. Press the display with your mouse while the simulation runs.

## Circuit

```circuit
esp = esp32-devkit
display = tft-ili9341
r1 = resistor 220
lamp = led yellow

esp.3V3 > [display.VCC, display.BL]
esp.GND > display.GND
# The display and the touch panel share one SPI bus
esp.D18 > [display.SCK, display.T_CLK]
esp.D23 > [display.MOSI, display.T_DIN]
esp.D19 > display.T_DO
esp.D5 > display.CS
esp.D4 > display.RST
esp.D2 > display.DC
esp.D33 > display.T_CS
esp.D32 > display.T_IRQ
esp.D26 > r1 > lamp > esp.GND
```

## Code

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
  tft.setCursor(142, 108);
  tft.print(acik ? "ON" : "OFF");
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
  tft.print("Touch the lamp");
  dok.begin();
  dok.setRotation(1);
  ciz();
}

void loop() {
  bool var = dok.tirqTouched() && dok.touched();
  if (var && !basili) {
    TS_Point p = dok.getPoint();
    int x = map(p.x, 200, 3700, 0, 320);  // raw value to screen point
    int y = map(p.y, 240, 3800, 0, 240);
    Serial.printf("%d,%d\n", x, y);
    if (x > 60 && x < 260 && y > 70 && y < 170) {  // on the button
      acik = !acik;
      digitalWrite(LED, acik);
      ciz();
    }
  }
  basili = var;
  delay(20);
}
```

## Test

```test
wait 1s
check lamp off
set display.touchX 119
set display.touchY 160
press display
wait 100ms
release display
wait 200ms
check lamp on
press display
wait 100ms
release display
wait 200ms
check lamp off
set display.touchY 20
press display
wait 100ms
release display
check lamp off
check no errors
```
