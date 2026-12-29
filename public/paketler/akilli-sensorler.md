---
ad: Akıllı Sensörler
surum: 1.0.0
aciklama: Renk, temassız sıcaklık, karbondioksit, ivme, pusula, akım, toz, lidar, su akışı ve kalp ritmi
en: Smart Sensors | Colour, contactless temperature, carbon dioxide, acceleration, compass, current, dust, lidar, water flow and heart rhythm
---

```parca
id: tcs34725
ad: Renk Sensörü (TCS34725)
en: Colour Sensor (TCS34725) | Measures the red, green and blue share of the light in front of it.
takma: renk-sensoru color-sensor
kategori: Sensörler
aciklama: Önündeki rengin kırmızı, yeşil ve mavi payını ölçer.
besleme: 3..5.5
renk: #17191c
genislik: 7
yukseklik: 8
olcu: 20.4x20.4x3
agirlik: 3
alt: VCC/VIN GND SDA SCL INT LED
i2c: 0x29 maske=0x1f
surgu: kirmizi 0..255 = 200
surgu: yesil 0..255 = 60
surgu: mavi 0..255 = 40
yazmac: 0x12 = 0x44
yazmac: 0x13 = 1
yazmac: 0x14:2k = eger(r0%4==3,min(65535,(256-r1)*min(1024,(kirmizi+yesil+mavi)/6*pow(4,rf%4))),0)
yazmac: 0x16:2k = eger(r0%4==3,min(65535,(256-r1)*min(1024,kirmizi/6*pow(4,rf%4))),0)
yazmac: 0x18:2k = eger(r0%4==3,min(65535,(256-r1)*min(1024,yesil/6*pow(4,rf%4))),0)
yazmac: 0x1A:2k = eger(r0%4==3,min(65535,(256-r1)*min(1024,mavi/6*pow(4,rf%4))),0)
yuk: VCC 20mA
cizim: cip 38,28 14,14; daire 24,35 5 #f5f3d7 h=1; daire 66,35 5 #f5f3d7 h=1; yazi 45,20 TCS34725
```

```kutuphane Adafruit_TCS34725.h Adafruit TCS34725
// Renk sensörü: Adafruit_TCS34725 s(TCS34725_INTEGRATIONTIME_50MS, TCS34725_GAIN_4X), begin, getRawData(&r,&g,&b,&c), getRGB(&r,&g,&b), calculateLux, calculateColorTemperature
// en: Colour sensor: Adafruit_TCS34725 s(TCS34725_INTEGRATIONTIME_50MS, TCS34725_GAIN_4X), begin, getRawData(&r,&g,&b,&c), getRGB(&r,&g,&b), calculateLux, calculateColorTemperature
#include <Wire.h>
#define TCS34725_INTEGRATIONTIME_2_4MS 0xFF
#define TCS34725_INTEGRATIONTIME_24MS 0xF6
#define TCS34725_INTEGRATIONTIME_50MS 0xEB
#define TCS34725_INTEGRATIONTIME_101MS 0xD5
#define TCS34725_INTEGRATIONTIME_154MS 0xC0
#define TCS34725_INTEGRATIONTIME_300MS 0x83
#define TCS34725_INTEGRATIONTIME_614MS 0x00
#define TCS34725_GAIN_1X 0
#define TCS34725_GAIN_4X 1
#define TCS34725_GAIN_16X 2
#define TCS34725_GAIN_60X 3
class Adafruit_TCS34725 {
  uint8_t _a, _it, _g; bool ok;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(0x80 | r); Wire.write(v); Wire.endTransmission(); }
  uint16_t _r(uint8_t r, uint8_t n) { Wire.beginTransmission(_a); Wire.write(0x80 | r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(_a, n); uint16_t v = Wire.read(); if (n > 1) v |= (uint16_t)Wire.read() << 8; return v; }
public:
  Adafruit_TCS34725(uint8_t it = 0xFF, uint8_t g = 0) { _it = it; _g = g; _a = 0x29; ok = false; }
  bool begin(uint8_t a = 0x29) { _a = a; Wire.begin(); uint8_t k = _r(0x12, 1); if (k != 0x44 && k != 0x4D) return false; ok = true; setIntegrationTime(_it); setGain(_g); enable(); return true; }
  void setIntegrationTime(uint8_t t) { _it = t; _w(0x01, t); } void setGain(uint8_t g) { _g = g; _w(0x0F, g); } void enable() { _w(0x00, 1); delay(3); _w(0x00, 3); delay((256 - _it) * 12 / 5 + 1); } void disable() { _w(0x00, 0); } void setInterrupt(bool b) { }
  void getRawData(uint16_t *r, uint16_t *g, uint16_t *b, uint16_t *c) { if (!ok) begin(); *c = _r(0x14, 2); *r = _r(0x16, 2); *g = _r(0x18, 2); *b = _r(0x1A, 2); delay((256 - _it) * 12 / 5 + 1); }
  void getRGB(float *r, float *g, float *b) { uint16_t x, y, z, c; getRawData(&x, &y, &z, &c); if (c == 0) { *r = 0; *g = 0; *b = 0; return; } *r = (float)x / c * 255.0; *g = (float)y / c * 255.0; *b = (float)z / c * 255.0; }
  uint16_t calculateLux(uint16_t r, uint16_t g, uint16_t b) { float l = -0.32466 * r + 1.57837 * g - 0.73191 * b; return l < 0 ? 0 : (uint16_t)l; }
  uint16_t calculateColorTemperature(uint16_t r, uint16_t g, uint16_t b) { if (r == 0 && g == 0 && b == 0) return 0; float X = -0.14282 * r + 1.54924 * g - 0.95641 * b; float Y = -0.32466 * r + 1.57837 * g - 0.73191 * b; float Z = -0.68202 * r + 0.77073 * g + 0.56332 * b; float t = X + Y + Z; float n = (X / t - 0.3320) / (0.1858 - Y / t); return (uint16_t)(449.0 * n * n * n + 3525.0 * n * n + 6823.3 * n + 5520.33); }
};
```

```parca
id: tcs3200
ad: Renk Sensörü (TCS3200)
en: Colour Sensor (TCS3200) | S2 and S3 choose the colour, OUT gives a frequency that rises with it. Read it with pulseIn.
takma: tcs230 gy-31
kategori: Sensörler
aciklama: S2 ve S3 ile renk seçilir, OUT o renk arttıkça yükselen frekans verir. pulseIn ile okunur.
besleme: 2.7..5.5
renk: #17191c
genislik: 9
yukseklik: 12
alt: VCC GND S0 S1 S2 S3 OUT OE
surgu: kirmizi 0..255 = 200
surgu: yesil 0..255 = 60
surgu: mavi 0..255 = 40
darbe: OUT = eger(OE>VCC/2,0,(200+230*eger(S2<VCC/2,eger(S3<VCC/2,kirmizi,mavi),eger(S3<VCC/2,(kirmizi+yesil+mavi)/3,yesil)))*eger(S0>VCC/2,eger(S1>VCC/2,1,0.2),eger(S1>VCC/2,0.02,0)))
yuk: VCC 25mA
cizim: cip 44,36 22,22; daire 24,30 7 #f5f3d7 h=5; daire 86,30 7 #f5f3d7 h=5; daire 24,72 7 #f5f3d7 h=5; daire 86,72 7 #f5f3d7 h=5
```

