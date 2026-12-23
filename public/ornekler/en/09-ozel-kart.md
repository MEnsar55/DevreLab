# Your Own Board, Your Own Sensor

Defines a board and a sensor that are not in the list, in a few lines.

```board
id: robot-board
name: Robot Control Board
mcu: esp32
color: #5b21b6
left: 5V GND S1=34 S2=35 SDA=21 SCL=22
right: 3V3 GND M1=18 M2=19 X1=25 X2=26
```

```part
id: my-rain-sensor
name: Rain Sensor
top: VCC GND AO
slider: wetness 0..100 = 20 %
output: AO = VCC * (1 - wetness/100)
load: VCC 5mA
```

```circuit
board = robot-board
rain = my-rain-sensor
window = servo
r1 = resistor 220
led1 = led blue

board.5V > window.VCC
board.3V3 > rain.VCC
board.GND > [rain.GND, window.GND]
rain.AO > board.S1
board.M1 > window.SIG
board.X1 > r1 > led1 > board.GND
```

```cpp
#include <ESP32Servo.h>
Servo window;

void setup() {
  pinMode(X1, OUTPUT);
  window.attach(M1);
  window.write(90);
}

void loop() {
  int value = analogRead(S1);
  bool raining = value < 2000;
  digitalWrite(X1, raining);
  window.write(raining ? 0 : 90);
  delay(100);
}
```

```test
set rain.wetness 0
wait 1s
check led1 off
check window angle ~ 90
set rain.wetness 90
wait 1s
check led1 on
check window angle ~ 0
check no errors
```
