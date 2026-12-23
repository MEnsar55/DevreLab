# Deneyap Kart Hava İstasyonu

OLED ekranda sıcaklık ve nem. Kart paketi gerekirse kendiliğinden kurulur.

```devre
kart = deneyap-kart
ekran = oled
sensor = dht22

kart.3V3 > [ekran.VCC, sensor.VCC]
kart.GND > [ekran.GND, sensor.GND]
kart.SDA > ekran.SDA
kart.SCL > ekran.SCL
kart.D0 > sensor.DATA
```

```cpp
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
DHT dht(D0, DHT22);

void setup() {
  Serial.begin(115200);
  dht.begin();
  if (!ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("Ekran yok");
    while (true);
  }
}

void loop() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  ekran.clearDisplay();
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setTextSize(1);
  ekran.setCursor(0, 0);
  ekran.print("Hava Istasyonu");
  ekran.drawFastHLine(0, 11, 128, SSD1306_WHITE);
  ekran.setTextSize(2);
  ekran.setCursor(0, 20);
  ekran.print(t, 1);
  ekran.print(" C");
  ekran.setCursor(0, 44);
  ekran.print(h, 0);
  ekran.print(" %");
  ekran.display();
  Serial.printf("t=%.1f h=%.0f\n", t, h);
  delay(2000);
}
```

```senaryo
ayarla sensor.sicaklik 27.5
ayarla sensor.nem 60
bekle 1sn
kontrol seri "t=27.5 h=60"
kontrol hata yok
```
