# Colour Weather Station

Temperature and humidity appear on a colour display as text and bars; the bar turns from blue to red as it gets warmer. Select the sensor and move its sliders.

## Circuit

```circuit
esp = esp32-devkit
display = tft-st7735
air = sht40

esp.3V3 > [display.VCC, display.BL, air.VCC]
esp.GND > [display.GND, air.GND]
esp.D18 > display.SCK
esp.D23 > display.MOSI
esp.D4 > display.RST
esp.D2 > display.DC
esp.D5 > display.CS
esp.D21 > air.SDA
esp.D22 > air.SCL
```

## Code

```cpp
#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <Adafruit_SHT4x.h>
#include <SPI.h>

Adafruit_ST7735 tft(5, 2, 4);  // CS, DC, RST
Adafruit_SHT4x air;

void setup() {
  Serial.begin(115200);
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(1);
  tft.fillScreen(ST77XX_BLACK);
  tft.fillRoundRect(4, 4, 152, 20, 6, ST77XX_BLUE);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(32, 10);
  tft.print("Weather Station");
  if (!air.begin()) Serial.println("Sensor not found");
}

void row(int y, const char *name, float value, const char *unit, float ratio, uint16_t colour) {
  ratio = constrain(ratio, 0, 1);
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE, ST77XX_BLACK);
  tft.setCursor(8, y);
  tft.print(name);
  tft.setTextSize(2);
  tft.setCursor(70, y - 4);
  tft.print(value, 1);
  tft.print(unit);
  tft.print(" ");
  int len = ratio * 142;
  tft.fillRect(9, y + 18, len, 10, colour);
  tft.fillRect(9 + len, y + 18, 142 - len, 10, ST77XX_BLACK);
  tft.drawRect(8, y + 17, 144, 12, ST77XX_WHITE);
}

void loop() {
  sensors_event_t hum, temp;
  air.getEvent(&hum, &temp);
  float t = temp.temperature, n = hum.relative_humidity;
  float heat = constrain((t + 10) / 50.0, 0, 1);  // -10 blue, 40 red
  row(40, "Temp", t, "C", heat, tft.color565(255 * heat, 60, 255 * (1 - heat)));
  row(86, "Humidity", n, "%", n / 100, ST77XX_CYAN);
  Serial.print(t, 1);
  Serial.print(" C  %");
  Serial.println(n, 0);
  delay(500);
}
```

## Test

```test
set air.temperature 31.5
set air.humidity 62
wait 1200ms
check serial "31.5 C  %62"
set air.temperature -4
wait 1s
check serial "-4.0 C"
check no errors
```
