# Bluetooth'lu Fan

Fanın hızı telefondan ayarlanır, devri telefona geri yazılır. Çalıştır'a bas, alttaki Telefon sekmesinden bağlan; komut düğmeleri koddan kendiliğinden çıkar.

## Devre

```devre
uno = arduino-uno
bt = hc-05 ad=Fan
f1 = fan
guc = adaptor-12v
r1 = direnc 1k
r2 = direnc 2k

uno.5V > bt.VCC
uno.GND > [bt.GND, guc.-, f1.-]
guc.+ > f1.+
# Modülün TXD ucu kartın RX pinine, RXD ucu bölücüyle TX pinine
bt.TXD > uno.4
uno.5 > r1 > bt.RXD
bt.RXD > r2 > uno.GND
uno.9 > f1.PWM
f1.TACH > uno.2
```

## Kod

```cpp
#include <SoftwareSerial.h>

SoftwareSerial bt(4, 5);  // RX, TX
const int FAN = 9;
const int TACH = 2;
volatile unsigned int darbe = 0;

void say() { darbe++; }

void hizVer(int yuzde) {
  analogWrite(FAN, map(yuzde, 0, 100, 0, 255));
  bt.print("Fan %");
  bt.println(yuzde);
}

void setup() {
  bt.begin(9600);
  pinMode(FAN, OUTPUT);
  pinMode(TACH, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(TACH), say, FALLING);
}

void loop() {
  if (!bt.available()) return;
  String k = bt.readStringUntil('\n');
  k.trim();
  if (k == "KAPAT") hizVer(0);
  else if (k == "YAVAS") hizVer(40);
  else if (k == "HIZLI") hizVer(100);
  else if (k == "DEVIR") {
    darbe = 0;
    delay(1000);
    bt.print(darbe * 30);  // turda 2 darbe
    bt.println(" dev/dk");
  }
}
```

## Senaryo

```senaryo
bekle 300ms
bluetooth bağlan
bluetooth yaz "HIZLI\n"
bekle 5sn
kontrol bluetooth "Fan %100"
kontrol f1 dönüyor
bluetooth yaz "DEVIR\n"
bekle 1500ms
kontrol bluetooth "dev/dk"
bluetooth yaz "KAPAT\n"
bekle 9sn
kontrol f1 duruyor
kontrol hata yok
```
