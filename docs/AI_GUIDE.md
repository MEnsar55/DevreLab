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
| `arduino-pro-micro` | Arduino Pro Micro | 5 V | 17 | 2 / 3 | TX RX GND D2 D3 D4 D5 D6 D7 D8 D9 RAW RST VCC A3 A2 A1 A0 D15 D14 D16 D10 |
| `arduino-nano-every` | Arduino Nano Every | 5 V | 13 | 18 / 19 | D13 3V3 AREF A0 A1 A2 A3 A4 A5 A6 A7 5V RST GND VIN D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 RST.2 RX TX |
| `arduino-nano-esp32` | Arduino Nano ESP32 | 3.3 V | 48 | 11 / 12 | D13 3V3 B0 A0 A1 A2 A3 A4 A5 A6 A7 VBUS B1 GND VIN D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2 RST RX TX |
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
| `wemos-d1-mini` | Wemos D1 mini | 3.3 V | 2 | 4 / 5 | RST A0 D0 D5 D6 D7 D8 3V3 TX RX D1 D2 D3 D4 GND 5V |
| `esp32-devkitc-38` | ESP32 DevKitC V4 (38 pin) | 3.3 V | none | 21 / 22 | 3V3 EN VP VN D34 D35 D32 D33 D25 D26 D27 D14 D12 GND D13 SD2 SD3 CMD 5V D23 D22 TX0 RX0 D21 D19 D18 D5 D17 D16 D4 D0 D2 D15 SD1 SD0 CLK |
| `esp32-cam` | ESP32-CAM | 3.3 V | 33 | - / - | 5V GND D12 D13 D15 D14 D2 D4 3V3 D16 D0 3V3.2 U0R U0T |
| `esp32-s2-devkitm` | ESP32-S2 DevKitM-1 | 3.3 V | none | 8 / 9 | 3V3 GPIO0 GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 GPIO11 GPIO12 GPIO13 GPIO14 GPIO15 GPIO16 GPIO17 5V GND RST GPIO46 GPIO45 RX TX GPIO42 GPIO41 GPIO40 GPIO39 GPIO38 GPIO37 GPIO36 GPIO35 GPIO34 GPIO33 GPIO26 GPIO21 GPIO20 GPIO19 GPIO18 |
| `esp32-c3-devkitm` | ESP32-C3 DevKitM-1 | 3.3 V | none | 8 / 9 | GND 3V3 3V3.2 GPIO2 GPIO3 RST GPIO0 GPIO1 GPIO10 5V 5V.2 TX RX GPIO9 GPIO8 GPIO7 GPIO6 GPIO5 GPIO4 GPIO18 GPIO19 |
| `esp32-c6-devkit` | ESP32-C6 DevKitC-1 | 3.3 V | none | 23 / 22 | 3V3 RST GPIO4 GPIO5 GPIO6 GPIO7 GPIO0 GPIO1 GPIO8 GPIO10 GPIO11 GPIO2 GPIO3 5V GND NC TX RX GPIO15 GPIO23 GPIO22 GPIO21 GPIO20 GPIO19 GPIO18 GPIO9 GPIO13 GPIO12 NC.2 |
| `xiao-esp32c3` | XIAO ESP32C3 | 3.3 V | none | 6 / 7 | D0 D1 D2 D3 D4 D5 D6 5V GND 3V3 D10 D9 D8 D7 |
| `xiao-esp32s3` | XIAO ESP32S3 | 3.3 V | 21 | 5 / 6 | D0 D1 D2 D3 D4 D5 D6 5V GND 3V3 D10 D9 D8 D7 |
| `xiao-esp32c6` | XIAO ESP32C6 | 3.3 V | 15 | 22 / 23 | D0 D1 D2 D3 D4 D5 D6 5V GND 3V3 D10 D9 D8 D7 |
| `raspberry-pico` | Raspberry Pi Pico | 3.3 V | 25 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pico-w` | Raspberry Pi Pico W | 3.3 V | 64 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pico2` | Raspberry Pi Pico 2 | 3.3 V | 25 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `raspberry-pico2-w` | Raspberry Pi Pico 2 W | 3.3 V | 64 | 4 / 5 | GP0 GP1 GND GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 VBUS VSYS 3V3EN 3V3 VREF GP28 GP27 GP26 RUN GP22 GP21 GP20 GP19 GP18 GP17 GP16 |
| `xiao-rp2040` | XIAO RP2040 | 3.3 V | 17 | 6 / 7 | D0 D1 D2 D3 D4 D5 D6 5V GND 3V3 D10 D9 D8 D7 |
| `rp2040-zero` | RP2040-Zero | 3.3 V | none | 4 / 5 | 5V GND 3V3 GP29 GP28 GP27 GP26 GP15 GP14 GP0 GP1 GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP13 GP12 GP11 GP10 GP9 |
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
| `tft-st7735` | Colour TFT 1.8" (ST7735, 128x160). 128x160 colour display over SPI. Pin order varies by maker, go by the labels. | GND VCC SCK MOSI RST DC CS BL | package=module/wired/terminal | - |
| `tft-st7789` | Colour TFT 1.3" (ST7789, 240x240). Sharp 240x240 colour display over SPI. It has no CS pin: write -1 for CS in the code. Runs on 3.3 V. | GND VCC SCK MOSI RST DC BL | package=module/wired/terminal | - |
| `tft-ili9341` | Colour TFT 2.4" (ILI9341, 240x320). Large 240x320 colour display over SPI. Use a 3.3 V board or a level shifter. Touch works: press the screen while the simulation runs. | VCC GND CS RST DC MOSI SCK BL MISO T_CLK T_CS T_DIN T_DO T_IRQ | package=module/wired/terminal | touchX (0…239), touchY (0…319), touching |
| `lcd2004-i2c` | LCD 20x4 (I2C). Four rows of 20 characters. Used with LiquidCrystal_I2C, just like the 16x2 display. | GND VCC SDA SCL | package=pin/terminal; address (x27, default 0) | - |
| `neopixel-ring` | NeoPixel Ring (16 LEDs). Ring of individually controlled colour LEDs. Used with Adafruit_NeoPixel. | VCC GND DIN DOUT | count (number, default 16); package=pin/terminal | - |
| `neopixel-matrix` | NeoPixel Matrix (8x8). 64 individually controlled colour LEDs. At full white it draws close to 4 A. | VCC GND DIN DOUT | count (number, default 64); package=pin/terminal | - |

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
| `tcs34725` | Colour Sensor (TCS34725). Measures the red, green and blue share of the light in front of it. | VCC GND SDA SCL INT LED | address (text, default 0x29); package=module/wired/terminal | red (0…255), green (0…255), blue (0…255) |
| `tcs3200` | Colour Sensor (TCS3200). S2 and S3 choose the colour, OUT gives a frequency that rises with it. Read it with pulseIn. | VCC GND S0 S1 S2 S3 OUT OE | package=module/wired/terminal | red (0…255), green (0…255), blue (0…255) |
| `mlx90614` | Contactless Temperature (MLX90614). Measures the surface temperature of an object from a distance with infrared light. | VCC GND SCL SDA | address (text, default 0x5A); package=module/wired/terminal | object (-40…380 °C), ambient (-40…125 °C) |
| `veml7700` | Light Level (VEML7700). Measures light from darkness to sunlight in lux. | VCC 3Vo GND SCL SDA | address (text, default 0x10); package=module/wired/terminal | light (0…120000 lux) |
| `adxl345` | Accelerometer (ADXL345). Three-axis acceleration and tilt. | GND VCC CS INT1 INT2 SDO SDA SCL | address (text, default 0x53); package=module/wired/terminal | roll (-90…90 °), pitch (-90…90 °) |
| `adxl335` | Analog Accelerometer (ADXL335). Three-axis tilt as three analog voltages. Runs on 3.3 V. | VCC XOUT YOUT ZOUT GND | package=module/wired/terminal | roll (-90…90 °), pitch (-90…90 °) |
| `qmc5883l` | Compass (QMC5883L). Finds direction from the earth's magnetic field. | VCC GND SCL SDA DRDY | address (text, default 0xD); package=module/wired/terminal | heading (0…359 °) |
| `sht40` | Precise Temperature and Humidity (SHT40). Accurate to 0.2 °C and 2 % humidity. | VCC 3Vo GND SCL SDA | address (text, default 0x44); package=module/wired/terminal | temperature (-40…125 °C), humidity (0…100 %) |
| `htu21d` | Temperature and Humidity (HTU21D). Small I2C temperature and humidity sensor. The SI7021 works the same way. | VCC GND SCL SDA | address (text, default 0x40); package=module/wired/terminal | temperature (-40…125 °C), humidity (0…100 %) |
| `scd41` | Carbon Dioxide Sensor (SCD41). Measures real CO2, temperature and humidity. A new reading comes every 5 seconds. | VCC 3Vo GND SCL SDA | address (text, default 0x62); package=module/wired/terminal | co2 (400…5000 ppm), temperature (-10…60 °C), humidity (0…95 %) |
| `sgp30` | Air Quality (SGP30). Measures volatile organic gases (TVOC) and estimates CO2 from them. | VCC GND SCL SDA | address (text, default 0x58); package=module/wired/terminal | co2 (400…5000 ppm), tvoc (0…3000 ppb) |
| `mhz19` | CO2 Sensor (MH-Z19). Infrared carbon dioxide sensor. Talks over serial at 9600 baud. Needs 5 V. | GND VCC RX TX PWM | package=pin/terminal | co2 (400…5000 ppm), temperature (0…50 °C) |
| `pms5003` | Dust Sensor (PMS5003). Counts PM1.0, PM2.5 and PM10 dust with a laser. Sends a packet every second at 9600 baud. Needs 5 V. | VCC GND SET RX TX RESET | package=pin/terminal | pm1 (0…500 µg/m³), pm25 (0…500 µg/m³), pm10 (0…500 µg/m³) |
| `tfmini` | Lidar Distance (TFmini Plus). Measures 10 cm to 12 m with light. Sends 100 readings a second at 115200 baud. Needs 5 V. | VCC GND RX TX | package=pin/terminal | distance (10…1200 cm) |
| `a02yyuw` | Waterproof Ultrasonic (A02YYUW). Measures 3 cm to 4.5 m, works outdoors and over tanks. Sends 4 bytes at 9600 baud: FF, high, low, sum. | VCC GND RX TX | package=pin/terminal | distance (3…450 cm) |
| `max31855` | Thermocouple Reader (MAX31855). Reads a K-type thermocouple from -200 to 1350 °C over SPI. | VCC 3Vo GND DO CS CLK | package=module/wired/terminal | temperature (-200…1350 °C), ambient (-20…100 °C) |
| `max31865` | PT100 Reader (MAX31865). Reads a PT100 platinum probe with high accuracy over SPI. | VCC GND 3Vo CLK SDO SDI CS RDY | package=module/wired/terminal | temperature (-200…850 °C) |
| `water-flow` | Water Flow Sensor (YF-S201). Gives 7.5 pulses a second for every litre per minute. Count them with an interrupt. | VCC OUT GND | package=pin/terminal | flow (0…30 L/dk) |
| `speed-sensor` | Speed Sensor (LM393 infrared). Gives a pulse for every slot of the disc passing through it. Works with a 20-slot disc. | VCC GND DO AO | package=module/wired/terminal | revs (0…6000 rpm) |
| `anemometer` | Wind Speed Sensor (anemometer). 0.4 V to 2 V output for 0 to 32.4 m/s. Needs 7 to 24 V supply. | VCC GND OUT | package=pin/terminal | wind (0…32.4 m/s) |
| `ad8232` | Heart Rhythm (AD8232 ECG). Gives the heart's electrical wave as an analog signal. For learning only, not for medical use. | GND VCC OUT LOM LOP SDN | noise (number, default 1); package=module/wired/terminal | pulse (40…200 bpm), attached |
| `human-presence` | Human Presence Radar (LD2410). Senses a person even when they sit still. OUT goes HIGH when someone is there. Over serial at 256000 baud it also tells the distance and whether they move. | TX RX OUT GND VCC | package=pin/terminal | distance (20…600 cm), person, motion |
| `am312` | Mini Motion Sensor (AM312). Tiny PIR sensor that also runs on 3.3 V. OUT gives 3 V on motion. | VCC OUT GND | package=module/wired/terminal | motion |
| `ttp224` | 4-Key Touch Pad (TTP224). Four touch keys, each with its own output. The output goes HIGH while touched. | VCC GND OUT1 OUT2 OUT3 OUT4 | package=module/wired/terminal | key1, key2, key3, key4 |
| `mq5` | MQ-5 LPG and Natural Gas. AO rises with LPG and natural gas. The real one needs 24 hours of preheating. | VCC GND DO AO | package=module/wired/terminal | gas (0…100 %) |
| `mq8` | MQ-8 Hydrogen. AO rises with hydrogen gas. The real one needs 24 hours of preheating. | VCC GND DO AO | package=module/wired/terminal | gas (0…100 %) |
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
| `fan` | Cooling Fan. Brushless PC-style fan. Runs with two wires. The PWM pin sets the speed (25 kHz); left open it runs at full speed. TACH gives two pulses per turn and needs a pull-up. | - + TACH PWM | voltage (V, default 12); current (A, default 0.15); rpm (rpm, default 2500); package=pin/terminal | - |
| `load` | Generic Load. Any two-terminal load that is not listed: enter its voltage and current. With coil=yes a protection diode is expected. | 1 2 | voltage (V, default 12); current (A, default 0.5); coil (yes/no, default false); package=pin/terminal | - |
| `can-motor` | CAN Robot Motor (RMD-X). A motor with a built-in driver. Takes speed and position through RMD-X messages (0x140 + id). | V+ GND CANH CANL | id (number, default 1); voltage (V, default 24); current (A, default 3); package=pin/terminal | - |
| `relay-board-2` | 2-Channel Relay Board. Each IN pin turns its relay on when LOW. COM joins NO when on and NC when off. | NO1 COM1 NC1 NO2 COM2 NC2 GND IN1 IN2 VCC | package=pin/terminal | - |
| `relay-board-4` | 4-Channel Relay Board. Each IN pin turns its relay on when LOW. All four on draw about 290 mA: use a separate 5 V supply. | NO1 COM1 NC1 NO2 COM2 NC2 NO3 COM3 NC3 NO4 COM4 NC4 GND IN1 IN2 IN3 IN4 VCC | package=pin/terminal | - |
| `ssr-module` | Solid State Relay (G3MB-202P). Silent relay for mains (AC) loads up to 2 A. CH1 LOW turns it on. It does not switch DC loads off. | L1 L2 VCC GND CH1 | package=pin/terminal | - |
| `mosfet-d4184` | MOSFET Switch (D4184). Switches DC loads up to 36 V and 15 A with PWM. A 3.3 V board can drive it. | OUTP OUTN VP VN PWM GND | package=pin/terminal | - |
| `bts7960` | High-Power Motor Driver (BTS7960, 43 A). Drives one large DC motor both ways. Connect R_EN and L_EN to 5 V, give PWM to RPWM or LPWM. | B+ B- M+ M- RPWM LPWM R_EN L_EN R_IS L_IS VCC GND | package=pin/terminal | - |
| `drv8825` | Stepper Driver (DRV8825). Up to 1/32 microsteps and 2.5 A. Set the current with the trimmer before connecting the motor. | EN MS1 MS2 MS3 RST SLP STEP DIR VMOT GND 2B 2A 1A 1B VDD | package=module/wired/terminal | - |
| `tmc2209` | Silent Stepper Driver (TMC2209). Almost silent. MS1 and MS2 LOW: 1/8, both HIGH: 1/16 step. Current and step size can also be set in code over UART. RX and TX are one line on most modules: put 1k between the board's TX and RX. | EN MS1 MS2 RX TX CLK STEP DIR VMOT GND 2B 2A 1A 1B VDD | package=module/wired/terminal | - |
| `esc-bldc` | Brushless Motor and ESC. Drone motor with its driver. Give 1000 µs for 2 seconds first, then 1000-2000 µs throttle with Servo. | SIG GND 5V V+ V- | package=pin/terminal; kv (rpm/V, default 1000); current (A, default 10); cells (number, default 3) | - |
| `dfplayer` | MP3 Player (DFPlayer Mini). Plays songs from a memory card. Set how many songs are on the card in the part's settings. Put 1k in series with RX on a 5 V board. | VCC RX TX DAC_R DAC_I SPK1 GND SPK2 BUSY USB- USB+ ADKEY2 ADKEY1 IO2 IO1 | files (number, default 10); package=module/wired/terminal | - |
| `door-lock` | Electric Door Lock (12 V). Solenoid lock. Drive it through a relay or MOSFET and add a diode across it. | 1 2 | voltage (V, default 12); current (A, default 0.6); coil (yes/no, default false); package=pin/terminal | - |
| `peltier` | Peltier Cooler (TEC1-12706). One side cools, the other heats. Draws up to 6 A at 12 V and must have a heatsink. | 1 2 | voltage (V, default 12); current (A, default 6); coil (yes/no, default false); package=pin/terminal | - |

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
| `74hc02` | Quad NOR Gate (74HC02). Output is HIGH only when both inputs are LOW. | Y1 A1 B1 Y2 A2 B2 GND A3 B3 Y3 A4 B4 Y4 VCC | package=tht/soic | - |
| `cd4011` | Quad NAND Gate (CD4011). NAND gates that run on 3-15 V. | A1 B1 Y1 Y2 A2 B2 GND A3 B3 Y3 Y4 A4 B4 VCC | package=tht/soic | - |
| `cd4001` | Quad NOR Gate (CD4001). NOR gates that run on 3-15 V. | A1 B1 Y1 Y2 A2 B2 GND A3 B3 Y3 Y4 A4 B4 VCC | package=tht/soic | - |
| `74hc14` | Hex Schmitt Inverter (74HC14). Inverts its input and ignores noise: useful for button bounce and slow signals. | A1 Y1 A2 Y2 A3 Y3 GND Y4 A4 Y5 A5 Y6 A6 VCC | package=tht/soic | - |
| `cd4066` | Quad Analog Switch (CD4066). Joins A and B while E is HIGH. Passes signals both ways, about 100 ohms when on. | A1 B1 B2 A2 E2 E3 GND A3 B3 B4 A4 E4 E1 VCC | package=tht/soic | - |
| `74hc157` | Quad Data Selector (74HC157). SEL LOW passes the A inputs, SEL HIGH passes the B inputs. | SEL A1 B1 Y1 A2 B2 Y2 GND Y3 B3 A3 Y4 B4 A4 G VCC | package=tht/soic | - |
| `uln2803` | 8-Channel Transistor Array (ULN2803). When an input is HIGH its output pulls to GND: drives relays, motors and lamps up to 500 mA. Diodes are built in. | IN1 IN2 IN3 IN4 IN5 IN6 IN7 IN8 GND COM OUT8 OUT7 OUT6 OUT5 OUT4 OUT3 OUT2 OUT1 | package=tht/soic | - |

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
| `breadboard-power` | Breadboard Power Board (MB102). Makes 5 V and 3.3 V from a 7-12 V adapter. Up to 700 mA in total. | VIN GND 5V 3V3 | package=pin/terminal | - |
| `mini560` | 5 V Step-Down (Mini560, 5 A). Makes a steady 5 V from 7-20 V and wastes little heat. Good for servos and Raspberry Pi. | VIN GND OUT | package=module/wired/terminal | - |
| `xl6009` | Step-Up (XL6009, adjustable). Raises 3.5-30 V to the voltage you set, up to 35 V. The output must be higher than the input. | VIN GND OUT | package=pin/terminal; voltage (V, default 12) | - |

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
| `ina226` | Current and Power Meter (INA226). Measures the real current through VINP to VINN and the voltage on VBUS. Up to 36 V. | VCC GND SCL SDA ALE VBUS VINN VINP | address (text, default 0x40); package=module/wired/terminal | - |