```parca
id: mlx90614
ad: Temassız Sıcaklık (MLX90614)
en: Contactless Temperature (MLX90614) | Measures the surface temperature of an object from a distance with infrared light.
takma: gy-906 temassiz-sicaklik kizilotesi-termometre
kategori: Sensörler
aciklama: Bir cismin yüzey sıcaklığını kızılötesi ışıkla uzaktan ölçer.
besleme: 3..5.5
renk: #6d28d9
genislik: 4
yukseklik: 7
olcu: 11x17x6
agirlik: 2
alt: VCC/VIN GND SCL SDA
i2c: 0x5A kelime
surgu: cisim -40..380 = 36.5 °C
surgu: ortam -40..125 = 24 °C
yazmac: 0x06:2k = (ortam+273.15)/0.02
yazmac: 0x07:2k = (cisim+273.15)/0.02
yazmac: 0x24:2k = 65535
yuk: VCC 2mA
cizim: daire 30,30 15 h=4; daire 30,30 7 #20242a h=4.2
```

```kutuphane Adafruit_MLX90614.h Adafruit MLX90614 Library
// Temassız sıcaklık: begin, readObjectTempC, readAmbientTempC, readObjectTempF, readAmbientTempF
// en: Contactless temperature: begin, readObjectTempC, readAmbientTempC, readObjectTempF, readAmbientTempF
#include <Wire.h>
class Adafruit_MLX90614 {
  uint8_t _a;
  double _t(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission(false) != 0) return NAN; if (Wire.requestFrom(_a, (uint8_t)3) != 3) return NAN; uint16_t v = Wire.read(); v |= (uint16_t)Wire.read() << 8; Wire.read(); if (v == 0) return NAN; return v * 0.02 - 273.15; }
public:
  Adafruit_MLX90614() { _a = 0x5A; }
  bool begin(uint8_t a = 0x5A) { _a = a; Wire.begin(); Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  double readObjectTempC() { return _t(0x07); } double readAmbientTempC() { return _t(0x06); } double readObjectTempF() { return _t(0x07) * 9.0 / 5.0 + 32.0; } double readAmbientTempF() { return _t(0x06) * 9.0 / 5.0 + 32.0; } double readEmissivity() { return 1.0; }
};
```

```parca
id: veml7700
ad: Işık Şiddeti (VEML7700)
en: Light Level (VEML7700) | Measures light from darkness to sunlight in lux.
takma: gy-veml7700
kategori: Sensörler
aciklama: Karanlıktan güneş ışığına kadar aydınlığı lux olarak ölçer.
besleme: 2.5..5.5
renk: #17191c
genislik: 5
yukseklik: 7
alt: VCC/VIN 3Vo GND SCL SDA
i2c: 0x10 kelime
surgu: isik 0..120000 = 350 lux
yazmac: 0x04:2k = eger(bit(r0,8),0,min(65535,isik/(0.0576*eger(bit(r0,4),8,1)*(1-0.5*bit(r0,3)*bit(r0,4))*(1-0.5*bit(r0,3)*(1-bit(r0,4))))))
yazmac: 0x05:2k = eger(bit(r0,8),0,min(65535,isik/(0.0576*eger(bit(r0,4),8,1)*(1-0.5*bit(r0,3)*bit(r0,4))*(1-0.5*bit(r0,3)*(1-bit(r0,4))))))
yuk: VCC 1mA
cizim: cip 26,24 18,10; yazi 35,18 VEML7700
```

```kutuphane Adafruit_VEML7700.h Adafruit VEML7700 Library
// Işık şiddeti: begin, readLux, readWhite, readALS, setGain(VEML7700_GAIN_1_8), setIntegrationTime(VEML7700_IT_100MS). Benzetimde ölçüm süresi hep 100 ms sayılır
// en: Light level: begin, readLux, readWhite, readALS, setGain(VEML7700_GAIN_1_8), setIntegrationTime(VEML7700_IT_100MS). The simulation always uses 100 ms
#include <Wire.h>
#define VEML7700_GAIN_1 0
#define VEML7700_GAIN_2 1
#define VEML7700_GAIN_1_8 2
#define VEML7700_GAIN_1_4 3
#define VEML7700_IT_100MS 0
#define VEML_LUX_NORMAL 0
#define VEML_LUX_CORRECTED 1
#define VEML_LUX_AUTO 2
class Adafruit_VEML7700 {
  uint8_t g; bool ac;
  void _y() { uint16_t v = ((uint16_t)g << 11) | (ac ? 0 : 1); Wire.beginTransmission(0x10); Wire.write(0x00); Wire.write(v & 0xFF); Wire.write(v >> 8); Wire.endTransmission(); delay(5); }
  uint16_t _r(uint8_t r) { Wire.beginTransmission(0x10); Wire.write(r); if (Wire.endTransmission(false) != 0) return 0; Wire.requestFrom(0x10, 2); uint16_t v = Wire.read(); return v | ((uint16_t)Wire.read() << 8); }
public:
  Adafruit_VEML7700() { g = 2; ac = false; }
  bool begin() { Wire.begin(); Wire.beginTransmission(0x10); if (Wire.endTransmission() != 0) return false; ac = true; g = 2; _y(); return true; }
  void enable(bool b) { ac = b; _y(); } void setGain(uint8_t k) { g = k & 3; _y(); } uint8_t getGain() { return g; } void setIntegrationTime(uint8_t t, bool b = true) { } uint8_t getIntegrationTime() { return 0; }
  uint16_t readALS() { delay(100); return _r(0x04); } uint16_t readWhite() { return _r(0x05); }
  float getResolution() { return 0.0576 * (g == 0 ? 1.0 : g == 1 ? 0.5 : g == 2 ? 8.0 : 4.0); }
  float readLux(uint8_t m = 0) { return readALS() * getResolution(); }
};
```

```parca
id: adxl345
ad: İvmeölçer (ADXL345)
en: Accelerometer (ADXL345) | Three-axis acceleration and tilt.
takma: gy-291
kategori: Sensörler
aciklama: Üç eksende ivme ve eğim ölçer.
besleme: 2.5..5.5
renk: #1d4ed8
genislik: 7
yukseklik: 8
olcu: 20.3x15.6x3
agirlik: 2
alt: GND VCC CS INT1 INT2 SDO SDA SCL
i2c: 0x53
surgu: yatis -90..90 = 0 °
surgu: yunuslama -90..90 = 0 °
yazmac: 0x00 = 0xE5
yazmac: 0x32:2k = 256*sin(yunuslama/57.2958)*bit(r2d,3)
yazmac: 0x34:2k = 256*sin(yatis/57.2958)*cos(yunuslama/57.2958)*bit(r2d,3)
yazmac: 0x36:2k = 256*cos(yatis/57.2958)*cos(yunuslama/57.2958)*bit(r2d,3)
yuk: VCC 1mA
cizim: cip 36,26 18,12 345; yazi 45,20 ADXL345
```

