/** Gerçek kütüphanelerin arayüzüyle C++ olarak yazılmış sürücüler. Sensörün yazmaçlarını Wire ya da pinler üzerinden okur; kablo hatası gerçekteki gibi yansır. */
const SENSOR = `
struct sensors_vec_t { float x; float y; float z; float heading; };
struct sensors_event_t { int32_t version; int32_t sensor_id; int32_t type; int32_t timestamp; sensors_vec_t acceleration; sensors_vec_t gyro; float temperature; float pressure; float light; float relative_humidity; };
`
const BOSCH = (bme: boolean) => {
  const ad = bme ? 'Adafruit_BME280' : 'Adafruit_BMP280'
  return `
class ${ad} {
  uint8_t _a; bool _ok; uint16_t T1; int16_t T2, T3; uint16_t P1; int16_t P[10]; uint8_t H1, H3; int16_t H2, H4, H5; int8_t H6; double tf;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  uint32_t _r(uint8_t r, uint8_t n) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(_a, n); uint32_t v = 0; for (uint8_t i = 0; i < n; i++) v = (v << 8) | (uint32_t)Wire.read(); return v; }
  uint16_t _le(uint8_t r) { uint16_t v = _r(r, 2); return (v >> 8) | (v << 8); }
  bool _bas(uint8_t a, uint8_t kimlik) { _a = a; Wire.begin(); _ok = false; if (_r(0xD0, 1) != kimlik) return false; T1 = _le(0x88); T2 = _le(0x8A); T3 = _le(0x8C); P1 = _le(0x8E); for (int i = 2; i < 10; i++) P[i] = _le(0x8E + 2 * (i - 1));
    ${bme ? 'H1 = _r(0xA1, 1); H2 = _le(0xE1); H3 = _r(0xE3, 1); H4 = ((int16_t)_r(0xE4, 1) << 4) | (_r(0xE5, 1) & 0x0F); H5 = ((int16_t)_r(0xE6, 1) << 4) | (_r(0xE5, 1) >> 4); H6 = _r(0xE7, 1); _w(0xF2, 5);' : ''}
    _w(0xF4, 0xB7); _ok = true; delay(100); return true; }
public:
  enum sensor_sampling { SAMPLING_NONE = 0, SAMPLING_X1 = 1, SAMPLING_X2 = 2, SAMPLING_X4 = 3, SAMPLING_X8 = 4, SAMPLING_X16 = 5 };
  enum sensor_mode { MODE_SLEEP = 0, MODE_FORCED = 1, MODE_NORMAL = 3, MODE_SOFT_RESET_CODE = 182 };
  enum sensor_filter { FILTER_OFF = 0, FILTER_X2 = 1, FILTER_X4 = 2, FILTER_X8 = 3, FILTER_X16 = 4 };
  enum standby_duration { STANDBY_MS_0_5 = 0, STANDBY_MS_1 = 0, STANDBY_MS_62_5 = 1, STANDBY_MS_63 = 1, STANDBY_MS_125 = 2, STANDBY_MS_250 = 3, STANDBY_MS_500 = 4, STANDBY_MS_1000 = 5, STANDBY_MS_10 = 6, STANDBY_MS_20 = 7 };
  ${ad}() { _ok = false; _a = 0x77; tf = 0; }
  bool begin(uint8_t a = 0x77${bme ? '' : ', uint8_t k = 0x58'}) { return _bas(a, ${bme ? '0x60' : 'k'}); }
  ${bme ? 'bool begin(uint8_t a, TwoWire *w) { return _bas(a, 0x60); }' : ''}
  uint32_t sensorID() { return _r(0xD0, 1); }
  ${bme ? 'void setSampling(uint8_t m = 3, uint8_t t = 5, uint8_t p = 5, uint8_t h = 5, uint8_t f = 0, uint8_t s = 0) { _w(0xF4, 0); _w(0xF2, h); _w(0xF5, (s << 5) | (f << 2)); _w(0xF4, (t << 5) | (p << 2) | m); }' : 'void setSampling(uint8_t m = 3, uint8_t t = 5, uint8_t p = 5, uint8_t f = 0, uint8_t s = 0) { _w(0xF5, (s << 5) | (f << 2)); _w(0xF4, (t << 5) | (p << 2) | m); }'}
  bool takeForcedMeasurement() { delay(10); return _ok; }
  float readTemperature() { if (!_ok) return NAN; double a = _r(0xFA, 3) >> 4; double u = (a / 16384.0 - T1 / 1024.0) * T2; double q = a / 131072.0 - T1 / 8192.0; tf = u + q * q * T3; return tf / 5120.0; }
  float readPressure() { if (!_ok) return NAN; readTemperature(); double a = _r(0xF7, 3) >> 4; double u = tf / 2.0 - 64000.0; double v = u * u * P[6] / 32768.0; v = v + u * P[5] * 2.0; v = v / 4.0 + P[4] * 65536.0; u = (P[3] * u * u / 524288.0 + P[2] * u) / 524288.0; u = (1.0 + u / 32768.0) * P1; if (u == 0) return 0; double p = 1048576.0 - a; p = (p - v / 4096.0) * 6250.0 / u; u = P[9] * p * p / 2147483648.0; v = p * P[8] / 32768.0; return p + (u + v + P[7]) / 16.0; }
  float readAltitude(float deniz = 1013.25) { return 44330.0 * (1.0 - pow(readPressure() / 100.0 / deniz, 0.1903)); }
  float seaLevelForAltitude(float h, float p) { return p / pow(1.0 - h / 44330.0, 5.255); }
  ${bme ? 'float readHumidity() { if (!_ok) return NAN; readTemperature(); double a = _r(0xFD, 2); double h = tf - 76800.0; h = (a - (H4 * 64.0 + H5 / 16384.0 * h)) * (H2 / 65536.0 * (1.0 + H6 / 67108864.0 * h * (1.0 + H3 / 67108864.0 * h))); h = h * (1.0 - H1 * h / 524288.0); return constrain(h, 0.0, 100.0); }' : ''}
};
`
}
/** NEC kumandası; hem yeni IrReceiver nesnesi hem eski IRrecv + decode_results kullanımı */
const IR = `
#define ENABLE_LED_FEEDBACK true
#define DISABLE_LED_FEEDBACK false
#define IRDATA_FLAGS_IS_REPEAT 1
#define NEC 8
struct IRData { int protocol; uint16_t address; uint16_t command; uint16_t numberOfBits; uint32_t decodedRawData; uint8_t flags; };
struct decode_results { uint32_t value; uint16_t address; uint8_t bits; bool repeat; };
class IRrecv {
  uint8_t p; bool acik; bool dolu;
  bool _al() { if (!acik) return false; if (dolu) return true; uint32_t v = _irAl(p); if (v == 0) return false; uint32_t c = v & 0xFF; decodedIRData.protocol = NEC; decodedIRData.address = 0; decodedIRData.command = c; decodedIRData.flags = (v >> 25) & 1; decodedIRData.numberOfBits = decodedIRData.flags ? 0 : 32; decodedIRData.decodedRawData = decodedIRData.flags ? 0 : (((uint32_t)(255 - c)) << 24) | (c << 16) | 0xFF00UL; dolu = true; return true; }
public:
  IRData decodedIRData;
  IRrecv(uint8_t pin = 0) { p = pin; acik = false; dolu = false; }
  void begin(uint8_t pin, bool led = false, uint8_t ledpin = 0) { p = pin; enableIRIn(); } void start() { enableIRIn(); } void enableIRIn() { pinMode(p, INPUT); acik = true; dolu = false; _irAl(p); } void stop() { acik = false; } void disableIRIn() { acik = false; }
  bool decode() { return _al(); }
  bool decode(decode_results *r) { if (!_al()) return false; uint32_t ters = 0; for (int i = 0; i < 32; i++) if ((decodedIRData.decodedRawData >> i) & 1) ters |= 1UL << (31 - i); r->repeat = decodedIRData.flags; r->value = r->repeat ? 0xFFFFFFFFUL : ters; r->bits = decodedIRData.numberOfBits; r->address = 0; return true; }
  void resume() { dolu = false; }
};
IRrecv IrReceiver;
`
const BLE = `
class BLEServer; class BLECharacteristic;
class BLEServerCallbacks { public: virtual void onConnect(BLEServer *s) { } virtual void onDisconnect(BLEServer *s) { } };
class BLECharacteristicCallbacks { public: virtual void onWrite(BLECharacteristic *c) { } virtual void onRead(BLECharacteristic *c) { } };
class BLEDescriptor { public: int _b; void setValue(String s) { } void setNotifications(bool b) { } };
class BLE2902 : public BLEDescriptor { public: int _c; };
class BLECharacteristic {
public:
  enum { PROPERTY_READ = 1, PROPERTY_WRITE = 2, PROPERTY_NOTIFY = 4, PROPERTY_BROADCAST = 8, PROPERTY_INDICATE = 16, PROPERTY_WRITE_NR = 32 };
  String _u; String _v; uint32_t _p; BLECharacteristicCallbacks *_cb;
  BLECharacteristic(String u = "", uint32_t p = 0) { _u = u; _p = p; _cb = nullptr; }
  void setCallbacks(BLECharacteristicCallbacks *c) { _cb = c; } void addDescriptor(BLEDescriptor *d) { }
  void setValue(String s) { _v = s; } void setValue(uint8_t *b, size_t n) { _v = ""; for (size_t i = 0; i < n; i++) _v += (char)b[i]; }
  void setValue(int n) { _v = ""; for (int i = 0; i < 4; i++) _v += (char)((n >> (8 * i)) & 0xFF); } void setValue(float n) { _v = String(n, 2); }
  String getValue() { return _v; } size_t getLength() { return _v.length(); } String getUUID() { return _u; } void notify() { _bleBildir(_v); } void indicate() { _bleBildir(_v); }
};
BLECharacteristic *_bleK[12]; int _bleN = 0; BLEServerCallbacks *_bleSC = nullptr;
class BLEService {
public:
  String _u; BLEService(String u = "") { _u = u; }
  BLECharacteristic *createCharacteristic(String u, uint32_t p) { BLECharacteristic *c = new BLECharacteristic(u, p); if (_bleN < 12) _bleK[_bleN++] = c; return c; }
  void addCharacteristic(BLECharacteristic *c) { if (_bleN < 12) _bleK[_bleN++] = c; } void start() { } void stop() { }
};
class BLEAdvertising { public: int _a; void start() { _bleAc(1); } void stop() { _bleAc(0); } void addServiceUUID(String u) { } void setScanResponse(bool b) { } void setMinPreferred(int n) { } void setMaxPreferred(int n) { } };
BLEAdvertising _bleAdv;
class BLEServer {
public:
  int _n; BLEServer() { _n = 0; }
  void setCallbacks(BLEServerCallbacks *c) { _bleSC = c; } BLEService *createService(String u, int n = 15) { return new BLEService(u); }
  BLEAdvertising *getAdvertising() { return &_bleAdv; } void startAdvertising() { _bleAc(1); } int getConnectedCount() { return _n; } int getConnId() { return 0; } void disconnect(int id) { }
};
BLEServer *_bleSrv = nullptr;
void _bleTik() { int k = _bleOlay(); if (k == 1) { if (_bleSrv) _bleSrv->_n = 1; if (_bleSC) _bleSC->onConnect(_bleSrv); } else if (k == 2) { if (_bleSrv) _bleSrv->_n = 0; if (_bleSC) _bleSC->onDisconnect(_bleSrv); } else if (k == 3) { for (int i = 0; i < _bleN; i++) if (_bleK[i]->_p & 34) { _bleK[i]->_v = _bleMetin(); if (_bleK[i]->_cb) _bleK[i]->_cb->onWrite(_bleK[i]); break; } } }
class BLEDevice {
public:
  static void init(String ad) { _bleKur(ad, _bleTik); } static BLEServer *createServer() { _bleSrv = new BLEServer(); return _bleSrv; }
  static BLEAdvertising *getAdvertising() { return &_bleAdv; } static void startAdvertising() { _bleAc(1); } static void stopAdvertising() { _bleAc(0); } static void setMTU(int n) { } static void deinit(bool b = false) { _bleAc(0); }
};
`
const K: Record<string, string> = {
  'Adafruit_AHTX0.h': `
#include <Adafruit_Sensor.h>
class Adafruit_AHTX0 {
  float t, h;
public:
  bool begin() { Wire.begin(); Wire.beginTransmission(0x38); Wire.write(0xBE); Wire.write(0x08); Wire.write(0x00); if (Wire.endTransmission() != 0) return false; delay(10); Wire.requestFrom(0x38, 1); return (Wire.read() & 0x08) != 0; }
  bool getEvent(sensors_event_t *nem, sensors_event_t *sic) { Wire.beginTransmission(0x38); Wire.write(0xAC); Wire.write(0x33); Wire.write(0x00); if (Wire.endTransmission() != 0) return false; uint8_t b[6]; for (int k = 0; k < 20; k++) { delay(10); Wire.requestFrom(0x38, 6); for (int i = 0; i < 6; i++) b[i] = Wire.read(); if (!(b[0] & 0x80)) break; }
    uint32_t a = ((uint32_t)b[1] << 12) | ((uint32_t)b[2] << 4) | (b[3] >> 4); uint32_t c = ((uint32_t)(b[3] & 0x0F) << 16) | ((uint32_t)b[4] << 8) | b[5]; h = a * 100.0 / 1048576.0; t = c * 200.0 / 1048576.0 - 50.0; nem->relative_humidity = h; sic->temperature = t; return true; }
};
`,
  'Adafruit_SHT31.h': `
class Adafruit_SHT31 {
  uint8_t _a; float t, h; bool ok;
  bool _oku() { Wire.beginTransmission(_a); Wire.write(0x24); Wire.write(0x00); if (Wire.endTransmission() != 0) return false; delay(20); if (Wire.requestFrom(_a, (uint8_t)6) != 6) return false; uint16_t a = Wire.read(); a = (a << 8) | Wire.read(); Wire.read(); uint16_t b = Wire.read(); b = (b << 8) | Wire.read(); Wire.read(); t = -45.0 + 175.0 * a / 65535.0; h = 100.0 * b / 65535.0; return true; }
public:
  Adafruit_SHT31() { _a = 0x44; t = 0; h = 0; }
  bool begin(uint8_t a = 0x44) { _a = a; Wire.begin(); Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  float readTemperature() { return _oku() ? t : NAN; } float readHumidity() { return _oku() ? h : NAN; }
  bool readBoth(float *a, float *b) { if (!_oku()) return false; *a = t; *b = h; return true; } void heater(bool b) { } bool isHeaterEnabled() { return false; }
};
`,
  'Adafruit_ADS1X15.h': `
enum adsGain_t { GAIN_TWOTHIRDS = 0x0000, GAIN_ONE = 0x0200, GAIN_TWO = 0x0400, GAIN_FOUR = 0x0600, GAIN_EIGHT = 0x0800, GAIN_SIXTEEN = 0x0A00 };
class Adafruit_ADS1115 {
  uint8_t _a; uint16_t g;
  int16_t _oku(uint16_t mux) { uint16_t c = 0x8000 | mux | g | 0x0100 | 0x0080 | 0x0003; Wire.beginTransmission(_a); Wire.write(0x01); Wire.write(c >> 8); Wire.write(c & 0xFF); if (Wire.endTransmission() != 0) return 0; delay(8); Wire.beginTransmission(_a); Wire.write(0x00); Wire.endTransmission(); Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); v = (v << 8) | Wire.read(); return (int16_t)v; }
public:
  Adafruit_ADS1115() { _a = 0x48; g = GAIN_TWOTHIRDS; }
  bool begin(uint8_t a = 0x48) { _a = a; Wire.begin(); Wire.beginTransmission(_a); return Wire.endTransmission() == 0; }
  void setGain(uint16_t k) { g = k; } uint16_t getGain() { return g; } void setDataRate(uint16_t r) { }
  int16_t readADC_SingleEnded(uint8_t k) { return k > 3 ? 0 : _oku(0x4000 + ((uint16_t)k << 12)); } int16_t readADC_Differential_0_1() { return _oku(0x0000); } int16_t readADC_Differential_2_3() { return _oku(0x3000); }
  float computeVolts(int16_t n) { float f = 6.144; if (g == GAIN_ONE) f = 4.096; else if (g == GAIN_TWO) f = 2.048; else if (g == GAIN_FOUR) f = 1.024; else if (g == GAIN_EIGHT) f = 0.512; else if (g == GAIN_SIXTEEN) f = 0.256; return n * f / 32768.0; }
};
`,
  'Adafruit_INA219.h': `
class Adafruit_INA219 {
  uint8_t _a; uint16_t kal; float ib, gc;
  void _w(uint8_t r, uint16_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v >> 8); Wire.write(v & 0xFF); Wire.endTransmission(); }
  uint16_t _r(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); return (v << 8) | Wire.read(); }
  void _k(uint16_t k, uint16_t c, float i, float g) { kal = k; ib = i; gc = g; _w(5, k); _w(0, c); }
public:
  Adafruit_INA219(uint8_t a = 0x40) { _a = a; }
  bool begin() { Wire.begin(); Wire.beginTransmission(_a); if (Wire.endTransmission() != 0) return false; setCalibration_32V_2A(); return true; }
  void setCalibration_32V_2A() { _k(4096, 0x399F, 10, 2); } void setCalibration_32V_1A() { _k(10240, 0x399F, 25, 0.8); } void setCalibration_16V_400mA() { _k(8192, 0x019F, 20, 1.0); }
  float getShuntVoltage_mV() { return (int16_t)_r(1) * 0.01; } float getBusVoltage_V() { return (int16_t)((_r(2) >> 3) * 4) * 0.001; } float getCurrent_mA() { _w(5, kal); return (int16_t)_r(4) / ib; } float getPower_mW() { _w(5, kal); return (int16_t)_r(3) * gc; }
};
`,
  'Adafruit_PWMServoDriver.h': `
class Adafruit_PWMServoDriver {
  uint8_t _a; float f; uint32_t osc;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  uint8_t _r(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); Wire.endTransmission(); Wire.requestFrom(_a, (uint8_t)1); return Wire.read(); }
public:
  Adafruit_PWMServoDriver(uint8_t a = 0x40) { _a = a; f = 1000; osc = 25000000; }
  bool begin(uint8_t p = 0) { Wire.begin(); Wire.beginTransmission(_a); if (Wire.endTransmission() != 0) return false; reset(); setPWMFreq(1000); return true; }
  void reset() { _w(0, 0x80); delay(10); } void sleep() { _w(0, _r(0) | 0x10); delay(5); } void wakeup() { _w(0, _r(0) & 0x6F); }
  void setOscillatorFrequency(uint32_t o) { osc = o; } uint32_t getOscillatorFrequency() { return osc; }
  void setPWMFreq(float q) { f = constrain(q, 1.0, 3500.0); float p = osc / (f * 4096.0) + 0.5 - 1; if (p < 3) p = 3; if (p > 255) p = 255; uint8_t m = _r(0); _w(0, (m & 0x7F) | 0x10); _w(0xFE, (uint8_t)p); _w(0, m & 0x6F); delay(5); _w(0, (m & 0x6F) | 0xA0); }
  uint8_t readPrescale() { return _r(0xFE); }
  uint8_t setPWM(uint8_t n, uint16_t a, uint16_t b) { Wire.beginTransmission(_a); Wire.write(0x06 + 4 * n); Wire.write(a & 0xFF); Wire.write(a >> 8); Wire.write(b & 0xFF); Wire.write(b >> 8); return Wire.endTransmission(); }
  void setPin(uint8_t n, uint16_t v, bool ters = false) { v = min(v, (uint16_t)4095); if (ters) v = 4095 - v; if (v == 4095) setPWM(n, 4096, 0); else if (v == 0) setPWM(n, 0, 4096); else setPWM(n, 0, v); }
  void writeMicroseconds(uint8_t n, uint16_t us) { setPWM(n, 0, (uint16_t)(us * (osc / 1000000.0) / (_r(0xFE) + 1))); }
};
`,
  'VL53L0X.h': `
class VL53L0X {
  uint8_t _a; bool ok; bool sur; uint16_t bek; bool gec;
  uint16_t _r2(uint8_t r) { Wire.beginTransmission(_a); Wire.write(r); if (Wire.endTransmission() != 0) { gec = true; return 65535; } Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); return (v << 8) | Wire.read(); }
public:
  enum vcselPeriodType { VcselPeriodPreRange, VcselPeriodFinalRange };
  VL53L0X() { _a = 0x29; ok = false; sur = false; bek = 0; gec = false; }
  bool init(bool io = true) { Wire.beginTransmission(_a); Wire.write(0xC0); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(_a, (uint8_t)1); ok = Wire.read() == 0xEE; return ok; }
  void setTimeout(uint16_t t) { bek = t; } uint16_t getTimeout() { return bek; } bool timeoutOccurred() { bool g = gec; gec = false; return g; }
  bool setMeasurementTimingBudget(uint32_t us) { return true; } bool setSignalRateLimit(float f) { return true; } bool setVcselPulsePeriod(int t, uint8_t p) { return true; }
  void startContinuous(uint32_t ms = 0) { sur = true; } void stopContinuous() { sur = false; }
  uint16_t readRangeContinuousMillimeters() { delay(33); return _r2(0x1E); } uint16_t readRangeSingleMillimeters() { delay(33); return _r2(0x1E); }
};
`,
  'Adafruit_VL53L0X.h': `
struct VL53L0X_RangingMeasurementData_t { uint16_t RangeMilliMeter; uint8_t RangeStatus; };
class Adafruit_VL53L0X {
  uint16_t _r2(uint8_t r) { Wire.beginTransmission(0x29); Wire.write(r); if (Wire.endTransmission() != 0) return 65535; Wire.requestFrom(0x29, 2); uint16_t v = Wire.read(); return (v << 8) | Wire.read(); }
public:
  bool begin(uint8_t a = 0x29) { Wire.begin(); Wire.beginTransmission(0x29); Wire.write(0xC0); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(0x29, 1); return Wire.read() == 0xEE; }
  void rangingTest(VL53L0X_RangingMeasurementData_t *m, bool ayrinti = false) { delay(33); uint16_t v = _r2(0x1E); m->RangeMilliMeter = v; m->RangeStatus = v >= 8190 ? 4 : 0; }
  uint16_t readRange() { delay(33); return _r2(0x1E); }
};
`,
  'AS5600.h': `
#define AS5600_RAW_TO_DEGREES 0.087890625
#define AS5600_CLOCK_WISE 0
#define AS5600_COUNTERCLOCK_WISE 1
class AS5600 {
  int32_t _son; int32_t _tur; bool _ilk;
  uint8_t _r8(uint8_t r) { Wire.beginTransmission(0x36); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(0x36, 1); return Wire.read(); }
  uint16_t _r16(uint8_t r) { Wire.beginTransmission(0x36); Wire.write(r); if (Wire.endTransmission() != 0) return 0; Wire.requestFrom(0x36, 2); uint16_t v = Wire.read(); return ((v << 8) | Wire.read()) & 0x0FFF; }
public:
  AS5600() { _son = 0; _tur = 0; _ilk = true; }
  bool begin(uint8_t yon = 255) { Wire.begin(); return isConnected(); }
  bool isConnected() { Wire.beginTransmission(0x36); return Wire.endTransmission() == 0; }
  uint16_t rawAngle() { return _r16(0x0C); } uint16_t readAngle() { return _r16(0x0E); } uint8_t readStatus() { return _r8(0x0B); } uint8_t readAGC() { return _r8(0x1A); } uint16_t readMagnitude() { return _r16(0x1B); }
  bool detectMagnet() { return (readStatus() & 0x20) != 0; } bool magnetTooStrong() { return (readStatus() & 0x08) != 0; } bool magnetTooWeak() { return (readStatus() & 0x10) != 0; } void setDirection(uint8_t y) { }
  int32_t getCumulativePosition() { int32_t a = readAngle(); if (_ilk) { _ilk = false; _son = a; } int32_t d = a - _son; if (d > 2048) _tur -= 4096; else if (d < -2048) _tur += 4096; _son = a; return _tur + a; }
};
`,
  'BLEDevice.h': BLE, ...Object.fromEntries(['BLEServer.h', 'BLEUtils.h', 'BLE2902.h', 'BLEService.h', 'BLECharacteristic.h', 'BLEAdvertising.h'].map(h => [h, '#include <BLEDevice.h>\n'])),
  'CAN.h': `
class CANControllerClass {
  int rx, tx, n, k, boy; long _id, _pid; uint32_t a, c, ra, rc;
public:
  CANControllerClass() { rx = 4; tx = 5; n = 0; k = 0; boy = 0; _id = 0; _pid = -1; a = 0; c = 0; ra = 0; rc = 0; }
  void setPins(int r, int t) { rx = r; tx = t; } int begin(long hiz) { return 1; } void end() { } int filter(int id) { return 1; }
  int beginPacket(int id, int dlc = -1, bool rtr = false) { _id = id; n = 0; a = 0; c = 0; return 1; } int beginExtendedPacket(long id, int dlc = -1, bool rtr = false) { return beginPacket(id); }
  size_t write(uint8_t b) { if (n >= 8) return 0; if (n < 4) a |= (uint32_t)b << (8 * n); else c |= (uint32_t)b << (8 * (n - 4)); n++; return 1; }
  size_t write(const uint8_t *b, size_t l) { for (size_t i = 0; i < l; i++) write(b[i]); return l; }
  int endPacket() { return _canAt(tx, _id, n, a, c); }
  int parsePacket() { if (!_canAl(rx)) { _pid = -1; boy = 0; k = 0; return 0; } _pid = _canVeri(0); boy = _canVeri(1); ra = _canVeri(2); rc = _canVeri(3); k = 0; return boy; }
  long packetId() { return _pid; } int packetDlc() { return boy; } bool packetRtr() { return false; } bool packetExtended() { return _pid > 0x7FF; } int available() { return boy - k; }
  int read() { if (k >= boy) return -1; uint8_t v = k < 4 ? (ra >> (8 * k)) & 0xFF : (rc >> (8 * (k - 4))) & 0xFF; k++; return v; } int peek() { if (k >= boy) return -1; return k < 4 ? (ra >> (8 * k)) & 0xFF : (rc >> (8 * (k - 4))) & 0xFF; }
};
CANControllerClass CAN;
`,
  'IRremote.h': IR, 'IRremote.hpp': IR,
  'max6675.h': `
class MAX6675 {
  int8_t k, c, o;
public:
  MAX6675(int8_t sclk, int8_t cs, int8_t miso) { k = sclk; c = cs; o = miso; pinMode(cs, OUTPUT); pinMode(sclk, OUTPUT); pinMode(miso, INPUT); digitalWrite(cs, HIGH); }
  float readCelsius() { digitalWrite(k, LOW); digitalWrite(c, LOW); delayMicroseconds(10); uint16_t v = 0; for (int i = 15; i >= 0; i--) { if (digitalRead(o)) v |= (uint16_t)1 << i; digitalWrite(k, HIGH); delayMicroseconds(10); digitalWrite(k, LOW); delayMicroseconds(10); } digitalWrite(c, HIGH); if (v & 0x4) return NAN; return (v >> 3) * 0.25; }
  float readFahrenheit() { return readCelsius() * 9.0 / 5.0 + 32; }
};
`,
  'NewPing.h': `
#define NO_ECHO 0
class NewPing {
  uint8_t t, e; unsigned int mx;
public:
  NewPing(uint8_t a, uint8_t b, unsigned int m = 500) { t = a; e = b; mx = m; pinMode(t, OUTPUT); pinMode(e, INPUT); }
  unsigned int ping(unsigned int m = 0) { if (m > 0) mx = m; digitalWrite(t, LOW); delayMicroseconds(4); digitalWrite(t, HIGH); delayMicroseconds(10); digitalWrite(t, LOW); unsigned long s = pulseIn(e, HIGH, mx * 57UL + 1000); return s > mx * 57UL ? 0 : s; }
  unsigned long ping_cm(unsigned int m = 0) { return convert_cm(ping(m)); } unsigned long ping_in(unsigned int m = 0) { return convert_in(ping(m)); }
  unsigned long ping_median(uint8_t n = 5) { unsigned int d[15]; int k = 0; if (n > 15) n = 15; for (int i = 0; i < n; i++) { unsigned int v = ping(); if (v) { int j = k; while (j > 0 && d[j - 1] > v) { d[j] = d[j - 1]; j--; } d[j] = v; k++; } delay(29); } return k ? d[k / 2] : 0; }
  static unsigned int convert_cm(unsigned int u) { return (u + 28) / 57; } static unsigned int convert_in(unsigned int u) { return (u + 73) / 146; }
};
`,
  'Bounce2.h': `
class Bounce {
  uint8_t p; bool d, h, deg; unsigned long t; uint16_t a;
public:
  Bounce() { p = 0; a = 10; d = false; h = false; deg = false; t = 0; }
  void attach(int pin) { p = pin; d = digitalRead(p); h = d; t = millis(); } void attach(int pin, int mod) { pinMode(pin, mod); attach(pin); } void interval(uint16_t ms) { a = ms; }
  bool update() { bool v = digitalRead(p); deg = false; if (v != h) { h = v; t = millis(); } else if (v != d && millis() - t >= a) { d = v; deg = true; } return deg; }
  bool read() { return d; } bool changed() { return deg; } bool rose() { return deg && d; } bool fell() { return deg && !d; }
};
`,
  'PID_v1.h': `
#define AUTOMATIC 1
#define MANUAL 0
#define DIRECT 0
#define REVERSE 1
#define P_ON_M 0
#define P_ON_E 1
class PID {
  double *g; double *c; double *s; double kp, ki, kd, top, sg, lo, hi; double p0, i0, d0; int yon; bool oto; unsigned long t, dt;
public:
  PID(double *giris, double *cikis, double *hedef, double p, double i, double d, int y) { g = giris; c = cikis; s = hedef; lo = 0; hi = 255; dt = 100; yon = y; oto = false; top = 0; sg = 0; SetTunings(p, i, d); t = millis() - dt; }
  void SetTunings(double p, double i, double d) { if (p < 0 || i < 0 || d < 0) return; p0 = p; i0 = i; d0 = d; kp = p; ki = i * dt / 1000.0; kd = d / (dt / 1000.0); if (yon == REVERSE) { kp = -kp; ki = -ki; kd = -kd; } }
  void SetSampleTime(int ms) { if (ms > 0) { dt = ms; SetTunings(p0, i0, d0); } } void SetOutputLimits(double a, double b) { if (a >= b) return; lo = a; hi = b; if (oto) { *c = constrain(*c, lo, hi); top = constrain(top, lo, hi); } }
  void SetMode(int m) { bool y = m == AUTOMATIC; if (y && !oto) { top = constrain(*c, lo, hi); sg = *g; } oto = y; } int GetMode() { return oto ? AUTOMATIC : MANUAL; } void SetControllerDirection(int y) { yon = y; SetTunings(p0, i0, d0); }
  bool Compute() { if (!oto) return false; unsigned long n = millis(); if (n - t < dt) return false; double x = *g; double e = *s - x; top = constrain(top + ki * e, lo, hi); *c = constrain(kp * e + top - kd * (x - sg), lo, hi); sg = x; t = n; return true; }
  double GetKp() { return p0; } double GetKi() { return i0; } double GetKd() { return d0; }
};
`,
  'Adafruit_Sensor.h': SENSOR,
  'Adafruit_BMP280.h': '#include <Adafruit_Sensor.h>' + BOSCH(false), 'Adafruit_BME280.h': '#include <Adafruit_Sensor.h>' + BOSCH(true),
  'Adafruit_MPU6050.h': `
#include <Adafruit_Sensor.h>
enum mpu6050_accel_range_t { MPU6050_RANGE_2_G = 0, MPU6050_RANGE_4_G = 1, MPU6050_RANGE_8_G = 2, MPU6050_RANGE_16_G = 3 };
enum mpu6050_gyro_range_t { MPU6050_RANGE_250_DEG = 0, MPU6050_RANGE_500_DEG = 1, MPU6050_RANGE_1000_DEG = 2, MPU6050_RANGE_2000_DEG = 3 };
enum mpu6050_bandwidth_t { MPU6050_BAND_260_HZ = 0, MPU6050_BAND_184_HZ = 1, MPU6050_BAND_94_HZ = 2, MPU6050_BAND_44_HZ = 3, MPU6050_BAND_21_HZ = 4, MPU6050_BAND_10_HZ = 5, MPU6050_BAND_5_HZ = 6 };
class Adafruit_MPU6050 {
  uint8_t _a; uint8_t ar; uint8_t gr; uint8_t bw;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  int16_t _i() { uint8_t h = Wire.read(); uint8_t l = Wire.read(); return (int16_t)((h << 8) | l); }
public:
  Adafruit_MPU6050() { _a = 0x68; ar = 0; gr = 0; bw = 0; }
  bool begin(uint8_t a = 0x68) { _a = a; Wire.begin(); Wire.beginTransmission(_a); Wire.write(0x75); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(_a, (uint8_t)1); if (Wire.read() != 0x68) return false; _w(0x6B, 0x80); delay(100); _w(0x6B, 0x01); setGyroRange(MPU6050_RANGE_500_DEG); setAccelerometerRange(MPU6050_RANGE_2_G); delay(100); return true; }
  void setAccelerometerRange(uint8_t r) { ar = r; _w(0x1C, r << 3); } uint8_t getAccelerometerRange() { return ar; }
  void setGyroRange(uint8_t r) { gr = r; _w(0x1B, r << 3); } uint8_t getGyroRange() { return gr; }
  void setFilterBandwidth(uint8_t b) { bw = b; _w(0x1A, b); } uint8_t getFilterBandwidth() { return bw; }
  void enableSleep(bool e) { _w(0x6B, e ? 0x41 : 0x01); }
  bool getEvent(sensors_event_t *a, sensors_event_t *g, sensors_event_t *t) { Wire.beginTransmission(_a); Wire.write(0x3B); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(_a, (uint8_t)14); float o = (16384 >> ar) / 9.80665; float q = 131.0 / (1 << gr) * 57.29578; a->acceleration.x = _i() / o; a->acceleration.y = _i() / o; a->acceleration.z = _i() / o; t->temperature = _i() / 340.0 + 36.53; g->gyro.x = _i() / q; g->gyro.y = _i() / q; g->gyro.z = _i() / q; return true; }
};
`,
  'MPU6050.h': `
class MPU6050 {
  uint8_t _a;
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(_a); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  int16_t _i() { uint8_t h = Wire.read(); uint8_t l = Wire.read(); return (int16_t)((h << 8) | l); }
  void _o(uint8_t r, uint8_t n) { Wire.beginTransmission(_a); Wire.write(r); Wire.endTransmission(); Wire.requestFrom(_a, n); }
public:
  MPU6050(uint8_t a = 0x68) { _a = a; }
  void initialize() { _w(0x6B, 0x01); _w(0x1B, 0); _w(0x1C, 0); }
  bool testConnection() { Wire.beginTransmission(_a); Wire.write(0x75); if (Wire.endTransmission() != 0) return false; Wire.requestFrom(_a, (uint8_t)1); return Wire.read() == 0x68; }
  void setFullScaleAccelRange(uint8_t r) { _w(0x1C, r << 3); } void setFullScaleGyroRange(uint8_t r) { _w(0x1B, r << 3); }
  void getMotion6(int16_t *ax, int16_t *ay, int16_t *az, int16_t *gx, int16_t *gy, int16_t *gz) { _o(0x3B, 14); *ax = _i(); *ay = _i(); *az = _i(); _i(); *gx = _i(); *gy = _i(); *gz = _i(); }
  void getAcceleration(int16_t *x, int16_t *y, int16_t *z) { _o(0x3B, 6); *x = _i(); *y = _i(); *z = _i(); }
  void getRotation(int16_t *x, int16_t *y, int16_t *z) { _o(0x43, 6); *x = _i(); *y = _i(); *z = _i(); }
  int16_t getTemperature() { _o(0x41, 2); return _i(); }
};
`,
  'RTClib.h': `
class DateTime {
  uint16_t yy; uint8_t mo, dd, hh, mi, ss;
  static uint8_t _ay(uint16_t y, uint8_t m) { if (m == 2) return y % 4 == 0 ? 29 : 28; if (m == 4 || m == 6 || m == 9 || m == 11) return 30; return 31; }
public:
  DateTime(uint16_t y = 2000, uint8_t m = 1, uint8_t d = 1, uint8_t h = 0, uint8_t n = 0, uint8_t s = 0) { yy = y < 100 ? y + 2000 : y; mo = m; dd = d; hh = h; mi = n; ss = s; }
  DateTime(const char *g, const char *z) { yy = atoi(g + 7); dd = atoi(g + 4); hh = atoi(z); mi = atoi(z + 3); ss = atoi(z + 6); char a = g[0]; char b = g[1]; char c = g[2]; mo = a == 'J' ? (b == 'a' ? 1 : (c == 'n' ? 6 : 7)) : a == 'F' ? 2 : a == 'M' ? (c == 'r' ? 3 : 5) : a == 'A' ? (b == 'p' ? 4 : 8) : a == 'S' ? 9 : a == 'O' ? 10 : a == 'N' ? 11 : 12; }
  uint16_t year() const { return yy; } uint8_t month() const { return mo; } uint8_t day() const { return dd; } uint8_t hour() const { return hh; } uint8_t minute() const { return mi; } uint8_t second() const { return ss; }
  uint8_t twelveHour() const { return hh == 0 ? 12 : hh > 12 ? hh - 12 : hh; } uint8_t isPM() const { return hh >= 12; }
  uint16_t _gun() const { uint16_t g = dd; for (uint8_t i = 1; i < mo; i++) g += _ay(yy, i); uint16_t y = yy - 2000; return g + 365 * y + (y + 3) / 4 - 1; }
  uint8_t dayOfTheWeek() const { return (_gun() + 6) % 7; }
  uint32_t secondstime() const { return ((_gun() * 24UL + hh) * 60 + mi) * 60 + ss; }
  uint32_t unixtime() const { return secondstime() + 946684800UL; }
  bool isValid() const { return mo >= 1 && mo <= 12 && dd >= 1 && dd <= _ay(yy, mo) && hh < 24 && mi < 60 && ss < 60; }
};
class _RTC {
protected:
  uint8_t _b(uint8_t v) { return v - 6 * (v >> 4); } uint8_t _c(uint8_t v) { return v + 6 * (v / 10); }
public:
  uint8_t _r(uint8_t r) { Wire.beginTransmission(0x68); Wire.write(r); Wire.endTransmission(); Wire.requestFrom(0x68, 1); return Wire.read(); }
  void _w(uint8_t r, uint8_t v) { Wire.beginTransmission(0x68); Wire.write(r); Wire.write(v); Wire.endTransmission(); }
  bool begin() { Wire.begin(); Wire.beginTransmission(0x68); return Wire.endTransmission() == 0; }
  void adjust(const DateTime &t) { Wire.beginTransmission(0x68); Wire.write((uint8_t)0); Wire.write(_c(t.second())); Wire.write(_c(t.minute())); Wire.write(_c(t.hour())); Wire.write((uint8_t)0); Wire.write(_c(t.day())); Wire.write(_c(t.month())); Wire.write(_c(t.year() - 2000)); Wire.endTransmission(); }
  DateTime now() { Wire.beginTransmission(0x68); Wire.write((uint8_t)0); Wire.endTransmission(); Wire.requestFrom(0x68, 7); uint8_t s = _b(Wire.read() & 0x7F); uint8_t m = _b(Wire.read()); uint8_t h = _b(Wire.read()); Wire.read(); uint8_t d = _b(Wire.read()); uint8_t a = _b(Wire.read() & 0x7F); uint16_t y = _b(Wire.read()) + 2000; return DateTime(y, a, d, h, m, s); }
};
class RTC_DS3231 : public _RTC { public: bool lostPower() { return _r(0x0F) >> 7; } float getTemperature() { int8_t h = _r(0x11); return h + (_r(0x12) >> 6) * 0.25; } };
class RTC_DS1307 : public _RTC { public: bool isrunning() { return !(_r(0) >> 7); } };
`,
  'BH1750.h': `
class BH1750 {
  uint8_t _a; bool _ok;
public:
  enum Mode { UNCONFIGURED = 0, CONTINUOUS_HIGH_RES_MODE = 0x10, CONTINUOUS_HIGH_RES_MODE_2 = 0x11, CONTINUOUS_LOW_RES_MODE = 0x13, ONE_TIME_HIGH_RES_MODE = 0x20 };
  BH1750(uint8_t a = 0x23) { _a = a; _ok = false; }
  bool begin(uint8_t m = 0x10) { Wire.beginTransmission(_a); Wire.write(m); _ok = Wire.endTransmission() == 0; delay(10); return _ok; }
  bool measurementReady() { return _ok; }
  float readLightLevel() { if (!_ok) return -1.0; Wire.requestFrom(_a, (uint8_t)2); uint16_t v = Wire.read(); v = (v << 8) | Wire.read(); return v / 1.2; }
};
`,
  'HX711.h': `
class HX711 {
  uint8_t d, c, g; long ofs; float sc;
public:
  HX711() { ofs = 0; sc = 1; g = 1; }
  void begin(uint8_t dt, uint8_t sck, uint8_t kaz = 128) { d = dt; c = sck; pinMode(c, OUTPUT); pinMode(d, INPUT); digitalWrite(c, LOW); set_gain(kaz); }
  void set_gain(uint8_t k = 128) { g = k == 64 ? 3 : k == 32 ? 2 : 1; }
  bool is_ready() { return digitalRead(d) == LOW; }
  void wait_ready(unsigned long ms = 0) { while (!is_ready()) delay(ms ? ms : 1); }
  bool wait_ready_timeout(unsigned long sure = 1000, unsigned long ms = 0) { unsigned long t = millis(); while (millis() - t < sure) { if (is_ready()) return true; delay(ms ? ms : 1); } return false; }
  long read() { wait_ready(); unsigned long v = 0; for (uint8_t i = 0; i < 24; i++) { digitalWrite(c, HIGH); delayMicroseconds(1); v = (v << 1) | digitalRead(d); digitalWrite(c, LOW); delayMicroseconds(1); } for (uint8_t i = 0; i < g; i++) { digitalWrite(c, HIGH); delayMicroseconds(1); digitalWrite(c, LOW); delayMicroseconds(1); } if (v & 0x800000UL) v |= 0xFF000000UL; return (long)v; }
  long read_average(uint8_t n = 10) { long t = 0; for (uint8_t i = 0; i < n; i++) t += read(); return t / n; }
  double get_value(uint8_t n = 1) { return read_average(n) - ofs; }
  float get_units(uint8_t n = 1) { return get_value(n) / sc; }
  void tare(uint8_t n = 10) { ofs = read_average(n); }
  void set_scale(float s = 1.f) { sc = s; } float get_scale() { return sc; } void set_offset(long o = 0) { ofs = o; } long get_offset() { return ofs; }
  void power_down() { digitalWrite(c, LOW); digitalWrite(c, HIGH); } void power_up() { digitalWrite(c, LOW); }
};
`,
  'TM1637Display.h': `
const uint8_t _TM_RAKAM[16] = { 0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F, 0x77, 0x7C, 0x39, 0x5E, 0x79, 0x71 };
enum { SEG_A = 1, SEG_B = 2, SEG_C = 4, SEG_D = 8, SEG_E = 16, SEG_F = 32, SEG_G = 64, SEG_DP = 128 };
class TM1637Display {
  uint8_t c, d, p; unsigned int g;
  void _bek() { delayMicroseconds(g); }
  void _bas() { pinMode(d, OUTPUT); _bek(); }
  void _dur() { pinMode(d, OUTPUT); _bek(); pinMode(c, INPUT); _bek(); pinMode(d, INPUT); _bek(); }
  void _yaz(uint8_t b) { for (uint8_t i = 0; i < 8; i++) { pinMode(c, OUTPUT); _bek(); if (b & 1) pinMode(d, INPUT); else pinMode(d, OUTPUT); _bek(); pinMode(c, INPUT); _bek(); b >>= 1; } pinMode(c, OUTPUT); pinMode(d, INPUT); _bek(); pinMode(c, INPUT); _bek(); pinMode(c, OUTPUT); _bek(); }
public:
  TM1637Display(uint8_t clk, uint8_t dio, unsigned int gec = 100) { c = clk; d = dio; g = gec; p = 0x0F; pinMode(c, INPUT); pinMode(d, INPUT); digitalWrite(c, LOW); digitalWrite(d, LOW); }
  void setBrightness(uint8_t b, bool on = true) { p = (b & 7) | (on ? 8 : 0); }
  void setSegments(const uint8_t *s, uint8_t n = 4, uint8_t k = 0) { _bas(); _yaz(0x40); _dur(); _bas(); _yaz(0xC0 + (k & 3)); for (uint8_t i = 0; i < n; i++) _yaz(s[i]); _dur(); _bas(); _yaz(0x80 + (p & 15)); _dur(); }
  void clear() { uint8_t s[4] = { 0, 0, 0, 0 }; setSegments(s); }
  uint8_t encodeDigit(uint8_t r) { return _TM_RAKAM[r & 15]; }
  void showNumberDec(int v, bool sif = false, uint8_t n = 4, uint8_t k = 0) { showNumberDecEx(v, 0, sif, n, k); }
  void showNumberDecEx(int v, uint8_t nok = 0, bool sif = false, uint8_t n = 4, uint8_t k = 0) { uint8_t s[4] = { 0, 0, 0, 0 }; bool eks = v < 0; long q = eks ? -(long)v : v; for (int i = n - 1; i >= 0; i--) { if (q || i == n - 1 || sif) s[i] = _TM_RAKAM[q % 10]; else if (eks) { s[i] = 0x40; eks = false; } q /= 10; } for (uint8_t i = 0; i < n; i++) { s[i] |= nok & 0x80; nok <<= 1; } setSegments(s, n, k); }
};
`,
  'LedControl.h': `
const uint8_t _LC_RAKAM[16] = { 0x7E, 0x30, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x70, 0x7F, 0x7B, 0x77, 0x1F, 0x0D, 0x3D, 0x4F, 0x47 };
class LedControl {
  uint8_t dn, ck, cs, n; uint8_t st[64];
  void _g(int a, uint8_t r, uint8_t v) { digitalWrite(cs, LOW); for (int i = n - 1; i >= 0; i--) { shiftOut(dn, ck, MSBFIRST, i == a ? r : 0); shiftOut(dn, ck, MSBFIRST, i == a ? v : 0); } digitalWrite(cs, HIGH); }
public:
  LedControl(int din, int clk, int c, int adet = 1) { dn = din; ck = clk; cs = c; n = constrain(adet, 1, 8); pinMode(dn, OUTPUT); pinMode(ck, OUTPUT); pinMode(cs, OUTPUT); digitalWrite(cs, HIGH); for (int i = 0; i < 64; i++) st[i] = 0; for (int i = 0; i < n; i++) { _g(i, 15, 0); _g(i, 11, 7); _g(i, 9, 0); clearDisplay(i); shutdown(i, true); } }
  int getDeviceCount() { return n; }
  void shutdown(int a, bool b) { _g(a, 12, b ? 0 : 1); } void setScanLimit(int a, int l) { _g(a, 11, l); } void setIntensity(int a, int i) { _g(a, 10, i); }
  void clearDisplay(int a) { for (int i = 0; i < 8; i++) { st[a * 8 + i] = 0; _g(a, i + 1, 0); } }
  void setLed(int a, int r, int c, bool s) { uint8_t m = 0x80 >> c; if (s) st[a * 8 + r] |= m; else st[a * 8 + r] &= ~m; _g(a, r + 1, st[a * 8 + r]); }
  void setRow(int a, int r, uint8_t v) { st[a * 8 + r] = v; _g(a, r + 1, v); }
  void setColumn(int a, int c, uint8_t v) { for (int r = 0; r < 8; r++) setLed(a, r, c, (v >> (7 - r)) & 1); }
  void setDigit(int a, int d, uint8_t v, bool dp) { _g(a, d + 1, _LC_RAKAM[v & 15] | (dp ? 0x80 : 0)); }
};
`,
  'AccelStepper.h': `
class AccelStepper {
  uint8_t tur; uint8_t p[4]; long yer, hed; float hz, mx, iv; unsigned long son; unsigned long ara; uint8_t f; float v;
  void _adim(int y) { yer += y; if (tur == 1) { digitalWrite(p[1], y > 0); digitalWrite(p[0], HIGH); delayMicroseconds(2); digitalWrite(p[0], LOW); return; } if (tur == 8) { f = (f + (y > 0 ? 1 : 7)) & 7; digitalWrite(p[0], f == 7 || f == 0 || f == 1); digitalWrite(p[1], f >= 1 && f <= 3); digitalWrite(p[2], f >= 3 && f <= 5); digitalWrite(p[3], f >= 5 && f <= 7); } else { f = (f + (y > 0 ? 1 : 3)) & 3; digitalWrite(p[0], f == 0 || f == 3); digitalWrite(p[1], f == 0 || f == 1); digitalWrite(p[2], f == 1 || f == 2); digitalWrite(p[3], f == 2 || f == 3); } }
public:
  enum MotorInterfaceType { FUNCTION = 0, DRIVER = 1, FULL2WIRE = 2, FULL4WIRE = 4, HALF4WIRE = 8 };
  AccelStepper(uint8_t t = 4, uint8_t a = 2, uint8_t b = 3, uint8_t c = 4, uint8_t d = 5) { tur = t; p[0] = a; p[1] = b; p[2] = c; p[3] = d; yer = 0; hed = 0; hz = 0; mx = 1; iv = 1; son = 0; ara = 0; f = 0; v = 0; for (int i = 0; i < (t == 1 ? 2 : 4); i++) pinMode(p[i], OUTPUT); }
  void moveTo(long h) { hed = h; } void move(long h) { hed = yer + h; } void setMaxSpeed(float s) { mx = fabs(s); } float maxSpeed() { return mx; } void setAcceleration(float a) { if (a != 0) iv = fabs(a); }
  void setSpeed(float s) { hz = constrain(s, -mx, mx); ara = hz == 0 ? 0 : (unsigned long)(1000000.0 / fabs(hz)); } float speed() { return hz; }
  long distanceToGo() { return hed - yer; } long targetPosition() { return hed; } long currentPosition() { return yer; } void setCurrentPosition(long k) { yer = k; hed = k; hz = 0; v = 0; } bool isRunning() { return !(v == 0 && hed == yer); }
  bool runSpeed() { if (!ara) return false; unsigned long t = micros(); if (t - son >= ara) { _adim(hz > 0 ? 1 : -1); son = t; return true; } return false; }
  bool run() { unsigned long t = micros(); if (v == 0) { if (hed == yer) return false; v = (hed > yer ? 1 : -1) * sqrt(2.0 * iv) * 0.676; ara = (unsigned long)(1000000.0 / fabs(v)); son = t; } if (t - son < ara) return true; son = t; _adim(v > 0 ? 1 : -1); long k = hed - yer; float dur = v * v / (2.0 * iv); if (k == 0 && fabs(v) <= sqrt(2.0 * iv) * 1.5) { v = 0; hz = 0; return false; } bool dogru = (k > 0) == (v > 0) && k != 0; float s = fabs(v); if (dogru && dur < abs(k)) s = sqrt(s * s + 2.0 * iv); else s = s * s > 2.0 * iv ? sqrt(s * s - 2.0 * iv) : sqrt(2.0 * iv) * 0.676; if (s > mx) s = mx; if (!dogru && s <= sqrt(2.0 * iv) * 0.7) v = k > 0 ? s : -s; else v = v > 0 ? s : -s; hz = v; ara = (unsigned long)(1000000.0 / s); return true; }
  void runToPosition() { while (run()) yield(); } void runToNewPosition(long h) { moveTo(h); runToPosition(); } bool runSpeedToPosition() { if (hed == yer) return false; hz = hed > yer ? fabs(hz) : -fabs(hz); return runSpeed(); }
  void stop() { if (v != 0) { long s = (long)(v * v / (2.0 * iv)) + 1; hed = yer + (v > 0 ? s : -s); } } void disableOutputs() { } void enableOutputs() { } void setEnablePin(uint8_t e = 255) { } void setPinsInverted(bool a = false, bool b = false, bool c = false) { }
};
`,
}
export const KUTUPHANELER = Object.keys(K)
/** Kurulan paketlerin getirdiği kütüphaneler */
export const EK = new Map<string, { paket: string; kod: string; ad: string; ozet: string; en: string }>()
/** Paket kütüphanelerinin rehber satırları */
export const ekOzet = (en: boolean) => [...EK].filter(([, k]) => k.ozet).map(([h, k]) => `- **${h}**: ${en ? k.en : k.ozet}`).join('\n')
export const kaynak = (h: string): string | undefined => K[h] ?? EK.get(h)?.kod

