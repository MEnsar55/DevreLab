# Kumandayla Lamba ve Servo

TV kumandasının tuşları lambayı açıp kapatır, servoyu döndürür. Alıcıyı seçip tuş kodunu ayarla ve Gönder'e bas. Kod 69: lamba, 70: servo ileri, 71: servo geri.

```devre
uno = arduino-uno
al = ir-alici
r1 = direnc 220
lamba = led yesil
kol = servo

uno.5V > [al.VCC, kol.VCC]
uno.GND > [al.GND, kol.GND]
uno.7 > al.OUT
uno.8 > r1 > lamba > uno.GND
uno.9 > kol.SIG
```

```cpp
#include <IRremote.hpp>
#include <Servo.h>

const int ALICI = 7, LAMBA = 8;
Servo kol;
int aci = 90;
bool acik = false;

void setup() {
  Serial.begin(9600);
  pinMode(LAMBA, OUTPUT);
  kol.attach(9);
  kol.write(aci);
  IrReceiver.begin(ALICI, DISABLE_LED_FEEDBACK);
}

void loop() {
  if (IrReceiver.decode()) {
    int tus = IrReceiver.decodedIRData.command;
    bool tekrar = IrReceiver.decodedIRData.flags & IRDATA_FLAGS_IS_REPEAT;
    if (tus == 69 && !tekrar) {
      acik = !acik;
      digitalWrite(LAMBA, acik);
    }
    if (tus == 70) aci = min(aci + 15, 180);
    if (tus == 71) aci = max(aci - 15, 0);
    kol.write(aci);
    Serial.print("Tus ");
    Serial.println(tus);
    IrReceiver.resume();
  }
}
```

```senaryo
bekle 200ms
kontrol lamba sönük
ayarla al.kod 69
ayarla al.gonder 1
bekle 90ms
ayarla al.gonder 0
bekle 100ms
kontrol lamba yanıyor
kontrol seri "Tus 69"
kontrol hata yok
```
