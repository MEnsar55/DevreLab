---
ad: Arduino
surum: 1.1.0
aciklama: Uno R3, Uno R4 WiFi, Nano, Mega 2560
---

```kart
id: arduino-nano
ad: Arduino Nano
takma: nano
mcu: avr
renk: #0f5a8a
aciklama: ATmega328P, breadboard dostu
genislik: 6
bosluk: 1
ustbosluk: 1
sol: D13=13 3V3 AREF A0=14 A1=15 A2=16 A3=17 A4=18/SDA A5=19/SCL A6=20 A7=21 5V RST GND VIN
sag: D12=12 D11=11 D10=10 D9=9 D8=8 D7=7 D6=6 D5=5 D4=4 D3=3 D2=2 GND RST RX=0/D0 TX=1/D1
led: 13
```

```kart
id: arduino-uno
ad: Arduino Uno R3
takma: uno arduino
mcu: avr
sekil: arduino-uno
renk: #0d6e86
aciklama: ATmega328P, en yaygın başlangıç kartı
led: 13
sda: 18
scl: 19
```

```kart
id: arduino-mega
ad: Arduino Mega 2560
takma: mega
mcu: avr
sekil: arduino-mega
renk: #0d6e86
aciklama: ATmega2560, bol pinli kart
yukseklik: 21
genislik: 38
ust: SCL=21 SDA=20 AREF GND D13=13 D12=12 D11=11 D10=10 D9=9 D8=8 _ D7=7 D6=6 D5=5 D4=4 D3=3 D2=2 D1=1 D0=0 _ D14=14 D15=15 D16=16 D17=17 D18=18 D19=19 D20=20 D21=21
alt: IOREF RESET 3V3 5V GND GND VIN _ A0=54 A1=55 A2=56 A3=57 A4=58 A5=59 A6=60 A7=61 A8=62 A9=63 A10=64 A11=65 A12=66 A13=67 A14=68 A15=69
led: 13
sda: 20
scl: 21
pwm: 2-13,44-46
adc: 54-69
```

```kart
id: arduino-uno-r4
ad: Arduino Uno R4 WiFi
takma: uno-r4 unor4
mcu: ra4m1
sekil: arduino-uno
kablosuz: evet
renk: #0d6e86
aciklama: 32 bit işlemcili, Wi-Fi'li yeni Uno. Pin başına en fazla 8 mA
led: 13
sda: 18
scl: 19
```
