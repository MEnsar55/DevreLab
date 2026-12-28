# DevreLab AI Guide

To the AI reading this document: when the user asks you for a circuit, produce **one single Markdown file**. When the file is loaded into DevreLab, the circuit is drawn automatically, the wires are arranged, the code runs in the simulation and a PCB can be made. Do **not** write coordinates, wire paths or drawings; the app does that itself.

## Answer format

A program reads your answer. Write nothing outside the file.

- The first line is `# Project name`. Do not put a greeting, an introduction such as "Here is your circuit" or your reasoning before it.
- The last line is the closing fence of the last block. Do not add a summary, suggestion or question after it.
- Put what you want to tell the user (how it works, assumptions you made, safety warnings) under the title in 1-4 short sentences.
- Write notes about a line as comments: `# note` in `circuit`, `test` and `python` blocks, `// note` in `cpp`. Do not write comments in `board`, `part` or `pcb` blocks.
- Name the blocks exactly as in the table below. Open each block with three backticks at the start of a line and close it with three backticks alone; do not nest blocks.
- Write one block of each kind (with several boards, one code block per board). Do not give a second version of the circuit or only the changed lines.
- Do not add tables, images, HTML or other kinds of blocks (json, bash, mermaid…).
- When asked for a change or a fix, still give the **whole** file.
- If information is missing, do not ask: make the most sensible choice and mention it in the description.
- In a chat window, provide the file as a downloadable `.md` file; if you cannot, put all of it in a single `md` block fenced with four backticks. When called through an API, write it as plain text without a fence.

## File structure

````md
# Project name

Short description.

```circuit
uno = arduino-uno
r1 = resistor 220
led1 = led red

uno.13 > r1 > led1 > uno.GND
```

```cpp
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
```

```test
wait 100ms
check led1 on
wait 500ms
check led1 off
check no errors
```
````

| Block | Required | Content |
|---|---|---|
| `circuit` | yes | Parts and connections |
| `cpp` | if there is a board | Arduino code. With several boards: `cpp boardname` |
| `python` | instead of `cpp` | Python on a Raspberry Pi, MicroPython on ESP32 and Pico. With several boards: `python boardname` |
| `test` | recommended | A test that tries the circuit automatically |
| `board` / `part` | no | Definition of a board or part that is not in the list |

## Circuit language

**Definition:** `name = part value property=value`. Names start with a letter and contain no spaces.

```circuit
r1 = resistor 4k7
c1 = electrolytic 100uF
led1 = led blue
bz = buzzer type=active
lcd = lcd1602-i2c address=0x27
```

**Connection:** `part.pin > part.pin`

| Written as | Meaning |
|---|---|
| `uno.13 > r1 > led1 > uno.GND` | Chain. Two-lead parts need no pin name; for an LED/diode the input is the anode and the output the cathode |
| `uno.5V > [lcd.VCC, dht.VCC, pot.1]` | One end to many |
| `uno.{5,4,3,2} > lcd.{D4,D5,D6,D7}` | Group connection, matched in order |
| `uno.{2..9} > x.{A,B,C,D,E,F,G,DP}` | Range |
| `net SDA: uno.A4, lcd.SDA, oled.SDA` | Ends joined on the same line |
| `uno.5V > lcd.VCC : red` | Wire color (red, black, blue, green, yellow, orange, purple, white, gray, brown, pink, cyan). Chosen automatically if you leave it out |
| `led1 @ bb.a5` | Plugs the first pin of the part into a breadboard hole. **Not needed:** the Breadboard tab works out the build of every circuit hole by hole; do not add a `breadboard` part, connect the pins directly. If you do place parts yourself and they physically fit, your layout is kept |
| `# note` | Comment |

Values: `220`, `4k7`, `10k`, `1M`, `100nF`, `10uF`, `9V`. For parts with three or more leads the pin name is **required** (exception: a potentiometer in a chain is 1→3).

## Rules to follow

1. Use only part and pin names from the lists below. If something is not listed, define it with a `part` block.
2. Put a series resistor on every LED (220-330 Ω for 5 V, 100-220 Ω for 3.3 V).
3. Do not connect loads such as motors or relay coils directly to the board; use a transistor/MOSFET (1k base resistor, flyback diode) or a driver (`l293d`, `l298n`, `tb6612`). For stepper motors use `a4988` (RST and SLP joined) or `uln2003`.
4. If there is an external supply, join all GND pins. If the board is powered through 5V or VIN from an external source, write `usb=no`. The source must supply more current than all loads together; never join the positives of two sources directly.
5. ESP32, Deneyap, STM32 and Pico pins are 3.3 V; connect a sensor with a 5 V output (such as HC-SR04 ECHO) through a 1k + 2k voltage divider. On the ESP32 DevKit and NodeMCU, 5 V comes from the VIN pin while USB is connected.
6. Use `INPUT_PULLUP` for buttons: the button goes between the pin and GND and reads LOW while pressed.
7. Pin numbers in the code must match the circuit exactly. The code must be complete and compile; do not shorten it with `...`.
8. Put a 4k7 pull-up on DS18B20 DATA and a 10k pull-up on open-collector outputs (lm393, pc817).
9. Write a `test` block that checks the circuit does what was asked.
10. Use only supported libraries.

## Boards

In connections, use the label printed on the board (`uno.13`, `esp.D23`). On ESP/STM32/Pico the form `GPIO23` is also valid.

