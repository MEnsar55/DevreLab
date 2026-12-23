# Dijital Saat ve Hava İstasyonu

DS3231 saati TM1637 göstergede gösterir, BME280 ile sıcaklık, basınç ve nemi seri porta yazar. Kodlayıcı parlaklığı ayarlar.

```devre
uno = arduino-uno
saat = ds3231
hava = bme280
gos = tm1637
enc = encoder

uno.5V > [saat.VCC, hava.VCC, gos.VCC, enc.VCC]
uno.GND > [saat.GND, hava.GND, gos.GND, enc.GND]
uno.A4 > [saat.SDA, hava.SDA]
uno.A5 > [saat.SCL, hava.SCL]
uno.6 > gos.CLK
uno.7 > gos.DIO
uno.2 > enc.CLK
uno.3 > enc.DT
```

```cpp
#include <Wire.h>
#include <RTClib.h>
#include <Adafruit_BME280.h>
#include <TM1637Display.h>

RTC_DS3231 rtc;
Adafruit_BME280 bme;
TM1637Display gosterge(6, 7);
volatile int parlaklik = 4;

void cevir() {
  if (digitalRead(3)) parlaklik++; else parlaklik--;
  parlaklik = constrain(parlaklik, 0, 7);
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), cevir, FALLING);
  if (!rtc.begin()) Serial.println("Saat bulunamadi");
  if (!bme.begin(0x76)) Serial.println("BME280 bulunamadi");
}

void loop() {
  DateTime t = rtc.now();
  gosterge.setBrightness(parlaklik);
  uint8_t nokta = t.second() % 2 ? 0b01000000 : 0;
  gosterge.showNumberDecEx(t.hour() * 100 + t.minute(), nokta, true);
  Serial.print(bme.readTemperature(), 1);
  Serial.print(" C  ");
  Serial.print(bme.readPressure() / 100.0, 0);
  Serial.print(" hPa  %");
  Serial.println(bme.readHumidity(), 0);
  delay(500);
}
```

```senaryo
ayarla hava.sicaklik 21.5
bekle 1500ms
kontrol seri "21.5 C"
kontrol seri "1013 hPa"
kontrol hata yok
```