### Communication

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
| `hc-05` | Bluetooth Module (HC-05 / HC-06). Talks to a phone over the serial port. Connect from the Phone tab. RXD wants 3.3 V: add a voltage divider on 5 V boards. | EN VCC GND TXD RXD STATE | model=HC-05/HC-06; name (text, default HC-05); passcode (text, default 1234); baud (number, default 9600); package=module/wired/terminal | - |
| `sim800l` | SIM Module (SIM800L). SMS, calls and GPRS. Needs 3.4-4.4 V and draws 2 A in bursts: not for the 5V or 3V3 pin, use a lithium battery or a 4 V LM2596. | NET VCC RST RXD TXD GND RING DTR MICP MICN SPKP SPKN | number (text, default +905550000001); package=module/wired/terminal; rowspacing (mm, default 20.32) | signal (0…31) |
| `hm-10` | BLE Module (HM-10). Bluetooth 4.0 that also connects to iPhones. Connect from the Phone tab. RXD needs 3.3 V: use a voltage divider on a 5 V board. | STATE VCC GND TXD RXD EN | name (text, default HM-10); baud (number, default 9600); package=module/wired/terminal | - |
| `rc522` | RFID Card Reader (RC522). 13.56 MHz card and tag reader. Runs on 3.3 V only. Turn on the "present" switch to hold a card near it. | SDA SCK MOSI MISO IRQ GND RST VCC | package=module/wired/terminal | card (1…5), present |
| `nrf24l01` | 2.4 GHz Radio (nRF24L01+). Low-cost radio between two boards. Put two in the same circuit and they hear each other. Set how far apart they are, the walls and the interference with the sliders. Runs on 3.3 V only. | GND VCC CE CSN SCK MOSI MISO IRQ | package=pin/terminal | position (0…500 m), walls (0…5), interference (0…90 %) |
| `lora-sx1278` | LoRa Radio (SX1278, 433 MHz). Long-range radio, several kilometres in open air. Put two in the same circuit and they hear each other. Set how far apart they are and the walls with the sliders. Runs on 3.3 V only. | VCC GND NSS SCK MOSI MISO RST DIO0 | package=pin/terminal | position (0…20000 m), walls (0…10) |
| `gps-neo6m` | GPS Module (NEO-6M). Sends its position once a second over serial at 9600 baud. Set the position and the number of satellites with the sliders. | VCC RX TX GND | package=pin/terminal | latitude (-90…90 °), longitude (-180…180 °), altitude (0…4000 m), speed (0…200 km/h), satellites (0…12) |
| `rs485-max485` | RS485 Converter (MAX485). Carries serial data hundreds of metres over two wires. DE and RE HIGH: transmit, LOW: receive. | VCC B A GND RO RE DE DI | package=module/wired/terminal | - |
| `pcf8574` | 8-Pin Expander (PCF8574). Adds 8 pins over I2C. Its outputs only pull LOW strongly: connect LEDs from VCC to the pin. | VCC GND SDA SCL P0 P1 P2 P3 P4 P5 P6 P7 INT | address (x20, default 0); package=module/wired/terminal | - |
| `mcp23017` | 16-Pin Expander (MCP23017). Adds 16 real input/output pins over I2C. Up to 25 mA per pin. | VCC GND SCL SDA RST PA0 PA1 PA2 PA3 PA4 PA5 PA6 PA7 PB0 PB1 PB2 PB3 PB4 PB5 PB6 PB7 | address (x20, default 0); package=module/wired/terminal | - |
| `tca9548a` | I2C Multiplexer (TCA9548A). Lets you use up to eight sensors with the same address. Write 1 << channel to address 0x70 to choose one. | VCC GND SDA SCL RST SD0 SC0 SD1 SC1 SD2 SC2 SD3 SC3 SD4 SC4 SD5 SC5 SD6 SC6 SD7 SC7 | address (x70, default 0); package=module/wired/terminal | - |
| `at24c32` | EEPROM Memory (AT24C32). 4 KB of memory that keeps its data without power. Wait 5 ms after each write. | VCC GND SCL SDA | address (x50, default 0); capacity (Kbit, default 32); package=module/wired/terminal | - |