```kutuphane Adafruit_ADXL345_U.h Adafruit ADXL345
// İvmeölçer: Adafruit_ADXL345_Unified ivme(12345), begin, setRange(ADXL345_RANGE_16_G), getEvent(&e) → e.acceleration.x/y/z (m/s²)
// en: Accelerometer: Adafruit_ADXL345_Unified accel(12345), begin, setRange(ADXL345_RANGE_16_G), getEvent(&e) → e.acceleration.x/y/z (m/s²)
#include <Wire.h>
#include <Adafruit_Sensor.h>
#define ADXL345_RANGE_2_G 0
#define ADXL345_RANGE_4_G 1
#define ADXL345_RANGE_8_G 2
#define ADXL345_RANGE_16_G 3
#define ADXL345_DATARATE_100_HZ 10
class Adafruit_ADXL345_Unified {
  uint8_t _a, _k;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  int16_t _r(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); v |= (uint16_t)Wire.read() << 8; return (int16_t)v; }
public:
  Adafruit_ADXL345_Unified(int32_t n = -1) { _a = 0x53; _k = 0; }
  bool begin(uint8_t a = 0x53) { _a = a; Wire.begin(); Wire.beginTransmission(_a); Wire.write(0x00); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(_a, (uint8_t)1); if (Wire.read() != 0xE5) return false; _w(0x2D, 0x08); return true; }
  void setRange(uint8_t r) { _k = r; _w(0x31, 0x08 | r); } uint8_t getRange() { return _k; } void setDataRate(uint8_t r) { _w(0x2C, r); } uint8_t getDeviceID() { return 0xE5; }
  int16_t getX() { return _r(0x32); } int16_t getY() { return _r(0x34); } int16_t getZ() { return _r(0x36); }
  bool getEvent(sensors_event_t *e) { e->acceleration.x = getX() * 0.004 * 9.80665; e->acceleration.y = getY() * 0.004 * 9.80665; e->acceleration.z = getZ() * 0.004 * 9.80665; return true; }
};
```

```parca
id: adxl335
ad: Analog İvmeölçer (ADXL335)
en: Analog Accelerometer (ADXL335) | Three-axis tilt as three analog voltages. Runs on 3.3 V.
takma: gy-61
kategori: Sensörler
aciklama: Üç eksendeki eğimi üç analog gerilimle verir. 3,3 V ile çalışır.
besleme: 1.8..3.6
renk: #1d4ed8
genislik: 5
yukseklik: 7
alt: VCC XOUT YOUT ZOUT GND
surgu: yatis -90..90 = 0 °
surgu: yunuslama -90..90 = 0 °
cikis: XOUT = VCC*(0.5+0.1*sin(yunuslama/57.2958))
cikis: YOUT = VCC*(0.5+0.1*sin(yatis/57.2958)*cos(yunuslama/57.2958))
cikis: ZOUT = VCC*(0.5+0.1*cos(yatis/57.2958)*cos(yunuslama/57.2958))
yuk: VCC 1mA
cizim: cip 26,24 18,18 335
```

```parca
id: qmc5883l
ad: Pusula (QMC5883L)
en: Compass (QMC5883L) | Finds direction from the earth's magnetic field.
takma: gy-271 hmc5883l pusula
kategori: Sensörler
aciklama: Dünyanın manyetik alanından yönü bulur.
besleme: 3..5.5
renk: #1d4ed8
genislik: 5
yukseklik: 6
olcu: 14.5x13.6x3
agirlik: 1
alt: VCC GND SCL SDA DRDY
i2c: 0x0D
surgu: yon 0..359 = 45 °
yazmac: 0x00:2k = 3000*cos(yon/57.2958)*bit(r9,0)
yazmac: 0x02:2k = 3000*sin(yon/57.2958)*bit(r9,0)
yazmac: 0x04:2k = -4000*bit(r9,0)
yazmac: 0x06 = 1
yazmac: 0x0D = 0xFF
yuk: VCC 2mA
cizim: cip 28,20 14,14 5883
```

```kutuphane QMC5883LCompass.h QMC5883LCompass
// Pusula: init, read, getAzimuth (derece), getX/getY/getZ, getDirection
// en: Compass: init, read, getAzimuth (degrees), getX/getY/getZ, getDirection
#include <Wire.h>
class QMC5883LCompass {
  int x, y, z; uint8_t _a;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  int _s() { uint16_t v = Wire.read(); v |= (uint16_t)Wire.read() << 8; return (int16_t)v; }
public:
  QMC5883LCompass() { _a = 0x0D; x = 0; y = 0; z = 0; }
  void setADDR(uint8_t a) { _a = a; } void init() { Wire.begin(); _w(0x0B, 0x01); _w(0x09, 0x1D); } void setMode(uint8_t a, uint8_t b, uint8_t c, uint8_t d) { _w(0x09, a | b | c | d); } void setSmoothing(uint8_t n, bool b) { } void setCalibration(int a, int b, int c, int d, int e, int f) { }
  void read() { Wire.beginTransmission(_a); Wire.write(0x00); if (Wire.endTransmission() != 0) return; Wire.requestFrom(_a, (uint8_t)6); x = _s(); y = _s(); z = _s(); }
  int getX() { return x; } int getY() { return y; } int getZ() { return z; }
  int getAzimuth() { int h = round(atan2((double)y, (double)x) * 180.0 / PI); return h % 360; }
  uint8_t getBearing(int a) { double b = (a < 0 ? a + 360 : a) / 22.5; int k = b; if (b - k >= 0.5) k++; return k % 16; }
  void getDirection(char *d, int a) { const char *n = "  NNNE NEENE  EESE SESSE  SSSW SWWSW  WWNW NWNNW"; uint8_t k = getBearing(a); for (int i = 0; i < 3; i++) d[i] = n[k * 3 + i]; }
};
```

```parca
id: ina226
ad: Akım ve Güç Ölçer (INA226)
en: Current and Power Meter (INA226) | Measures the real current through VINP to VINN and the voltage on VBUS. Up to 36 V.
takma: gy-226
kategori: Ölçüm
aciklama: VINP'den VINN'e geçen gerçek akımı ve VBUS gerilimini ölçer. 36 V'a kadar.
besleme: 2.7..5.5
renk: #17191c
genislik: 7
yukseklik: 9
alt: VCC GND SCL SDA ALE VBUS VINN/IN- VINP/IN+
i2c: 0x40 kelime
direnc: VINP VINN = 0.1
yazmac: 0x00 = 0x4127
yazmac: 0x01 = (VINP-VINN)/0.0000025
yazmac: 0x02 = max(0,VBUS)/0.00125
yazmac: 0xFE = 0x5449
yazmac: 0xFF = 0x2260
yuk: VCC 1mA
cizim: cip 36,34 18,14 226; metal 60,20 20,10 R100
```

```kutuphane INA226.h INA226
// Akım ve güç: INA226 ina(0x40), begin, setMaxCurrentShunt(0.8, 0.1), getBusVoltage (V), getCurrent_mA, getPower_mW, getShuntVoltage_mV
// en: Current and power: INA226 ina(0x40), begin, setMaxCurrentShunt(0.8, 0.1), getBusVoltage (V), getCurrent_mA, getPower_mW, getShuntVoltage_mV
#include <Wire.h>
class INA226 {
  uint8_t _a; float _r;
  uint16_t _o(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); return (v << 8) | Wire.read(); }
public:
  INA226(uint8_t a) { _a = a; _r = 0; }
  bool begin() { Wire.begin(); return isConnected(); } bool isConnected() { Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  int setMaxCurrentShunt(float a = 0.8, float r = 0.1, bool n = true) { if (r < 0.001 || a * r > 0.08192) return 0x8000; _r = r; return 0; } bool isCalibrated() { return _r > 0; } bool setAverage(uint8_t n = 0) { return true; } void waitConversionReady() { delay(2); }
  float getBusVoltage() { return _o(0x02) * 0.00125; } float getShuntVoltage() { return (int16_t)_o(0x01) * 0.0000025; } float getShuntVoltage_mV() { return getShuntVoltage() * 1000.0; }
  float getCurrent() { return _r > 0 ? getShuntVoltage() / _r : 0; } float getCurrent_mA() { return getCurrent() * 1000.0; } float getPower() { return getCurrent() * getBusVoltage(); } float getPower_mW() { return getPower() * 1000.0; } float getBusVoltage_mV() { return getBusVoltage() * 1000.0; }
};
```

