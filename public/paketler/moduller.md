---
ad: Röle, Sürücü ve Ek Modüller
surum: 1.0.0
aciklama: Çoklu röle, motor ve adım sürücüler, fırçasız motor, MP3 çalar, pin çoğaltıcı, güç kartları
en: Relays, Drivers and Add-ons | Multi-channel relays, motor and stepper drivers, brushless motor, MP3 player, port expanders, power boards
---

```parca
id: role-2
ad: 2'li Röle Kartı
en: 2-Channel Relay Board | Each IN pin turns its relay on when LOW. COM joins NO when on and NC when off.
takma: role-2-kanal relay-2 2-kanal-role
kategori: Hareket ve Ses
aciklama: Her IN ucu LOW olunca kendi rölesini çeker. Çekince COM ile NO, bırakınca COM ile NC birleşir.
besleme: 4.5..5.5
renk: #1a4fa8
genislik: 14
yukseklik: 20
olcu: 39x51x19
agirlik: 30
baglanti: kablolu
ust: NO1 COM1 NC1 NO2 COM2 NC2
alt: GND IN1 IN2 VCC
direnc: IN1 VCC = 4700
direnc: IN2 VCC = 4700
kontak: COM1 NO1 = ve(VCC>4,IN1<1.5)
kontak: COM1 NC1 = degil(ve(VCC>4,IN1<1.5))
kontak: COM2 NO2 = ve(VCC>4,IN2<1.5)
kontak: COM2 NC2 = degil(ve(VCC>4,IN2<1.5))
direnc: VCC GND = eger(VCC>4,70/max(0.01,(IN1<1.5)+(IN2<1.5)),5000)
yuk: VCC 5mA
cizim: kutu 14,30 60,72 #2f7de1 h=16 SONGLE; kutu 86,30 60,72 #2f7de1 h=16 SONGLE; cip 20,122 14,18; cip 92,122 14,18; isik 56,130 #ff3b30 = ve(VCC>4,IN1<1.5); isik 128,130 #ff3b30 = ve(VCC>4,IN2<1.5)
```

```parca
id: role-4
ad: 4'lü Röle Kartı
en: 4-Channel Relay Board | Each IN pin turns its relay on when LOW. All four on draw about 290 mA: use a separate 5 V supply.
takma: role-4-kanal relay-4 4-kanal-role
kategori: Hareket ve Ses
aciklama: Her IN ucu LOW olunca kendi rölesini çeker. Dördü birden 290 mA kadar çeker, ayrı 5 V kaynak kullan.
besleme: 4.5..5.5
renk: #1a4fa8
genislik: 28
yukseklik: 20
olcu: 75x55x19
agirlik: 57
baglanti: kablolu
ust: NO1 COM1 NC1 NO2 COM2 NC2 NO3 COM3 NC3 NO4 COM4 NC4
alt: GND IN1 IN2 IN3 IN4 VCC
direnc: IN1 VCC = 4700
direnc: IN2 VCC = 4700
direnc: IN3 VCC = 4700
direnc: IN4 VCC = 4700
kontak: COM1 NO1 = ve(VCC>4,IN1<1.5)
kontak: COM1 NC1 = degil(ve(VCC>4,IN1<1.5))
kontak: COM2 NO2 = ve(VCC>4,IN2<1.5)
kontak: COM2 NC2 = degil(ve(VCC>4,IN2<1.5))
kontak: COM3 NO3 = ve(VCC>4,IN3<1.5)
kontak: COM3 NC3 = degil(ve(VCC>4,IN3<1.5))
kontak: COM4 NO4 = ve(VCC>4,IN4<1.5)
kontak: COM4 NC4 = degil(ve(VCC>4,IN4<1.5))
direnc: VCC GND = eger(VCC>4,70/max(0.01,(IN1<1.5)+(IN2<1.5)+(IN3<1.5)+(IN4<1.5)),5000)
yuk: VCC 5mA
cizim: kutu 12,30 60,72 #2f7de1 h=16 SONGLE; kutu 82,30 60,72 #2f7de1 h=16 SONGLE; kutu 152,30 60,72 #2f7de1 h=16 SONGLE; kutu 222,30 60,72 #2f7de1 h=16 SONGLE; isik 42,130 #ff3b30 = ve(VCC>4,IN1<1.5); isik 112,130 #ff3b30 = ve(VCC>4,IN2<1.5); isik 182,130 #ff3b30 = ve(VCC>4,IN3<1.5); isik 252,130 #ff3b30 = ve(VCC>4,IN4<1.5)
```

