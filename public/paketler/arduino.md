---
ad: Arduino
surum: 1.2.0
aciklama: Uno R3, Uno R4 WiFi, Nano, Mega 2560, Pro Micro, Nano Every, Nano ESP32
en: Arduino | Uno R3, Uno R4 WiFi, Nano, Mega 2560, Pro Micro, Nano Every, Nano ESP32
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

```kart
id: arduino-pro-micro
ad: Arduino Pro Micro
en: Arduino Pro Micro | ATmega32U4. Can act as a keyboard or mouse for the computer; D0 and D1 are free
takma: promicro pro-micro atmega32u4 32u4
mcu: avr
yonga: 32U4
usb: ust
renk: #b3261e
aciklama: ATmega32U4. Bilgisayara klavye ya da fare gibi bağlanabilir, D0 ile D1 boştadır
genislik: 6
bosluk: 0
ustbosluk: 1
sol: TX=1/D1/TXO RX=0/D0/RXI GND GND D2=2/SDA D3=3/SCL D4=4/A6 D5=5 D6=6/A7 D7=7 D8=8/A8 D9=9/A9
sag: RAW/VIN GND RST VCC=5V A3=21 A2=20 A1=19 A0=18 D15=15/SCK D14=14/MISO D16=16/MOSI D10=10/A10
led: 17
ledters: evet
pwm: 3,5,6,9,10
adc: 4,6,8-10,18-21
sabit: SERIUSB=1,TX1=1,RX1=0,SS=17
olcu: 18x33x6
agirlik: 3
yukle: avr arduino:avr:leonardo
```

```kart
id: arduino-nano-every
ad: Arduino Nano Every
en: Arduino Nano Every | Nano-sized ATmega4809 with more memory. Interrupts work on every pin
takma: nanoevery nano-every atmega4809
mcu: avr
yonga: 4809
usb: ust
renk: #0f6d74
aciklama: Nano boyunda, daha çok bellekli ATmega4809. Her pini kesme destekler
genislik: 6
bosluk: 1
ustbosluk: 1
sol: D13=13/SCK 3V3 AREF A0=14 A1=15 A2=16 A3=17 A4=18/SDA A5=19/SCL A6=20 A7=21 5V RST GND VIN
sag: D12=12/MISO D11=11/MOSI D10=10 D9=9 D8=8/SS D7=7 D6=6 D5=5 D4=4 D3=3 D2=2 GND RST RX=0/D0 TX=1/D1
led: 13
pwm: 3,5,6,9,10
sabit: SERIUSB=1,TX1=1,RX1=0
olcu: 18x45x8
agirlik: 5
yukle: megaavr arduino:megaavr:nona4809
```

```kart
id: arduino-nano-esp32
ad: Arduino Nano ESP32
en: Arduino Nano ESP32 | Nano-sized ESP32-S3. Write pins as D2, A0 in code; a bare number means the GPIO number
takma: nanoesp32 nano-esp32
mcu: esp32s3
usb: ust
renk: #0f5a8a
aciklama: Nano boyunda ESP32-S3. Kodda pinleri D2, A0 adlarıyla yaz; çıplak sayı GPIO numarasıdır
genislik: 6
bosluk: 1
ustbosluk: 1
sol: D13=48/SCK 3V3 B0=46 A0=1 A1=2 A2=3 A3=4 A4=11/SDA A5=12/SCL A6=13 A7=14 VBUS B1=0 GND VIN
sag: D12=47/MISO D11=38/MOSI D10=21/SS D9=18 D8=17 D7=10 D6=9 D5=8 D4=7 D3=6 D2=5 GND RST RX=44/D0/RX0 TX=43/D1/TX1
led: 48
sabit: SERIUSB=1
olcu: 18x43.2x8
agirlik: 5
yukle: esp32s3 esp32:esp32:nano_nora:PinNumbers=byGPIONumber
```
