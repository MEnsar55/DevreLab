# Digital Clock and Weather Station

Shows the DS3231 time on a TM1637 display and prints BME280 temperature, pressure and humidity to the serial port. The encoder sets the brightness.

```circuit
uno = arduino-uno
clock = ds3231
air = bme280
disp = tm1637
enc = encoder

uno.5V > [clock.VCC, air.VCC, disp.VCC, enc.VCC]
uno.GND > [clock.GND, air.GND, disp.GND, enc.GND]
uno.A4 > [clock.SDA, air.SDA]
uno.A5 > [clock.SCL, air.SCL]
uno.6 > disp.CLK
uno.7 > disp.DIO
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
TM1637Display display(6, 7);
volatile int brightness = 4;

void turned() {
  if (digitalRead(3)) brightness++; else brightness--;
  brightness = constrain(brightness, 0, 7);
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), turned, FALLING);
  if (!rtc.begin()) Serial.println("Clock not found");
  if (!bme.begin(0x76)) Serial.println("BME280 not found");
}

void loop() {
  DateTime t = rtc.now();
  display.setBrightness(brightness);
  uint8_t colon = t.second() % 2 ? 0b01000000 : 0;
  display.showNumberDecEx(t.hour() * 100 + t.minute(), colon, true);
  Serial.print(bme.readTemperature(), 1);
  Serial.print(" C  ");
  Serial.print(bme.readPressure() / 100.0, 0);
  Serial.print(" hPa  ");
  Serial.print(bme.readHumidity(), 0);
  Serial.println("%");
  delay(500);
}
```

```test
set air.temperature 21.5
wait 1500ms
check serial "21.5 C"
check serial "1013 hPa"
check no errors
```
