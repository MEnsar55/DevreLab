# Parking Sensor

Warning beeps that get faster as the distance shrinks.

```circuit
uno = arduino-uno
sonar = hc-sr04
bz = buzzer
r1 = resistor 220
led1 = led red

uno.5V > sonar.VCC
uno.GND > sonar.GND
uno.9 > sonar.TRIG
uno.10 > sonar.ECHO
uno.6 > bz > uno.GND
uno.3 > r1 > led1 > uno.GND
```

```cpp
const int TRIG = 9, ECHO = 10, BUZZER = 6, LED = 3;

long readDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH, 30000) / 58;
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
}

void loop() {
  long cm = readDistance();
  Serial.print("Distance: ");
  Serial.println(cm);
  if (cm > 0 && cm < 100) {
    digitalWrite(LED, HIGH);
    tone(BUZZER, 1800, 40);
    delay(40 + cm * 4);
    digitalWrite(LED, LOW);
  } else {
    delay(200);
  }
}
```

```test
set sonar.distance 250
wait 500ms
check led1 off
set sonar.distance 20
wait 1s
check serial "Distance: 20"
check no errors
```
