# Kutulu Mesafe Ölçer

Sensör ve ekran kapağın altında, kart ve pil kutunun içinde durur. Sistem sekmesinde Dağıt ile içini, Montaj ile takma sırasını gör; Baskı tablası ile 3B yazıcı dosyasını al.

## Devre

```devre
n = nano
sonar = hc-sr04 kablolu
ekran = oled kablolu
pil = pil-9v
r1 = direnc 220
led1 = led kirmizi

pil.+ > n.VIN
n.5V > [sonar.VCC, ekran.VCC]
n.GND > [pil.-, sonar.GND, ekran.GND]
n.9 > sonar.TRIG
n.10 > sonar.ECHO
n.A4 > ekran.SDA
n.A5 > ekran.SCL
n.5 > r1 > led1 > n.GND
```

## Kod

```cpp
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int TRIG = 9, ECHO = 10, LED = 5;
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  ekran.setTextColor(SSD1306_WHITE);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  int cm = pulseIn(ECHO, HIGH, 30000) / 58;
  digitalWrite(LED, cm > 0 && cm < 30 ? HIGH : LOW);
  ekran.clearDisplay();
  ekran.setTextSize(3);
  ekran.setCursor(10, 20);
  ekran.print(cm);
  ekran.print(" cm");
  ekran.display();
  delay(100);
}
```

## Senaryo

```senaryo
ayarla sonar.mesafe 120
bekle 500ms
kontrol led1 sönük
ayarla sonar.mesafe 20
bekle 500ms
kontrol led1 yanıyor
```

## Yerleşim

```pcb
kart 40x52
n 7.62,3.175
sonar -15.875,36.195 270
ekran 6.985,12.7 90
pil 4.445,52.705 270
r1 30.48,26.035 270
led1 36.83,19.685 180
```

## Sistem

```sistem
govde kutu
govde kapak konum=0,0,25.4 kapak=evet saydam=0.25
pcb @ kutu -16.25,12.75,7
sonar @ kapak 0,-24.25,-5
ekran @ kapak -8.83,4.85,-4.3
pil @ kutu 21,12.5,2
```

## Gövdeler

```sekil kutu
# Karta göre kutu
kart_en = 77.5
kart_boy = 77.5
kart_ust = 14.4 # Kartın altından en yüksek parçaya
bosluk = 2 # Kartın çevresinde kalan boşluk
duvar = 2
ayak_h = 5 # Kartın altında kalan boşluk
ic_en = kart_en+2*bosluk
ic_boy = kart_boy+2*bosluk
yuk = duvar+ayak_h+kart_ust+4
z0 = duvar+ayak_h-yuk/2 # Kartın altı, duvarın ortasından

kutu ic_en+2*duvar,ic_boy+2*duvar,yuk yuvarla=duvar+1 kalinlik=duvar acik=ust
kutu 4,4,ayak_h @ -16.25,12.75,duvar tekrar=2x2 ara=36,48
kutu 30.5,52.5,duvar+8 kalinlik=1.6 acik=iki @ 21,12.5 # pil
- kutu 8,52.9,20 @ 21,12.5,duvar # pil
pencere 9,8 yuvarla=1 yuz=arka @ 18.47,z0+8.1 # USB
izgara ic_en*0.5,min(yuk*0.4,16) tur=cizgi cap=2.4 yuz=on
# --- Buradan sonrası senin: kutu yenilenince korunur
```

```sekil kapak
kullan kutu
pay = 0.15 # Kapağın kenarlardan boşluğu
kutu ic_en+2*duvar,ic_boy+2*duvar,duvar yuvarla=duvar+1
kutu ic_en-2*pay,ic_boy-2*pay,3 yuvarla=1 kalinlik=1.6 acik=iki @ 0,0,-3
kutu 49,24,5 kalinlik=1.6 acik=iki @ 0,-24.25,-5 # sonar
- kutu 8,24.4,5 @ 0,-24.25,-6 # sonar
kutu 31.3,31.8,4.3 kalinlik=1.6 acik=iki @ -8.83,4.85,-4.3 # ekran
- kutu 8,32.2,4.3 @ -8.83,4.85,-5.3 # ekran
delik 5.6 derin=hepsi @ -3.23,29.23 # led1
delik 17 derin=hepsi @ -13,-24.25 # sonar
delik 17 derin=hepsi @ 13,-24.25 # sonar
pencere 27,19 yuvarla=1 yuz=ust derin=hepsi @ -8.83,4.85 # ekran
# --- Buradan sonrası senin: kutu yenilenince korunur
```
