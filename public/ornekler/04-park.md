# Park Sensörü

Mesafe azaldıkça hızlanan uyarı sesi.

```devre
uno = arduino-uno
sonar = hc-sr04
bz = buzzer
r1 = direnc 220
led1 = led kirmizi

uno.5V > sonar.VCC
uno.GND > sonar.GND
uno.9 > sonar.TRIG
uno.10 > sonar.ECHO
uno.6 > bz > uno.GND
uno.3 > r1 > led1 > uno.GND
```

```cpp
const int TRIG = 9, ECHO = 10, BUZZER = 6, LED = 3;

long mesafeOlc() {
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
  long cm = mesafeOlc();
  Serial.print("Mesafe: ");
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

```senaryo
ayarla sonar.mesafe 250
bekle 500ms
kontrol led1 sönük
ayarla sonar.mesafe 20
bekle 1sn
kontrol seri "Mesafe: 20"
kontrol hata yok
```