| Written as | Board | Voltage | Built-in LED | SDA / SCL (GPIO) | Pins |
|---|---|---|---|---|---|
| `arduino-nano` | Arduino Nano | 5 V | 13 | 18 / 19 | D13 3V3 AREF A0 A1 A2 A3 A4 A5 A6 A7 5V RST GND VIN D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 RST.2 RX TX |
| `arduino-uno` | Arduino Uno R3 | 5 V | 13 | 18 / 19 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 |
| `arduino-mega` | Arduino Mega 2560 | 5 V | 13 | 20 / 21 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 D14 D15 D16 D17 D18 D19 D20 D21 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 A6 A7 A8 A9 A10 A11 A12 A13 A14 A15 D22 D23 D24 D25 D26 D27 D28 D29 D30 D31 D32 D33 D34 D35 D36 D37 D38 D39 D40 D41 D42 D43 D44 D45 D46 D47 D48 D49 D50 D51 D52 D53 |
| `arduino-uno-r4` | Arduino Uno R4 WiFi | 5 V | 13 | 18 / 19 | SCL SDA AREF GND D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 D1 D0 IOREF RESET 3V3 5V VIN A0 A1 A2 A3 A4 A5 |
| `deneyap-kart` | Deneyap Kart | 3.3 V | 4 | 4 / 15 | EN A0 A1 A2 A3 A4 A5 DAC1 DAC2 D15 D14 D13 D12 VBAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3 3V3.2 |
| `deneyap-kart-1a` | Deneyap Kart 1A | 3.3 V | none | 4 / 15 | A0 A1 A2 A3 A4 A5 DAC1 DAC2 D15 D14 D13 D12 VBAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3 3V3.2 |
| `deneyap-kart-1a-v2` | Deneyap Kart 1A v2 | 3.3 V | none | 47 / 21 | EN A0 A1 A2 A3 A4 A5 A6 A7 D14 D13 D12 3V3 BAT 5V GND D0 D1 TX RX D4 SCK MISO MOSI D8 D9 SDA SCL 3V3.2 3V3.3 |
| `deneyap-kart-g` | Deneyap Kart G | 3.3 V | none | 8 / 2 | A0 A1 SCL A2 A3 A4 A5 D5 SDA RX TX D2 D3 BAT GND 3V3 3V3.2 |
| `deneyap-mini` | Deneyap Mini | 3.3 V | 35 | 36 / 37 | BT A0 A1 A2 A3 A4 A5 A6 DA0 DA1 D10 D9 GND 3V3 5V EN RX TX D2 D3 MO MI MC SC SD 3V3.2 |
| `deneyap-mini-v2` | Deneyap Mini v2 | 3.3 V | none | 36 / 37 | A0 A1 A2 A3 A4 A5 A6 A7 DA0 DA1 D10 D9 GND 3V3 5V 3V3.2 SD SC MC MI MO D3 D2 TX RX EN |
| `esp32-devkit` | ESP32 DevKit V1 (30 pin) | 3.3 V | 2 | 21 / 22 | EN VP VN D34 D35 D32 D33 D25 D26 D27 D14 D12 D13 GND VIN D23 D22 TX0 RX0 D21 D19 D18 D5 TX2 RX2 D4 D2 D15 3V3 |
| `esp8266-nodemcu` | NodeMCU ESP8266 | 3.3 V | 2 | 4 / 5 | A0 RSV RSV.2 SD3 SD2 SD1 CMD SD0 CLK GND 3V3 EN RST VIN D0 D1 D2 D3 D4 3V3.2 D5 D6 D7 D8 RX TX 3V3.3 |
| `esp32-s3-devkit` | ESP32-S3 DevKitC-1 | 3.3 V | none | 8 / 9 | 3V3 3V3.2 RST GPIO4 GPIO5 GPIO6 GPIO7 GPIO15 GPIO16 GPIO17 GPIO18 GPIO8 GPIO3 GPIO46 GPIO9 GPIO10 GPIO11 GPIO12 GPIO13 GPIO14 5V GND TX RX GPIO1 GPIO2 GPIO42 GPIO41 GPIO40 GPIO39 GPIO38 GPIO37 GPIO36 GPIO35 GPIO0 GPIO45 GPIO48 GPIO47 GPIO21 GPIO20 GPIO19 |
| `esp32-c3-supermini` | ESP32-C3 SuperMini | 3.3 V | 8 | 8 / 9 | GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 RX TX 5V GND 3V3 GPIO4 GPIO3 GPIO2 GPIO1 GPIO0 |
| `raspberry-pico` | Raspberry Pi Pico | 3.3 V | 25 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pico-w` | Raspberry Pi Pico W | 3.3 V | 64 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pi-4` | Raspberry Pi 4 | 3.3 V | none | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `raspberry-pi-5` | Raspberry Pi 5 | 3.3 V | none | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `raspberry-pi-zero2w` | Raspberry Pi Zero 2 W | 3.3 V | none | 2 / 3 | 3V3 5V GPIO2 5V.2 GPIO3 GND GPIO4 GPIO14 GPIO15 GPIO17 GPIO18 GPIO27 GPIO22 GPIO23 3V3.2 GPIO24 GPIO10 GPIO9 GPIO25 GPIO11 GPIO8 GPIO7 GPIO0 GPIO1 GPIO5 GPIO6 GPIO12 GPIO13 GPIO19 GPIO16 GPIO26 GPIO20 GPIO21 |
| `stm32-bluepill` | STM32F103C8 Blue Pill | 3.3 V | 45 | 23 / 22 | PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 PB9 5V GND 3V3 3V3.2 RESET PB11 PB10 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 PC15 PC14 PC13 VBAT |
| `stm32-blackpill` | STM32F411 Black Pill | 3.3 V | 45 | 23 / 22 | PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 PB9 5V GND 3V3 5V.2 3V3.2 PB10 PB2 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 RESET PC15 PC14 PC13 VBAT |

## Parts

### Basics

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `resistor` | Resistor. Limits current. The color bands follow the value. | 1 2 | package=tht/0805/0603/1206; value (Ω, default 220); power (W, default 0.25) | - |
| `capacitor` | Ceramic Capacitor. Non-polarized capacitor. | 1 2 | package=tht/0805/0603/1206; value (F, default 1e-7) | - |
| `electrolytic` | Electrolytic Capacitor. Polarized capacitor; it bursts if connected backwards. | + - | value (F, default 0.0001); voltage (V, default 16) | - |
| `inductor` | Inductor. Inductance. | 1 2 | package=tht/0805/0603/1206; value (H, default 0.001) | - |
| `potentiometer` | Potentiometer. Variable resistor. With 1 → GND and 3 → supply, the OUT voltage rises with the position. | 1 OUT 3 | package=tht/pot16; value (Ω, default 10000) | position (0…100 %) |
| `button` | Button. Joins 1 and 2 while pressed. | 1 1b 2 2b | package=tht/smd; color=red/green/blue/yellow/black | pressed |
| `switch` | Slide Switch. Connects COM to pin 1 or pin 3. | 1 COM 3 | - | position |
| `breadboard` | Breadboard (half size). Solderless board. Pin names: a1…j30, rails: top+ top- bottom+ bottom- | a1…a30, …, j1…j30, `top+` `top-` `bottom+` `bottom-` | - | - |
| `fuse` | Fuse. Protects the circuit by breaking at overcurrent. | 1 2 | current (A, default 1) | - |
| `crystal` | Crystal. Clock source. No effect in the simulation, meant for the PCB. | 1 2 | frequency (Hz, default 16000000) | - |
| `connector-2` | 2-Pin Connector. Wire connection point. Becomes a pin header or screw terminal on the PCB. | 1 2 | package=pin/terminal | - |
| `connector-3` | 3-Pin Connector. Wire connection point. Becomes a pin header or screw terminal on the PCB. | 1 2 3 | package=pin/terminal | - |
| `connector-4` | 4-Pin Connector. Wire connection point. Becomes a pin header or screw terminal on the PCB. | 1 2 3 4 | package=pin/terminal | - |
| `connector-6` | 6-Pin Connector. Wire connection point. Becomes a pin header or screw terminal on the PCB. | 1 2 3 4 5 6 | package=pin/terminal | - |
| `connector-8` | 8-Pin Connector. Wire connection point. Becomes a pin header or screw terminal on the PCB. | 1 2 3 4 5 6 7 8 | package=pin/terminal | - |

### Semiconductors

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `diode` | Diode 1N4007. Lets current through in one direction. | A K | package=tht/sma/sod123 | - |
| `zener` | Zener Diode. Holds a constant voltage in reverse. | A K | package=tht/sod123/sma; value (V, default 5.1) | - |
| `npn` | NPN Transistor (2N2222). Switches a large current with a small one. | E B C | package=tht/sot23; beta (number, default 200) | - |
| `pnp` | PNP Transistor (2N2907). High-side switch. | E B C | package=tht/sot23; beta (number, default 200) | - |
| `nmos` | N-MOSFET (logic level, IRLZ44N). Voltage-driven power switch. | G D S | package=tht/sot23; vth (V, default 1.6) | - |
| `schottky` | Schottky Diode 1N5819. Fast diode with a low voltage drop (0.3 V). | A K | package=tht/sma/sod123 | - |
| `pmos` | P-MOSFET (IRF9540). Switches the positive line; conducts when the gate is LOW. | G D S | package=tht/sot23; vth (V, default 2.5) | - |

