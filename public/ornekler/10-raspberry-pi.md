# Raspberry Pi Alarmı

Python ve gpiozero ile hareket algılayınca öten alarm.

```devre
pi = raspberry-pi-4
hareket = pir
r1 = direnc 220
led1 = led kirmizi
bz = buzzer tip=aktif
btn = buton

pi.5V > hareket.VCC
pi.GND > hareket.GND
hareket.OUT > pi.GPIO4
pi.GPIO17 > r1 > led1 > pi.GND
pi.GPIO27 > bz > pi.GND
pi.GPIO3 > btn > pi.GND
```

```python
from gpiozero import LED, Buzzer, Button, MotionSensor
from signal import pause

lamba = LED(17)
siren = Buzzer(27)
sustur = Button(3)
sensor = MotionSensor(4)

def alarm():
    print("Hareket var!")
    lamba.blink(0.1, 0.1)
    siren.beep(0.2, 0.2)

def kapat():
    print("Alarm susturuldu")
    lamba.off()
    siren.off()

sensor.when_motion = alarm
sustur.when_pressed = kapat
print("Alarm kuruldu")
pause()
```

```senaryo
bekle 200ms
kontrol seri "Alarm kuruldu"
kontrol led1 sönük
bas hareket
bekle 50ms
kontrol led1 yanıyor
kontrol bz ötüyor
bırak hareket
bas btn
bekle 300ms
kontrol seri "Alarm susturuldu"
kontrol led1 sönük
kontrol hata yok
```
