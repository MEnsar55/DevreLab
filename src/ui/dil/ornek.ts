import { dil } from '../../core/ceviri'
export const ornekDevre = () => dil.en ? 'uno = arduino-uno\nr1 = resistor 220\nled1 = led red\n\nuno.13 > r1 > led1 > uno.GND' : 'uno = arduino-uno\nr1 = direnc 220\nled1 = led kirmizi\n\nuno.13 > r1 > led1 > uno.GND'
export const ornekKart = () => dil.en
  ? ['kart\nid: my-board\nname: My Board\nmcu: esp32\ncolor: #1d4ed8\nleft: 3V3 GND D0=23 D1=22 A0=36\nright: 5V GND SDA=21 SCL=22 LED=2\nled: 2', 'parca\nid: my-sensor\nname: My Sensor\ntop: VCC GND OUT\nslider: value 0..100 = 50 %\noutput: OUT = VCC*value/100\nload: VCC 5mA']
  : ['kart\nid: kartim\nad: Benim Kartım\nmcu: esp32\nrenk: #1d4ed8\nsol: 3V3 GND D0=23 D1=22 A0=36\nsag: 5V GND SDA=21 SCL=22 LED=2\nled: 2', 'parca\nid: sensorum\nad: Benim Sensörüm\nust: VCC GND OUT\nsurgu: deger 0..100 = 50 %\ncikis: OUT = VCC*deger/100\nyuk: VCC 5mA']
