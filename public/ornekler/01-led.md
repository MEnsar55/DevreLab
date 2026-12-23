# LED Yakıp Söndürme

İlk devre: bir LED ve direnç.

```devre
uno = arduino-uno
r1 = direnc 220
led1 = led kirmizi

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

```senaryo
bekle 100ms
kontrol led1 yanıyor
kontrol led1 akım < 20mA
bekle 500ms
kontrol led1 sönük
kontrol hata yok
```