/** Yapay zekâ rehberi için: kütüphane, bağlandığı parça ve kullanılabilecek işlevler */
export const KUTUPHANE_OZET = `- **Adafruit_BMP280 / Adafruit_BME280**: begin(0x76), setSampling, readTemperature, readPressure (Pa), readAltitude, readHumidity (yalnız BME280)
- **Adafruit_MPU6050** (+ Adafruit_Sensor): begin, setAccelerometerRange, setGyroRange, setFilterBandwidth, getEvent(&a, &g, &t)
- **MPU6050**: initialize, testConnection, getMotion6, getAcceleration, getRotation, getTemperature. Wire ile yazmaç okumak da çalışır
- **RTClib** (RTC_DS3231, RTC_DS1307, DateTime): begin, adjust, now, lostPower, isrunning, getTemperature; year, month, day, hour, minute, second, dayOfTheWeek, unixtime
- **BH1750**: begin, readLightLevel
- **HX711**: begin(DT, SCK), set_scale, tare, get_units, read, read_average, is_ready
- **TM1637Display**: setBrightness, showNumberDec, showNumberDecEx, setSegments, encodeDigit, clear
- **LedControl** (MAX7219): shutdown, setIntensity, clearDisplay, setLed, setRow, setColumn, setDigit
- **AccelStepper**: setMaxSpeed, setAcceleration, setSpeed, moveTo, move, run, runSpeed, runToPosition, distanceToGo, currentPosition, stop
- **IRremote** (ir-alici): IrReceiver.begin(pin), decode(), decodedIRData.command, resume(); eski IRrecv + decode_results da çalışır
- **Adafruit_PWMServoDriver** (pca9685): begin, setPWMFreq(50), setPWM(kanal, 0, 0-4095), writeMicroseconds, setPin
- **Adafruit_INA219**: begin, getBusVoltage_V, getCurrent_mA, getPower_mW, getShuntVoltage_mV. **Adafruit_ADS1115** (Adafruit_ADS1X15.h): begin, setGain, readADC_SingleEnded, computeVolts
- **VL53L0X**: init, setTimeout, startContinuous, readRangeContinuousMillimeters, readRangeSingleMillimeters. **Adafruit_VL53L0X**: begin, rangingTest(&m, false), readRange
- **Adafruit_AHTX0** (aht20): begin, getEvent(&nem, &sicaklik). **Adafruit_SHT31**: begin(0x44), readTemperature, readHumidity. **max6675.h**: MAX6675(SCK, CS, SO), readCelsius
- **AS5600** (as5600, + Wire.h): begin, isConnected, detectMagnet, rawAngle, readAngle (0-4095), getCumulativePosition; derece = readAngle() * AS5600_RAW_TO_DEGREES
- **CAN** (CAN.h, ESP32 + can-alici): CAN.setPins(rx, tx), begin(500E3), beginPacket(kimlik), write, endPacket, parsePacket, packetId, available, read
- **BluetoothSerial** (ESP32'nin kendi Bluetooth'u): begin("ad"), available, read, readStringUntil, print, println, hasClient. **BLEDevice / BLEServer / BLE2902** (ESP32, S3, C3): sunucu, servis, karakteristik, onWrite, notify; telefonun yazdığı metin yazılabilir ilk karakteristiğe gelir
- **NewPing** (hc-sr04): ping_cm, ping_median, convert_cm. **Bounce2**: Bounce, attach, interval, update, fell, rose. **PID_v1**: PID(&giris, &cikis, &hedef, Kp, Ki, Kd, DIRECT), SetMode, Compute, SetOutputLimits
- **OneWire + DallasTemperature** (DS18B20): begin, requestTemperatures, getTempCByIndex, getTempFByIndex, getDeviceCount, setResolution`
