---
ad: Deneyap Kart ailesi
surum: 1.0.0
aciklama: Yerli kartlar: Kart, 1A, 1A v2, G, Mini, Mini v2
---

```kart
id: deneyap-kart
ad: Deneyap Kart
takma: deneyap
mcu: esp32
renk: #a01b20
aciklama: Yerli ESP32 geliştirme kartı (IMU, mikrofon ve RGB LED'li ilk sürüm)
sol: EN A0=36 A1=39 A2=34 A3=35 A4=32 A5=33 DAC1=25 DAC2=26 D15=27 D14=14 D13=12 D12=13 VBAT 5V GND
sag: GND D0=23/PWM0 D1=22/PWM1 TX=1/D2 RX=3/D3 D4=21 SCK=19/D5 MISO=18/D6 MOSI=5/D7 D8=0 D9=2 SDA=4/D10 SCL=15/D11 3V3 3V3 GND
led: 4
sabit: LEDB=4,LEDR=3,LEDG=1,D0=23,D1=22,D2=1,D3=3,D4=21,D5=19,D6=18,D7=5,D8=0,D9=2,D10=4,D11=15,D12=13,D13=12,D14=14,D15=27,T0=32,T1=33,T2=27,T3=14,T4=12,T5=13,PWM0=23,PWM1=22,SS=21,GPKEY=0,KEY_BUILTIN=0
```

```kart
id: deneyap-kart-1a
ad: Deneyap Kart 1A
takma: deneyap1a
mcu: esp32
renk: #a01b20
aciklama: Yerli ESP32 geliştirme kartı, 1A sürümü
sol: A0=36 A1=39 A2=34 A3=35 A4=32 A5=33 DAC1=25 DAC2=26 D15=27 D14=14 D13=12 D12=13 VBAT 5V GND
sag: D0=23/PWM0 D1=22/PWM1 TX=1/D2 RX=3/D3 D4=21 SCK=19/D5 MISO=18/D6 MOSI=5/D7 D8=0 D9=2 SDA=4/D10 SCL=15/D11 3V3 3V3 GND
sabit: D0=23,D1=22,D2=1,D3=3,D4=21,D5=19,D6=18,D7=5,D8=0,D9=2,D10=4,D11=15,D12=13,D13=12,D14=14,D15=27,T0=32,T1=33,T2=27,T3=14,T4=12,T5=13,PWM0=23,PWM1=22,SS=21,GPKEY=0,KEY_BUILTIN=0
```

```kart
id: deneyap-kart-1a-v2
ad: Deneyap Kart 1A v2
takma: deneyap1av2
mcu: esp32s3
renk: #a01b20
aciklama: ESP32-S3 tabanlı Deneyap Kart
sol: EN A0=4 A1=5 A2=6 A3=7 A4=15/PWM0 A5=16/PWM1 A6=17/PWM2 A7=18/PWM3 D14=8 D13=3 D12=10 3V3 BAT 5V GND
sag: GND D0=1 D1=2 TX=43/D2 RX=44/D3 D4=42 SCK=41/D5 MISO=40/D6 MOSI=39/D7 D8=38/PWM4 D9=48 SDA=47/D10 SCL=21/D11 3V3 3V3 GND
sabit: D15=0,GPKEY=0,KEY_BUILTIN=0
```

```kart
id: deneyap-kart-g
ad: Deneyap Kart G
takma: deneyapg
mcu: esp32c3
renk: #a01b20
aciklama: ESP32-C3 tabanlı küçük Deneyap Kart
genislik: 6
sol: A0=0/PWM0 A1=1/PWM1 SCL=2/D6 A2=3/PWM2 A3=4 A4=5 A5=6 D5=7 SDA=8/D4
sag: RX=20/D0 TX=21/D1 D2=9 D3=10 BAT GND GND 3V3 3V3
```

```kart
id: deneyap-mini
ad: Deneyap Mini
takma: deneyapmini
mcu: esp32s2
renk: #a01b20
aciklama: ESP32-S2 tabanlı Deneyap Mini
genislik: 6
sol: BT=0/D13 A0=8 A1=9 A2=10 A3=11 A4=12 A5=13 A6=16 DA0=17/DAC0/D12 DA1=18/DAC1/D11 D10=21 D9=26 GND 3V3 5V
sag: EN RX=44/D0 TX=43/D1 D2=42 D3=41 MO=40/MOSI/D4 MI=39/MISO/D5 MC=38/SCK/D6 SC=37/SCL/D7 SD=36/SDA/D8 3V3 GND
led: 35
sabit: LEDB=35,LEDR=34,LEDG=33
```

```kart
id: deneyap-mini-v2
ad: Deneyap Mini v2
takma: deneyapminiv2
mcu: esp32s2
renk: #a01b20
aciklama: ESP32-S2 tabanlı Deneyap Mini, 2. sürüm
genislik: 6
sol: A0=7 A1=8 A2=9 A3=10 A4=11 A5=12 A6=13 A7=16 DA0=17/DAC0/D12 DA1=18/DAC1/D11 D10=21 D9=26 GND 3V3 5V
sag: GND 3V3 SD=36/SDA/D8 SC=37/SCL/D7 MC=38/SCK/D6 MI=39/MISO/D5 MO=40/MOSI/D4 D3=41 D2=42 TX=43/D1 RX=44/D0 EN
sabit: D13=0,D14=33
```