### Light and Display

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `led` | LED. Light emitting diode. The long leg is the anode (+). | A K | package=tht/0805/0603/1206; color=red/green/blue/yellow/white/orange/pink/purple | - |
| `rgb-led` | RGB LED. Three-color LED. | R COM G B | type=cathode/anode | - |
| `lcd1602` | LCD 16x2 (parallel). HD44780 character display. For contrast, connect VO to GND through a 1k resistor. | VSS VDD VO RS RW E D0 D1 D2 D3 D4 D5 D6 D7 LED+ LED- | package=module/wired/terminal | - |
| `lcd1602-i2c` | LCD 16x2 (I2C). Character display with an I2C backpack. | GND VCC SDA SCL | address (text, default 0x27); package=module/wired/terminal | - |
| `oled` | OLED 128x64 (SSD1306). I2C graphic display. | GND VCC SCL SDA | address (text, default 0x3C); package=module/wired/terminal | - |
| `seven-segment` | 7-Segment Display. Single-digit display. | G F COM A B E D COM2 C DP | type=cathode/anode | - |
| `neopixel` | NeoPixel Strip (WS2812B). Addressable RGB LED strip. | VCC DIN GND DOUT | count (number, default 8); package=pin/terminal | - |
| `ir-led` | Infrared LED. Invisible light. Needs a series resistor like any LED. | A K | - | - |
| `tm1637` | TM1637 4-Digit Display. 4-digit, two-wire display (TM1637Display). | CLK DIO VCC GND | package=module/wired/terminal | - |
| `max7219-matrix` | 8x8 LED Matrix (MAX7219). 64 LEDs, can be chained (LedControl). | VCC GND DIN CS CLK VCC2 GND2 DOUT CS2 CLK2 | package=module/wired/terminal | - |

