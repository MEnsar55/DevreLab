# Lamp and Servo by Remote

Buttons on a TV remote switch the lamp and turn the servo. Select the receiver, set the key code and press Send. Code 69: lamp, 70: servo forward, 71: servo back.

```circuit
uno = arduino-uno
rx = ir-receiver
r1 = resistor 220
lamp = led green
arm = servo

uno.5V > [rx.VCC, arm.VCC]
uno.GND > [rx.GND, arm.GND]
uno.7 > rx.OUT
uno.8 > r1 > lamp > uno.GND
uno.9 > arm.SIG
```

```cpp
#include <IRremote.hpp>
#include <Servo.h>

const int RECEIVER = 7, LAMP = 8;
Servo arm;
int angle = 90;
bool isOn = false;

void setup() {
  Serial.begin(9600);
  pinMode(LAMP, OUTPUT);
  arm.attach(9);
  arm.write(angle);
  IrReceiver.begin(RECEIVER, DISABLE_LED_FEEDBACK);
}

void loop() {
  if (IrReceiver.decode()) {
    int key = IrReceiver.decodedIRData.command;
    bool repeated = IrReceiver.decodedIRData.flags & IRDATA_FLAGS_IS_REPEAT;
    if (key == 69 && !repeated) {
      isOn = !isOn;
      digitalWrite(LAMP, isOn);
    }
    if (key == 70) angle = min(angle + 15, 180);
    if (key == 71) angle = max(angle - 15, 0);
    arm.write(angle);
    Serial.print("Key ");
    Serial.println(key);
    IrReceiver.resume();
  }
}
```

```test
wait 200ms
check lamp off
set rx.code 69
set rx.send 1
wait 90ms
set rx.send 0
wait 100ms
check lamp on
check serial "Key 69"
check no errors
```