## Supported Arduino libraries

Language: classes, structs, enums, arrays, pointers, references, String, #define and interrupts (attachInterrupt) are supported. `template`, `std::vector` and FreeRTOS tasks are not.

- **Serial**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
- **SoftwareSerial**: begin, available, read, peek, listen, flush, readString, readStringUntil, parseInt, setTimeout
- **BluetoothSerial**: begin, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, readBytes, hasClient, connected, disconnect, end, setPin, enableSSP, register_callback, isReady
- **RF24**: begin, isChipConnected, setPALevel, setDataRate, setChannel, setRetries, setAutoAck, setPayloadSize, getPayloadSize, getDynamicPayloadSize, enableDynamicPayloads, enableAckPayload, setAddressWidth, openWritingPipe, openReadingPipe, startListening, stopListening, write, available, read, powerUp, powerDown, flush_rx, flush_tx, printDetails
- **LoRaClass**: begin, end, setPins, setSPI, beginPacket, endPacket, parsePacket, available, read, peek, readString, packetRssi, packetSnr, setTxPower, setSpreadingFactor, setSignalBandwidth, setCodingRate4, setSyncWord, enableCrc, disableCrc, sleep, idle, receive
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
- **SPIClass**: _pin, beginTransaction, endTransaction, begin, end, transfer, setBitOrder, setDataMode, setClockDivider
- **WiFi**: begin, status, localIP, gatewayIP, mode, disconnect, reconnect, isConnected, RSSI, SSID, macAddress, setHostname, hostname, setAutoReconnect, persistent, setSleep, softAP, softAPIP, softAPgetStationNum, scanNetworks, waitForConnectResult
- **WiFiClient**: available, read, peek, readString, readStringUntil, connected, stop, flush, setTimeout, setInsecure, setCACert
- **WiFiServer**: begin, available, accept, end, setNoDelay
- **HTTPClient**: begin, addHeader, GET, POST, PUT, DELETE, getString, getSize, end, errorToString, setTimeout, setReuse, setFollowRedirects, setUserAgent, setAuthorization
- **WebServer**: begin, on, onNotFound, handleClient, send, send_P, sendHeader, arg, argName, args, hasArg, uri, method, stop, close, setContentLength, sendContent
- **JsonDocument**: clear, size, isNull, containsKey, garbageCollect, add, createNestedObject, createNestedArray, remove
- **JsonVariant**: size, isNull, containsKey, add, createNestedObject, createNestedArray, remove
- **DeserializationError**: c_str, f_str
- **Stream**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
- **HardwareSerial**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
- **Print**: begin, end, available, read, peek, flush, readString, readStringUntil, parseInt, parseFloat, setTimeout, availableForWrite, readBytes, readBytesUntil, setDebugOutput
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
- **BluetoothSerial** (the ESP32's own Bluetooth): begin("name"), available, read, readStringUntil, print, println, hasClient. **BLEDevice / BLEServer / BLE2902** (ESP32, S3, C3): server, service, characteristic, onWrite, notify; text typed on the phone goes to the first writable characteristic
- **NewPing** (hc-sr04): ping_cm, ping_median, convert_cm. **Bounce2**: Bounce, attach, interval, update, fell, rose. **PID_v1**: PID(&input, &output, &setpoint, Kp, Ki, Kd, DIRECT), SetMode, Compute, SetOutputLimits
- **OneWire + DallasTemperature** (DS18B20): begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution
- **Adafruit_TCS34725.h**: Colour sensor: Adafruit_TCS34725 s(TCS34725_INTEGRATIONTIME_50MS, TCS34725_GAIN_4X), begin, getRawData(&r,&g,&b,&c), getRGB(&r,&g,&b), calculateLux, calculateColorTemperature
- **Adafruit_MLX90614.h**: Contactless temperature: begin, readObjectTempC, readAmbientTempC, readObjectTempF, readAmbientTempF
- **Adafruit_VEML7700.h**: Light level: begin, readLux, readWhite, readALS, setGain(VEML7700_GAIN_1_8), setIntegrationTime(VEML7700_IT_100MS). The simulation always uses 100 ms
- **Adafruit_ADXL345_U.h**: Accelerometer: Adafruit_ADXL345_Unified accel(12345), begin, setRange(ADXL345_RANGE_16_G), getEvent(&e) → e.acceleration.x/y/z (m/s²)
- **QMC5883LCompass.h**: Compass: init, read, getAzimuth (degrees), getX/getY/getZ, getDirection
- **INA226.h**: Current and power: INA226 ina(0x40), begin, setMaxCurrentShunt(0.8, 0.1), getBusVoltage (V), getCurrent_mA, getPower_mW, getShuntVoltage_mV
- **Adafruit_SHT4x.h**: SHT40: Adafruit_SHT4x s, begin, setPrecision(SHT4X_HIGH_PRECISION), getEvent(&humidity, &temp) → humidity.relative_humidity, temp.temperature
- **Adafruit_HTU21DF.h**: HTU21D: Adafruit_HTU21DF s, begin, readTemperature, readHumidity
- **SparkFun_SCD4x_Arduino_Library.h**: SCD41: SCD4x s, begin, readMeasurement (true when there is a new value, every 5 s), getCO2, getTemperature, getHumidity
- **Adafruit_SGP30.h**: SGP30: Adafruit_SGP30 s, begin, IAQmeasure → s.eCO2 (ppm), s.TVOC (ppb)
- **MHZ19.h**: MH-Z19: Serial1.begin(9600), MHZ19 s, begin(Serial1), getCO2 (ppm), getTemperature
- **PMS.h**: PMS5003: Serial1.begin(9600), PMS pms(Serial1), PMS::DATA data, pms.read(data) or pms.readUntil(data), data.PM_AE_UG_1_0 / 2_5 / 10_0
- **TFMPlus.h**: TFmini Plus: Serial2.begin(115200), TFMPlus lidar, begin(&Serial2), getData(distance) → cm; getData(distance, strength, temp)
- **Adafruit_MAX31855.h**: Thermocouple: Adafruit_MAX31855 t(CLK, CS, DO) or t(CS), begin, readCelsius, readInternal, readFahrenheit
- **Adafruit_MAX31865.h**: PT100: Adafruit_MAX31865 t(CS), begin(MAX31865_3WIRE), temperature(100.0, 430.0), readRTD, readFault
- **ld2410.h**: LD2410 radar: ld2410 radar; Serial2.begin(256000, SERIAL_8N1, RX, TX); radar.begin(Serial2); in loop radar.read(); presenceDetected(), movingTargetDetected(), movingTargetDistance() cm, stationaryTargetDetected(), stationaryTargetDistance() cm, …Energy()
- **Adafruit_ST7735.h**: ST7735 display: Adafruit_ST7735 tft(CS, DC, RST), initR(INITR_BLACKTAB), setRotation, fillScreen, fillRect, drawLine, drawCircle, setCursor, setTextColor, setTextSize, print. Colours such as ST77XX_RED
- **Adafruit_ST7789.h**: ST7789 display: Adafruit_ST7789 tft(CS, DC, RST), init(240, 240, SPI_MODE3); drawing functions are the same as ST7735
- **Adafruit_ILI9341.h**: ILI9341 display: Adafruit_ILI9341 tft(CS, DC, RST), begin(); drawing functions are the same as ST7735, colours such as ILI9341_RED
- **XPT2046_Touchscreen.h**: Touch: XPT2046_Touchscreen ts(T_CS, T_IRQ), begin() or begin(SPIClass), setRotation(1), touched(), getPoint() → raw x, y 0-4095. To map to the screen: x = map(p.x, 200, 3700, 0, tft.width()), y = map(p.y, 240, 3800, 0, tft.height())
- **esp_camera.h**: ESP32-CAM camera: fill camera_config_t with the AI Thinker pins, esp_camera_init(&config) == ESP_OK, camera_fb_t *fb = esp_camera_fb_get() (fb->buf, len, width, height), then esp_camera_fb_return(fb). To show the photo on a page use WebServer: server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len) and <img src="/photo"> in the page. Formats: PIXFORMAT_JPEG, GRAYSCALE, RGB565
- **MFRC522.h**: RC522: MFRC522 rfid(SS, RST), SPI.begin(), PCD_Init, PICC_IsNewCardPresent, PICC_ReadCardSerial, uid.uidByte[], uid.size, PICC_HaltA, PCD_StopCrypto1
- **TinyGPS++.h**: GPS module: gps.encode(serial.read()), location.isValid/lat/lng, satellites.value, altitude.meters, speed.kmph, date.year, time.hour
- **TMCStepper.h**: TMC2209 settings: TMC2209Stepper drv(&Serial2, 0.11f, 0) or (RX, TX, 0.11f, 0); Serial2.begin(115200, SERIAL_8N1, RX, TX); drv.begin(); toff(5); rms_current(600) mA; microsteps(16); pwm_autoscale(true); en_spreadCycle(false); shaft(true); test_connection() is 0 when fine. Address: MS1 + 2*MS2. Steps are still sent with STEP/DIR
- **DFRobotDFPlayerMini.h**: MP3: DFRobotDFPlayerMini mp3, begin(serial), volume(0-30), play(n), next, previous, pause, start, loop(n), stop, readState, available, readType
- **PCF8574.h**: PCF8574 (Rob Tillaart): PCF8574 g(0x20), begin, write(pin, HIGH), read(pin), write8, read8, toggle
- **Adafruit_MCP23X17.h**: MCP23017: Adafruit_MCP23X17 g, begin_I2C(0x20), pinMode(0-15, INPUT_PULLUP), digitalWrite, digitalRead, readGPIOAB, writeGPIOAB
- **Core**: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, millis, micros, delay, delayMicroseconds, tone, noTone, pulseIn, shiftOut, map, constrain, random, attachInterrupt, ledcSetup, ledcAttachPin, ledcAttach, ledcWrite

