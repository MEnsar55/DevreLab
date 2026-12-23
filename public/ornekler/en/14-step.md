# Stepper Motor Positioning

Turns a NEMA17 back and forth with an A4988 driver, speeding up and slowing down. The matrix shows the direction.

```circuit
uno = arduino-uno
s = a4988
m = nema17
psu = adapter-12v
matrix = max7219-matrix

psu.+ > s.VMOT
psu.- > s.GND
uno.5V > [s.VDD, matrix.VCC]
uno.GND > [s.GND, matrix.GND]
uno.3 > s.STEP
uno.4 > s.DIR
s.RST > s.SLP
s.{1A,1B,2A,2B} > m.{1A,1B,2A,2B}
uno.12 > matrix.DIN
uno.11 > matrix.CLK
uno.10 > matrix.CS
```

```cpp
#include <AccelStepper.h>
#include <LedControl.h>

AccelStepper motor(AccelStepper::DRIVER, 3, 4);
LedControl matrix(12, 11, 10, 1);
const byte RIGHT[8] = { 0x08, 0x0C, 0xFE, 0xFF, 0xFE, 0x0C, 0x08, 0x00 };
const byte LEFT[8] = { 0x10, 0x30, 0x7F, 0xFF, 0x7F, 0x30, 0x10, 0x00 };

void draw(const byte *shape) {
  for (int i = 0; i < 8; i++) matrix.setRow(0, i, shape[i]);
}

void setup() {
  Serial.begin(9600);
  matrix.shutdown(0, false);
  matrix.setIntensity(0, 8);
  motor.setMaxSpeed(600);
  motor.setAcceleration(800);
  motor.moveTo(200);
  draw(RIGHT);
}

void loop() {
  if (motor.distanceToGo() == 0) {
    Serial.println(motor.currentPosition());
    delay(300);
    bool forward = motor.currentPosition() == 0;
    motor.moveTo(forward ? 200 : 0);
    draw(forward ? RIGHT : LEFT);
  }
  motor.run();
}
```

```test
wait 3s
check serial "200"
check no errors
```