```parca
id: sht40
ad: Hassas Sıcaklık ve Nem (SHT40)
en: Precise Temperature and Humidity (SHT40) | Accurate to 0.2 °C and 2 % humidity.
takma: sht4x sht41 sht45
kategori: Sensörler
aciklama: 0,2 °C ve %2 nem doğruluğunda ölçer.
besleme: 1.8..5.5
renk: #17191c
genislik: 5
yukseklik: 6
alt: VCC/VIN 3Vo GND SCL SDA
i2c: 0x44
surgu: sicaklik -40..125 = 24 °C
surgu: nem 0..100 = 45 %
yanit: 0xFD = (sicaklik+45)/175*65535,(nem+6)/125*65535 crc
yanit: 0xF6 = (sicaklik+45)/175*65535,(nem+6)/125*65535 crc
yanit: 0xE0 = (sicaklik+45)/175*65535,(nem+6)/125*65535 crc
yanit: 0x89 = 0x1234,0x5678 crc
yuk: VCC 1mA
cizim: metal 30,20 10,10; yazi 35,12 SHT40
```

```kutuphane Adafruit_SHT4x.h Adafruit SHT4x Library
// SHT40: Adafruit_SHT4x s, begin, setPrecision(SHT4X_HIGH_PRECISION), getEvent(&nem, &sicaklik) → nem.relative_humidity, sicaklik.temperature
// en: SHT40: Adafruit_SHT4x s, begin, setPrecision(SHT4X_HIGH_PRECISION), getEvent(&humidity, &temp) → humidity.relative_humidity, temp.temperature
#include <Wire.h>
#include <Adafruit_Sensor.h>
#define SHT4X_HIGH_PRECISION 0
#define SHT4X_MED_PRECISION 1
#define SHT4X_LOW_PRECISION 2
#define SHT4X_NO_HEATER 0
class Adafruit_SHT4x {
  uint8_t p;
  bool _k(uint8_t c, uint16_t *a, uint16_t *b) { Wire.beginTransmission(0x44); Wire.write(c); if (Wire.endTransmission() != 0) return false; delay(10); if (Wire.requestFrom(0x44, 6) != 6) return false; uint16_t x = Wire.read(); x = (x << 8) | Wire.read(); Wire.read(); uint16_t y = Wire.read(); y = (y << 8) | Wire.read(); Wire.read(); *a = x; *b = y; return true; }
public:
  Adafruit_SHT4x() { p = 0; }
  bool begin() { Wire.begin(); return readSerial() != 0; } uint32_t readSerial() { uint16_t a, b; if (!_k(0x89, &a, &b)) return 0; return ((uint32_t)a << 16) | b; }
  void setPrecision(uint8_t k) { p = k; } uint8_t getPrecision() { return p; } void setHeater(uint8_t h) { } uint8_t getHeater() { return 0; } bool reset() { return true; }
  bool getEvent(sensors_event_t *h, sensors_event_t *t) { uint16_t a, b; if (!_k(p == 0 ? 0xFD : p == 1 ? 0xF6 : 0xE0, &a, &b)) return false; t->temperature = -45.0 + 175.0 * a / 65535.0; float n = -6.0 + 125.0 * b / 65535.0; h->relative_humidity = n < 0 ? 0 : n > 100 ? 100 : n; return true; }
};
```

```parca
id: htu21d
ad: Sıcaklık ve Nem (HTU21D)
en: Temperature and Humidity (HTU21D) | Small I2C temperature and humidity sensor. The SI7021 works the same way.
takma: si7021 gy-21 sht21
kategori: Sensörler
aciklama: Küçük I2C sıcaklık ve nem sensörü. SI7021 de aynı biçimde çalışır.
besleme: 1.9..5.5
renk: #6d28d9
genislik: 4
yukseklik: 6
alt: VCC/VIN GND SCL SDA
i2c: 0x40
surgu: sicaklik -40..125 = 24 °C
surgu: nem 0..100 = 45 %
yanit: 0xE3 = (sicaklik+46.85)/175.72*65536 crc
yanit: 0xF3 = (sicaklik+46.85)/175.72*65536 crc
yanit: 0xE5 = (nem+6)/125*65536 crc
yanit: 0xF5 = (nem+6)/125*65536 crc
yazmac: 0xE7 = 2
yuk: VCC 1mA
cizim: cip 23,18 14,14 21D
```

```kutuphane Adafruit_HTU21DF.h Adafruit HTU21DF Library
// HTU21D: Adafruit_HTU21DF s, begin, readTemperature, readHumidity
// en: HTU21D: Adafruit_HTU21DF s, begin, readTemperature, readHumidity
#include <Wire.h>
class Adafruit_HTU21DF {
  float _o(uint8_t c) { Wire.beginTransmission(0x40); Wire.write(c); if (Wire.endTransmission() != 0) return -1; delay(50); if (Wire.requestFrom(0x40, 3) != 3) return -1; uint16_t v = Wire.read(); v = (v << 8) | Wire.read(); Wire.read(); return v; }
public:
  bool begin() { Wire.begin(); Wire.beginTransmission(0x40); Wire.write(0xE7); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(0x40, 1); return Wire.read() == 0x02; }
  float readTemperature() { float v = _o(0xE3); return v < 0 ? NAN : v * 175.72 / 65536.0 - 46.85; } float readHumidity() { float v = _o(0xE5); return v < 0 ? NAN : v * 125.0 / 65536.0 - 6.0; } void reset() { }
};
```

```parca
id: scd41
ad: Karbondioksit Sensörü (SCD41)
en: Carbon Dioxide Sensor (SCD41) | Measures real CO2, temperature and humidity. A new reading comes every 5 seconds.
takma: scd40 scd4x co2-sensoru
kategori: Sensörler
aciklama: Gerçek CO2, sıcaklık ve nem ölçer. 5 saniyede bir yeni değer verir.
besleme: 2.4..5.5
renk: #17191c
genislik: 5
yukseklik: 9
alt: VCC/VIN 3Vo GND SCL SDA
i2c: 0x62
surgu: co2 400..5000 = 650 ppm
surgu: sicaklik -10..60 = 24 °C
surgu: nem 0..95 = 45 %
yanit: 0xEC05 = co2,(sicaklik+45)/175*65535,nem/100*65535 crc
yanit: 0xE4B8 = 0x8006 crc
yanit: 0x3682 = 0x1234,0x5678,0x9ABC crc
yuk: VCC 18mA
cizim: metal 18,24 34,34 SCD41
```

```kutuphane SparkFun_SCD4x_Arduino_Library.h SparkFun SCD4x Arduino Library
// SCD41: SCD4x s, begin, readMeasurement (yeni değer varsa true, 5 sn'de bir), getCO2, getTemperature, getHumidity
// en: SCD41: SCD4x s, begin, readMeasurement (true when there is a new value, every 5 s), getCO2, getTemperature, getHumidity
#include <Wire.h>
class SCD4x {
  uint16_t c; float t, h; uint32_t son; bool yeni;
public:
  SCD4x() { c = 0; t = 0; h = 0; son = 0; yeni = false; }
  bool begin(bool a = true, bool b = true, bool d = false) { Wire.begin(); Wire.beginTransmission(0x62); Wire.write(0x21); Wire.write(0xB1); if (Wire.endTransmission() != 0) return false; son = millis(); return true; }
  bool startPeriodicMeasurement() { return begin(); } bool stopPeriodicMeasurement() { return true; } bool getDataReadyStatus() { return millis() - son >= 5000; }
  bool readMeasurement() { if (!getDataReadyStatus()) return false; Wire.beginTransmission(0x62); Wire.write(0xEC); Wire.write(0x05); if (Wire.endTransmission() != 0) return false; delay(1); if (Wire.requestFrom(0x62, 9) != 9) return false; uint16_t v[3]; for (int i = 0; i < 3; i++) { uint16_t a = Wire.read(); v[i] = (a << 8) | Wire.read(); Wire.read(); } c = v[0]; t = -45.0 + 175.0 * v[1] / 65535.0; h = 100.0 * v[2] / 65535.0; son = millis(); return true; }
  uint16_t getCO2() { return c; } float getTemperature() { return t; } float getHumidity() { return h; }
};
```