```parca
id: ssr-modul
ad: Katı Hal Rölesi (G3MB-202P)
en: Solid State Relay (G3MB-202P) | Silent relay for mains (AC) loads up to 2 A. CH1 LOW turns it on. It does not switch DC loads off.
takma: ssr katı-hal-rolesi g3mb-202p
kategori: Hareket ve Ses
aciklama: 2 A'e kadar şebeke (AC) yükleri için sessiz röle. CH1 LOW olunca açılır. DC yükü kapatamaz.
besleme: 4.5..5.5
renk: #1a4fa8
genislik: 10
yukseklik: 14
baglanti: kablolu
ust: L1 L2
alt: VCC GND CH1
direnc: CH1 VCC = 4700
kontak: L1 L2 = ve(VCC>4,CH1<1.5)
yuk: VCC 12mA
cizim: kutu 18,26 84,60 #20242a h=20 G3MB; isik 26,104 #ff3b30 = ve(VCC>4,CH1<1.5)
```

```parca
id: mosfet-d4184
ad: MOSFET Anahtar (D4184)
en: MOSFET Switch (D4184) | Switches DC loads up to 36 V and 15 A with PWM. A 3.3 V board can drive it.
takma: d4184 aod4184
kategori: Hareket ve Ses
aciklama: 36 V ve 15 A'e kadar DC yükü PWM ile anahtarlar. 3,3 V kart da sürebilir.
renk: #b91c1c
genislik: 9
yukseklik: 13
baglanti: kablolu
ust: OUTP/OUT+ OUTN/OUT- VP/VIN+ VN/VIN-
alt: PWM/TRIG GND
direnc: OUTP VP = 0.01
direnc: OUTN VN = eger(PWM>2,0.02,10000000)
direnc: PWM GND = 20000
direnc: VN GND = 1000000
cizim: cip 22,44 24,30 D4184; cip 62,44 24,30 D4184; isik 55,92 #2f7de1 = PWM>2
```

```parca
id: bts7960
ad: Güçlü Motor Sürücü (BTS7960, 43 A)
en: High-Power Motor Driver (BTS7960, 43 A) | Drives one large DC motor both ways. Connect R_EN and L_EN to 5 V, give PWM to RPWM or LPWM.
takma: ibt-2 ibt2 bts-7960
kategori: Hareket ve Ses
aciklama: Tek büyük DC motoru iki yönde sürer. R_EN ve L_EN uçlarını 5 V'a bağla, PWM'i RPWM ya da LPWM ucuna ver.
model: bts7960
besleme: 3..5.5
renk: #17191c
genislik: 16
yukseklik: 18
olcu: 50x50x43
agirlik: 66
baglanti: kablolu
ust: B+ B- M+ M-
alt: RPWM LPWM R_EN L_EN R_IS L_IS VCC GND
direnc: B- GND = 0.01
yuk: VCC 3mA
cizim: metal 30,40 120,70; cip 36,120 30,24 7960; cip 114,120 30,24 7960
```

```parca
id: drv8825
ad: Adım Motor Sürücü (DRV8825)
en: Stepper Driver (DRV8825) | Up to 1/32 microsteps and 2.5 A. Set the current with the trimmer before connecting the motor.
takma: drv-8825
kategori: Hareket ve Ses
aciklama: 1/32 mikro adım ve 2,5 A'e kadar. Motoru bağlamadan önce akımı trimpotla ayarla.
model: a4988
renk: #6d28d9
genislik: 5
olcu: 15.3x20.4x12
agirlik: 3
sol: EN MS1/M0 MS2/M1 MS3/M2 RST SLP STEP DIR
sag: VMOT GND 2B/B2 2A/B1 1A/A1 1B/A2 VDD/FAULT GND
cizim: metal 30,30 10,34; daire 35,76 4 h=2
```

