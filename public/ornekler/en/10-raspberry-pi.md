# Raspberry Pi Alarm

An alarm in Python and gpiozero that sounds when it detects motion.

```circuit
pi = raspberry-pi-4
motion = pir
r1 = resistor 220
led1 = led red
bz = buzzer type=active
btn = button

pi.5V > motion.VCC
pi.GND > motion.GND
motion.OUT > pi.GPIO4
pi.GPIO17 > r1 > led1 > pi.GND
pi.GPIO27 > bz > pi.GND
pi.GPIO3 > btn > pi.GND
```

```python
from gpiozero import LED, Buzzer, Button, MotionSensor
from signal import pause

lamp = LED(17)
siren = Buzzer(27)
mute = Button(3)
sensor = MotionSensor(4)

def alarm():
    print("Motion detected!")
    lamp.blink(0.1, 0.1)
    siren.beep(0.2, 0.2)

def turn_off():
    print("Alarm muted")
    lamp.off()
    siren.off()

sensor.when_motion = alarm
mute.when_pressed = turn_off
print("Alarm ready")
pause()
```

```test
wait 200ms
check serial "Alarm ready"
check led1 off
press motion
wait 50ms
check led1 on
check bz beeping
release motion
press btn
wait 300ms
check serial "Alarm muted"
check led1 off
check no errors
```
