# Yaya Butonlu Trafik Işığı

Butona basınca araçlara kırmızı yanar.

```devre
uno = arduino-uno
r1 = direnc 220
r2 = direnc 220
r3 = direnc 220
kirmizi = led kirmizi
sari = led sari
yesil = led yesil
btn = buton
bz = buzzer

uno.10 > r1 > kirmizi > uno.GND
uno.9 > r2 > sari > uno.GND
uno.8 > r3 > yesil > uno.GND
uno.2 > btn > uno.GND
uno.5 > bz > uno.GND
```

```cpp
const int KIRMIZI = 10, SARI = 9, YESIL = 8;
const int BUTON = 2, BUZZER = 5;

void setup() {
  pinMode(KIRMIZI, OUTPUT);
  pinMode(SARI, OUTPUT);
  pinMode(YESIL, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
  digitalWrite(YESIL, HIGH);
}

void loop() {
  if (digitalRead(BUTON) == LOW) {
    digitalWrite(YESIL, LOW);
    digitalWrite(SARI, HIGH);
    delay(1000);
    digitalWrite(SARI, LOW);
    digitalWrite(KIRMIZI, HIGH);
    for (int i = 0; i < 5; i++) {
      tone(BUZZER, 1500, 150);
      delay(500);
    }
    digitalWrite(KIRMIZI, LOW);
    digitalWrite(YESIL, HIGH);
  }
}
```

```senaryo
bekle 200ms
kontrol yesil yanıyor
bas btn
bekle 200ms
bırak btn
kontrol sari yanıyor
kontrol yesil sönük
bekle 1sn
kontrol kirmizi yanıyor
bekle 3sn
kontrol yesil yanıyor
kontrol hata yok
```
