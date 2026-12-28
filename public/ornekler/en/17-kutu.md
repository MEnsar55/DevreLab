# Night Light in a Case (3D print)

The lamp turns on when it gets dark. The case and its lid are drawn inside the project: in the System tab press the pencil button, change the dimensions, and use Export for your 3D printer.

## Circuit

```circuit
n = nano
light = photoresistor
r1 = resistor 10k
r2 = resistor 220
lamp = led color=yellow

n.5V > light.1
light.2 > [n.A0, r1.1]
r1.2 > n.GND
n.9 > r2 > lamp > n.GND
```

## Code

```cpp
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  int light = analogRead(A0);
  digitalWrite(9, light < 300 ? HIGH : LOW);
  delay(50);
}
```

## Test

```test
set light.light 800
wait 200ms
check lamp off
set light.light 2
wait 200ms
check lamp on
```

## Layout

```pcb
kart 52x43
n 48.895,10.795 90
light 31.75,1.27 90
r1 24.13,9.525 180
r2 36.195,39.37 180
lamp 6.35,40.005 270
```

## System

```system
body case
body lid position=0,0,23.1 lid=yes opacity=0.25
pcb @ case 0,0,7
```

## Bodies

```shape case
# Case for the board
board_w = 52
board_d = 43
board_top = 12.1 # From the underside of the board to the tallest part
gap = 2 # Space around the board
wall = 2
post_h = 5 # Space below the board
inner_w = board_w+2*gap
inner_d = board_d+2*gap
h = wall+post_h+board_top+4
z0 = wall+post_h-h/2 # Underside of the board, from the middle of the wall

box inner_w+2*wall,inner_d+2*wall,h round=wall+1 wall=wall open=top
box 4,4,post_h @ 0,0,wall repeat=2x2 spacing=board_w-4,board_d-4
window 9,8 round=1 face=right @ 0.54,z0+8.1 # USB
vent inner_w*0.5,min(h*0.4,16) type=slots diameter=2.4 face=front
```

```shape lid
use case
play = 0.15 # Gap between the lid and the walls
box inner_w+2*wall,inner_d+2*wall,wall round=wall+1
box inner_w-2*play,inner_d-2*play,3 round=1 wall=1.6 open=both @ 0,0,-3
hole 12 depth=all # Light goes in and out here
```