```parca
id: tmc2209
ad: Sessiz Adım Sürücü (TMC2209)
en: Silent Stepper Driver (TMC2209) | Almost silent. MS1 and MS2 LOW: 1/8, both HIGH: 1/16 step. Current and step size can also be set in code over UART. RX and TX are one line on most modules: put 1k between the board's TX and RX.
takma: tmc-2209 tmc2208
kategori: Hareket ve Ses
aciklama: Neredeyse sessiz çalışır. MS1 ve MS2 LOW iken 1/8, ikisi HIGH iken 1/16 adım. Akım ve adım boyu UART üzerinden kodla da ayarlanır. Çoğu modülde RX ile TX tek hattır: kartın TX'i ile RX arasına 1k koy.
model: a4988
renk: #17191c
genislik: 5
olcu: 15.3x20.4x12
agirlik: 3
sol: EN MS1 MS2 RX TX CLK STEP DIR
sag: VMOT GND 2B/B2 2A/B1 1A/A1 1B/A2 VDD/VIO GND
cizim: cip 29,32 12,24 2209; daire 35,76 4 h=2
```

```kutuphane TMCStepper.h TMCStepper
// TMC2209 ayarı: TMC2209Stepper drv(&Serial2, 0.11f, 0) ya da (RX, TX, 0.11f, 0); Serial2.begin(115200, SERIAL_8N1, RX, TX); drv.begin(); toff(5); rms_current(600) mA; microsteps(16); pwm_autoscale(true); en_spreadCycle(false); shaft(true); test_connection() 0 ise tamam. Adres: MS1 + 2*MS2. Adımlar STEP/DIR ile atılır
// en: TMC2209 settings: TMC2209Stepper drv(&Serial2, 0.11f, 0) or (RX, TX, 0.11f, 0); Serial2.begin(115200, SERIAL_8N1, RX, TX); drv.begin(); toff(5); rms_current(600) mA; microsteps(16); pwm_autoscale(true); en_spreadCycle(false); shaft(true); test_connection() is 0 when fine. Address: MS1 + 2*MS2. Steps are still sent with STEP/DIR
#include <SoftwareSerial.h>
class TMC2209Stepper {
  Stream *_s; SoftwareSerial *_w; uint8_t _a; float _r, _k; uint32_t _g, _c, _i, _p;
  uint8_t _crc(uint8_t *d, uint8_t n) { uint8_t c = 0; for (uint8_t i = 0; i < n; i++) { uint8_t v = d[i]; for (uint8_t j = 0; j < 8; j++) { if ((c >> 7) ^ (v & 1)) c = (c << 1) ^ 0x07; else c = c << 1; v = v >> 1; } } return c; }
  void _bas(uint8_t a, float r) { _a = a; _r = r; _k = 0.5; _g = 0x101; _c = 0x10000053; _i = 0x10000; _p = 0xC10D0024; CRCerror = false; }
  void _gonder(uint8_t *d, uint8_t n) { if (_w != NULL) _w->write(d, n); else _s->write(d, n); }
  int _var() { return _w != NULL ? _w->available() : _s->available(); } int _al() { return _w != NULL ? _w->read() : _s->read(); }
  void _yaz(uint8_t r, uint32_t v) { uint8_t d[8]; d[0] = 5; d[1] = _a; d[2] = r | 0x80; d[3] = v >> 24; d[4] = v >> 16; d[5] = v >> 8; d[6] = v; d[7] = _crc(d, 7); _gonder(d, 8); delay(2); }
  uint32_t _oku(uint8_t r) {
    for (uint8_t t = 0; t < 2; t++) { while (_var() > 0) _al(); uint8_t q[4]; q[0] = 5; q[1] = _a; q[2] = r; q[3] = _crc(q, 3); _gonder(q, 4); delay(2); uint8_t d[8]; uint8_t n = 0; uint32_t s = millis();
      while (millis() - s < 6 && n < 8) { int c = _al(); if (c < 0) { delayMicroseconds(100); continue; } if (n == 0 && c != 5) continue; if (n == 1 && c != 0xFF) { n = c == 5 ? 1 : 0; continue; } d[n++] = c; }
      if (n == 8 && _crc(d, 7) == d[7]) { CRCerror = false; return ((uint32_t)d[3] << 24) | ((uint32_t)d[4] << 16) | ((uint32_t)d[5] << 8) | (uint32_t)d[6]; } delay(2); }
    CRCerror = true; return 0; }
  void _bit(uint32_t &v, uint8_t r, uint8_t b, bool h) { if (h) v = v | (1UL << b); else v = v & ~(1UL << b); _yaz(r, v); }
public:
  bool CRCerror;
  TMC2209Stepper(Stream *s, float r, uint8_t a) { _s = s; _w = NULL; _bas(a, r); }
  TMC2209Stepper(uint16_t rx, uint16_t tx, float r, uint8_t a) { _s = NULL; _w = new SoftwareSerial(rx, tx); _bas(a, r); }
  void beginSerial(uint32_t b) { if (_w != NULL) _w->begin(b); }
  void begin() { beginSerial(115200); pdn_disable(true); mstep_reg_select(true); }
  void I_scale_analog(bool b) { _bit(_g, 0, 0, b); } void en_spreadCycle(bool b) { _bit(_g, 0, 2, b); } bool en_spreadCycle() { return (_g >> 2) & 1; } void shaft(bool b) { _bit(_g, 0, 3, b); } bool shaft() { return (_g >> 3) & 1; }
  void pdn_disable(bool b) { _bit(_g, 0, 6, b); } void mstep_reg_select(bool b) { _bit(_g, 0, 7, b); } void multistep_filt(bool b) { _bit(_g, 0, 8, b); }
  void toff(uint8_t v) { _c = (_c & ~0x0FUL) | (v & 15); _yaz(0x6C, _c); } uint8_t toff() { return _oku(0x6C) & 15; }
  void blank_time(uint8_t v) { uint32_t t = v == 16 ? 0 : v == 24 ? 1 : v == 36 ? 2 : 3; _c = (_c & ~(3UL << 15)) | (t << 15); _yaz(0x6C, _c); }
  void vsense(bool b) { _bit(_c, 0x6C, 17, b); } bool vsense() { return (_c >> 17) & 1; } void intpol(bool b) { _bit(_c, 0x6C, 28, b); }
  void mres(uint8_t v) { _c = (_c & ~(15UL << 24)) | ((uint32_t)(v & 15) << 24); _yaz(0x6C, _c); } uint8_t mres() { return (_oku(0x6C) >> 24) & 15; }
  void microsteps(uint16_t m) { uint8_t v = 8; if (m == 0) { mres(8); return; } while (m > 1) { m = m / 2; v--; } mres(v); }
  uint16_t microsteps() { uint8_t v = mres(); return v >= 8 ? 0 : 256 >> v; }
  void irun(uint8_t v) { _i = (_i & ~(31UL << 8)) | ((uint32_t)(v & 31) << 8); _yaz(0x10, _i); } uint8_t irun() { return (_i >> 8) & 31; } void ihold(uint8_t v) { _i = (_i & ~31UL) | (v & 31); _yaz(0x10, _i); } uint8_t ihold() { return _i & 31; } void iholddelay(uint8_t v) { _i = (_i & ~(15UL << 16)) | ((uint32_t)(v & 15) << 16); _yaz(0x10, _i); }
  void rms_current(uint16_t mA) { float h = 32.0 * 1.41421 * mA / 1000.0 * (_r + 0.02); int c = h / 0.325 - 1; if (c < 16) { vsense(true); c = h / 0.180 - 1; } else vsense(false); if (c > 31) c = 31; if (c < 0) c = 0; irun(c); ihold(c * _k); }
  void rms_current(uint16_t mA, float k) { _k = k; rms_current(mA); }
  uint16_t rms_current() { return (float)(irun() + 1) / 32.0 * (vsense() ? 0.180 : 0.325) / (_r + 0.02) / 1.41421 * 1000; }
  void pwm_autoscale(bool b) { _bit(_p, 0x70, 18, b); } void pwm_autograd(bool b) { _bit(_p, 0x70, 19, b); }
  void TPOWERDOWN(uint8_t v) { _yaz(0x11, v); } void TPWMTHRS(uint32_t v) { _yaz(0x13, v); } void TCOOLTHRS(uint32_t v) { _yaz(0x14, v); } void SGTHRS(uint8_t v) { _yaz(0x40, v); }
  uint16_t SG_RESULT() { return _oku(0x41); } uint32_t TSTEP() { return _oku(0x12); } uint8_t IFCNT() { return _oku(0x02); } uint32_t IOIN() { return _oku(0x06); } uint8_t version() { return IOIN() >> 24; } uint32_t GCONF() { return _oku(0); } uint32_t CHOPCONF() { return _oku(0x6C); }
  uint32_t DRV_STATUS() { return _oku(0x6F); } uint16_t cs_actual() { return (DRV_STATUS() >> 16) & 31; } bool stst() { return (DRV_STATUS() >> 31) & 1; } bool stealth() { return (DRV_STATUS() >> 30) & 1; }
  uint8_t test_connection() { uint32_t d = DRV_STATUS(); return d == 0xFFFFFFFFUL ? 1 : d == 0 ? 2 : 0; }
};
```

