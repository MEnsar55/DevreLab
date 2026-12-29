---
ad: Raspberry Pi Pico
surum: 1.2.0
aciklama: Pico, Pico W, Pico 2, Pico 2 W, XIAO RP2040 ve RP2040-Zero
en: Raspberry Pi Pico | Pico, Pico W, Pico 2, Pico 2 W, XIAO RP2040 and RP2040-Zero
---

```kart
id: raspberry-pico
ad: Raspberry Pi Pico
takma: pico
mcu: rp2040
renk: #0b6b3a
aciklama: RP2040 çift çekirdekli kart
genislik: 7
bosluk: 1
ustbosluk: 1
sol: GP0=0/TX GP1=1/RX GND GP2=2 GP3=3 GP4=4/SDA GP5=5/SCL GND GP6=6 GP7=7 GP8=8 GP9=9 GND GP10=10 GP11=11 GP12=12 GP13=13 GND GP14=14 GP15=15
sag: VBUS VSYS GND 3V3EN 3V3 VREF GP28=28/A2 AGND GP27=27/A1 GP26=26/A0 RUN GP22=22 GND GP21=21 GP20=20 GP19=19/MOSI GP18=18/SCK GND GP17=17/SS GP16=16/MISO
led: 25
```

```kart
id: raspberry-pico-w
ad: Raspberry Pi Pico W
takma: picow pico-w
mcu: rp2040
renk: #0b6b3a
aciklama: Wi-Fi'li Pico. Dahili LED kablosuz çipe bağlıdır
genislik: 7
bosluk: 1
ustbosluk: 1
sol: GP0=0/TX GP1=1/RX GND GP2=2 GP3=3 GP4=4/SDA GP5=5/SCL GND GP6=6 GP7=7 GP8=8 GP9=9 GND GP10=10 GP11=11 GP12=12 GP13=13 GND GP14=14 GP15=15
sag: VBUS VSYS GND 3V3EN 3V3 VREF GP28=28/A2 AGND GP27=27/A1 GP26=26/A0 RUN GP22=22 GND GP21=21 GP20=20 GP19=19/MOSI GP18=18/SCK GND GP17=17/SS GP16=16/MISO
led: 64
kablosuz: evet
```

```kart
id: raspberry-pico2
ad: Raspberry Pi Pico 2
en: Raspberry Pi Pico 2 | New Pico with the RP2350 and twice the memory
takma: pico2 pico-2 rp2350
yonga: RP2350
mcu: rp2040
renk: #0b6b3a
aciklama: RP2350'li, iki kat bellekli yeni Pico
genislik: 7
bosluk: 1
ustbosluk: 1
sol: GP0=0/TX GP1=1/RX GND GP2=2 GP3=3 GP4=4/SDA GP5=5/SCL GND GP6=6 GP7=7 GP8=8 GP9=9 GND GP10=10 GP11=11 GP12=12 GP13=13 GND GP14=14 GP15=15
sag: VBUS VSYS GND 3V3EN 3V3 VREF GP28=28/A2 AGND GP27=27/A1 GP26=26/A0 RUN GP22=22 GND GP21=21 GP20=20 GP19=19/MOSI GP18=18/SCK GND GP17=17/SS GP16=16/MISO
led: 25
olcu: 21x51x4
agirlik: 3
yukle: rp2040 rp2040:rp2040:rpipico2
```

```kart
id: raspberry-pico2-w
ad: Raspberry Pi Pico 2 W
en: Raspberry Pi Pico 2 W | Pico 2 with Wi-Fi. The built-in LED is wired to the wireless chip
takma: pico2w pico-2-w
yonga: RP2350
mcu: rp2040
renk: #0b6b3a
aciklama: Wi-Fi'li Pico 2. Dahili LED kablosuz çipe bağlıdır
genislik: 7
bosluk: 1
ustbosluk: 1
sol: GP0=0/TX GP1=1/RX GND GP2=2 GP3=3 GP4=4/SDA GP5=5/SCL GND GP6=6 GP7=7 GP8=8 GP9=9 GND GP10=10 GP11=11 GP12=12 GP13=13 GND GP14=14 GP15=15
sag: VBUS VSYS GND 3V3EN 3V3 VREF GP28=28/A2 AGND GP27=27/A1 GP26=26/A0 RUN GP22=22 GND GP21=21 GP20=20 GP19=19/MOSI GP18=18/SCK GND GP17=17/SS GP16=16/MISO
led: 64
kablosuz: evet
olcu: 21x51x4
agirlik: 4
yukle: rp2040 rp2040:rp2040:rpipico2w
```

```kart
id: xiao-rp2040
ad: XIAO RP2040
en: XIAO RP2040 | Thumb-sized RP2040 board
takma: xiao seeed-xiao-rp2040
mcu: rp2040
usb: ust
renk: #1b1f24
aciklama: Başparmak kadar RP2040 kartı
genislik: 6
bosluk: 0
ustbosluk: 1
sol: D0=26/A0 D1=27/A1 D2=28/A2 D3=29/A3 D4=6/SDA D5=7/SCL D6=0/TX
sag: 5V GND 3V3 D10=3/MOSI D9=4/MISO D8=2/SCK D7=1/RX
led: 17
ledters: evet
adc: 26-29
sabit: SERIUSB=1,TX1=0,RX1=1
olcu: 17.8x21x5
agirlik: 3
yukle: rp2040 rp2040:rp2040:seeed_xiao_rp2040
```

```kart
id: rp2040-zero
ad: RP2040-Zero
en: RP2040-Zero | Waveshare's smallest RP2040 board. Its colour LED on GP16 does not light in the simulation
takma: rp2040zero waveshare-zero
mcu: rp2040
usb: ust
renk: #14479c
aciklama: Waveshare'in en küçük RP2040 kartı. Üstündeki renkli LED GP16'dadır, simülasyonda yanmaz
genislik: 6
bosluk: 0
ustbosluk: 1
sol: 5V GND 3V3 GP29=29/A3 GP28=28/A2 GP27=27/A1 GP26=26/A0 GP15=15 GP14=14
sag: GP0=0/TX GP1=1/RX GP2=2/SCK GP3=3/MOSI GP4=4/MISO/SDA GP5=5/SS/SCL GP6=6 GP7=7 GP8=8
alt: GP13=13 GP12=12 GP11=11 GP10=10 GP9=9
adc: 26-29
sabit: SERIUSB=1,TX1=0,RX1=1
olcu: 18x23.5x5
agirlik: 3
yukle: rp2040 rp2040:rp2040:waveshare_rp2040_zero
```
