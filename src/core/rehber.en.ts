import type { PartDef } from './types'
import { LIBS } from './mcu/libspec'
import { ekOzet, KUTUPHANE_OZET } from './mcu/kutuphane'
import { WIRE_COLORS } from './dsl'
import { sozEn, tipEn } from './ingilizce'
import { t } from './ceviri'
import type { Bekleyen } from './rehber'
const T = '```'
const KUT = (s: string) => ([["ESP32'nin kendi Bluetooth'u", "the ESP32's own Bluetooth"], ['begin("ad")', 'begin("name")'], ['sunucu, servis, karakteristik, onWrite, notify; telefonun yazdığı metin yazılabilir ilk karakteristiğe gelir', 'server, service, characteristic, onWrite, notify; text typed on the phone goes to the first writable characteristic'], ['yalnız BME280', 'BME280 only'], ['Wire ile yazmaç okumak da çalışır', 'Reading registers with Wire works too'], ['(ir-alici)', '(ir-receiver)'], ['eski IRrecv + decode_results da çalışır', 'the old IRrecv + decode_results works too'], ['setPWM(kanal,', 'setPWM(channel,'], ['&nem, &sicaklik', '&humidity, &temperature'], ['&giris, &cikis, &hedef', '&input, &output, &setpoint']] as const).reduce((a, [x, y]) => a.replace(x, y), s)
/** İngilizce yapay zekâ rehberi; rehber.ts ile aynı içerik, İngilizce sözcüklerle */
export function rehberEn(parts: PartDef[], bekleyen: Bekleyen[] = []): string {
  const pin = (d: PartDef) => d.id === 'breadboard' ? 'a1…a30, …, j1…j30, `top+` `top-` `bottom+` `bottom-`' : [...new Set(d.pins.map(p => p.g === 'GND' ? 'GND' : p.n))].join(' ')
  const kat = new Map<string, PartDef[]>(); for (const p of parts) if (!p.board) kat.set(p.kat, [...(kat.get(p.kat) ?? []), p])
  const TUR: Record<string, string> = { sayi: 'number', metin: 'text', bool: 'yes/no' }
  const prop = (d: PartDef) => Object.entries(d.props).map(([k, p]) => p.tip === 'secim' ? `${sozEn(k)}=${p.sec!.map(sozEn).join('/')}` : `${sozEn(k)} (${p.birim || TUR[p.tip]}, default ${p.def})`).join('; ')
  return `# DevreLab AI Guide

To the AI reading this document: when the user asks you for a circuit, produce **one single Markdown file**. When the file is loaded into DevreLab, the circuit is drawn automatically, the wires are arranged, the code runs in the simulation and a PCB can be made. Do **not** write coordinates, wire paths or drawings; the app does that itself.

## Answer format

A program reads your answer. Write nothing outside the file.

- The first line is ${'`# Project name`'}. Do not put a greeting, an introduction such as "Here is your circuit" or your reasoning before it.
- The last line is the closing fence of the last block. Do not add a summary, suggestion or question after it.
- Put what you want to tell the user (how it works, assumptions you made, safety warnings) under the title in 1-4 short sentences.
- Write notes about a line as comments: ${'`# note`'} in ${'`circuit`'}, ${'`test`'} and ${'`python`'} blocks, ${'`// note`'} in ${'`cpp`'}. Do not write comments in ${'`board`'}, ${'`part`'} or ${'`pcb`'} blocks.
- Name the blocks exactly as in the table below. Open each block with three backticks at the start of a line and close it with three backticks alone; do not nest blocks.
- Write one block of each kind (with several boards, one code block per board). Do not give a second version of the circuit or only the changed lines.
- Do not add tables, images, HTML or other kinds of blocks (json, bash, mermaid…).
- When asked for a change or a fix, still give the **whole** file.
- If information is missing, do not ask: make the most sensible choice and mention it in the description.
- In a chat window, provide the file as a downloadable ${'`.md`'} file; if you cannot, put all of it in a single ${'`md`'} block fenced with four backticks. When called through an API, write it as plain text without a fence.

## File structure

${T}\`md
# Project name

Short description.

${T}circuit
uno = arduino-uno
r1 = resistor 220
led1 = led red

uno.13 > r1 > led1 > uno.GND
${T}

${T}cpp
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
${T}

${T}test
wait 100ms
check led1 on
wait 500ms
check led1 off
check no errors
${T}
${T}\`

| Block | Required | Content |
|---|---|---|
| ${'`circuit`'} | yes | Parts and connections |
| ${'`cpp`'} | if there is a board | Arduino code. With several boards: ${'`cpp boardname`'} |
| ${'`python`'} | instead of ${'`cpp`'} | Python on a Raspberry Pi, MicroPython on ESP32 and Pico. With several boards: ${'`python boardname`'} |
| ${'`test`'} | recommended | A test that tries the circuit automatically |
| ${'`board`'} / ${'`part`'} | no | Definition of a board or part that is not in the list |

## Circuit language

**Definition:** ${'`name = part value property=value`'}. Names start with a letter and contain no spaces.

${T}circuit
r1 = resistor 4k7
c1 = electrolytic 100uF
led1 = led blue
bz = buzzer type=active
lcd = lcd1602-i2c address=0x27
${T}

**Connection:** ${'`part.pin > part.pin`'}

| Written as | Meaning |
|---|---|
| ${'`uno.13 > r1 > led1 > uno.GND`'} | Chain. Two-lead parts need no pin name; for an LED/diode the input is the anode and the output the cathode |
| ${'`uno.5V > [lcd.VCC, dht.VCC, pot.1]`'} | One end to many |
| ${'`uno.{5,4,3,2} > lcd.{D4,D5,D6,D7}`'} | Group connection, matched in order |
| ${'`uno.{2..9} > x.{A,B,C,D,E,F,G,DP}`'} | Range |
| ${'`net SDA: uno.A4, lcd.SDA, oled.SDA`'} | Ends joined on the same line |
| ${'`uno.5V > lcd.VCC : red`'} | Wire color (${Object.keys(WIRE_COLORS).map(sozEn).join(', ')}). Chosen automatically if you leave it out |
| ${'`led1 @ bb.a5`'} | Plugs the first pin of the part into a breadboard hole. **Not needed:** the Breadboard tab works out the build of every circuit hole by hole; do not add a ${'`breadboard`'} part, connect the pins directly. If you do place parts yourself and they physically fit, your layout is kept |
| ${'`# note`'} | Comment |

Values: ${'`220`, `4k7`, `10k`, `1M`, `100nF`, `10uF`, `9V`'}. For parts with three or more leads the pin name is **required** (exception: a potentiometer in a chain is 1→3).

## Rules to follow

1. Use only part and pin names from the lists below. If something is not listed, define it with a ${'`part`'} block.
2. Put a series resistor on every LED (220-330 Ω for 5 V, 100-220 Ω for 3.3 V).
3. Do not connect loads such as motors or relay coils directly to the board; use a transistor/MOSFET (1k base resistor, flyback diode) or a driver (${'`l293d`, `l298n`, `tb6612`'}). For stepper motors use ${'`a4988`'} (RST and SLP joined) or ${'`uln2003`'}.
4. If there is an external supply, join all GND pins. If the board is powered through 5V or VIN from an external source, write ${'`usb=no`'}. The source must supply more current than all loads together; never join the positives of two sources directly.
5. ESP32, Deneyap, STM32 and Pico pins are 3.3 V; connect a sensor with a 5 V output (such as HC-SR04 ECHO) through a 1k + 2k voltage divider. On the ESP32 DevKit and NodeMCU, 5 V comes from the VIN pin while USB is connected.
6. Use ${'`INPUT_PULLUP`'} for buttons: the button goes between the pin and GND and reads LOW while pressed.
7. Pin numbers in the code must match the circuit exactly. The code must be complete and compile; do not shorten it with ${'`...`'}.
8. Put a 4k7 pull-up on DS18B20 DATA and a 10k pull-up on open-collector outputs (lm393, pc817).
9. Write a ${'`test`'} block that checks the circuit does what was asked.
10. Use only supported libraries.

## Boards

In connections, use the label printed on the board (${'`uno.13`, `esp.D23`'}). On ESP/STM32/Pico the form ${'`GPIO23`'} is also valid.

| Written as | Board | Voltage | Built-in LED | SDA / SCL (GPIO) | Pins |
|---|---|---|---|---|---|
${parts.filter(p => p.board).map(d => `| \`${d.id}\` | ${t(d.ad)} | ${d.board!.vio} V | ${d.board!.led ?? 'none'} | ${d.board!.sda ?? '-'} / ${d.board!.scl ?? '-'} | ${pin(d)} |`).join('\n')}

## Parts
${[...kat].map(([k, L]) => `
### ${t(k)}

| Written as | Part | Pins | Properties | Simulation inputs |
|---|---|---|---|---|
${L.map(d => `| \`${tipEn(d.id)}\` | ${t(d.ad)}. ${t(d.acik)} | ${pin(d)} | ${prop(d) || '-'} | ${d.inputs?.map(i => i.tip === 'surgu' ? `${sozEn(i.k)} (${i.min}…${i.max}${i.birim ? ' ' + t(i.birim) : ''})` : sozEn(i.k)).join(', ') || '-'} |`).join('\n')}`).join('\n')}

${bekleyen.length ? `### Parts installed automatically when you write them

You may use these too; their package is downloaded when the file is opened. The library comes with the part.

${bekleyen.map(d => `- \`${tipEn(d.id)}\`: ${d.en || d.ad}${d.pin ? '. Pins: ' + d.pin : ''}${d.girdi ? '. Inputs and settings: ' + d.girdi.split(' ').map(sozEn).join(' ') : ''}`).join('\n')}

` : ''}## Supported Arduino libraries

Language: classes, structs, enums, arrays, pointers, references, String, #define and interrupts (attachInterrupt) are supported. ${'`template`'}, ${'`std::vector`'} and FreeRTOS tasks are not.

${Object.entries(LIBS).map(([k, l]) => `- **${k.replace(/_$/, '')}**: ${Object.keys(l.m).join(', ')}`).join('\n')}
${KUT(KUTUPHANE_OZET)}
${ekOzet(true)}
- **Core**: pinMode, digitalWrite, digitalRead, analogRead, analogWrite, millis, micros, delay, delayMicroseconds, tone, noTone, pulseIn, shiftOut, map, constrain, random, attachInterrupt, ledcSetup, ledcAttachPin, ledcAttach, ledcWrite

## Wi-Fi and internet

- Boards with Wi-Fi: ${parts.filter(p => p.board?.kablosuz).map(p => '`' + p.id + '`').join(', ')}
- Connecting, requests with HTTPClient, parsing with ArduinoJson and serving pages with WebServer/WiFiServer work. MQTT, WebSocket and UDP do not.
- The board reaches the internet only if the user allows it in the Network tab. In a test, provide the response yourself: ${'`internet "part of the address" "response"`'}. Choose addresses that need no API key (such as api.open-meteo.com).

## Bluetooth, SMS and calls

- **Bluetooth module** ${'`hc-05`'} (${'`model=HC-06`'} for the HC-06): talk to it at 9600 baud with SoftwareSerial, Serial1 or Serial2. TXD goes to the board's RX pin and RXD to the board's TX pin. On 5 V boards put a 1k + 2k divider on RXD; VCC goes to the 5V line.
- **The ESP32's own Bluetooth**: BluetoothSerial (classic ESP32 only) or BLEDevice (ESP32, S3, C3). No extra part is needed.
- **SIM module** ${'`sim800l`'}: with AT commands it does SMS (AT+CMGF=1, AT+CNMI=1,2,0,0,0, AT+CMGS), calls (ATD…;, ATA, ATH, AT+CLIP=1, AT+DDET=1) and HTTP (AT+SAPBR, AT+HTTPINIT, AT+HTTPPARA, AT+HTTPACTION, AT+HTTPREAD). It draws 2 A in bursts: supply it from ${'`lipo`'} or from ${'`lm2596 4V`'}, put ${'`electrolytic 1000uF`'} next to it and join its GND with the board. Put a divider on RXD. Wait 3-5 seconds after power-up for the network. Use plain ASCII letters in SMS text. TinyGSM and Adafruit_FONA are not available; write the commands directly.
- The user tries these in the **Phone** tab. Words compared in the code (${'`if (s == "LED ON")`'}) become ready buttons there; pick short, clear commands and separate them with a line ending.
- Use ${'`machine.UART`'} in MicroPython and ${'`serial.Serial("/dev/serial0")`'} on a Raspberry Pi.

## Python

- **Raspberry Pi** (${'`raspberry-pi-4`, `raspberry-pi-5`, `raspberry-pi-zero2w`'}): gpiozero, RPi.GPIO, requests, smbus2, RPLCD.i2c. Write pins as ${'`pi.GPIO17`'} in the circuit and use BCM numbers in the code. There are no analog inputs. Do not write ${'`void setup`'}.
- **ESP32, Pico** (MicroPython): machine (Pin, PWM, ADC, I2C, Timer), neopixel, dht, ssd1306, network, urequests.
- Common: ${['time', 'math', 'random', 'json', 'datetime', 'sys'].join(', ')}. numpy, asyncio, threading, socket, flask and file access are not supported.

${T}python
from gpiozero import LED, Button
from signal import pause

led = LED(17)
button = Button(2)
button.when_pressed = led.on
button.when_released = led.off
pause()
${T}

## Test language

| Line | Meaning |
|---|---|
| ${'`wait 500ms`'} | Let time pass (us, ms, s) |
| ${'`press btn1`'} / ${'`release btn1`'} | Press / release a button |
| ${'`set pot1.position 75`'} | Change a simulation input |
| ${'`send "command\\n"`'} | Send data to the board over serial |
| ${'`check led1 on`'} | on, off, beeping, silent, spinning, stopped, engaged, released |
| ${'`check led1 current < 20mA`'} | current, voltage, angle, speed with <, >, <=, >=, ~ |
| ${'`check uno.9 > 4V`'} | Pin voltage |
| ${'`check lcd "Hello"`'} | Text on a display |
| ${'`check serial "Ready"`'} | Text in the serial output |
| ${'`internet "open-meteo" "{\\"t\\":21}"`'} | Response to a request for this address |
| ${'`request "/on"`'} / ${'`request POST "/set" "v=5"`'} | Send a request to the board's web server |
| ${'`check web "Open"`'} / ${'`check web 200`'} | Text / status code of the last web response |
| ${'`bluetooth connect`'} / ${'`bluetooth send "ON\\n"`'} / ${'`bluetooth disconnect`'} | Connect to Bluetooth from the phone, write, leave |
| ${'`sms "STATUS"`'} / ${'`call`'} / ${'`answer`'} / ${'`key 5`'} / ${'`hang up`'} | Text or call the SIM module; answer a call from the board |
| ${'`check bluetooth "Done"`'} / ${'`check sms "Done"`'} | Text that arrived on the phone |
| ${'`check call active`'} | ringing, active, none |
| ${'`check no errors`'} | No error happened in the simulation |

## PCB (optional)

The board places and routes itself; write a ${'`pcb`'} block only for special wishes. Its keywords are fixed:

${T}pcb
kart 60x40 yaricap=2
kural iz=0.4 guc=0.8 aralik=0.25
led1 12,8 90 kilit
delik 3.2 3,3
yazi ust 1.5 20,37 "My project v1"
${T}

Units are mm. ${'`kart`'} is the board size and corner radius; ${'`kural`'} sets signal trace, power trace and clearance; ${'`delik`'} is a mounting hole (diameter, position); ${'`yazi ust`'} / ${'`yazi alt`'} is text on the top / bottom side (height, position). ${'`<name> x,y [angle] [alt] [kilit]`'} fixes a part (${'`alt`'}: bottom side, ${'`kilit`'}: locked). For SMD, write the package on the part: ${'`r1 = resistor 10k package=0805`'}. Use parts such as ${'`connector-2`'} for wires.

For mounting holes in the corners write ${'`delik kose 3.2`'}; for boards above 5 A, ${'`kural bakir=2`'} selects 2 oz copper.

Power traces get wider by themselves according to the current, and nets above 0.8 A spread into the free copper around them (${'`kural alan=yok`'} turns this off). Add 100 nF at the supply of bare chips: ${'`c1 = capacitor 100nF`'}. Write ${'`terminal`'} on parts that draw more than 2.5 A or are screwed on, and ${'`wired`'} on modules that sit away from the board: ${'`v1 = valve 24V terminal`'}, ${'`angle = as5600 wired`'}.

## 3D placement (optional)

If the board and parts go inside a 3D body, write a ${'`system`'} block; the body file (STEP, STL, GLB) sits next to the project.

${T}system
body arm file=forearm.stl unit=mm opacity=0.4
body upper file=upperarm.stl unit=mm
joint elbow body=arm child=upper axis=0,1,0 center=150,0,35 angle=0..120
pcb @ arm 12,40,8 rot=0,0,90
srv @ upper 60,0,15
cable srv path=arm:110,20,60
setting clearance=0 heat=3 slack=10
${T}

Units are mm and degrees, z is up. A position is the centre of the part's base, relative to its body; ${'`rot`'} turns about x, then y, then z. ${'`pcb`'} is the board itself. A joint's ${'`child`'} body must be drawn where it sits at angle 0. Write ${'`lid=yes`'} on a cover that comes off.

A STEP file carries its own unit, do not write ${'`unit=`'}; to take a single part of an assembly: ${'`body arm file=robot.step part="Forearm"`'}. Every file comes with its own origin. Put a body in place with ${'`position=x,y,z`'} and ${'`rot=x,y,z`'}: ${'`body upper file=upperarm.stl position=150,0,35 rot=0,90,0`'}. That is its place in the scene with all joints at 0; ${'`center`'} and ${'`axis`'} are in the own axes of the body named by ${'`body=`'}. A shaft and its bearing overlap by nature; give the radius around the axis that is not checked with ${'`exempt=6`'}. A cable path is made of straight pieces: if it passes through a wall, add a waypoint with ${'`path=`'}.

 Place only wired parts; the others sit on the board.

## Drawing a body (optional)

Without an STL file, build the body yourself: write one ${'`shape <name>`'} block per body. Lines are applied in order; a line starting with ${'`-`'} cuts, ${'`&`'} keeps only the common part.

${T}shape case
w = 80
d = 60
wall = 2
box w,d,30 round=4 wall=wall open=top
post M3 height=5 @ 0,0,wall repeat=2x2 spacing=w-16,d-16
window usb-c face=left @ 0,-4
hole 8 face=front @ 20,0
vent 30,10 face=back type=slots
- text "Project" size=7 height=0.6 face=front @ -10,0
${T}

- Shapes: ${'`box w,d,h`'} ${'`cylinder dia,h`'} ${'`cone bottom,top,h`'} ${'`sphere dia`'} ${'`tube outer,inner,h`'} ${'`ring dia,thickness`'} ${'`hexagon size,h`'} ${'`wedge w,d,h`'} ${'`polygon x,y;x,y;… height=5`'} ${'`revolve x,z;x,z;…`'} ${'`text "words" size=8 height=1`'} ${'`gear teeth,module,h bore=5`'} ${'`loft w1,d1,w2,d2,h round=2,10`'} (changes form from bottom to top) ${'`path x,y,z;x,y,z;… diameter=6 inner=4 round=8`'} (pipe, wire, handle; ${'`section=8,4`'} for a square one) ${'`thread M8,20`'} (outer thread; ${'`- thread M8,15 face=top`'} cuts a threaded hole) ${'`clip width,length`'} (snap-fit clip for a lid) ${'`post M3 height=6`'} ${'`shape name`'} ${'`file x.stl`'}.
- These cut by themselves: ${'`hole dia`'} or ${'`hole M3 head=countersink`'} (cylinder, countersink, nut), ${'`slot length,width`'}, ${'`window w,h`'} or a socket name (usb-c, usb-b, micro-usb, hdmi, rj45, dc-jak), ${'`vent w,h`'}. Without ${'`depth=`'} only the first wall is cut; ${'`depth=all`'} goes right through.
- Position: ${'`@ x,y,z`'} is the middle of the shape's base; the first box is centered on 0,0 with its base at z=0. With ${'`face=top|bottom|front|back|right|left`'} the position is measured from the middle of that face, to the right and up as seen from outside.
- Settings: ${'`round=`'} upright corners, ${'`edge=`'} top and bottom edges, ${'`chamfer=`'}, ${'`wall=`'} hollow, ${'`open=top|bottom|both`'}, ${'`rot=x,y,z`'}, ${'`repeat=3x2 spacing=20,15`'}, ${'`circle=6,40`'}, ${'`mirror=x|y|xy`'}.
- ${'`fillet=3`'} rounds the edge where an added shape joins the body, at any angle, and makes it stronger; on a cutting line it rounds the mouth of the hole. To round a single corner of a drawing, write a third number: ${'`polygon 0,0;40,0,8;40,30;0,30 height=5`'}.
- A printed screw thread comes out clean at M5 and above; for smaller screws use ${'`post`'} or ${'`hole M3 head=nut`'}.
- A lid that is printed separately is a separate block; with ${'`use case`'} as its first line it uses the variables of the case. In the ${'`system`'} block put it in place without a file: ${'`body lid position=0,0,30`'}.
- No spaces inside numbers: ${'`w/2-3`'}. Keep walls at least 1.2 mm and leave 0.15–0.3 mm of play on every side of press-fit parts.

## Choosing materials (optional)

${T}materials
v1 = "1/4 solenoid valve 24V" 265.47 TL shop=example.com date=2026-12-24
esp = owned
extra "PE tubing 1/4, 5 m" 100 TL qty=2 estimate
${T}

Give a price and shop only if you really looked them up; otherwise leave them out or add ${'`estimate`'}. Never invent links.

## Command line

If you can run commands on the computer, test the result yourself:

${T}sh
devrelab check project.md --json --en
devrelab run project.md --json --en
devrelab power project.md --en
devrelab pcb project.md --out board --search 40
devrelab system project.md --json --en
devrelab system project.md --out arm --en
devrelab shape project.md --out print --en
devrelab image project.md --view system --angle 35,25 --size 1920x1080 --out arm.png
devrelab parts --search valve --json --en
${T}

Exit code 0 means fine, 1 means an error, a failed test or a body file that was not found (see the ${'`denetlenemedi`'} field). Misspelled settings give a warning such as ${'`There is no "colr" setting`'}; fix those too. Keep fixing until ${'`check`'} and ${'`run`'} are clean.

## A board that is not in the list

${T}board
id: my-board
name: My Board
mcu: esp32
color: #1d4ed8
left: 3V3 GND D0=23 D1=22 A0=36
right: 5V GND SDA=21 SCL=22 LED=2
led: 2
${T}

${'`mcu`'}: avr, esp32, esp32s2, esp32s3, esp32c3, esp32c6, esp8266, rp2040, stm32, ra4m1. If it has Wi-Fi: ${'`wireless: yes`'}. Pins are written as ${'`LABEL=GPIO/alias`'}; ${'`_`'} leaves a gap. Sides: left, right, top, bottom. If it has a camera, write its 16 pins in esp_camera order in a ${'`camera:`'} line, and the pin of a flash LED in a ${'`flash:`'} line.

## A part that is not in the list

${T}part
id: my-rain-sensor
name: Rain Sensor
top: VCC GND AO
slider: wetness 0..100 = 20 %
output: AO = VCC * (1 - wetness/100)
load: VCC 5mA
${T}

${'`slider`'} gives the user an adjustment, ${'`output`'} calculates a pin voltage (available: VCC, other pin names, slider names, t, + - * / < > ==, min, max, abs, sin, exp, if(condition,a,b)), ${'`load`'} is the current it draws.

You can define smart modules too. Most lines may be written more than once:

| Line | What it does |
|---|---|
| ${'`supply: 3..5.5`'} | Working voltage range; the app warns outside it |
| ${'`button: key`'} | A button that is 1 while pressed (${'`switch:`'} stays on, ${'`setting: name = 5 V`'} is a property of the part) |
| ${'`contact: COM NO = IN<1.5`'} | Joins two pins while the condition is true |
| ${'`resistance: A B = 1000*(1+heat)`'} | Resistance between two pins (ohm) |
| ${'`pulse: OUT = speed*7.5`'} | Square wave at that frequency (Hz) |
| ${'`source: OUT = if(VIN>6,5,0)`'} | Power output; draws its current from the input pin |
| ${'`i2c: 0x39`'} | I2C address. The pins must be ${'`SDA`'} and ${'`SCL`'} |
| ${'`register: 0x32:2k = 256*x`'} | I2C register: address, number of bytes, ${'`k`'} for little-endian. A register written by the board is read as ${'`r2d`'} |
| ${'`reply: 0xFD = a:2,b:2 crc`'} | Reply to an I2C command |
| ${'`serial: TX 9600 1000ms = "S:{temp:.1}\\n"`'} | Regular serial message; ${'`TX 9600 RX=FF01 = FF {co2:2} {toplam}`'} replies to a request in hex (${'`{toplam}`'} is the checksum) |
| ${'`dip: A1 B1 Y1 GND Y2 A2 B2 VCC`'} | Chip pins, starting from pin 1 |
| ${'`drawing: cip 20,30 30,20 ABC; isik 60,40 #ff3b30 = OUT>2`'} | Appearance (10 units = 2.54 mm): chip ${'`cip`'}, ${'`metal`'}, box ${'`kutu`'}, glass ${'`cam`'} x,y width,height; circle ${'`daire`'}, hole ${'`delik`'} x,y radius; text ${'`yazi`'}, light ${'`isik`'} x,y. ${'`h=8`'} is the height (mm), ${'`z=40`'} lifts its base |

Functions: and ${'`ve(a,b)`'}, or ${'`veya(a,b)`'}, not ${'`degil(a)`'}, ${'`bit(x,n)`'}, ${'`floor`'}, ${'`pow`'}, ${'`clamp(x,a,b)`'}; ${'`yok`'} leaves the output unconnected.

## Check before you answer

- Is every part defined and every pin name in the list?
- Does every LED have a resistor and every module its VCC and GND?
- Do the pins in the code match the circuit?
- Does your answer start with ${'`# Project name`'} and end with the closing fence of the last block?
`
}
