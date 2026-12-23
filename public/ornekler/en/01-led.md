# Blinking LED

A first circuit: one LED and a resistor.

```circuit
uno = arduino-uno
r1 = resistor 220
led1 = led red

uno.13 > r1 > led1 > uno.GND
```

```cpp
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);
  digitalWrite(LED, LOW);
  delay(500);
}
```

```test
wait 100ms
check led1 on
check led1 current < 20mA
wait 500ms
check led1 off
check no errors
```