### Sensors

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `photoresistor` | LDR Light Sensor. Its resistance falls as light increases. | 1 2 | package=module/wired/terminal | light (1…2000 lx) |
| `thermistor` | NTC Thermistor 10k. Its resistance falls as it warms up (B=3950). | 1 2 | package=module/wired/terminal | temperature (-20…100 °C) |
| `lm35` | LM35 Temperature Sensor. Outputs 10 mV per °C. | VCC OUT GND | package=module/wired/terminal | temperature (2…150 °C) |
| `tmp36` | TMP36 Temperature Sensor. Outputs 0.5 V + 10 mV/°C. | VCC OUT GND | package=module/wired/terminal | temperature (-40…125 °C) |
| `hc-sr04` | HC-SR04 Distance Sensor. Ultrasonic distance meter (2-400 cm). | VCC TRIG ECHO GND | package=module/wired/terminal | distance (2…400 cm) |
| `dht11` | DHT11 Temperature/Humidity. Digital temperature and humidity. | VCC DATA NC GND | package=module/wired/terminal | temperature (0…50 °C), humidity (20…90 %) |
| `dht22` | DHT22 Temperature/Humidity. More accurate temperature and humidity. | VCC DATA NC GND | package=module/wired/terminal | temperature (-40…80 °C), humidity (0…100 %) |
| `pir` | PIR Motion Sensor. Outputs 3.3 V when it detects motion. | VCC OUT GND | package=module/wired/terminal | motion |
| `soil-moisture` | Soil Moisture Sensor. The output voltage rises with moisture. | VCC GND AO | package=pin/terminal | humidity (0…100 %) |
| `gas-mq2` | MQ-2 Gas Sensor. Smoke and flammable gas. DO goes LOW above 50%. | VCC GND DO AO | package=module/wired/terminal | gas (0…100 %) |
| `joystick` | Joystick Module. Two axes and a button. | GND VCC VRX VRY SW | package=module/wired/terminal | x (-100…100), y (-100…100), pressed |
| `keypad` | 4x4 Keypad. Matrix keypad. | R1 R2 R3 R4 C1 C2 C3 C4 | package=module/wired/terminal | key |
| `ds18b20` | DS18B20 Temperature Sensor. One-wire digital temperature. Needs a 4.7k resistor between DATA and VCC. | GND DATA VCC | package=module/wired/terminal | temperature (-55…125 °C) |
| `bmp280` | BMP280 Pressure/Temperature. Air pressure, temperature, altitude. The address is 0x76 on most modules. | VCC GND SCL SDA | address (text, default 0x76); package=module/wired/terminal | temperature (-40…85 °C), pressure (300…1100 hPa) |
| `bme280` | BME280 Pressure/Temperature/Humidity. Like the BMP280, also measures humidity. | VCC GND SCL SDA | address (text, default 0x76); package=module/wired/terminal | temperature (-40…85 °C), pressure (300…1100 hPa), humidity (0…100 %) |
| `mpu6050` | MPU6050 Accelerometer and Gyro. Tilt and rotation (GY-521). Address 0x68. | VCC GND SCL SDA XDA XCL AD0 INT | address (text, default 0x68); package=module/wired/terminal | roll (-90…90 °), pitch (-90…90 °), rotation (-250…250 °/s), temperature (-40…85 °C) |
| `bh1750` | BH1750 Light Intensity. Reports light directly in lux. | VCC GND SCL SDA ADDR | address (text, default 0x23); package=module/wired/terminal | light (0…54000 lx) |
| `hx711` | HX711 + Load Cell (Scale). Weighing module with a 5 kg load cell. Calibration factor 420. | GND DT SCK VCC | package=module/wired/terminal | weight (0…5000 g) |
| `encoder` | Rotary Encoder (KY-040). Endless knob; CLK and DT change in turn on every click. | CLK DT SW VCC GND | package=module/wired/terminal | position (-100…100 clicks), pressed |
| `aht20` | AHT20 Temp/Humidity. Small, accurate I2C temperature/humidity sensor (Adafruit_AHTX0). | VCC GND SCL SDA | package=module/wired/terminal | temperature (-40…85 °C), humidity (0…100 %) |
| `sht31` | SHT31 Temp/Humidity. Very accurate temperature and humidity (Adafruit_SHT31). | VCC GND SCL SDA | address (text, default 0x44); package=module/wired/terminal | temperature (-40…125 °C), humidity (0…100 %) |
| `vl53l0x` | VL53L0X Laser Distance. Millimeter distance by laser, 3-120 cm. | VCC GND SCL SDA XSHUT INT | package=module/wired/terminal | distance (30…1500 mm) |
| `ir-receiver` | Infrared Remote Receiver. Reads a TV remote (IRremote). Pick the key code and press Send. | OUT GND VCC | package=module/wired/terminal | code (0…255), send |
| `max6675` | MAX6675 + K Thermocouple. High temperatures such as ovens and soldering irons (0-1024 °C). | GND VCC SCK CS SO | package=module/wired/terminal | temperature (0…1000 °C) |
| `pressure-sensor` | Pressure Sensor (0.5-4.5 V). Screw-in liquid/air pressure sensor. Powered from 5 V; gives 0.5 V at zero and 4.5 V at full pressure. | VCC GND OUT | range (bar, default 12); package=pin/terminal | pressure (0…100 %) |
| `as5600` | AS5600 Magnetic Angle Sensor. Measures a magnet's angle with 12 bits. The I2C address is always 0x36; OUT also gives the angle as a voltage. | VCC GND SCL SDA DIR OUT GPO | package=module/wired/terminal | angle (0…360 °) |
| `flame-sensor` | Flame Sensor (KY-026). Sees the infrared light of a flame. DO goes LOW when there is a flame. | VCC GND DO AO | package=module/wired/terminal | flame (0…100 %) |
| `sound-sensor` | Sound Sensor (KY-038). Sound level. In noise DO goes LOW and AO fluctuates. | VCC GND DO AO | package=module/wired/terminal | sound (0…100 %) |
| `obstacle-sensor` | Infrared Obstacle Sensor. OUT goes LOW if there is an obstacle within 30 cm. | VCC GND OUT | package=module/wired/terminal | distance (1…80 cm) |
| `line-sensor` | Line Sensor (TCRT5000). DO is HIGH on a black line and LOW on white. | VCC GND DO AO | package=module/wired/terminal | black (0…100 %) |
| `line-sensor-5` | 5-Channel Line Sensor. For line-following robots. The channel over the line goes HIGH. | VCC GND S1 S2 S3 S4 S5 | package=module/wired/terminal | line (-100…100 %) |
| `rain-sensor` | Rain Sensor. AO falls as it gets wet. | VCC GND DO AO | package=module/wired/terminal | rain (0…100 %) |
| `water-level` | Water Level Sensor. The output rises with the water level. | VCC GND S | package=module/wired/terminal | water (0…100 %) |
| `hall-sensor` | Hall (Magnetic) Sensor. OUT goes LOW near a magnet. | VCC GND OUT | package=module/wired/terminal | magnet (0…100 %) |
| `vibration-sensor` | Vibration Sensor (SW-420). DO switches rapidly when shaken. | VCC GND DO | package=module/wired/terminal | vibration (0…100 %) |
| `tilt-sensor` | Tilt Switch (SW-520D). Changes state above 45 degrees. | VCC GND DO | package=module/wired/terminal | tilt (0…90 °) |
| `touch-sensor` | Touch Button (TTP223). SIG goes HIGH when touched. | VCC GND SIG | package=module/wired/terminal | touch (0…1) |
| `mq135` | MQ-135 Air Quality. CO2, ammonia, smoke. Needs to warm up and draws a lot of current. | VCC GND DO AO | package=module/wired/terminal | pollution (0…100 %) |
| `mq3` | MQ-3 Alcohol Sensor. Alcohol in breath. | VCC GND DO AO | package=module/wired/terminal | alcohol (0…100 %) |
| `mq7` | MQ-7 Carbon Monoxide. Carbon monoxide gas. | VCC GND DO AO | package=module/wired/terminal | co (0…100 %) |
| `uv-sensor` | UV Sensor (GUVA-S12SD). 0.1 V per UV index. | VCC GND OUT | package=module/wired/terminal | uv (0…11) |
| `pulse-sensor` | Pulse Sensor. The output peaks on every heartbeat. | VCC GND S | package=module/wired/terminal | pulse (40…180 bpm) |
| `sharp-distance` | Sharp Infrared Distance (10-80 cm). The voltage falls in a curve with distance. | VCC GND OUT | package=module/wired/terminal | distance (10…80 cm) |
| `voltage-sensor` | Voltage Sensor Module (0-25 V). Divides VIN by 5. GND must be shared with the measured circuit. | VCC GND S VIN | package=module/wired/terminal | - |
| `current-sensor` | Current Sensor ACS712 (simulated). VCC/2 at zero current, 185 mV per ampere. The current is set with the slider. | VCC GND OUT | package=module/wired/terminal | current (-5…5 A) |
| `fsr-module` | Force Sensor (FSR). The output rises as you press. | VCC GND AO | package=module/wired/terminal | force (0…100 N) |
| `flex-sensor` | Flex Sensor. The output falls as it bends. | VCC GND AO | package=module/wired/terminal | bend (0…90 °) |
| `ph-sensor` | pH Sensor. 2.5 V at pH 7; rises in acid. | VCC GND PO | package=module/wired/terminal | ph (0…14) |
| `tds-sensor` | TDS Water Quality. Dissolved solids in water. | VCC GND A | package=module/wired/terminal | tds (0…1000 ppm) |
| `turbidity-sensor` | Turbidity Sensor. The voltage falls as the water gets cloudy. | VCC GND A | package=module/wired/terminal | turbidity (0…100 %) |
| `microwave-motion` | Microwave Motion (RCWL-0516). Detects motion even through walls. | VCC GND OUT | package=module/wired/terminal | motion (0…1) |
| `laser-module` | Laser Module (KY-008). Red laser. Do not point it at eyes. | VCC GND S | package=module/wired/terminal | - |
| `mq4` | MQ-4 Natural Gas (Methane). The AO voltage rises with natural gas. The real one needs 24 hours of preheating. | VCC GND DO AO | package=module/wired/terminal | gas (0…100 %) |
| `mq9` | MQ-9 Carbon Monoxide and Flammable Gas. The AO voltage rises with gas. | VCC GND DO AO | package=module/wired/terminal | gas (0…100 %) |
| `ldr-module` | Light Sensor Module (LDR). AO falls as light increases; DO is HIGH in the dark. | VCC GND DO AO | package=module/wired/terminal | light (0…100 %) |
| `capacitive-moisture` | Capacitive Soil Moisture Sensor. Does not corrode. The voltage falls as moisture rises. | GND VCC AOUT | package=module/wired/terminal | humidity (0…100 %) |
| `microphone-max4466` | Microphone Module (MAX4466). Outputs the sound wave around half of the supply voltage. | VCC GND OUT | package=module/wired/terminal | sound (0…100 %) |
| `hall-analog` | Analog Hall Sensor (49E). VCC/2 without a magnet; rises or falls with the pole. | VCC GND OUT | package=module/wired/terminal | field (-100…100 mT) |
| `ntc-module` | NTC Temperature Module. Voltage divider with a 10k NTC and 10k resistor. The output falls as temperature rises. | VCC GND AO | package=module/wired/terminal | temperature (-20…100 °C) |
| `door-sensor` | Magnetic Door Sensor Module. OUT is LOW while the door is closed and HIGH when it opens. | VCC GND OUT | package=module/wired/terminal | open (0…1) |

