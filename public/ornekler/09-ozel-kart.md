# Kendi Kartın, Kendi Sensörün

Piyasada olmayan bir kart ve sensörü birkaç satırla tanımlar.

```kart
id: robot-kart
ad: Robot Kontrol Kartı
mcu: esp32
renk: #5b21b6
sol: 5V GND S1=34 S2=35 SDA=21 SCL=22
sag: 3V3 GND M1=18 M2=19 X1=25 X2=26
```

```parca
id: yagmur-sensoru
ad: Yağmur Sensörü
ust: VCC GND AO
surgu: yagmur 0..100 = 20 %
cikis: AO = VCC * (1 - yagmur/100)
yuk: VCC 5mA
```

```devre
kart = robot-kart
yagmur = yagmur-sensoru
cam = servo
r1 = direnc 220
led1 = led mavi

kart.5V > cam.VCC
kart.3V3 > yagmur.VCC
kart.GND > [yagmur.GND, cam.GND]
yagmur.AO > kart.S1
kart.M1 > cam.SIG
kart.X1 > r1 > led1 > kart.GND
```

```cpp
#include <ESP32Servo.h>
Servo cam;

void setup() {
  pinMode(X1, OUTPUT);
  cam.attach(M1);
  cam.write(90);
}

void loop() {
  int deger = analogRead(S1);
  bool yagiyor = deger < 2000;
  digitalWrite(X1, yagiyor);
  cam.write(yagiyor ? 0 : 90);
  delay(100);
}
```

```senaryo
ayarla yagmur.yagmur 0
bekle 1sn
kontrol led1 sönük
kontrol cam açı ~ 90
ayarla yagmur.yagmur 90
bekle 1sn
kontrol led1 yanıyor
kontrol cam açı ~ 0
kontrol hata yok
```
