# Deneyap Kart Weather Station

Temperature and humidity on an OLED. The board pack installs itself if needed.

```circuit
board = deneyap-kart
screen = oled
sensor = dht22

board.3V3 > [screen.VCC, sensor.VCC]
board.GND > [screen.GND, sensor.GND]
board.SDA > screen.SDA
board.SCL > screen.SCL
board.D0 > sensor.DATA
```

```cpp
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

Adafruit_SSD1306 screen(128, 64, &Wire, -1);
DHT dht(D0, DHT22);

void setup() {
  Serial.begin(115200);
  dht.begin();
  if (!screen.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("No display");
    while (true);
  }
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  screen.clearDisplay();
  screen.setTextColor(SSD1306_WHITE);
  screen.setTextSize(1);
  screen.setCursor(0, 0);
  screen.print("Weather Station");
  screen.drawFastHLine(0, 11, 128, SSD1306_WHITE);
  screen.setTextSize(2);
  screen.setCursor(0, 20);
  screen.print(t, 1);
  screen.print(" C");
  screen.setCursor(0, 44);
  screen.print(h, 0);
  screen.print(" %");
  screen.display();
  Serial.printf("t=%.1f h=%.0f\n", t, h);
  delay(2000);
}
```

```test
set sensor.temperature 27.5
set sensor.humidity 60
wait 1s
check serial "t=27.5 h=60"
check no errors
```
