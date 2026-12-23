---
ad: Espressif ESP
surum: 1.1.0
aciklama: ESP32, ESP32-S3, ESP32-C3 ve ESP8266
---

```kart
id: esp32-devkit
ad: ESP32 DevKit V1 (30 pin)
takma: esp32 esp32dev
mcu: esp32
renk: #1b1f24
aciklama: WiFi/Bluetooth'lu yaygın ESP32 kartı
genislik: 10
sol: EN VP=36/D36/A0 VN=39/D39/A3 D34=34/A6 D35=35/A7 D32=32/A4 D33=33/A5 D25=25/DAC1 D26=26/DAC2 D27=27 D14=14 D12=12 D13=13 GND VIN=5V
sag: D23=23/MOSI D22=22/SCL TX0=1/TX RX0=3/RX D21=21/SDA D19=19/MISO D18=18/SCK D5=5/SS TX2=17/D17 RX2=16/D16 D4=4 D2=2 D15=15 GND 3V3
led: 2
```

```kart
id: esp8266-nodemcu
ad: NodeMCU ESP8266
takma: nodemcu esp8266
mcu: esp8266
renk: #1b1f24
aciklama: WiFi'li ekonomik kart
genislik: 9
sol: A0=17 RSV RSV SD3=10 SD2=9 SD1=8 CMD=11 SD0=7 CLK=6 GND 3V3 EN RST GND VIN=5V
sag: D0=16 D1=5/SCL D2=4/SDA D3=0 D4=2 3V3 GND D5=14/SCK D6=12/MISO D7=13/MOSI D8=15/SS RX=3 TX=1 GND 3V3
led: 2
```

```kart
id: esp32-s3-devkit
ad: ESP32-S3 DevKitC-1
takma: esp32s3 esp32-s3
mcu: esp32s3
renk: #1b1f24
aciklama: Yapay zekâ komutlu çift çekirdek, USB destekli ESP32
genislik: 9
bosluk: 3
sol: 3V3 3V3 RST GPIO4=4 GPIO5=5 GPIO6=6 GPIO7=7 GPIO15=15 GPIO16=16 GPIO17=17 GPIO18=18 GPIO8=8/SDA GPIO3=3 GPIO46=46 GPIO9=9/SCL GPIO10=10/SS GPIO11=11/MOSI GPIO12=12/SCK GPIO13=13/MISO GPIO14=14 5V GND
sag: GND TX=43 RX=44 GPIO1=1 GPIO2=2 GPIO42=42 GPIO41=41 GPIO40=40 GPIO39=39 GPIO38=38 GPIO37=37 GPIO36=36 GPIO35=35 GPIO0=0 GPIO45=45 GPIO48=48 GPIO47=47 GPIO21=21 GPIO20=20 GPIO19=19 GND GND
```

```kart
id: esp32-c3-supermini
ad: ESP32-C3 SuperMini
takma: esp32c3 esp32-c3 supermini
mcu: esp32c3
renk: #1b1f24
aciklama: Parmak ucu kadar Wi-Fi kartı. LED'i GPIO8'de ve ters çalışır
genislik: 6
bosluk: 2
sol: GPIO5=5/MISO GPIO6=6/MOSI GPIO7=7/SS GPIO8=8/SDA GPIO9=9/SCL GPIO10=10 RX=20 TX=21
sag: 5V GND 3V3 GPIO4=4/SCK GPIO3=3 GPIO2=2 GPIO1=1 GPIO0=0
led: 8
ledters: evet
```