```parca
id: sgp30
ad: Hava Kalitesi (SGP30)
en: Air Quality (SGP30) | Measures volatile organic gases (TVOC) and estimates CO2 from them.
takma: tvoc-sensoru gy-sgp30
kategori: Sensörler
aciklama: Uçucu organik gazları (TVOC) ölçer, bunlardan CO2 kestirir.
besleme: 2.5..5.5
renk: #6d28d9
genislik: 4
yukseklik: 7
alt: VCC/VIN GND SCL SDA
i2c: 0x58
surgu: co2 400..5000 = 450 ppm
surgu: tvoc 0..3000 = 20 ppb
yanit: 0x2008 = co2,tvoc crc
yanit: 0x3682 = 0,0x0048,0x1234 crc
yanit: 0x202F = 0x0022 crc
yuk: VCC 48mA
cizim: metal 22,22 16,16 SGP30
```

```kutuphane Adafruit_SGP30.h Adafruit SGP30 Sensor
// SGP30: Adafruit_SGP30 s, begin, IAQmeasure → s.eCO2 (ppm), s.TVOC (ppb)
// en: SGP30: Adafruit_SGP30 s, begin, IAQmeasure → s.eCO2 (ppm), s.TVOC (ppb)
#include <Wire.h>
class Adafruit_SGP30 {
  bool _k(uint8_t a, uint8_t b, uint16_t *v, uint8_t n) { Wire.beginTransmission(0x58); Wire.write(a); Wire.write(b); if (Wire.endTransmission() != 0) return false; delay(12); if (n == 0) return true; if (Wire.requestFrom(0x58, n * 3) != n * 3) return false; for (uint8_t i = 0; i < n; i++) { uint16_t q = Wire.read(); v[i] = (q << 8) | Wire.read(); Wire.read(); } return true; }
public:
  uint16_t TVOC, eCO2, rawH2, rawEthanol; uint16_t serialnumber[3];
  Adafruit_SGP30() { TVOC = 0; eCO2 = 0; rawH2 = 0; rawEthanol = 0; }
  bool begin() { Wire.begin(); if (!_k(0x36, 0x82, serialnumber, 3)) return false; uint16_t f[1]; if (!_k(0x20, 0x2F, f, 1)) return false; return IAQinit(); }
  bool IAQinit() { uint16_t q[1]; return _k(0x20, 0x03, q, 0); } bool IAQmeasure() { uint16_t v[2]; if (!_k(0x20, 0x08, v, 2)) return false; eCO2 = v[0]; TVOC = v[1]; return true; } bool setHumidity(uint32_t h) { return true; } bool setIAQBaseline(uint16_t a, uint16_t b) { return true; }
};
```

```parca
id: mhz19
ad: CO2 Sensörü (MH-Z19)
en: CO2 Sensor (MH-Z19) | Infrared carbon dioxide sensor. Talks over serial at 9600 baud. Needs 5 V.
takma: mh-z19 mh-z19b mh-z19c
kategori: Sensörler
aciklama: Kızılötesi karbondioksit sensörü. 9600 hızında seri konuşur. 5 V ister.
besleme: 4.5..5.5
renk: #1a7a45
genislik: 9
yukseklik: 14
olcu: 33x20x9
agirlik: 5
baglanti: kablolu
alt: GND VCC/VIN RX TX PWM
surgu: co2 400..5000 = 650 ppm
surgu: sicaklik 0..50 = 24 °C
seri: TX 9600 RX=FF0186 = FF 86 {co2:2} {sicaklik+40} 00 00 00 {tumler}
yuk: VCC 60mA
cizim: kutu 12,14 86,86 #d9b44a h=8; metal 24,30 62,20 MH-Z19
```

```kutuphane MHZ19.h MH-Z19
// MH-Z19: Serial1.begin(9600), MHZ19 s, begin(Serial1), getCO2 (ppm), getTemperature
// en: MH-Z19: Serial1.begin(9600), MHZ19 s, begin(Serial1), getCO2 (ppm), getTemperature
#define RESULT_OK 1
class MHZ19 {
  Stream *s; int c, t;
  bool _o() { while (s->available()) s->read(); byte k[9] = {0xFF, 0x01, 0x86, 0, 0, 0, 0, 0, 0x79}; s->write(k, 9); uint32_t b = millis(); while (s->available() < 9) { if (millis() - b > 500) { errorCode = 2; return false; } delay(2); } byte y[9]; for (int i = 0; i < 9; i++) y[i] = s->read(); byte q = 0; for (int i = 1; i < 8; i++) q += y[i]; q = 0xFF - q; q += 1; if (y[0] != 0xFF || y[8] != q) { errorCode = 3; return false; } c = y[2] * 256 + y[3]; t = y[4] - 40; errorCode = 1; return true; }
public:
  byte errorCode;
  MHZ19() { s = 0; c = 0; t = 0; errorCode = 0; }
  void begin(Stream &q) { s = &q; } int getCO2(bool a = true, bool f = true) { return _o() ? c : 0; } float getTemperature(bool f = true) { return _o() ? t : -273.15; } void autoCalibration(bool b = true) { } void calibrate() { } void setRange(int n = 2000) { }
};
```

```parca
id: pms5003
ad: Toz Sensörü (PMS5003)
en: Dust Sensor (PMS5003) | Counts PM1.0, PM2.5 and PM10 dust with a laser. Sends a packet every second at 9600 baud. Needs 5 V.
takma: pms7003 plantower pm25 toz-sensoru
kategori: Sensörler
aciklama: Lazerle PM1.0, PM2.5 ve PM10 tozunu sayar. Saniyede bir 9600 hızında paket gönderir. 5 V ister.
besleme: 4.5..5.5
renk: #2563a8
genislik: 13
yukseklik: 18
olcu: 50x38x21
agirlik: 42
baglanti: kablolu
alt: VCC GND SET RX TX RESET
surgu: pm1 0..500 = 8 µg/m³
surgu: pm25 0..500 = 12 µg/m³
surgu: pm10 0..500 = 18 µg/m³
seri: TX 9600 1000ms = 42 4D 00 1C {pm1:2} {pm25:2} {pm10:2} {pm1:2} {pm25:2} {pm10:2} {pm1*150:2} {pm1*45:2} {pm1*9:2} {pm25/4:2} {pm10/8:2} {pm10/12:2} 97 00 {toplam:2}
yuk: VCC 80mA
cizim: metal 8,10 134,140; daire 104,66 34 #20242a h=22; daire 104,66 12 #3a3f47 h=23; yazi 44,120 PMS5003 #20242a
```