## Wi-Fi and internet

- Boards with Wi-Fi: `arduino-uno-r4`, `arduino-nano-esp32`, `deneyap-kart`, `deneyap-kart-1a`, `deneyap-kart-1a-v2`, `deneyap-kart-g`, `deneyap-mini`, `deneyap-mini-v2`, `esp32-devkit`, `esp8266-nodemcu`, `esp32-s3-devkit`, `esp32-c3-supermini`, `wemos-d1-mini`, `esp32-devkitc-38`, `esp32-cam`, `esp32-s2-devkitm`, `esp32-c3-devkitm`, `esp32-c6-devkit`, `xiao-esp32c3`, `xiao-esp32s3`, `xiao-esp32c6`, `raspberry-pico-w`, `raspberry-pico2-w`, `raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`
- Connecting, requests with HTTPClient, parsing with ArduinoJson and serving pages with WebServer/WiFiServer work. MQTT, WebSocket and UDP do not.
- The board reaches the internet only if the user allows it in the Network tab. In a test, provide the response yourself: `internet "part of the address" "response"`. Choose addresses that need no API key (such as api.open-meteo.com).

## Bluetooth, SMS and calls

- **Bluetooth module** `hc-05` (`model=HC-06` for the HC-06): talk to it at 9600 baud with SoftwareSerial, Serial1 or Serial2. TXD goes to the board's RX pin and RXD to the board's TX pin. On 5 V boards put a 1k + 2k divider on RXD; VCC goes to the 5V line.
- **The ESP32's own Bluetooth**: BluetoothSerial (classic ESP32 only) or BLEDevice (ESP32, S3, C3). No extra part is needed.
- **SIM module** `sim800l`: with AT commands it does SMS (AT+CMGF=1, AT+CNMI=1,2,0,0,0, AT+CMGS), calls (ATD…;, ATA, ATH, AT+CLIP=1, AT+DDET=1) and HTTP (AT+SAPBR, AT+HTTPINIT, AT+HTTPPARA, AT+HTTPACTION, AT+HTTPREAD). It draws 2 A in bursts: supply it from `lipo` or from `lm2596 4V`, put `electrolytic 1000uF` next to it and join its GND with the board. Put a divider on RXD. Wait 3-5 seconds after power-up for the network. Use plain ASCII letters in SMS text. TinyGSM and Adafruit_FONA are not available; write the commands directly.
- The user tries these in the **Phone** tab. Words compared in the code (`if (s == "LED ON")`) become ready buttons there; pick short, clear commands and separate them with a line ending.
- Use `machine.UART` in MicroPython and `serial.Serial("/dev/serial0")` on a Raspberry Pi.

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
| `bluetooth connect` / `bluetooth send "ON\n"` / `bluetooth disconnect` | Connect to Bluetooth from the phone, write, leave |
| `sms "STATUS"` / `call` / `answer` / `key 5` / `hang up` | Text or call the SIM module; answer a call from the board |
| `check bluetooth "Done"` / `check sms "Done"` | Text that arrived on the phone |
| `check call active` | ringing, active, none |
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

