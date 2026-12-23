# İki Yönlü Motor

L293D ile pilden beslenen motor; toprak hattı ortak.

```devre
uno = arduino-uno
sur = l293d
m1 = dc-motor
pil = pil-9v
btn = buton

uno.5V > sur.VCC
pil.+ > sur.VS
uno.GND > [sur.GND, pil.-]
uno.9 > sur.EN1
uno.{7,8} > sur.{IN1,IN2}
sur.OUT1 > m1 > sur.OUT2
uno.2 > btn > uno.GND
```

```cpp
const int EN = 9, IN1 = 7, IN2 = 8, BUTON = 2;

void setup() {
  pinMode(EN, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
  analogWrite(EN, 200);
}

void loop() {
  bool ters = digitalRead(BUTON) == LOW;
  digitalWrite(IN1, !ters);
  digitalWrite(IN2, ters);
  delay(20);
}
```

```senaryo
bekle 1sn
kontrol m1 devir > 1000
bas btn
bekle 1sn
kontrol m1 devir < -1000
kontrol hata yok
```