```kutuphane PMS.h PMS Library
// PMS5003: Serial1.begin(9600), PMS pms(Serial1), PMS::DATA veri, pms.read(veri) ya da pms.readUntil(veri), veri.PM_AE_UG_1_0 / 2_5 / 10_0
// en: PMS5003: Serial1.begin(9600), PMS pms(Serial1), PMS::DATA data, pms.read(data) or pms.readUntil(data), data.PM_AE_UG_1_0 / 2_5 / 10_0
class PMS {
  Stream *s; uint8_t b[32]; uint8_t n;
public:
  static const uint16_t SINGLE_RESPONSE_TIME = 1000; static const uint16_t BAUD_RATE = 9600;
  struct DATA { uint16_t PM_SP_UG_1_0; uint16_t PM_SP_UG_2_5; uint16_t PM_SP_UG_10_0; uint16_t PM_AE_UG_1_0; uint16_t PM_AE_UG_2_5; uint16_t PM_AE_UG_10_0; };
  PMS(Stream &q) { s = &q; n = 0; }
  void sleep() { } void wakeUp() { } void activeMode() { } void passiveMode() { } void requestRead() { }
  bool read(DATA &d) { while (s->available()) { uint8_t c = s->read(); if (n == 0 && c != 0x42) continue; if (n == 1 && c != 0x4D) { n = 0; continue; } b[n++] = c; if (n < 32) continue; n = 0; uint16_t t = 0; for (int i = 0; i < 30; i++) t += b[i]; if (t != (((uint16_t)b[30] << 8) | b[31])) continue;
      d.PM_SP_UG_1_0 = ((uint16_t)b[4] << 8) | b[5]; d.PM_SP_UG_2_5 = ((uint16_t)b[6] << 8) | b[7]; d.PM_SP_UG_10_0 = ((uint16_t)b[8] << 8) | b[9]; d.PM_AE_UG_1_0 = ((uint16_t)b[10] << 8) | b[11]; d.PM_AE_UG_2_5 = ((uint16_t)b[12] << 8) | b[13]; d.PM_AE_UG_10_0 = ((uint16_t)b[14] << 8) | b[15]; return true; } return false; }
  bool readUntil(DATA &d, uint16_t ms = 1000) { uint32_t a = millis(); do { if (read(d)) return true; delay(2); } while (millis() - a < ms); return false; }
};
```

```parca
id: tfmini
ad: Lidar Mesafe (TFmini Plus)
en: Lidar Distance (TFmini Plus) | Measures 10 cm to 12 m with light. Sends 100 readings a second at 115200 baud. Needs 5 V.
takma: tfmini-plus tf-luna lidar
kategori: Sensörler
aciklama: Işıkla 10 cm ile 12 m arasını ölçer. 115200 hızında saniyede 100 ölçüm gönderir. 5 V ister.
besleme: 4.5..6
renk: #17191c
genislik: 13
yukseklik: 12
olcu: 35x18.5x21
agirlik: 12
baglanti: kablolu
zemin: yok
alt: VCC GND RX TX
surgu: mesafe 10..1200 = 120 cm
seri: TX 115200 10ms = 59 59 {mesafe:2k} {min(60000,3000000/mesafe):2k} {(25+256)*8:2k} {toplam}
yuk: VCC 110mA
cizim: kutu 5,8 140,82 #1b1d20 h=20; daire 44,48 26 #2b1033 h=22; daire 108,48 26 #2b1033 h=22; yazi 76,24 TFmini
```

```kutuphane TFMPlus.h TFMPlus
// TFmini Plus: Serial2.begin(115200), TFMPlus lidar, begin(&Serial2), getData(mesafe) → cm; getData(mesafe, guc, sicaklik)
// en: TFmini Plus: Serial2.begin(115200), TFMPlus lidar, begin(&Serial2), getData(distance) → cm; getData(distance, strength, temp)
class TFMPlus {
  Stream *s;
public:
  uint8_t status;
  TFMPlus() { s = 0; status = 0; }
  bool begin(Stream *q) { s = q; delay(10); return s->available() > 0 || true; }
  bool getData(int16_t &d, int16_t &f, int16_t &t) { uint32_t a = millis(); while (s->available() > 9) s->read(); uint8_t b[9]; uint8_t n = 0; while (millis() - a < 100) { if (!s->available()) { delay(1); continue; } uint8_t c = s->read(); if (n < 2 && c != 0x59) { n = 0; continue; } b[n++] = c; if (n < 9) continue; uint8_t q = 0; for (int i = 0; i < 8; i++) q += b[i]; if (q != b[8]) { n = 0; status = 4; continue; } d = b[2] | (b[3] << 8); f = b[4] | (b[5] << 8); t = (b[6] | (b[7] << 8)) / 8 - 256; status = 0; return true; } status = 3; return false; }
  bool getData(int16_t &d) { int16_t f, t; return getData(d, f, t); }
};
```

```parca
id: a02yyuw
ad: Su Geçirmez Ultrasonik (A02YYUW)
en: Waterproof Ultrasonic (A02YYUW) | Measures 3 cm to 4.5 m, works outdoors and over tanks. Sends 4 bytes at 9600 baud: FF, high, low, sum.
takma: jsn-sr04t dyp-a02 su-gecirmez-mesafe
kategori: Sensörler
aciklama: 3 cm ile 4,5 m arasını ölçer, dış ortamda ve depoda çalışır. 9600 hızında 4 bayt gönderir: FF, üst, alt, toplam.
besleme: 3.3..5.5
renk: #17191c
genislik: 9
yukseklik: 13
baglanti: kablolu
zemin: yok
alt: VCC GND RX TX
surgu: mesafe 3..450 = 80 cm
seri: TX 9600 100ms = FF {mesafe*10:2} {toplam}
yuk: VCC 8mA
cizim: daire 55,54 44 #1b1d20 h=20; daire 55,54 32 h=22; yazi 55,57 A02 #3a3f47
```

```parca
id: max31855
ad: Termokupl Okuyucu (MAX31855)
en: Thermocouple Reader (MAX31855) | Reads a K-type thermocouple from -200 to 1350 °C over SPI.
takma: termokupl-max31855
kategori: Sensörler
aciklama: K tipi termokupl ile -200 ile 1350 °C arasını SPI üzerinden okur.
besleme: 3..5.5
renk: #1d4ed8
genislik: 6
yukseklik: 11
alt: VCC/VIN 3Vo GND DO CS CLK
surgu: sicaklik -200..1350 = 180 °C
surgu: ortam -20..100 = 24 °C
okuma: CS 0 = round(sicaklik*4)*25
okuma: CS 1 = round(ortam*16)*100/16
yuk: VCC 2mA
cizim: cip 32,46 16,16; kutu 22,8 36,20 #1a7a45 h=10; delik 32,18 4; delik 48,18 4
```

```kutuphane Adafruit_MAX31855.h Adafruit MAX31855 library
// Termokupl: Adafruit_MAX31855 t(CLK, CS, DO) ya da t(CS), begin, readCelsius, readInternal, readFahrenheit
// en: Thermocouple: Adafruit_MAX31855 t(CLK, CS, DO) or t(CS), begin, readCelsius, readInternal, readFahrenheit
#include <SPI.h>
class Adafruit_MAX31855 {
  int8_t _c; bool ok;
  double _o(int k) { int v = _cih("oku", _c, k); if (v == -1) return NAN; return v / 100.0; }
public:
  Adafruit_MAX31855(int8_t ck, int8_t cs, int8_t mi) { _c = cs; ok = false; } Adafruit_MAX31855(int8_t cs) { _c = cs; ok = false; }
  bool begin() { pinMode(_c, OUTPUT); digitalWrite(_c, HIGH); ok = true; return true; }
  double readCelsius() { return _o(0); } double readInternal() { return _o(1); } double readFahrenheit() { return _o(0) * 9.0 / 5.0 + 32.0; } uint8_t readError() { return 0; }
};
```

