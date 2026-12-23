# Step Motor Konumlama

A4988 sürücü ile NEMA17 motoru hızlanıp yavaşlayarak ileri geri döndürür. Matriste yön görünür.

```devre
uno = arduino-uno
s = a4988
m = nema17
guc = adaptor-12v
ekran = max7219-matris

guc.+ > s.VMOT
guc.- > s.GND
uno.5V > [s.VDD, ekran.VCC]
uno.GND > [s.GND, ekran.GND]
uno.3 > s.STEP
uno.4 > s.DIR
s.RST > s.SLP
s.{1A,1B,2A,2B} > m.{1A,1B,2A,2B}
uno.12 > ekran.DIN
uno.11 > ekran.CLK
uno.10 > ekran.CS
```

```cpp
#include <AccelStepper.h>
#include <LedControl.h>

AccelStepper motor(AccelStepper::DRIVER, 3, 4);
LedControl ekran(12, 11, 10, 1);
const byte SAG[8] = { 0x08, 0x0C, 0xFE, 0xFF, 0xFE, 0x0C, 0x08, 0x00 };
const byte SOL[8] = { 0x10, 0x30, 0x7F, 0xFF, 0x7F, 0x30, 0x10, 0x00 };

void ciz(const byte *sekil) {
  for (int i = 0; i < 8; i++) ekran.setRow(0, i, sekil[i]);
}

void setup() {
  Serial.begin(9600);
  ekran.shutdown(0, false);
  ekran.setIntensity(0, 8);
  motor.setMaxSpeed(600);
  motor.setAcceleration(800);
  motor.moveTo(200);
  ciz(SAG);
}

void loop() {
  if (motor.distanceToGo() == 0) {
    Serial.println(motor.currentPosition());
    delay(300);
    bool ileri = motor.currentPosition() == 0;
    motor.moveTo(ileri ? 200 : 0);
    ciz(ileri ? SAG : SOL);
  }
  motor.run();
}
```

```senaryo
bekle 3sn
kontrol seri "200"
kontrol hata yok
```
