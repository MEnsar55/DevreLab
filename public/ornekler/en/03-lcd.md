# Voltmeter with LCD

Shows the potentiometer voltage on a parallel LCD.

```circuit
uno = arduino-uno
lcd = lcd1602
r2 = resistor 1k
knob = potentiometer 10k
r1 = resistor 220

uno.{12,11,5,4,3,2} > lcd.{RS,E,D4,D5,D6,D7}
uno.5V > [lcd.VDD, knob.3]
uno.GND > [lcd.VSS, lcd.RW, lcd.LED-, knob.1]
lcd.VO > r2 > uno.GND
knob.OUT > uno.A0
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
  lcd.print("Voltage: ");
  lcd.print(volt, 2);
  lcd.print("V");
  delay(200);
}
```

```test
set knob.position 50
wait 500ms
check lcd "DevreLab"
check lcd "Voltage: 2.5"
check no errors
```