### Motion and Sound

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `servo` | Servo Motor. 0-180° position motor. The model sets its current, speed and size. | GND VCC SIG | model=SG90/MG90S/MG996R/DS3225; package=pin/terminal | - |
| `dc-motor` | DC Motor. Must not be connected directly to an Arduino pin. | 1 2 | resistance (Ω, default 10); rpm (rpm, default 6000); voltage (V, default 6); package=pin/terminal | - |
| `buzzer` | Buzzer. active: sounds when powered. passive: needs tone(). | + - | type=passive/active; package=module/wired/terminal | - |
| `relay` | Relay Module 5V. COM and NO are joined while IN is active. | VCC GND IN NO COM NC | trigger=HIGH/LOW; package=pin/terminal | - |
| `stepper-motor` | Stepper Motor + ULN2003. Geared motor with 2048 steps/turn and its driver. | IN1 IN2 IN3 IN4 GND VCC | package=pin/terminal | - |
| `l298n` | L298N Motor Driver Module. Drives two motors in both directions (2 A). Always on if ENA/ENB are not connected. | 12V GND 5V ENA IN1 IN2 IN3 IN4 ENB OUT1 OUT2 OUT3 OUT4 | package=module/wired/terminal | - |
| `tb6612` | TB6612FNG Motor Driver. Small, efficient motor driver (1.2 A). | VM VCC GND AO1 AO2 BO2 BO1 PWMA AIN2 AIN1 STBY BIN1 BIN2 PWMB | package=module/wired/terminal; rowspacing (mm, default 17.78) | - |
| `a4988` | A4988 Stepper Driver. Takes one step on every rising edge of STEP. RST and SLP must be joined. | EN MS1 MS2 MS3 RST SLP STEP DIR VMOT GND 2B 2A 1A 1B VDD | package=module/wired/terminal; rowspacing (mm, default 12.7) | - |
| `nema17` | NEMA17 Stepper Motor. 200 steps/turn, two coils. Needs a driver such as the A4988. | 1A 1B 2A 2B | package=pin/terminal | - |
| `pca9685` | PCA9685 16-Channel Servo Driver. 16 servos or LEDs over two wires. VCC is logic power; power the servos separately. | GND OE SCL SDA VCC V+ P0 P1 P2 P3 P4 P5 P6 P7 P8 P9 P10 P11 P12 P13 P14 P15 | address (text, default 0x40); package=module/wired/terminal | - |
| `drv8833` | DRV8833 Motor Driver. Dual motor driver for small robots (1.5 A, 3-10 V). | IN1 IN2 IN3 IN4 GND VM OUT1 OUT2 OUT3 OUT4 | package=module/wired/terminal; rowspacing (mm, default 12.7) | - |
| `l9110s` | L9110S Motor Driver. Low-cost dual motor driver (0.8 A). | A-1A A-1B B-1A B-1B VCC GND OA1 OA2 OB1 OB2 | package=module/wired/terminal | - |
| `valve` | Solenoid Valve. A valve that opens when powered (normally closed). Driven by a transistor or relay; its coil needs a protection diode. | 1 2 | voltage (V, default 24); current (A, default 0.27); package=pin/terminal | - |
| `pump` | Diaphragm Pump. Draws more current as pressure rises. The current value is for the highest pressure. | 1 2 | voltage (V, default 24); current (A, default 1); rpm (rpm, default 3000); package=pin/terminal | pressure (0…100 %) |
| `load` | Generic Load. Any two-terminal load that is not listed: enter its voltage and current. With coil=yes a protection diode is expected. | 1 2 | voltage (V, default 12); current (A, default 0.5); coil (yes/no, default false); package=pin/terminal | - |
| `can-motor` | CAN Robot Motor (RMD-X). A motor with a built-in driver. Takes speed and position through RMD-X messages (0x140 + id). | V+ GND CANH CANL | id (number, default 1); voltage (V, default 24); current (A, default 3); package=pin/terminal | - |

### ICs

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `ne555` | NE555 Timer. Timer / oscillator. | GND TRIG OUT RESET CTRL THR DIS VCC | package=tht/soic | - |
| `lm358` | LM358 Op-Amp (dual). Two operational amplifiers. | 1OUT 1IN- 1IN+ GND 2IN+ 2IN- 2OUT VCC | package=tht/soic | - |
| `74hc595` | 74HC595 Shift Register. 8 outputs from 3 pins. | QB QC QD QE QF QG QH GND QH2 MR SHCP STCP OE DS QA VCC | package=tht/soic | - |
| `74hc08` | 74HC08 AND Gate. Four 2-input AND gates. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | package=tht/soic | - |
| `74hc32` | 74HC32 OR Gate. Four 2-input OR gates. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | package=tht/soic | - |
| `74hc00` | 74HC00 NAND Gate. Four NAND gates. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | package=tht/soic | - |
| `74hc86` | 74HC86 XOR Gate. Four XOR gates. | 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC | package=tht/soic | - |
| `74hc04` | 74HC04 NOT Gate. Six inverters. | 1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC | package=tht/soic | - |
| `l293d` | L293D Motor Driver. Drives two DC motors in both directions. | EN1 IN1 OUT1 GND OUT2 IN2 VS EN2 IN3 OUT3 OUT4 IN4 VCC | - | - |
| `uln2003` | ULN2003 Darlington Array. 7 channels, current driver for relays and steppers. | 1B 2B 3B 4B 5B 6B 7B GND COM 7C 6C 5C 4C 3C 2C 1C | package=tht/soic | - |
| `lm393` | LM393 Comparator (dual). Compares two voltages. Open-collector output: needs a pull-up resistor. | 1OUT 1IN- 1IN+ GND 2IN+ 2IN- 2OUT VCC | package=tht/soic | - |
| `pc817` | PC817 Optocoupler. Isolation by light: separates two circuits electrically. | A K E C | - | - |
| `74hc165` | 74HC165 Parallel-In Shift Register. Reads 8 inputs with 3 pins. | PL CP D4 D5 D6 D7 Q7N GND Q7 DS D0 D1 D2 D3 CE VCC | package=tht/soic | - |
| `74hc138` | 74HC138 3-to-8 Decoder. Makes one of 8 outputs LOW using 3 bits. | A0 A1 A2 E1 E2 E3 Y7 GND Y6 Y5 Y4 Y3 Y2 Y1 Y0 VCC | package=tht/soic | - |
| `cd4017` | CD4017 Decade Counter. The next output goes HIGH on every pulse; ideal for running lights. | Q5 Q1 Q0 Q2 Q6 Q7 Q3 GND Q8 Q4 Q9 CO CE CLK RST VCC | package=tht/soic | - |
| `cd4051` | CD4051 Analog Multiplexer. Selects one of 8 analog inputs with 3 pins. | Y4 Y6 Z Y7 Y5 INH VEE GND S2 S1 S0 Y3 Y0 Y1 Y2 VCC | package=tht/soic | - |