```parca
id: max31865
ad: PT100 Okuyucu (MAX31865)
en: PT100 Reader (MAX31865) | Reads a PT100 platinum probe with high accuracy over SPI.
takma: pt100 rtd-max31865
kategori: Sensörler
aciklama: PT100 platin probu SPI üzerinden yüksek doğrulukla okur.
besleme: 3..5.5
renk: #1d4ed8
genislik: 8
yukseklik: 12
alt: VCC/VIN GND 3Vo CLK SDO SDI CS RDY
surgu: sicaklik -200..850 = 100 °C
okuma: CS 0 = (1+0.0039083*sicaklik-0.0000005775*sicaklik*sicaklik)*100/430*32768
yuk: VCC 3mA
cizim: cip 42,50 18,18; kutu 12,8 76,20 #1a7a45 h=10; delik 22,18 4; delik 40,18 4; delik 60,18 4; delik 78,18 4
```

```kutuphane Adafruit_MAX31865.h Adafruit MAX31865 library
// PT100: Adafruit_MAX31865 t(CS), begin(MAX31865_3WIRE), temperature(100.0, 430.0), readRTD, readFault
// en: PT100: Adafruit_MAX31865 t(CS), begin(MAX31865_3WIRE), temperature(100.0, 430.0), readRTD, readFault
#include <SPI.h>
#define MAX31865_2WIRE 0
#define MAX31865_3WIRE 1
#define MAX31865_4WIRE 0
class Adafruit_MAX31865 {
  int8_t _c;
public:
  Adafruit_MAX31865(int8_t cs) { _c = cs; } Adafruit_MAX31865(int8_t cs, int8_t mo, int8_t mi, int8_t ck) { _c = cs; }
  bool begin(int t = 0) { pinMode(_c, OUTPUT); digitalWrite(_c, HIGH); return true; } uint8_t readFault() { return 0; } void clearFault() { }
  uint16_t readRTD() { delay(75); int v = _cih("oku", _c, 0); return v < 0 ? 0 : v; }
  float temperature(float r0, float ref) { float r = readRTD() / 32768.0 * ref; float a = 3.9083e-3, b = -5.775e-7; float t = (sqrt(a * a - 4 * b + 4 * b / r0 * r) - a) / (2 * b); if (t >= 0) return t; r = r / r0 * 100.0; float p = r; t = -242.02 + 2.2228 * p; p *= r; t += 2.5859e-3 * p; p *= r; t -= 4.8260e-6 * p; p *= r; t -= 2.8183e-8 * p; p *= r; t += 1.5243e-10 * p; return t; }
};
```

```parca
id: su-akis
ad: Su Akış Sensörü (YF-S201)
en: Water Flow Sensor (YF-S201) | Gives 7.5 pulses a second for every litre per minute. Count them with an interrupt.
takma: yf-s201 su-akis-sensoru debimetre
kategori: Sensörler
aciklama: Dakikada her litre için saniyede 7,5 darbe verir. Darbeleri kesmeyle say.
besleme: 4.5..18
renk: #17191c
genislik: 13
yukseklik: 12
olcu: 62x36x35
agirlik: 43
baglanti: kablolu
zemin: yok
alt: VCC OUT/SIG GND
surgu: debi 0..30 = 8 L/dk
darbe: OUT = eger(debi<1,0,debi*7.5)
yuk: VCC 10mA
cizim: kutu 2,34 146,34 #1b1d20 z=7 h=20; daire 75,48 36 #24272c h=30; daire 75,48 22 #30353d h=32; yazi 75,51 YF-S201
```

```parca
id: devir-sensoru
ad: Devir Sensörü (LM393 kızılötesi)
en: Speed Sensor (LM393 infrared) | Gives a pulse for every slot of the disc passing through it. Works with a 20-slot disc.
takma: lm393-hiz fc-03 h206 encoder-disk
kategori: Sensörler
aciklama: Aralığından geçen diskin her yarığında darbe verir. 20 yarıklı diskle kullanılır.
besleme: 3..5.5
renk: #1d4ed8
genislik: 5
yukseklik: 12
alt: VCC GND DO AO
surgu: devir 0..6000 = 300 rpm
darbe: DO = devir/60*20
yuk: VCC 10mA
cizim: kutu 14,8 14,34 #1b1d20 h=12; kutu 42,8 14,34 #1b1d20 h=12; cip 26,58 18,14 LM393; isik 18,84 #ff3b30 = VCC>2.5
```

```parca
id: ruzgar-olcer
ad: Rüzgâr Hızı Sensörü (anemometre)
en: Wind Speed Sensor (anemometer) | 0.4 V to 2 V output for 0 to 32.4 m/s. Needs 7 to 24 V supply.
takma: anemometre anemometer
kategori: Sensörler
aciklama: 0 ile 32,4 m/s arasında 0,4 V ile 2 V verir. 7-24 V besleme ister.
besleme: 7..24
renk: #17191c
genislik: 13
yukseklik: 14
baglanti: kablolu
zemin: yok
alt: VCC GND OUT
surgu: ruzgar 0..32.4 = 5 m/s
cikis: OUT = 0.4+1.6*ruzgar/32.4
yuk: VCC 20mA
cizim: daire 75,52 20 #30353d h=8; daire 75,52 10 #30353d h=60; kutu 28,49 94,6 #4a515c z=52 h=3; daire 24,52 16 #1b1d20 z=42 h=20; daire 126,52 16 #1b1d20 z=42 h=20; daire 75,18 16 #1b1d20 z=42 h=20; kutu 72,18 6,34 #4a515c z=52 h=3
```

```parca
id: ad8232
ad: Kalp Ritmi (AD8232 EKG)
en: Heart Rhythm (AD8232 ECG) | Gives the heart's electrical wave as an analog signal. For learning only, not for medical use.
takma: ekg ecg ad8232-ekg
kategori: Sensörler
aciklama: Kalbin elektrik dalgasını analog verir. Yalnız öğrenmek içindir, tıbbi amaçla kullanılmaz.
besleme: 2..3.6
renk: #b91c1c
genislik: 9
yukseklik: 12
alt: GND VCC/3V3 OUT/OUTPUT LOM/LO- LOP/LO+ SDN
surgu: nabiz 40..200 = 72 bpm
anahtar: takili
ayar: gurultu = 1
cikis: OUT = eger(takili,VCC*(0.45+0.004*gurultu*sin(1130*t)+0.05*exp(-pow(((t*nabiz/60)%1-0.2)/0.035,2))-0.05*exp(-pow(((t*nabiz/60)%1-0.37)/0.012,2))+0.42*exp(-pow(((t*nabiz/60)%1-0.4)/0.013,2))-0.1*exp(-pow(((t*nabiz/60)%1-0.43)/0.012,2))+0.1*exp(-pow(((t*nabiz/60)%1-0.65)/0.05,2))),VCC/2)
cikis: LOP = eger(takili,0,VCC)
cikis: LOM = eger(takili,0,VCC)
yuk: VCC 1mA
cizim: cip 46,40 18,18 8232; kutu 40,2 30,22 #17191c h=6; isik 24,70 #ff3b30 = ve(takili,((t*nabiz/60)%1)<0.5)
```