```parca
id: esc-bldc
ad: Fırçasız Motor ve ESC
en: Brushless Motor and ESC | Drone motor with its driver. Give 1000 µs for 2 seconds first, then 1000-2000 µs throttle with Servo.
takma: bldc esc fircasiz-motor drone-motoru
kategori: Hareket ve Ses
aciklama: Drone motoru ve sürücüsü. Önce 2 saniye 1000 µs ver, sonra Servo ile 1000-2000 µs arası gaz ver.
model: esc-bldc
zemin: yok
genislik: 13
yukseklik: 10
olcu: 60x28x20
agirlik: 80
baglanti: kablolu
sol: SIG GND 5V _ V+ V-
ayar: kv = 1000 rpm/V
ayar: akim = 10 A
ayar: hucre = 3
```

```parca
id: dfplayer
ad: MP3 Çalar (DFPlayer Mini)
en: MP3 Player (DFPlayer Mini) | Plays songs from a memory card. Set how many songs are on the card in the part's settings. Put 1k in series with RX on a 5 V board.
takma: dfplayer-mini mp3 mp3-player
kategori: Hareket ve Ses
aciklama: Hafıza kartındaki şarkıları çalar. Karttaki şarkı sayısını parçanın ayarından ver. 5 V kartta RX'e seri 1k koy.
model: dfplayer
besleme: 3.2..5
renk: #17191c
genislik: 7
olcu: 20.7x20.7x12
agirlik: 5
sol: VCC RX TX DAC_R DAC_I SPK1 GND SPK2
sag: BUSY USB- USB+ ADKEY2 ADKEY1 IO2 GND IO1
ayar: dosya = 10
yuk: VCC 20mA
cizim: metal 35,44 18,46 SD; cip 36,18 16,16
```