### Power

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `battery-9v` | 9V Battery. 9 V block battery. | + - | voltage (V, default 9); internal (Ω, default 1.7); capacity (mAh, default 500); package=pin/terminal | - |
| `battery-aa4` | 4xAA Battery Holder (6V). Four AA batteries. | + - | voltage (V, default 6); internal (Ω, default 0.6); capacity (mAh, default 2000); package=pin/terminal | - |
| `lipo` | LiPo Battery 3.7V. Single-cell lithium battery. | + - | voltage (V, default 3.7); internal (Ω, default 0.08); capacity (mAh, default 2000); package=pin/terminal | - |
| `power-supply` | Bench Power Supply. Adjustable supply with a current limit. | + - | voltage (V, default 5); current (A, default 1); package=pin/terminal | - |
| `7805` | 7805 5V Regulator. Makes 5 V from a 7-25 V input. | IN GND OUT | - | - |
| `lm317` | LM317 Adjustable Regulator. Output = 1.25 × (1 + R2/R1). R1 between OUT-ADJ, R2 between ADJ-GND. | ADJ OUT IN | - | - |
| `ams1117` | AMS1117 Regulator. Makes 3.3 V from a 5 V line. | GND OUT IN | output=3.3/5/1.8; package=tht/sot223 | - |
| `lm2596` | LM2596 Buck Module. Steps a high voltage down efficiently (3 A). | IN+ IN- OUT+ OUT- | output (V, default 5); package=module/wired/terminal | - |
| `xl4015` | XL4015 Step-Down Module. Steps a higher voltage down (5 A). Above 3 A it needs a heat sink and airflow. | IN+ IN- OUT+ OUT- | output (V, default 5); package=module/wired/terminal | - |
| `mt3608` | MT3608 Boost Module. Steps a battery voltage up (2 A). | IN+ IN- OUT+ OUT- | output (V, default 9); package=module/wired/terminal | - |
| `usb-power` | USB 5V Power. USB adapter or power bank. | + - | voltage (V, default 5); internal (Ω, default 0.15); package=pin/terminal | - |
| `adapter-12v` | 12V Adapter. 12 V 2 A adapter. | + - | voltage (V, default 12); internal (Ω, default 0.2); current (A, default 2); package=pin/terminal | - |
| `battery-18650x2` | 2x18650 Battery (7.4V). Two lithium cells in series. | + - | voltage (V, default 7.4); internal (Ω, default 0.1); capacity (mAh, default 2600); package=pin/terminal | - |
| `battery-cr2032` | CR2032 Coin Cell (3V). Small battery; supplies a few mA. | + - | voltage (V, default 3); internal (Ω, default 15); capacity (mAh, default 220) | - |
| `irf520-module` | IRF520 MOSFET Module. Switches loads such as motors and LED strips with a small signal. V+ and VIN are the same line. | SIG VCC GND V+ V- VIN | package=module/wired/terminal | - |
| `tp4056` | TP4056 Lithium Charger Module. Charges a single lithium cell at 1 A from 5 V USB. | IN+ IN- OUT+ BAT+ BAT- OUT- | package=module/wired/terminal | - |
| `level-shifter` | Level Shifter. Connects 5 V and 3.3 V boards in both directions. Works with I2C too. | LV1 LV2 LV GND LV3 LV4 HV1 HV2 HV HV3 HV4 | package=module/wired/terminal; rowspacing (mm, default 10.16) | - |
| `adapter-24v` | 24V Adapter. 24 V switching adapter. Enter the current limit printed on its label. | + - | voltage (V, default 24); internal (Ω, default 0.15); current (A, default 3); package=pin/terminal | - |

### Measurement

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `voltmeter` | Voltmeter. Voltage between two points. Connected in parallel. | + - | package=module/wired/terminal | - |
| `ammeter` | Ammeter. Connected in series, measures current. | + - | package=module/wired/terminal | - |
| `signal-generator` | Signal Generator. Sine, square, triangle. | OUT GND | wave=sine/square/triangle; frequency (Hz, default 100); amplitude (V, default 2.5); offset (V, default 2.5); package=module/wired/terminal | - |
| `ds3231` | DS3231 Precision Clock (RTC). Battery-backed clock; starts with the computer's time. | 32K SQW SCL SDA VCC GND | package=module/wired/terminal | temperature (-40…85 °C) |
| `ds1307` | DS1307 Clock (RTC). Battery-backed clock, runs on 5 V. | SQ DS SCL SDA VCC GND | package=module/wired/terminal | - |
| `ads1115` | ADS1115 16 Bit ADC. Four-channel, 16-bit voltage meter (Adafruit_ADS1X15). | VCC GND SCL SDA ADDR ALRT A0 A1 A2 A3 | address (text, default 0x48); package=module/wired/terminal | - |
| `ina219` | INA219 Current/Voltage Meter. Connected in series with the load; reports voltage, current and power over I2C. | VCC GND SCL SDA VIN+ VIN- | address (text, default 0x40); package=module/wired/terminal | - |
| `can-transceiver` | CAN Transceiver (SN65HVD230). Connects the ESP32's CAN controller to the two-wire CAN bus. Both ends of the bus need 120 Ω. | VCC GND CTX CRX CANH CANL | package=module/wired/terminal | - |

## Supported Arduino libraries

Language: classes, structs, enums, arrays, pointers, references, String, #define and interrupts (attachInterrupt) are supported. `template`, `std::vector` and FreeRTOS tasks are not.

