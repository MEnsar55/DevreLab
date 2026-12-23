# Two-Way Motor

A battery-powered motor driven by an L293D; the grounds are joined.

```circuit
uno = arduino-uno
drv = l293d
m1 = dc-motor
bat = battery-9v
btn = button

uno.5V > drv.VCC
bat.+ > drv.VS
uno.GND > [drv.GND, bat.-]
uno.9 > drv.EN1
uno.{7,8} > drv.{IN1,IN2}
drv.OUT1 > m1 > drv.OUT2
uno.2 > btn > uno.GND
```

```cpp
const int EN = 9, IN1 = 7, IN2 = 8, BUTTON = 2;

void setup() {
  pinMode(EN, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  analogWrite(EN, 200);
}

void loop() {
  bool reverse = digitalRead(BUTTON) == LOW;
  digitalWrite(IN1, !reverse);
  digitalWrite(IN2, reverse);
  delay(20);
}
```

```test
wait 1s
check m1 speed > 1000
press btn
wait 1s
check m1 speed < -1000
check no errors
```
