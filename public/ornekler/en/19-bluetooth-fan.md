# Bluetooth Fan

Set the fan speed from the phone and read the speed back. Press Run and connect from the Phone tab below; the command buttons come from the code by themselves.

## Circuit

```circuit
uno = arduino-uno
bt = hc-05 name=Fan
f1 = fan
pwr = adapter-12v
r1 = resistor 1k
r2 = resistor 2k

uno.5V > bt.VCC
uno.GND > [bt.GND, pwr.-, f1.-]
pwr.+ > f1.+
# Module TXD goes to the board's RX pin, RXD through a divider to the TX pin
bt.TXD > uno.4
uno.5 > r1 > bt.RXD
bt.RXD > r2 > uno.GND
uno.9 > f1.PWM
f1.TACH > uno.2
```

## Code

```cpp
#include <SoftwareSerial.h>

SoftwareSerial bt(4, 5);  // RX, TX
const int FAN = 9;
const int TACH = 2;
volatile unsigned int pulses = 0;

void countPulse() { pulses++; }

void setSpeed(int percent) {
  analogWrite(FAN, map(percent, 0, 100, 0, 255));
  bt.print("Fan %");
  bt.println(percent);
}

void setup() {
  bt.begin(9600);
  pinMode(FAN, OUTPUT);
  pinMode(TACH, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(TACH), countPulse, FALLING);
}

void loop() {
  if (!bt.available()) return;
  String c = bt.readStringUntil('\n');
  c.trim();
  if (c == "OFF") setSpeed(0);
  else if (c == "SLOW") setSpeed(40);
  else if (c == "FAST") setSpeed(100);
  else if (c == "SPEED") {
    pulses = 0;
    delay(1000);
    bt.print(pulses * 30);  // 2 pulses per turn
    bt.println(" rpm");
  }
}
```

## Test

```test
wait 300ms
bluetooth connect
bluetooth send "FAST\n"
wait 5s
check bluetooth "Fan %100"
check f1 spinning
bluetooth send "SPEED\n"
wait 1500ms
check bluetooth "rpm"
bluetooth send "OFF\n"
wait 9s
check f1 stopped
check no errors
```