- **Serial**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
- **SoftwareSerial**: begin, available, read, peek, listen, flush, readString, readStringUntil, parseInt, setTimeout
- **Servo**: attach, write, writeMicroseconds, read, readMicroseconds, detach, attached, setPeriodHertz
- **LiquidCrystal**: begin, clear, home, setCursor, createChar, blink, noBlink, cursor, noCursor, display, noDisplay, scrollDisplayLeft, scrollDisplayRight, autoscroll, noAutoscroll
- **LiquidCrystal_I2C**: init, begin, backlight, noBacklight, setBacklight, clear, home, setCursor, createChar, blink, noBlink, cursor, noCursor, display, noDisplay, scrollDisplayLeft, scrollDisplayRight
- **Adafruit_SSD1306**: begin, display, clearDisplay, setTextSize, setTextColor, setCursor, drawPixel, drawLine, drawRect, fillRect, drawCircle, fillCircle, drawTriangle, fillTriangle, drawRoundRect, fillRoundRect, drawFastHLine, drawFastVLine, drawBitmap, fillScreen, width, height, setRotation, invertDisplay, dim, setTextWrap, getCursorX, getCursorY, cp437
- **Adafruit_NeoPixel**: begin, show, setPixelColor, setBrightness, getBrightness, clear, numPixels, Color, ColorHSV, gamma32, fill, getPixelColor
- **DHT**: begin, readTemperature, readHumidity, computeHeatIndex
- **OneWire**: reset, skip, select, search, reset_search
- **DallasTemperature**: begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution, setWaitForConversion, isConversionComplete, getDS18Count
- **TwoWire**: begin, beginTransmission, endTransmission, requestFrom, available, read, setClock
- **EEPROM**: begin, read, write, update, commit, length, end
- **Stepper**: setSpeed, step
- **Keypad**: getKey, waitForKey, setDebounceTime
- **SPI**: begin, end, transfer, setBitOrder, setDataMode, setClockDivider
- **WiFi**: begin, status, localIP, gatewayIP, mode, disconnect, reconnect, isConnected, RSSI, SSID, macAddress, setHostname, hostname, setAutoReconnect, persistent, setSleep, softAP, softAPIP, softAPgetStationNum, scanNetworks, waitForConnectResult
- **WiFiClient**: available, read, peek, readString, readStringUntil, connected, stop, flush, setTimeout, setInsecure, setCACert
- **WiFiServer**: begin, available, accept, end, setNoDelay
- **HTTPClient**: begin, addHeader, GET, POST, PUT, DELETE, getString, getSize, end, errorToString, setTimeout, setReuse, setFollowRedirects, setUserAgent, setAuthorization
- **WebServer**: begin, on, onNotFound, handleClient, send, send_P, sendHeader, arg, argName, args, hasArg, uri, method, stop, close, setContentLength, sendContent
- **JsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **JsonVariant**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **DeserializationError**: c_str, f_str
- **WiFiClientSecure**: available, read, peek, readString, readStringUntil, connected, stop, flush, setTimeout, setInsecure, setCACert
- **ESP8266WebServer**: begin, on, onNotFound, handleClient, send, send_P, sendHeader, arg, argName, args, hasArg, uri, method, stop, close, setContentLength, sendContent
- **StaticJsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **DynamicJsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **JsonObject**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **JsonArray**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **Adafruit_BMP280 / Adafruit_BME280**: begin(0x76), setSampling, readTemperature, readPressure (Pa), readAltitude, readHumidity (BME280 only)
- **Adafruit_MPU6050** (+ Adafruit_Sensor): begin, setAccelerometerRange, setGyroRange, setFilterBandwidth, getEvent(&a, &g, &t)
- **MPU6050**: initialize, testConnection, getMotion6, getAcceleration, getRotation, getTemperature. Reading registers with Wire works too
- **RTClib** (RTC_DS3231, RTC_DS1307, DateTime): begin, adjust, now, lostPower, isrunning, getTemperature; year, month, day, hour, minute, second, dayOfTheWeek, unixtime
- **BH1750**: begin, readLightLevel
- **HX711**: begin(DT, SCK), set_scale, tare, get_units, read, read_average, is_ready
- **TM1637Display**: setBrightness, showNumberDec, showNumberDecEx, setSegments, encodeDigit, clear
- **LedControl** (MAX7219): shutdown, setIntensity, clearDisplay, setLed, setRow, setColumn, setDigit
- **AccelStepper**: setMaxSpeed, setAcceleration, setSpeed, moveTo, move, run, runSpeed, runToPosition, distanceToGo, currentPosition, stop
- **IRremote** (ir-receiver): IrReceiver.begin(pin), decode(), decodedIRData.command, resume(); the old IRrecv + decode_results works too
- **Adafruit_PWMServoDriver** (pca9685): begin, setPWMFreq(50), setPWM(channel, 0, 0-4095), writeMicroseconds, setPin
- **Adafruit_INA219**: begin, getBusVoltage_V, getCurrent_mA, getPower_mW, getShuntVoltage_mV. **Adafruit_ADS1115** (Adafruit_ADS1X15.h): begin, setGain, readADC_SingleEnded, computeVolts
- **VL53L0X**: init, setTimeout, startContinuous, readRangeContinuousMillimeters, readRangeSingleMillimeters. **Adafruit_VL53L0X**: begin, rangingTest(&m, false), readRange
- **Adafruit_AHTX0** (aht20): begin, getEvent(&humidity, &temperature). **Adafruit_SHT31**: begin(0x44), readTemperature, readHumidity. **max6675.h**: MAX6675(SCK, CS, SO), readCelsius
- **AS5600** (as5600, + Wire.h): begin, isConnected, detectMagnet, rawAngle, readAngle (0-4095), getCumulativePosition; derece = readAngle() * AS5600_RAW_TO_DEGREES
- **CAN** (CAN.h, ESP32 + can-alici): CAN.setPins(rx, tx), begin(500E3), beginPacket(kimlik), write, endPacket, parsePacket, packetId, available, read
- **NewPing** (hc-sr04): ping_cm, ping_median, convert_cm. **Bounce2**: Bounce, attach, interval, update, fell, rose. **PID_v1**: PID(&input, &output, &setpoint, Kp, Ki, Kd, DIRECT), SetMode, Compute, SetOutputLimits
- **OneWire + DallasTemperature** (DS18B20): begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution
- **Core**: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, millis, micros, delay, delayMicroseconds, tone, noTone, pulseIn, shiftOut, map, constrain, random, attachInterrupt, ledcSetup, ledcAttachPin, ledcAttach, ledcWrite

## Wi-Fi and internet

- Boards with Wi-Fi: `arduino-uno-r4`, `deneyap-kart`, `deneyap-kart-1a`, `deneyap-kart-1a-v2`, `deneyap-kart-g`, `deneyap-mini`, `deneyap-mini-v2`, `esp32-devkit`, `esp8266-nodemcu`, `esp32-s3-devkit`, `esp32-c3-supermini`, `raspberry-pico-w`, `raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`
- Connecting, requests with HTTPClient, parsing with ArduinoJson and serving pages with WebServer/WiFiServer work. MQTT, WebSocket, UDP and Bluetooth do not.
- The board reaches the internet only if the user allows it in the Network tab. In a test, provide the response yourself: `internet "part of the address" "response"`. Choose addresses that need no API key (such as api.open-meteo.com).

## Python

- **Raspberry Pi** (`raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`): gpiozero, RPi.GPIO, requests, smbus2, RPLCD.i2c. Write pins as `pi.GPIO17` in the circuit and use BCM numbers in the code. There are no analog inputs. Do not write `void setup`.
- **ESP32, Pico** (MicroPython): machine (Pin, PWM, ADC, I2C, Timer), neopixel, dht, ssd1306, network, urequests.
- Common: time, math, random, json, datetime, sys. numpy, asyncio, threading, socket, flask and file access are not supported.

```python
from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(2)
button.when_pressed = led.on
button.when_released = led.off
pause()
```

## Test language

| Line | Meaning |
|---|---|
| `wait 500ms` | Let time pass (us, ms, s) |
| `press btn1` / `release btn1` | Press / release a button |
| `set pot1.position 75` | Change a simulation input |
| `send "command\n"` | Send data to the board over serial |
| `check led1 on` | on, off, beeping, silent, spinning, stopped, engaged, released |
| `check led1 current < 20mA` | current, voltage, angle, speed with <, >, <=, >=, ~ |
| `check uno.9 > 4V` | Pin voltage |
| `check lcd "Hello"` | Text on a display |
| `check serial "Ready"` | Text in the serial output |
| `internet "open-meteo" "{\"t\":21}"` | Response to a request for this address |
| `request "/on"` / `request POST "/set" "v=5"` | Send a request to the board's web server |
| `check web "Open"` / `check web 200` | Text / status code of the last web response |
| `check no errors` | No error happened in the simulation |

## PCB (optional)

The board places and routes itself; write a `pcb` block only for special wishes. Its keywords are fixed:

```pcb
kart 60x40 yaricap=2
kural iz=0.4 guc=0.8 aralik=0.25
led1 12,8 90 kilit
delik 3.2 3,3
yazi ust 1.5 20,37 "My project v1"
```

Units are mm. `kart` is the board size and corner radius; `kural` sets signal trace, power trace and clearance; `delik` is a mounting hole (diameter, position); `yazi ust` / `yazi alt` is text on the top / bottom side (height, position). `<name> x,y [angle] [alt] [kilit]` fixes a part (`alt`: bottom side, `kilit`: locked). For SMD, write the package on the part: `r1 = resistor 10k package=0805`. Use parts such as `connector-2` for wires.