```parca
id: insan-varlik
ad: İnsan Varlığı Radarı (LD2410)
en: Human Presence Radar (LD2410) | Senses a person even when they sit still. OUT goes HIGH when someone is there. Over serial at 256000 baud it also tells the distance and whether they move.
takma: hlk-ld2410 ld2410 mmwave
kategori: Sensörler
aciklama: Kıpırdamadan oturan insanı bile algılar. Biri varken OUT HIGH olur. Seri porttan (256000) uzaklığı ve hareketi de bildirir.
besleme: 4.5..5.5
renk: #17191c
genislik: 5
yukseklik: 12
baglanti: kablolu
alt: TX RX OUT GND VCC
surgu: mesafe 20..600 = 150 cm
anahtar: insan
anahtar: hareket
cikis: OUT = eger(insan,3.3,0)
yuk: VCC 80mA
seri: TX 256000 100ms = F4 F3 F2 F1 0D 00 02 AA {insan*(2+hareket)} {insan*hareket*mesafe:2k} {insan*hareket*80} {insan*mesafe:2k} {insan*60} {insan*mesafe:2k} 55 00 F8 F7 F6 F5
cizim: anten 14,18 44,30; cip 26,62 18,18 LD2410
```

```kutuphane ld2410.h ld2410
// LD2410 radar: ld2410 radar; Serial2.begin(256000, SERIAL_8N1, RX, TX); radar.begin(Serial2); loop içinde radar.read(); presenceDetected(), movingTargetDetected(), movingTargetDistance() cm, stationaryTargetDetected(), stationaryTargetDistance() cm, …Energy()
// en: LD2410 radar: ld2410 radar; Serial2.begin(256000, SERIAL_8N1, RX, TX); radar.begin(Serial2); in loop radar.read(); presenceDetected(), movingTargetDetected(), movingTargetDistance() cm, stationaryTargetDetected(), stationaryTargetDistance() cm, …Energy()
class ld2410 {
  Stream *_s; uint8_t _b[32]; uint8_t _n; uint8_t _t; uint16_t _hm, _sm, _dm; uint8_t _he, _se; uint32_t _son;
  bool _oku() { while (_s->available()) { uint8_t c = _s->read(); if (_n < 4) { uint8_t q = _n == 0 ? 0xF4 : _n == 1 ? 0xF3 : _n == 2 ? 0xF2 : 0xF1; if (c != q) { _n = 0; if (c != 0xF4) continue; } } _b[_n++] = c; if (_n > 23) _n = 0; if (_n == 23) { _n = 0; if (_b[6] != 0x02 || _b[7] != 0xAA || _b[17] != 0x55 || _b[19] != 0xF8) continue; _t = _b[8]; _hm = _b[9] | (_b[10] << 8); _he = _b[11]; _sm = _b[12] | (_b[13] << 8); _se = _b[14]; _dm = _b[15] | (_b[16] << 8); _son = millis(); return true; } } return false; }
public:
  uint8_t firmware_major_version, firmware_minor_version; uint32_t firmware_bugfix_version;
  ld2410() { _s = NULL; _n = 0; _t = 0; _hm = 0; _sm = 0; _dm = 0; _he = 0; _se = 0; _son = 0; firmware_major_version = 0; firmware_minor_version = 0; firmware_bugfix_version = 0; }
  bool begin(Stream &s, bool bekle = true) { _s = &s; if (!bekle) return true; uint32_t t = millis(); while (millis() - t < 1000) { if (_oku()) { firmware_major_version = 2; firmware_minor_version = 4; return true; } delay(5); } return false; }
  bool read() { return _s != NULL && _oku(); }
  bool isConnected() { return _s != NULL && ((_son > 0 && millis() - _son < 100) || _oku()); }
  bool presenceDetected() { return _t != 0; } uint16_t detectionDistance() { return _dm; }
  bool movingTargetDetected() { return (_t & 1) && _hm > 0 && _he > 0; } uint16_t movingTargetDistance() { return _hm; } uint8_t movingTargetEnergy() { return _he; }
  bool stationaryTargetDetected() { return (_t & 2) && _sm > 0 && _se > 0; } uint16_t stationaryTargetDistance() { return _sm; } uint8_t stationaryTargetEnergy() { return _se; }
};
```

```parca
id: am312
ad: Mini Hareket Sensörü (AM312)
en: Mini Motion Sensor (AM312) | Tiny PIR sensor that also runs on 3.3 V. OUT gives 3 V on motion.
takma: mini-pir
kategori: Sensörler
aciklama: 3,3 V ile de çalışan minik PIR. Hareket varken OUT 3 V verir.
besleme: 2.7..12
renk: #1a7a45
genislik: 3
yukseklik: 8
olcu: 10x23x15
agirlik: 2
alt: VCC OUT GND
anahtar: hareket
cikis: OUT = eger(hareket,3,0)
yuk: VCC 1mA
cizim: daire 25,34 18 #e8ebee h=12; daire 25,34 9 #f7f8f9 h=14
```

```parca
id: ttp224
ad: 4'lü Dokunmatik Tuş (TTP224)
en: 4-Key Touch Pad (TTP224) | Four touch keys, each with its own output. The output goes HIGH while touched.
takma: dokunmatik-4 ttp224b
kategori: Sensörler
aciklama: Dört dokunmatik tuş, her birinin ayrı çıkışı var. Dokunurken çıkış HIGH olur.
besleme: 2.4..5.5
renk: #1d4ed8
genislik: 14
yukseklik: 12
alt: VCC GND OUT1 OUT2 OUT3 OUT4
dugme: tus1
dugme: tus2
dugme: tus3
dugme: tus4
cikis: OUT1 = eger(tus1,VCC,0)
cikis: OUT2 = eger(tus2,VCC,0)
cikis: OUT3 = eger(tus3,VCC,0)
cikis: OUT4 = eger(tus4,VCC,0)
yuk: VCC 1mA
cizim: daire 26,38 15 #3b6fe0 h=0.2 1; daire 62,38 15 #3b6fe0 h=0.2 2; daire 98,38 15 #3b6fe0 h=0.2 3; daire 134,38 15 #3b6fe0 h=0.2 4; isik 26,66 #ff3b30 = tus1; isik 62,66 #ff3b30 = tus2; isik 98,66 #ff3b30 = tus3; isik 134,66 #ff3b30 = tus4
```

```parca
id: mq5
ad: MQ-5 LPG ve Doğalgaz
en: MQ-5 LPG and Natural Gas | AO rises with LPG and natural gas. The real one needs 24 hours of preheating.
takma: mq-5
kategori: Sensörler
aciklama: LPG ve doğalgaz arttıkça AO yükselir. Gerçekte 24 saat ön ısıtma ister.
besleme: 4.5..5.5
renk: #1d4ed8
genislik: 7
yukseklik: 13
alt: VCC GND DO AO
surgu: gaz 0..100 = 5 %
cikis: AO = VCC*(0.08+0.0088*gaz)
cikis: DO = eger(gaz>50,0,VCC)
yuk: VCC 150mA
cizim: daire 45,46 30 h=16; daire 45,46 20 #8f959d h=17; yazi 45,49 MQ-5 #20242a; isik 22,96 #ff3b30 = VCC>4; isik 68,96 #2ecc55 = gaz>50
```

```parca
id: mq8
ad: MQ-8 Hidrojen
en: MQ-8 Hydrogen | AO rises with hydrogen gas. The real one needs 24 hours of preheating.
takma: mq-8 hidrojen-sensoru
kategori: Sensörler
aciklama: Hidrojen gazı arttıkça AO yükselir. Gerçekte 24 saat ön ısıtma ister.
besleme: 4.5..5.5
renk: #1d4ed8
genislik: 7
yukseklik: 13
alt: VCC GND DO AO
surgu: gaz 0..100 = 5 %
cikis: AO = VCC*(0.08+0.0088*gaz)
cikis: DO = eger(gaz>50,0,VCC)
yuk: VCC 150mA
cizim: daire 45,46 30 h=16; daire 45,46 20 #8f959d h=17; yazi 45,49 MQ-8 #20242a; isik 22,96 #ff3b30 = VCC>4; isik 68,96 #2ecc55 = gaz>50
```
