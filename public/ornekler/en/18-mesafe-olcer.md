# Distance Meter in a Case

The sensor and the screen sit under the lid; the board and the battery stand in the case. In the System tab press Spread to see inside, Assembly to see the order of fitting, and Print plate to get the file for your 3D printer.

## Circuit

```circuit
n = nano
sonar = hc-sr04 wired
screen = oled wired
bat = battery-9v
r1 = resistor 220
led1 = led color=red

bat.+ > n.VIN
n.5V > [sonar.VCC, screen.VCC]
n.GND > [bat.-, sonar.GND, screen.GND]
n.9 > sonar.TRIG
n.10 > sonar.ECHO
n.A4 > screen.SDA
n.A5 > screen.SCL
n.5 > r1 > led1 > n.GND
```

## Code

```cpp
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int TRIG = 9, ECHO = 10, LED = 5;
Adafruit_SSD1306 screen(128, 64, &Wire, -1);

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  screen.setTextColor(SSD1306_WHITE);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  int cm = pulseIn(ECHO, HIGH, 30000) / 58;
  digitalWrite(LED, cm > 0 && cm < 30 ? HIGH : LOW);
  screen.clearDisplay();
  screen.setTextSize(3);
  screen.setCursor(10, 20);
  screen.print(cm);
  screen.print(" cm");
  screen.display();
  delay(100);
}
```

## Test

```test
set sonar.distance 120
wait 500ms
check led1 off
set sonar.distance 20
wait 500ms
check led1 on
```

## Layout

```pcb
kart 40x52
n 7.62,3.175
sonar -15.875,36.195 270
screen 6.985,12.7 90
bat 4.445,52.705 270
r1 30.48,26.035 270
led1 36.83,19.685 180
```

## System

```system
body case
body lid position=0,0,25.4 lid=yes opacity=0.25
pcb @ case -16.25,12.75,7
sonar @ lid 0,-24.25,-5
screen @ lid -8.83,4.85,-4.3
bat @ case 21,12.5,2
```

## Bodies

```shape case
# Case for the board
board_w = 77.5
board_d = 77.5
board_top = 14.4 # From the underside of the board to the tallest part
gap = 2 # Space around the board
wall = 2
post_h = 5 # Space below the board
inner_w = board_w+2*gap
inner_d = board_d+2*gap
h = wall+post_h+board_top+4
z0 = wall+post_h-h/2 # Underside of the board, from the middle of the wall

box inner_w+2*wall,inner_d+2*wall,h round=wall+1 wall=wall open=top
box 4,4,post_h @ -16.25,12.75,wall repeat=2x2 spacing=36,48
box 30.5,52.5,wall+8 wall=1.6 open=both @ 21,12.5 # bat
- box 8,52.9,20 @ 21,12.5,wall # bat
window 9,8 round=1 face=back @ 18.47,z0+8.1 # USB
vent inner_w*0.5,min(h*0.4,16) type=slots diameter=2.4 face=front
# --- Everything below is yours: it is kept when the case is updated
```

```shape lid
use case
play = 0.15 # Gap between the lid and the walls
box inner_w+2*wall,inner_d+2*wall,wall round=wall+1
box inner_w-2*play,inner_d-2*play,3 round=1 wall=1.6 open=both @ 0,0,-3
box 49,24,5 wall=1.6 open=both @ 0,-24.25,-5 # sonar
- box 8,24.4,5 @ 0,-24.25,-6 # sonar
box 31.3,31.8,4.3 wall=1.6 open=both @ -8.83,4.85,-4.3 # screen
- box 8,32.2,4.3 @ -8.83,4.85,-5.3 # screen
hole 5.6 depth=all @ -3.23,29.23 # led1
hole 17 depth=all @ -13,-24.25 # sonar
hole 17 depth=all @ 13,-24.25 # sonar
window 27,19 round=1 depth=all face=top @ -8.83,4.85 # screen
# --- Everything below is yours: it is kept when the case is updated
```