```kutuphane DFRobotDFPlayerMini.h DFRobotDFPlayerMini
// MP3: DFRobotDFPlayerMini mp3, begin(seri), volume(0-30), play(n), next, previous, pause, start, loop(n), stop, readState, available, readType
// en: MP3: DFRobotDFPlayerMini mp3, begin(serial), volume(0-30), play(n), next, previous, pause, start, loop(n), stop, readState, available, readType
#define DFPLAYER_DEVICE_SD 2
#define DFPLAYER_EQ_NORMAL 0
#define DFPLAYER_EQ_POP 1
#define DFPLAYER_EQ_ROCK 2
#define DFPLAYER_EQ_BASS 5
enum { TimeOut = 0, WrongStack = 1, DFPlayerCardInserted = 2, DFPlayerCardRemoved = 3, DFPlayerCardOnline = 4, DFPlayerPlayFinished = 5, DFPlayerError = 6 };
class DFRobotDFPlayerMini {
  Stream *s; uint8_t b[10]; uint8_t n; uint8_t tip; uint16_t par; uint8_t kom; bool dolu; uint8_t ses;
  void _g(uint8_t c, uint16_t p) { byte k[10] = {0x7E, 0xFF, 6, c, 0, (byte)(p >> 8), (byte)(p & 0xFF), 0, 0, 0xEF}; uint16_t t = 0; for (int i = 1; i < 7; i++) t += k[i]; t = 0 - t; k[7] = t >> 8; k[8] = t & 0xFF; s->write(k, 10); delay(30); }
  bool _o() { while (s->available()) { uint8_t c = s->read(); if (n == 0 && c != 0x7E) continue; b[n++] = c; if (n < 10) continue; n = 0; if (b[9] != 0xEF) continue; kom = b[3]; par = ((uint16_t)b[5] << 8) | b[6]; tip = kom == 0x3D ? 5 : kom == 0x3F ? 4 : kom == 0x40 ? 6 : 255; return true; } return false; }
  bool _bek(uint8_t c, uint16_t ms) { uint32_t a = millis(); while (millis() - a < ms) { if (_o()) { if (c == 0 || kom == c) return true; } else delay(2); } return false; }
  int _s(uint8_t c, uint16_t p = 0) { while (_o()) { } _g(c, p); return _bek(c, 500) ? (int)par : -1; }
public:
  DFRobotDFPlayerMini() { s = 0; n = 0; dolu = false; ses = 20; tip = 0; par = 0; kom = 0; }
  bool begin(Stream &q, bool ack = true, bool r = true) { s = &q; _g(0x0C, 0); return _bek(0x3F, 2000); }
  bool available() { if (_o() && tip != 255) { dolu = true; return true; } return false; } uint8_t readType() { return tip; } uint16_t read() { return par; } void setTimeOut(unsigned long t) { }
  void next() { _g(0x01, 0); } void previous() { _g(0x02, 0); } void play(int k = 1) { _g(0x03, k); } void volumeUp() { _g(0x04, 0); } void volumeDown() { _g(0x05, 0); } void volume(uint8_t v) { _g(0x06, v); } void EQ(uint8_t e) { _g(0x07, e); } void loop(int k) { _g(0x08, k); } void outputDevice(uint8_t d) { _g(0x09, d); delay(200); } void reset() { _g(0x0C, 0); } void start() { _g(0x0D, 0); } void pause() { _g(0x0E, 0); } void stop() { _g(0x16, 0); } void playFolder(uint8_t k, uint8_t f) { _g(0x0F, ((uint16_t)k << 8) | f); } void playMp3Folder(int f) { _g(0x12, f); }
  int readState() { int v = _s(0x42); return v < 0 ? -1 : v & 0xFF; } int readVolume() { return _s(0x43); } int readFileCounts() { return _s(0x48); } int readCurrentFileNumber() { return _s(0x4C); }
};
```

