import type { Fizik, PartDef, Soket } from './types'
/**
 * Gerçek gövde ölçüleri. Satır: kimlik en boy yükseklik (mm) ağırlık (g) kaynak [d=x,y,çap;…] [s=kenar:konum:genişlik:boşluk:ad;…] [sicak]
 * kaynak: v = üreticinin verdiği anma ölçüsü, t = tahmin (benzer modüllerden). Eksik olanlar çizimden kestirilir ve tahmin sayılır.
 */
const HAM = `arduino-uno 68.6 53.3 15 25 v d=14,50.8,3.2;15.3,2.5,3.2;66,45.7,3.2;66,17.8,3.2 s=sol:15.2:12:40:USB;sol:44.4:9:35:DC
arduino-uno-r4 68.6 53.4 15 42 v d=14,50.8,3.2;15.3,2.5,3.2;66,45.7,3.2;66,17.8,3.2 s=sol:15.2:9:30:USB;sol:44.4:9:35:DC
arduino-mega 101.6 53.3 15 37 v d=14,50.8,3.2;15.3,2.5,3.2;66,45.7,3.2;66,17.8,3.2;90.2,2.5,3.2;96.5,50.8,3.2 s=sol:15.2:12:40:USB;sol:44.4:9:35:DC
arduino-nano 18 45 8 7 v d=1.5,1.5,1.6;16.5,1.5,1.6;1.5,43.5,1.6;16.5,43.5,1.6 s=ust:9:8:30:USB
esp32-devkit 28 54.4 8 10 t d=2.5,2.5,3;25.5,2.5,3;2.5,51.9,3;25.5,51.9,3 s=alt:14:8:30:USB
esp8266-nodemcu 25.6 48.3 8 9 t d=2.1,2.1,3;23.5,2.1,3;2.1,46.2,3;23.5,46.2,3 s=alt:12.8:8:30:USB
esp32-s3-devkit 25.5 69 8 12 t s=alt:7:9:30:USB;alt:18.5:9:30:UART
esp32-c3-supermini 18 22.5 5 3 t s=ust:9:9:25:USB
deneyap-kart 26 60 8 10 t s=alt:13:9:30:USB
deneyap-kart-1a 26 60 8 10 t s=alt:13:9:30:USB
deneyap-kart-1a-v2 26 60 8 10 t s=alt:13:9:30:USB
deneyap-kart-g 18 40 8 6 t s=alt:9:9:30:USB
deneyap-mini 18 52 8 7 t s=alt:9:9:30:USB
deneyap-mini-v2 18 52 8 7 t s=alt:9:9:30:USB
raspberry-pico 21 51 4 3 v d=4.8,2,2.1;16.2,2,2.1;4.8,49,2.1;16.2,49,2.1 s=ust:10.5:8:30:USB
raspberry-pico-w 21 51 4 4 v d=4.8,2,2.1;16.2,2,2.1;4.8,49,2.1;16.2,49,2.1 s=ust:10.5:8:30:USB
raspberry-pi-4 85 56 17 46 v d=3.5,3.5,2.7;61.5,3.5,2.7;3.5,52.5,2.7;61.5,52.5,2.7 s=alt:11.2:9:35:USB-C;alt:26:7:30:HDMI0;alt:39.5:7:30:HDMI1;sag:9:15:35:USB;sag:27:15:35:USB;sag:45.8:16:35:Ethernet
raspberry-pi-5 85 56 17 46 v d=3.5,3.5,2.7;61.5,3.5,2.7;3.5,52.5,2.7;61.5,52.5,2.7 s=alt:11.2:9:35:USB-C;alt:25.8:7:30:HDMI0;alt:39.2:7:30:HDMI1;sag:10.2:16:35:Ethernet;sag:29.1:15:35:USB;sag:47:15:35:USB
raspberry-pi-zero2w 65 30 5 10 v d=3.5,3.5,2.7;61.5,3.5,2.7;3.5,26.5,2.7;61.5,26.5,2.7 s=alt:12.4:11:30:HDMI;alt:41.4:8:30:USB;alt:54:8:30:PWR
stm32-bluepill 22.9 53.3 8 6 v s=ust:11.4:8:30:USB
stm32-blackpill 20.8 52.8 8 6 v s=ust:10.4:9:30:USB
servo:SG90 22.5 11.8 31 9 v
servo:MG90S 22.8 12.2 32.5 13.4 v
servo:MG996R 40.7 19.7 42.9 55 v d=-5,4.7,4.2;-5,15,4.2;45.7,4.7,4.2;45.7,15,4.2
servo:DS3225 40 20 40.5 60 v d=-5,5,4.2;-5,15,4.2;45,5,4.2;45,15,4.2
dc-motor 38 20.1 15.1 18 t
nema17 42.3 42.3 40 280 v d=5.65,5.65,3;36.65,5.65,3;5.65,36.65,3;36.65,36.65,3
step-motor 35 32 19 40 t
can-motor 98 98 41 710 t
vana 60 35 55 160 t
pompa 90 40 35 230 t
fan 80 80 25 90 v d=4.25,4.25,4.3;75.75,4.25,4.3;4.25,75.75,4.3;75.75,75.75,4.3
yuk 40 20 20 20 t
l298n 43 43 27 26 v d=3,3,3;40,3,3;3,40,3;40,40,3 sicak
tb6612 20.3 20.3 4 3 t sicak
a4988 20.3 15.2 12 3 v sicak
drv8833 18.5 16 3 2 t sicak
l9110s 29.2 23 13 7 t d=3,3,3;26.2,3,3 sicak
irf520-modul 33 24 18 10 t d=3,3,3;30,3,3 sicak
role 50 26 19 17 t d=3,3,3;47,3,3;3,23,3;47,23,3
pca9685 62.5 25.4 12 9 v d=3.2,3.2,2.5;59.3,3.2,2.5;3.2,22.2,2.5;59.3,22.2,2.5
lm2596 43 21 14 11 v d=6.7,2.5,3;36.3,18.5,3 sicak
xl4015 54 24 18 20 t sicak
mt3608 36 17 7 4 t sicak
tp4056 28 17 4 2 t s=sol:8.5:8:25:USB sicak
seviye-cevirici 15.5 13.5 3 2 t
usb-guc 60 30 12 60 t
adaptor-12v 80 45 32 180 t
adaptor-24v 115 50 32 320 t
guc-kaynagi 260 130 160 2500 t
pil-9v 26.5 48.5 17.5 46 v
pil-aa4 62 58 16 115 t
lipo 34 60 10 38 t
pil-18650x2 77 41 20 110 t
pil-cr2032 24 21 6 5 t
hc-sr04 45 20 15 9 v d=1.5,1.5,1.5;43.5,1.5,1.5;1.5,18.5,1.5;43.5,18.5,1.5
basinc-sensoru 27 27 60 70 t
as5600 23 23 6 3 t d=2.6,2.6,3;20.4,2.6,3;2.6,20.4,3;20.4,20.4,3
can-alici 27 14 5 3 t
hc-05 37.3 15.2 7 4 t
sim800l 25 23 7 5 t
hx711 21 34 5 4 t
bmp280 15 11.5 3 1.3 t d=2.5,2.5,3;12.5,2.5,3
bme280 15 11.5 3 1.3 t d=2.5,2.5,3;12.5,2.5,3
mpu6050 21 16 4 2.1 t d=3,3,3;18,3,3
bh1750 18.5 14 3 1.5 t
aht20 16 11 3 1 t
sht31 18 13 3 1.3 t
vl53l0x 25 10.7 4 1.5 t d=2.5,5.3,3;22.5,5.3,3
max6675 16 32 13 5 t
ads1115 28 18 3 2 t
ina219 25.5 22.3 12 5 t d=2.5,2.5,2.5;23,2.5,2.5;2.5,19.8,2.5;23,19.8,2.5
ds3231 22 38 14 8 t
ds1307 28 27 9 7 t
ir-alici 19 15 9 2 t
dht11 12 15.5 5.5 1 v
dht22 15.1 25.1 7.7 2.4 v
pir 32 24 25 8 v d=1.5,12,2;30.5,12,2
gaz-mq2 20 32 22 8 t
joystick 26 34 32 12 t d=3,3,3;23,3,3;3,31,3;23,31,3
encoder 19 26 30 10 t
keypad 69 77 1 8 v
toprak-nem 20 60 8 4 t
oled 27.3 27.8 4.3 5 v d=2,2,2;25.3,2,2;2,25.8,2;25.3,25.8,2
lcd1602 80 36 12 32 v d=2.5,2.5,2.9;77.5,2.5,2.9;2.5,33.5,2.9;77.5,33.5,2.9
lcd1602-i2c 80 36 19 38 v d=2.5,2.5,2.9;77.5,2.5,2.9;2.5,33.5,2.9;77.5,33.5,2.9
tm1637 42 24 12 8 t d=2.5,2.5,2.2;39.5,2.5,2.2;2.5,21.5,2.2;39.5,21.5,2.2
max7219-matris 32 50 15 20 t
neopixel 130 10 3 5 t
breadboard 82 55 9 38 v
buzzer 12 12 9.5 2 v
alev-sensoru 15 32 14 3 t
ses-sensoru 15 32 14 3 t
engel-sensoru 14 32 10 3 t
cizgi-sensoru 14 32 10 3 t
cizgi-sensoru-5 75 14 10 7 t
yagmur-sensoru 54 40 6 9 t
su-seviye 20 62 8 4 t
hall-sensoru 15 19 7 2 t
titresim-sensoru 14 32 9 3 t
egim-sensoru 14 32 9 3 t
dokunmatik 11 15 3 1 t
mq135 20 32 22 8 t
mq3 20 32 22 8 t
mq7 20 32 22 8 t
mq4 20 32 22 8 t
mq9 20 32 22 8 t
uv-sensoru 11 27 3 1.5 t
nabiz-sensoru 16 16 3 3 t
sharp-mesafe 44.5 18.9 13.5 3.5 v d=-3.7,9.4,3.2;48.2,9.4,3.2
gerilim-sensoru 13 27 13 4 t
akim-sensoru 13 31 14 4 t
fsr-modul 20 38 5 4 t
esneklik-sensoru 7 112 3 2 t
ph-sensoru 32 42 15 15 t
tds-sensoru 32 42 13 10 t
bulaniklik 30 38 33 20 t
mikrodalga-hareket 17.3 35.9 4 3 t
lazer-modul 15 19 7 2 t
ldr-modul 14 32 8 3 t
kapasitif-nem 23 98 4 6 t
mikrofon-max4466 14 21 7 2 t
hall-analog 15 32 14 3 t
ntc-modul 15 32 14 3 t
manyetik-kapi 15 28 9 8 t`
const T = new Map<string, Fizik>()
for (const l of HAM.split('\n')) {
  const [id, en, boy, yukseklik, agirlik, k, ...ek] = l.split(' '), f: Fizik = { en: +en, boy: +boy, yukseklik: +yukseklik, agirlik: +agirlik, kaynak: k === 'v' ? 'veri' : 'tahmin' }
  for (const e of ek) if (e.startsWith('d=')) f.delikler = e.slice(2).split(';').map(q => q.split(',').map(Number) as [number, number, number]); else if (e.startsWith('s=')) f.soketler = e.slice(2).split(';').map(q => { const [a, b, c, d, ad] = q.split(':'); return { ad, kenar: a as Soket['kenar'], konum: +b, gen: +c, bosluk: +d } }); else f.sicak = true
  T.set(id, f)
}
const SICAK = new Set(['7805', 'lm317', 'ams1117', 'nmos', 'pmos', 'l293d', 'uln2003'])
/** Elektrolitik kondansatörün çapı ve bacak aralığı (mm): sığa ve gerilimle büyür */
export const elkoBoy = (F: number, V: number): [number, number] => { const cv = F * 1e6 * Math.max(V, 10) / 16; return cv <= 47 ? [5, 2] : cv <= 220 ? [6.3, 2.5] : cv <= 470 ? [8, 3.5] : cv <= 1500 ? [10, 5] : [13, 5] }
const elkoYuk = (cap: number) => cap < 8 ? 11.5 : cap < 10 ? 12.5 : cap < 13 ? 17 : 21
/** Parçanın gerçek gövdesi. Tanımda yoksa çizimden kestirilir ve "tahmin" olarak işaretlenir. */
export function fizikOf(d: PartDef, props: Record<string, any> = {}): Fizik {
  if (d.id === 'elektrolitik' && props.deger > 0) { const [cap] = elkoBoy(props.deger, props.gerilim); return { en: cap, boy: cap, yukseklik: elkoYuk(cap), kaynak: 'veri' } }
  const t = d.custom ? undefined : T.get(d.id + ':' + props.model) ?? T.get(d.id), y: Fizik = t ?? { en: +(d.mm?.w ?? d.w * 0.254).toFixed(1), boy: +(d.mm?.h ?? d.h * 0.254).toFixed(1), yukseklik: d.yukseklik ?? 10, kaynak: 'tahmin', ...(SICAK.has(d.id) ? { sicak: true } : {}) }
  return d.fizik ? { ...y, ...(d.fizik.en ? { delikler: undefined, soketler: undefined } : {}), ...d.fizik, kaynak: d.fizik.kaynak ?? y.kaynak } : y
}
export const fizikVar = (id: string) => T.has(id) || [...T.keys()].some(k => k.startsWith(id + ':'))
