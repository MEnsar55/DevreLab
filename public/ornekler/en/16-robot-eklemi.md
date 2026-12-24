# Robot Joint

The pump builds pressure, four valves fill the muscles in turn and a servo follows the joint. The board, valves and servo are placed inside the forearm: see the System tab.

## Circuit

```circuit
ps = adapter-24v terminal current=5
esp = esp32 usb=no
bk = lm2596
pm = pump 24V 0.8A terminal
srv = ds3225
bas = pressure-sensor
aci = as5600 wired
rb1 = resistor 10k
rb2 = resistor 15k
v1 = valve terminal
v2 = valve terminal
v3 = valve terminal
v4 = valve terminal
q1 = nmos
rg1 = resistor 220
rd1 = resistor 10k
d1 = schottky
q2 = nmos
rg2 = resistor 220
rd2 = resistor 10k
d2 = schottky
q3 = nmos
rg3 = resistor 220
rd3 = resistor 10k
d3 = schottky
q4 = nmos
rg4 = resistor 220
rd4 = resistor 10k
d4 = schottky
q5 = nmos
rg5 = resistor 220
rd5 = resistor 10k
d5 = schottky

ps.+ > [bk.IN+, pm.1, v1.1, v2.1, v3.1, v4.1, d1.K, d2.K, d3.K, d4.K, d5.K] : red
ps.- > [bk.IN-, bk.OUT-, esp.GND, srv.GND, bas.GND, aci.GND, rb2.2] : black
bk.OUT+ > [esp.VIN, srv.VCC, bas.VCC]
esp.3V3 > aci.VCC
esp.21 > aci.SDA
esp.22 > aci.SCL
esp.13 > srv.SIG
bas.OUT > rb1 > rb2.1
rb1.2 > esp.34
esp.16 > rg1 > q1.G
rd1.1 > q1.G
rd1.2 > ps.-
q1.S > ps.-
q1.D > v1.2
d1.A > q1.D
esp.17 > rg2 > q2.G
rd2.1 > q2.G
rd2.2 > ps.-
q2.S > ps.-
q2.D > v2.2
d2.A > q2.D
esp.18 > rg3 > q3.G
rd3.1 > q3.G
rd3.2 > ps.-
q3.S > ps.-
q3.D > v3.2
d3.A > q3.D
esp.19 > rg4 > q4.G
rd4.1 > q4.G
rd4.2 > ps.-
q4.S > ps.-
q4.D > v4.2
d4.A > q4.D
esp.23 > rg5 > q5.G
rd5.1 > q5.G
rd5.2 > ps.-
q5.S > ps.-
q5.D > pm.2
d5.A > q5.D
```

## Code

```cpp
#include <Wire.h>
#include <AS5600.h>
#include <ESP32Servo.h>

const int VALVE[4] = {16, 17, 18, 19};
const int PUMP = 23, SERVO = 13, PRESSURE = 34;
const float TARGET_BAR = 4.0;
AS5600 aci;
Servo srv;

// A 0.5-4.5 V sensor reaches the ESP32 as 0.3-2.7 V through the 10k/15k divider
float pressureBar() {
  float v = analogReadMilliVolts(PRESSURE) / 1000.0 / 0.6;
  return (v - 0.5) / 4.0 * 12.0;
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 4; i++) pinMode(VALVE[i], OUTPUT);
  pinMode(PUMP, OUTPUT);
  Wire.begin();
  srv.attach(SERVO);
  Serial.println(aci.begin() ? "Angle sensor ready" : "Angle sensor missing");
}

void loop() {
  float bar = pressureBar();
  digitalWrite(PUMP, bar < TARGET_BAR ? HIGH : LOW);
  float degrees = aci.readAngle() * AS5600_RAW_TO_DEGREES;
  srv.write(constrain((int)degrees, 0, 120));
  // The further the joint bends, the more muscles are filled in turn
  int opened = bar < 1.0 ? 0 : constrain((int)(degrees / 30), 0, 4);
  for (int i = 0; i < 4; i++) digitalWrite(VALVE[i], i < opened ? HIGH : LOW);
  Serial.print("pressure ");
  Serial.print(bar, 1);
  Serial.print(" angle ");
  Serial.println(degrees, 0);
  delay(100);
}
```

## Test

```test
wait 300ms
check serial "Angle sensor ready"
check pm spinning
check v1 closed
set bas.pressure 50
set aci.angle 65
wait 900ms
check pm stopped
check v1 open
check v2 open
check v3 closed
check v1 current ~ 270mA
check srv angle ~ 65
check no errors
```

## Layout

```pcb
kart 103.62x102.62 yaricap=2
ps 36.8300,19.0500 180
esp 34.9250,36.8300
bk 22.2250,50.1650 90
pm 52.7050,12.7000 90
srv 24.1300,78.7400 270
bas 41.2750,71.1200 90
aci 53.3400,78.1050 270
rb1 23.4950,74.2950 270
rb2 23.4950,60.3250 270
v1 95.8850,19.0500 90
v2 27.9400,30.4800 90
v3 91.4400,52.7050
v4 83.1850,48.8950 270
q1 62.8650,34.9250 270
rg1 66.6750,53.3400 270
rd1 67.3100,33.6550 270
d1 91.4400,27.9400 90
q2 28.5750,52.7050 180
rg2 28.5750,63.5000 270
rd2 21.5900,43.1800
d2 27.3050,30.4800
q3 94.6150,42.5450 90
rg3 73.6600,53.3400 270
rd3 79.3750,41.2750 180
d3 92.0750,40.6400 270
q4 69.2150,64.7700 270
rg4 77.4700,57.1500 90
rd4 83.1850,67.9450 90
d4 81.2800,39.3700 270
q5 49.5300,40.0050 180
rg5 62.8650,35.5600 180
rd5 52.7050,25.4000
d5 44.4500,24.1300 180
delik 3.2 3.50,3.50
delik 3.2 100.12,3.50
delik 3.2 3.50,99.12
delik 3.2 100.12,99.12
```

## System

```system
# Positions in mm: centre of the part's base, relative to its body
govde kol dosya=../govde/onkol.stl birim=mm saydam=0.35
govde ust dosya=../govde/ustkol.stl birim=mm saydam=0.5
eklem dirsek govde=kol bagli=ust eksen=0,-1,0 merkez=150,0,35 aci=0..100 su=30 servo=srv
pcb @ kol -72.5,-30,8 don=0,0,-90
v1 @ kol 16,-68,0
v2 @ kol 82,-68,0
v3 @ kol 16,-28,0
v4 @ kol 82,-28,0
pm @ kol -60,66,0
bas @ kol 14,60,0
srv @ kol 95,60,0
aci @ ust 220,0,8
kablo aci yol=kol:110,20,64
```

## Materials

```materials
v1 = "1/4 solenoid valve 24 V" 265.47 TL estimate
v2 = "1/4 solenoid valve 24 V" 265.47 TL estimate
v3 = "1/4 solenoid valve 24 V" 265.47 TL estimate
v4 = "1/4 solenoid valve 24 V" 265.47 TL estimate
esp = owned
srv = "DS3225 servo" 520 TL estimate
extra "PE tubing 1/4, 5 m" 100 TL estimate
extra "M3 screws and nuts" 60 TL estimate
```