```parca
id: pcf8574
ad: 8'li Pin Çoğaltıcı (PCF8574)
en: 8-Pin Expander (PCF8574) | Adds 8 pins over I2C. Its outputs only pull LOW strongly: connect LEDs from VCC to the pin.
takma: pcf8574t pin-cogaltici
kategori: Haberleşme
aciklama: I2C ile 8 pin ekler. Çıkışları yalnız LOW yönünde güçlüdür: LED'i VCC ile pin arasına bağla.
model: pcf8574
besleme: 2.5..5.5
renk: #1d4ed8
genislik: 11
yukseklik: 12
sol: VCC GND SDA SCL
ust: P0 P1 P2 P3 P4 P5 P6 P7 INT
ayar: adres = 0x20
yuk: VCC 1mA
cizim: cip 46,48 40,24 PCF8574
```

```kutuphane PCF8574.h PCF8574
// PCF8574 (Rob Tillaart): PCF8574 g(0x20), begin, write(pin, HIGH), read(pin), write8, read8, toggle
// en: PCF8574 (Rob Tillaart): PCF8574 g(0x20), begin, write(pin, HIGH), read(pin), write8, read8, toggle
#include <Wire.h>
class PCF8574 {
  uint8_t _a, _d;
public:
  PCF8574(uint8_t a = 0x20) { _a = a; _d = 0xFF; }
  bool begin(uint8_t v = 0xFF) { Wire.begin(); if (!isConnected()) return false; write8(v); return true; } bool isConnected() { Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  uint8_t read8() { if (Wire.requestFrom(_a, (uint8_t)1) != 1) return 0; return Wire.read(); } uint8_t read(uint8_t p) { return (read8() >> p) & 1; } uint8_t readButton(uint8_t p) { uint8_t e = _d; write8(e | (1 << p)); uint8_t r = read(p); write8(e); return r; }
  void write8(uint8_t v) { _d = v; Wire.beginTransmission(_a); Wire.write(v); Wire.endTransmission(); } void write(uint8_t p, uint8_t v) { if (v) _d |= (1 << p); else _d &= ~(1 << p); write8(_d); } void toggle(uint8_t p) { _d ^= (1 << p); write8(_d); } uint8_t valueOut() { return _d; }
};
```