For mounting holes in the corners write `delik kose 3.2`; for boards above 5 A, `kural bakir=2` selects 2 oz copper.

Power traces get wider by themselves according to the current, and nets above 0.8 A spread into the free copper around them (`kural alan=yok` turns this off). Add 100 nF at the supply of bare chips: `c1 = capacitor 100nF`. Write `terminal` on parts that draw more than 2.5 A or are screwed on, and `wired` on modules that sit away from the board: `v1 = valve 24V terminal`, `angle = as5600 wired`.

## 3D placement (optional)

If the board and parts go inside a 3D body, write a `system` block; the body file (STEP, STL, GLB) sits next to the project.

```system
body arm file=forearm.stl unit=mm opacity=0.4
body upper file=upperarm.stl unit=mm
joint elbow body=arm child=upper axis=0,1,0 center=150,0,35 angle=0..120
pcb @ arm 12,40,8 rot=0,0,90
srv @ upper 60,0,15
cable srv path=arm:110,20,60
setting clearance=0 heat=3 slack=10
```

Units are mm and degrees, z is up. A position is the centre of the part's base, relative to its body; `rot` turns about x, then y, then z. `pcb` is the board itself. A joint's `child` body must be drawn where it sits at angle 0. Write `lid=yes` on a cover that comes off.

A STEP file carries its own unit, do not write `unit=`; to take a single part of an assembly: `body arm file=robot.step part="Forearm"`. Every file comes with its own origin. Put a body in place with `position=x,y,z` and `rot=x,y,z`: `body upper file=upperarm.stl position=150,0,35 rot=0,90,0`. That is its place in the scene with all joints at 0; `center` and `axis` are in the own axes of the body named by `body=`. A shaft and its bearing overlap by nature; give the radius around the axis that is not checked with `exempt=6`. A cable path is made of straight pieces: if it passes through a wall, add a waypoint with `path=`.

 Place only wired parts; the others sit on the board.

## Drawing a body (optional)

Without an STL file, build the body yourself: write one `shape <name>` block per body. Lines are applied in order; a line starting with `-` cuts, `&` keeps only the common part.

```shape case
w = 80
d = 60
wall = 2
box w,d,30 round=4 wall=wall open=top
post M3 height=5 @ 0,0,wall repeat=2x2 spacing=w-16,d-16
window usb-c face=left @ 0,-4
hole 8 face=front @ 20,0
vent 30,10 face=back type=slots
- text "Project" size=7 height=0.6 face=front @ -10,0
```

- Shapes: `box w,d,h` `cylinder dia,h` `cone bottom,top,h` `sphere dia` `tube outer,inner,h` `ring dia,thickness` `hexagon size,h` `wedge w,d,h` `polygon x,y;x,y;… height=5` `revolve x,z;x,z;…` `text "words" size=8 height=1` `gear teeth,module,h bore=5` `loft w1,d1,w2,d2,h round=2,10` (changes form from bottom to top) `path x,y,z;x,y,z;… diameter=6 inner=4 round=8` (pipe, wire, handle; `section=8,4` for a square one) `thread M8,20` (outer thread; `- thread M8,15 face=top` cuts a threaded hole) `clip width,length` (snap-fit clip for a lid) `post M3 height=6` `shape name` `file x.stl`.
- These cut by themselves: `hole dia` or `hole M3 head=countersink` (cylinder, countersink, nut), `slot length,width`, `window w,h` or a socket name (usb-c, usb-b, micro-usb, hdmi, rj45, dc-jak), `vent w,h`. Without `depth=` only the first wall is cut; `depth=all` goes right through.
- Position: `@ x,y,z` is the middle of the shape's base; the first box is centered on 0,0 with its base at z=0. With `face=top|bottom|front|back|right|left` the position is measured from the middle of that face, to the right and up as seen from outside.
- Settings: `round=` upright corners, `edge=` top and bottom edges, `chamfer=`, `wall=` hollow, `open=top|bottom|both`, `rot=x,y,z`, `repeat=3x2 spacing=20,15`, `circle=6,40`, `mirror=x|y|xy`.
- `fillet=3` rounds the edge where an added shape joins the body, at any angle, and makes it stronger; on a cutting line it rounds the mouth of the hole. To round a single corner of a drawing, write a third number: `polygon 0,0;40,0,8;40,30;0,30 height=5`.
- A printed screw thread comes out clean at M5 and above; for smaller screws use `post` or `hole M3 head=nut`.
- A lid that is printed separately is a separate block; with `use case` as its first line it uses the variables of the case. In the `system` block put it in place without a file: `body lid position=0,0,30`.
- No spaces inside numbers: `w/2-3`. Keep walls at least 1.2 mm and leave 0.15–0.3 mm of play on every side of press-fit parts.

## Choosing materials (optional)

```materials
v1 = "1/4 solenoid valve 24V" 265.47 TL shop=example.com date=2026-12-24
esp = owned
extra "PE tubing 1/4, 5 m" 100 TL qty=2 estimate
```

Give a price and shop only if you really looked them up; otherwise leave them out or add `estimate`. Never invent links.

## Command line

If you can run commands on the computer, test the result yourself:

```sh
devrelab check project.md --json --en
devrelab run project.md --json --en
devrelab power project.md --en
devrelab pcb project.md --out board --search 40
devrelab system project.md --json --en
devrelab system project.md --out arm --en
devrelab shape project.md --out print --en
devrelab image project.md --view system --angle 35,25 --size 1920x1080 --out arm.png
devrelab parts --search valve --json --en
```

Exit code 0 means fine, 1 means an error, a failed test or a body file that was not found (see the `denetlenemedi` field). Misspelled settings give a warning such as `There is no "colr" setting`; fix those too. Keep fixing until `check` and `run` are clean.

## A board that is not in the list

```board
id: my-board
name: My Board
mcu: esp32
color: #1d4ed8
left: 3V3 GND D0=23 D1=22 A0=36
right: 5V GND SDA=21 SCL=22 LED=2
led: 2
```

`mcu`: avr, esp32, esp32s2, esp32s3, esp32c3, esp8266, rp2040, stm32, ra4m1. If it has Wi-Fi: `wireless: yes`. Pins are written as `LABEL=GPIO/alias`; `_` leaves a gap. Sides: left, right, top, bottom.

## A part that is not in the list

```part
id: my-rain-sensor
name: Rain Sensor
top: VCC GND AO
slider: wetness 0..100 = 20 %
output: AO = VCC * (1 - wetness/100)
load: VCC 5mA
```

`slider` gives the user an adjustment, `output` calculates a pin voltage (available: VCC, other pin names, slider names, t, + - * / < > ==, min, max, abs, sin, exp, if(condition,a,b)), `load` is the current it draws.

## Check before you answer

- Is every part defined and every pin name in the list?
- Does every LED have a resistor and every module its VCC and GND?
- Do the pins in the code match the circuit?
- Does your answer start with `# Project name` and end with the closing fence of the last block?
