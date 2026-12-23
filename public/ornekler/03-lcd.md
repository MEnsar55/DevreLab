# LCD Ekranlı Voltmetre

Potansiyometre gerilimini paralel LCD üzerinde gösterir.

```devre
uno = arduino-uno
lcd = lcd1602
r2 = direnc 1k
ayar = pot 10k
r1 = direnc 220

uno.{12,11,5,4,3,2} > lcd.{RS,E,D4,D5,D6,D7}
uno.5V > [lcd.VDD, ayar.3]
uno.GND > [lcd.VSS, lcd.RW, lcd.LED-, ayar.1]
lcd.VO > r2 > uno.GND
ayar.OUT > uno.A0
uno.5V > r1 > lcd.LED+
```

```cpp
#include <LiquidCrystal.h>
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);

void setup() {
  lcd.begin(16, 2);
  lcd.print("DevreLab");
}

void loop() {
  float volt = analogRead(A0) * 5.0 / 1023.0;
  lcd.setCursor(0, 1);
  lcd.print("Gerilim: ");
  lcd.print(volt, 2);
  lcd.print("V");
  delay(200);
}
```

```senaryo
ayarla ayar.konum 50
bekle 500ms
kontrol lcd "DevreLab"
kontrol lcd "Gerilim: 2.5"
kontrol hata yok
```