```parca
id: mcp23017
ad: 16'lı Pin Çoğaltıcı (MCP23017)
en: 16-Pin Expander (MCP23017) | Adds 16 real input/output pins over I2C. Up to 25 mA per pin.
takma: mcp23x17 cjmcu-2317
kategori: Haberleşme
aciklama: I2C ile 16 gerçek giriş çıkış pini ekler. Pin başına 25 mA'e kadar.
model: mcp23017
besleme: 1.8..5.5
renk: #6d28d9
genislik: 11
yukseklik: 14
sol: VCC GND SCL SDA RST
ust: PA0 PA1 PA2 PA3 PA4 PA5 PA6 PA7
alt: PB0 PB1 PB2 PB3 PB4 PB5 PB6 PB7
ayar: adres = 0x20
yuk: VCC 1mA
cizim: cip 48,56 44,26 MCP23017
```

```kutuphane Adafruit_MCP23X17.h Adafruit MCP23017 Arduino Library
// MCP23017: Adafruit_MCP23X17 g, begin_I2C(0x20), pinMode(0-15, INPUT_PULLUP), digitalWrite, digitalRead, readGPIOAB, writeGPIOAB
// en: MCP23017: Adafruit_MCP23X17 g, begin_I2C(0x20), pinMode(0-15, INPUT_PULLUP), digitalWrite, digitalRead, readGPIOAB, writeGPIOAB
#include <Wire.h>
void _mcpMod(uint8_t p, uint8_t m) { pinMode(p, m); }
class Adafruit_MCP23X17 {
  uint8_t _a;
  uint8_t _r(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); Wire.endTransmission(); Wire.requestFrom(_a, (uint8_t)1); return Wire.read(); }
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  void _b(uint8_t r, uint8_t p, bool v) { uint8_t k = r + (p > 7 ? 1 : 0); uint8_t d = _r(k); if (v) d |= 1 << (p & 7); else d &= ~(1 << (p & 7)); _w(k, d); }
public:
  Adafruit_MCP23X17() { _a = 0x20; }
  bool begin_I2C(uint8_t a = 0x20) { _a = a; Wire.begin(); Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  void pinMode(uint8_t p, uint8_t m) { _b(0x00, p, m != OUTPUT); _b(0x0C, p, m == INPUT_PULLUP); }
  void digitalWrite(uint8_t p, uint8_t v) { _b(0x14, p, v); } uint8_t digitalRead(uint8_t p) { return (_r(0x12 + (p > 7 ? 1 : 0)) >> (p & 7)) & 1; }
  uint8_t readGPIOA() { return _r(0x12); } uint8_t readGPIOB() { return _r(0x13); } uint16_t readGPIOAB() { uint16_t v = _r(0x13); return (v << 8) | _r(0x12); } void writeGPIOA(uint8_t v) { _w(0x14, v); } void writeGPIOB(uint8_t v) { _w(0x15, v); } void writeGPIOAB(uint16_t v) { _w(0x14, v & 0xFF); _w(0x15, v >> 8); }
};
```

```parca
id: tca9548a
ad: I2C Çoklayıcı (TCA9548A)
en: I2C Multiplexer (TCA9548A) | Lets you use up to eight sensors with the same address. Write 1 << channel to address 0x70 to choose one.
takma: i2c-coklayici tca9548
kategori: Haberleşme
aciklama: Aynı adresli sekiz sensörü birlikte kullandırır. Kolu seçmek için 0x70 adresine 1 << kanal yaz.
model: tca9548a
besleme: 1.8..5.5
renk: #1d4ed8
genislik: 11
yukseklik: 13
sol: VCC GND SDA SCL RST
ust: SD0 SC0 SD1 SC1 SD2 SC2 SD3 SC3
alt: SD4 SC4 SD5 SC5 SD6 SC6 SD7 SC7
ayar: adres = 0x70
yuk: VCC 1mA
cizim: cip 50,52 40,26 TCA9548A
```

```parca
id: at24c32
ad: EEPROM Hafıza (AT24C32)
en: EEPROM Memory (AT24C32) | 4 KB of memory that keeps its data without power. Wait 5 ms after each write.
takma: at24c256 eeprom-modul 24c32
kategori: Haberleşme
aciklama: Elektrik kesilince silinmeyen 4 KB hafıza. Her yazmadan sonra 5 ms bekle.
model: at24c32
besleme: 1.8..5.5
renk: #1d4ed8
genislik: 5
yukseklik: 8
alt: VCC GND SCL SDA
ayar: adres = 0x50
ayar: kapasite = 32 Kbit
yuk: VCC 1mA
cizim: cip 24,26 22,18 24C32
```

