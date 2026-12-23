# Traffic Light with Pedestrian Button

Pressing the button turns the light red for cars.

```circuit
uno = arduino-uno
r1 = resistor 220
r2 = resistor 220
r3 = resistor 220
red = led red
yellow = led yellow
green = led green
btn = button
bz = buzzer

uno.10 > r1 > red > uno.GND
uno.9 > r2 > yellow > uno.GND
uno.8 > r3 > green > uno.GND
uno.2 > btn > uno.GND
uno.5 > bz > uno.GND
```

```cpp
const int RED = 10, YELLOW = 9, GREEN = 8;
const int BUTTON = 2, BUZZER = 5;

void setup() {
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  digitalWrite(GREEN, HIGH);
}

void loop() {
  if (digitalRead(BUTTON) == LOW) {
    digitalWrite(GREEN, LOW);
    digitalWrite(YELLOW, HIGH);
    delay(1000);
    digitalWrite(YELLOW, LOW);
    digitalWrite(RED, HIGH);
    for (int i = 0; i < 5; i++) {
      tone(BUZZER, 1500, 150);
      delay(500);
    }
    digitalWrite(RED, LOW);
    digitalWrite(GREEN, HIGH);
  }
}
```

```test
wait 200ms
check green on
press btn
wait 200ms
release btn
check yellow on
check green off
wait 1s
check red on
wait 3s
check green on
check no errors
```