`mcu`: avr, esp32, esp32s2, esp32s3, esp32c3, esp32c6, esp8266, rp2040, stm32, ra4m1. If it has Wi-Fi: `wireless: yes`. Pins are written as `LABEL=GPIO/alias`; `_` leaves a gap. Sides: left, right, top, bottom. If it has a camera, write its 16 pins in esp_camera order in a `camera:` line, and the pin of a flash LED in a `flash:` line.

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

You can define smart modules too. Most lines may be written more than once:

| Line | What it does |
|---|---|
| `supply: 3..5.5` | Working voltage range; the app warns outside it |
| `button: key` | A button that is 1 while pressed (`switch:` stays on, `setting: name = 5 V` is a property of the part) |
| `contact: COM NO = IN<1.5` | Joins two pins while the condition is true |
| `resistance: A B = 1000*(1+heat)` | Resistance between two pins (ohm) |
| `pulse: OUT = speed*7.5` | Square wave at that frequency (Hz) |
| `source: OUT = if(VIN>6,5,0)` | Power output; draws its current from the input pin |
| `i2c: 0x39` | I2C address. The pins must be `SDA` and `SCL` |
| `register: 0x32:2k = 256*x` | I2C register: address, number of bytes, `k` for little-endian. A register written by the board is read as `r2d` |
| `reply: 0xFD = a:2,b:2 crc` | Reply to an I2C command |
| `serial: TX 9600 1000ms = "S:{temp:.1}\n"` | Regular serial message; `TX 9600 RX=FF01 = FF {co2:2} {toplam}` replies to a request in hex (`{toplam}` is the checksum) |
| `dip: A1 B1 Y1 GND Y2 A2 B2 VCC` | Chip pins, starting from pin 1 |
| `drawing: cip 20,30 30,20 ABC; isik 60,40 #ff3b30 = OUT>2` | Appearance (10 units = 2.54 mm): chip `cip`, `metal`, box `kutu`, glass `cam` x,y width,height; circle `daire`, hole `delik` x,y radius; text `yazi`, light `isik` x,y. `h=8` is the height (mm), `z=40` lifts its base |

Functions: and `ve(a,b)`, or `veya(a,b)`, not `degil(a)`, `bit(x,n)`, `floor`, `pow`, `clamp(x,a,b)`; `yok` leaves the output unconnected.

## Check before you answer

- Is every part defined and every pin name in the list?
- Does every LED have a resistor and every module its VCC and GND?
- Do the pins in the code match the circuit?
- Does your answer start with `# Project name` and end with the closing fence of the last block?