```parca
id: breadboard-guc
ad: Breadboard Güç Kartı (MB102)
en: Breadboard Power Board (MB102) | Makes 5 V and 3.3 V from a 7-12 V adapter. Up to 700 mA in total.
takma: mb102 yx-mb102 breadboard-power
kategori: Güç
aciklama: 7-12 V adaptörden 5 V ve 3,3 V üretir. Toplam 700 mA'e kadar.
besleme: 6.5..12
renk: #17191c
genislik: 11
yukseklik: 13
baglanti: kablolu
ust: VIN GND
alt: 5V GND _ GND 3V3
kaynak: 5V = eger(VIN>6.3,5,0)
kaynak: 3V3 = eger(VIN>6.3,3.3,0)
yuk: VIN 5mA
cizim: kutu 14,30 34,34 #1b1d20 h=11; cip 60,34 16,14 5V; cip 88,34 16,14 3.3V; metal 60,62 40,16 USB; isik 66,92 #2ecc55 = VIN>6.3
```

```parca
id: mini560
ad: 5 V Düşürücü (Mini560, 5 A)
en: 5 V Step-Down (Mini560, 5 A) | Makes a steady 5 V from 7-20 V and wastes little heat. Good for servos and Raspberry Pi.
takma: buck-5v mini-560
kategori: Güç
aciklama: 7-20 V'tan az ısınarak sabit 5 V üretir. Servo ve Raspberry Pi için uygundur.
besleme: 7..20
verim: 0.93
renk: #17191c
genislik: 6
yukseklik: 10
alt: VIN GND OUT/VOUT GND
kaynak: OUT = eger(VIN>6.5,5,0)
yuk: VIN 1mA
cizim: metal 24,20 32,32 4R7; cip 32,60 16,14
```

```parca
id: xl6009
ad: Yükseltici (XL6009, ayarlı)
en: Step-Up (XL6009, adjustable) | Raises 3.5-30 V to the voltage you set, up to 35 V. The output must be higher than the input.
takma: boost-xl6009
kategori: Güç
aciklama: 3,5-30 V'u ayarladığın gerilime yükseltir, en çok 35 V. Çıkış girişten yüksek olmalıdır.
besleme: 3.5..30
verim: 0.9
renk: #1d4ed8
genislik: 9
yukseklik: 16
olcu: 43x21x14
agirlik: 11
baglanti: kablolu
ust: VIN GND
alt: OUT/OUT+ GND
ayar: gerilim = 12 V
kaynak: OUT = eger(VIN>3.4,max(VIN-0.4,min(35,gerilim)),0)
yuk: VIN 5mA
cizim: daire 32,60 16 h=10; daire 78,60 16 h=10; kutu 24,88 24,24 #20242a h=8; kutu 66,88 24,12 #2f7de1 h=10; cip 56,30 20,18 6009
```

```parca
id: kapi-kilidi
ad: Elektrikli Kapı Kilidi (12 V)
en: Electric Door Lock (12 V) | Solenoid lock. Drive it through a relay or MOSFET and add a diode across it.
takma: solenoid-kilit selenoid-kilit door-lock
kategori: Hareket ve Ses
aciklama: Bobinli kilit. Röle ya da MOSFET ile sür, uçlarına ters diyot koy.
model: yuk
zemin: yok
genislik: 10
yukseklik: 9
olcu: 54x42x28
agirlik: 150
baglanti: kablolu
alt: 1/+ 2/-
ayar: gerilim = 12
ayar: akim = 0.6
cizim: metal 10,10 80,56; metal 90,28 22,20; yazi 50,42 12V #3a3f47
```

```parca
id: peltier
ad: Peltier Soğutucu (TEC1-12706)
en: Peltier Cooler (TEC1-12706) | One side cools, the other heats. Draws up to 6 A at 12 V and must have a heatsink.
takma: tec1-12706 termoelektrik
kategori: Hareket ve Ses
aciklama: Bir yüzü soğur, öteki ısınır. 12 V'ta 6 A'e kadar çeker, soğutucusuz çalıştırılmaz.
model: yuk
zemin: yok
genislik: 12
yukseklik: 12
olcu: 40x40x3.8
agirlik: 22
baglanti: kablolu
alt: 1/+ 2/-
ayar: gerilim = 12
ayar: akim = 6
cizim: kutu 10,4 120,92 #eceff2 h=3.8 TEC1-12706
```
