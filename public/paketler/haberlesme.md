---
ad: Haberleşme Modülleri
surum: 1.0.0
aciklama: BLE, RFID kart okuyucu, nRF24L01, LoRa, GPS ve RS485
en: Communication Modules | BLE, RFID card reader, nRF24L01, LoRa, GPS and RS485
---

```parca
id: hm-10
ad: BLE Modülü (HM-10)
en: BLE Module (HM-10) | Bluetooth 4.0 that also connects to iPhones. Connect from the Phone tab. RXD needs 3.3 V: use a voltage divider on a 5 V board.
takma: hm10 at-09 ble-modulu cc2541
kategori: Haberleşme
aciklama: iPhone'a da bağlanan Bluetooth 4.0. Telefon sekmesinden bağlanılır. RXD ucu 3,3 V ister: 5 V kartta gerilim bölücü koy.
model: hm-10
besleme: 3.6..6
renk: #1d4ed8
genislik: 7
yukseklik: 12
alt: STATE VCC GND TXD/TX RXD/RX EN/BRK
ayar: ad = HM-10
ayar: hiz = 9600
yuk: VCC 9mA
cizim: anten 22,8 46,9; metal 20,22 50,44 CC2541; isik 78,88 #ff3b30 = VCC>3
```

```parca
id: rc522
ad: RFID Kart Okuyucu (RC522)
en: RFID Card Reader (RC522) | 13.56 MHz card and tag reader. Runs on 3.3 V only. Turn on the "present" switch to hold a card near it.
takma: mfrc522 rfid rfid-rc522 kart-okuyucu nfc
kategori: Haberleşme
aciklama: 13,56 MHz kart ve anahtarlık okur. Yalnız 3,3 V ile çalışır. Kart yaklaştırmak için "okut" anahtarını aç.
model: rc522
besleme: 2.5..3.6
renk: #1d4ed8
genislik: 14
yukseklik: 23
olcu: 40x60x6
agirlik: 9
alt: SDA/SS SCK MOSI MISO IRQ GND RST VCC/3V3/3.3V
surgu: kart 1..5 = 1
anahtar: okut
yuk: VCC 20mA
cizim: cip 62,150 36,30 RC522; metal 108,152 22,12 27.1; daire 80,72 58 #17409c h=0.1; daire 80,72 48 #1d4ed8 h=0.12; yazi 80,75 RFID; isik 34,166 #ff3b30 = VCC>2.5
```

```kutuphane MFRC522.h MFRC522
// RC522: MFRC522 rfid(SS, RST), SPI.begin(), PCD_Init, PICC_IsNewCardPresent, PICC_ReadCardSerial, uid.uidByte[], uid.size, PICC_HaltA, PCD_StopCrypto1
// en: RC522: MFRC522 rfid(SS, RST), SPI.begin(), PCD_Init, PICC_IsNewCardPresent, PICC_ReadCardSerial, uid.uidByte[], uid.size, PICC_HaltA, PCD_StopCrypto1
#include <SPI.h>
class MFRC522 {
  uint8_t _s, _r; bool ok;
public:
  typedef struct { byte size; byte uidByte[10]; byte sak; } Uid;
  enum PICC_Type { PICC_TYPE_UNKNOWN = 0, PICC_TYPE_MIFARE_MINI = 3, PICC_TYPE_MIFARE_1K = 4, PICC_TYPE_MIFARE_4K = 5 };
  Uid uid;
  MFRC522(uint8_t s = 10, uint8_t r = 9) { _s = s; _r = r; ok = false; uid.size = 0; uid.sak = 0; }
  void PCD_Init() { pinMode(_s, OUTPUT); digitalWrite(_s, HIGH); pinMode(_r, OUTPUT); digitalWrite(_r, HIGH); delay(50); ok = _cih("rfid", _s, 0, _r) == 1; }
  void PCD_Init(uint8_t s, uint8_t r) { _s = s; _r = r; PCD_Init(); }
  bool PCD_PerformSelfTest() { return ok; }
  void PCD_DumpVersionToSerial() { Serial.println(ok ? "Firmware Version: 0x92 = v2.0" : "WARNING: Communication failure, is the MFRC522 properly connected?"); }
  void PCD_SetAntennaGain(uint8_t g) { }
  bool PICC_IsNewCardPresent() { if (!ok) return false; return _cih("rfid", _s, 1) == 1; }
  bool PICC_ReadCardSerial() { if (!ok || _cih("rfid", _s, 1) != 1) return false; uid.size = 4; for (byte i = 0; i < 4; i++) uid.uidByte[i] = _cih("rfid", _s, 2, i); uid.sak = 0x08; delay(5); return true; }
  void PICC_HaltA() { if (ok) _cih("rfid", _s, 3); }
  void PCD_StopCrypto1() { }
  int PICC_GetType(byte sak) { return sak == 0x08 ? 4 : 0; }
  String PICC_GetTypeName(int t) { return t == 4 ? "MIFARE 1KB" : "Unknown type"; }
  void PICC_DumpToSerial(Uid *u) { Serial.print("Card UID:"); for (byte i = 0; i < u->size; i++) { Serial.print(u->uidByte[i] < 0x10 ? " 0" : " "); Serial.print(u->uidByte[i], HEX); } Serial.println(); PICC_HaltA(); }
};
```

```parca
id: nrf24l01
ad: 2,4 GHz Telsiz (nRF24L01+)
en: 2.4 GHz Radio (nRF24L01+) | Low-cost radio between two boards. Put two in the same circuit and they hear each other. Set how far apart they are, the walls and the interference with the sliders. Runs on 3.3 V only.
takma: nrf24 nrf24l01+ rf24 telsiz
kategori: Haberleşme
aciklama: İki kart arasında ucuz telsiz. Aynı devredeki iki modül birbirini duyar; aradaki mesafeyi, duvarları ve paraziti sürgülerden ayarla. Yalnız 3,3 V ile çalışır.
model: nrf24l01
besleme: 1.9..3.6
renk: #17191c
genislik: 9
yukseklik: 13
olcu: 15.2x29x12
agirlik: 2
baglanti: kablolu
alt: GND VCC CE CSN SCK MOSI MISO IRQ
surgu: konum 0..500 = 0 m
surgu: engel 0..5 = 0
surgu: parazit 0..90 = 0 %
yuk: VCC 13mA
cizim: anten 28,8 54,20; cip 44,46 22,22 nRF24; metal 74,48 22,12 16.0
```

```parca
id: lora-sx1278
ad: LoRa Telsiz (SX1278, 433 MHz)
en: LoRa Radio (SX1278, 433 MHz) | Long-range radio, several kilometres in open air. Put two in the same circuit and they hear each other. Set how far apart they are and the walls with the sliders. Runs on 3.3 V only.
takma: lora ra-02 sx1278 sx1276 lora-ra02
kategori: Haberleşme
aciklama: Açık alanda kilometrelerce giden telsiz. Aynı devredeki iki modül birbirini duyar; aradaki mesafeyi ve duvarları sürgülerden ayarla. Yalnız 3,3 V ile çalışır.
model: lora-sx1278
besleme: 1.8..3.6
renk: #1d4ed8
genislik: 9
yukseklik: 14
baglanti: kablolu
alt: VCC GND NSS/CS SCK MOSI MISO RST DIO0
surgu: konum 0..20000 = 0 m
surgu: engel 0..10 = 0
yuk: VCC 12mA
cizim: metal 24,22 62,66 Ra-02; daire 96,28 6 #d8b45a h=2; yazi 55,14 433 MHz
```

```parca
id: gps-neo6m
ad: GPS Modülü (NEO-6M)
en: GPS Module (NEO-6M) | Sends its position once a second over serial at 9600 baud. Set the position and the number of satellites with the sliders.
takma: gps neo-6m neo6m ublox gy-gps6mv2
kategori: Haberleşme
aciklama: Konumunu saniyede bir 9600 hızında seri porttan gönderir. Konumu ve uydu sayısını sürgülerden ayarla.
besleme: 3..5.5
renk: #1d4ed8
genislik: 12
yukseklik: 12
olcu: 26x36x7
agirlik: 12
baglanti: kablolu
alt: VCC RX TX GND
surgu: enlem -90..90 = 39.9334 °
surgu: boylam -180..180 = 32.8597 °
surgu: rakim 0..4000 = 890 m
surgu: surat 0..200 = 0 km/h
surgu: uydu 0..12 = 8
seri: TX 9600 1000ms = "$GPRMC,{zaman:saat}.00,{uydu>3:AV},{enlem:enlem},{enlem:KG},{boylam:boylam},{boylam:DB},{surat/1.852:.2},0.00,{zaman:tarih},,,A{nmea}\r\n$GPGGA,{zaman:saat}.00,{enlem:enlem},{enlem:KG},{boylam:boylam},{boylam:DB},{uydu>3},{uydu:02.0},1.01,{rakim:.1},M,36.0,M,,{nmea}\r\n"
yuk: VCC 45mA
cizim: metal 40,20 60,50 NEO-6M; cip 14,30 16,16; daire 120,40 6 #d8b45a h=2; isik 22,70 #2ecc55 = ve(uydu>3,(t%1)<0.15)
```

```kutuphane TinyGPS++.h TinyGPSPlus
// GPS modülü: gps.encode(seri.read()), location.isValid/lat/lng, satellites.value, altitude.meters, speed.kmph, date.year, time.hour
// en: GPS module: gps.encode(serial.read()), location.isValid/lat/lng, satellites.value, altitude.meters, speed.kmph, date.year, time.hour
struct TinyGPSLocation { bool v, u; double a, b; bool isValid() { return v; } bool isUpdated() { return u; } double lat() { u = false; return a; } double lng() { u = false; return b; } uint32_t age() { return 0; } };
struct TinyGPSInteger { bool v, u; uint32_t n; bool isValid() { return v; } bool isUpdated() { return u; } uint32_t value() { u = false; return n; } };
struct TinyGPSHDOP { bool v, u; double n; bool isValid() { return v; } bool isUpdated() { return u; } double hdop() { u = false; return n; } int32_t value() { u = false; return n * 100; } };
struct TinyGPSAltitude { bool v, u; double n; bool isValid() { return v; } bool isUpdated() { return u; } double meters() { u = false; return n; } double feet() { return n * 3.28084; } double kilometers() { return n / 1000.0; } };
struct TinyGPSSpeed { bool v, u; double n; bool isValid() { return v; } bool isUpdated() { return u; } double knots() { u = false; return n; } double kmph() { u = false; return n * 1.852; } double mps() { return n * 0.514444; } double mph() { return n * 1.15078; } };
struct TinyGPSCourse { bool v, u; double n; bool isValid() { return v; } bool isUpdated() { return u; } double deg() { u = false; return n; } };
struct TinyGPSDate { bool v, u; uint32_t n; bool isValid() { return v; } bool isUpdated() { return u; } uint16_t year() { u = false; return 2000 + n % 100; } uint8_t month() { return n / 100 % 100; } uint8_t day() { return n / 10000; } uint32_t value() { return n; } };
struct TinyGPSTime { bool v, u; uint32_t n; bool isValid() { return v; } bool isUpdated() { return u; } uint8_t hour() { u = false; return n / 10000; } uint8_t minute() { return n / 100 % 100; } uint8_t second() { return n % 100; } uint8_t centisecond() { return 0; } uint32_t value() { return n * 100; } };
class TinyGPSPlus {
  String s; uint32_t say, ok, bad, fix;
  String _al(int k) { int a = 0; for (int i = 0; i < k; i++) { a = s.indexOf(',', a); if (a < 0) return ""; a++; } int b = s.indexOf(',', a); if (b < 0) b = s.indexOf('*', a); return s.substring(a, b); }
  double _der(String q, String y) { double h = q.toDouble(); int d = h / 100; double r = d + (h - d * 100.0) / 60.0; return (y == "S" || y == "W") ? -r : r; }
  bool _cumle() { int y = s.indexOf('*'); if (y < 0 || s.charAt(0) != '$') return false; uint8_t c = 0; for (int i = 1; i < y; i++) c ^= (uint8_t)s.charAt(i); String h = s.substring(y + 1, y + 3); uint8_t b = strtol(h.c_str(), 0, 16); if (b != c) { bad++; return false; } ok++;
    String t = s.substring(3, 6);
    if (t == "RMC") { time.n = _al(1).toInt(); time.v = time.u = true; date.n = _al(9).toInt(); date.v = date.u = true; if (_al(2) == "A") { location.a = _der(_al(3), _al(4)); location.b = _der(_al(5), _al(6)); location.v = location.u = true; speed.n = _al(7).toDouble(); speed.v = speed.u = true; course.n = _al(8).toDouble(); course.v = course.u = true; fix++; } else location.v = false; }
    else if (t == "GGA") { satellites.n = _al(7).toInt(); satellites.v = satellites.u = true; hdop.n = _al(8).toDouble(); hdop.v = hdop.u = true; if (_al(6) != "0") { altitude.n = _al(9).toDouble(); altitude.v = altitude.u = true; } }
    return true; }
public:
  TinyGPSLocation location; TinyGPSDate date; TinyGPSTime time; TinyGPSSpeed speed; TinyGPSCourse course; TinyGPSAltitude altitude; TinyGPSInteger satellites; TinyGPSHDOP hdop;
  TinyGPSPlus() { s = ""; say = 0; ok = 0; bad = 0; fix = 0; }
  bool encode(char c) { say++; if (c == '\r') return false; if (c == '\n') { bool r = _cumle(); s = ""; return r; } if (c == '$') s = ""; if (s.length() < 100) s += c; return false; }
  uint32_t charsProcessed() { return say; } uint32_t sentencesWithFix() { return fix; } uint32_t failedChecksum() { return bad; } uint32_t passedChecksum() { return ok; }
  static double distanceBetween(double a, double b, double c, double d) { double e = radians(b - d); double se = sin(e), ce = cos(e); a = radians(a); c = radians(c); double sa = sin(a), ca = cos(a), sc = sin(c), cc = cos(c); double k = ca * sc - sa * cc * ce; k = sqrt(k * k + cc * se * cc * se); return atan2(k, sa * sc + ca * cc * ce) * 6372795.0; }
};
```

```parca
id: rs485-max485
ad: RS485 Dönüştürücü (MAX485)
en: RS485 Converter (MAX485) | Carries serial data hundreds of metres over two wires. DE and RE HIGH: transmit, LOW: receive.
takma: max485 rs485 modbus-modul
kategori: Haberleşme
aciklama: Seri veriyi iki telle yüzlerce metre taşır. DE ile RE HIGH iken gönderir, LOW iken dinler.
besleme: 4.5..5.5
renk: #1d4ed8
genislik: 9
yukseklik: 14
olcu: 14x44x12
agirlik: 6
alt: RO RE DE DI
ust: VCC B A GND
cikis: RO = eger(RE<1.5,eger(A-B>-0.2,VCC,0),yok)
cikis: A = eger(DE>2,eger(DI>1.5,3.6,1.2),yok)
cikis: B = eger(DE>2,eger(DI>1.5,1.2,3.6),yok)
direnc: DI VCC = 10000
direnc: A B = 120
yuk: VCC 1mA
cizim: cip 40,58 30,22 MAX485; kutu 38,22 34,22 #2f7de1 h=10; isik 24,70 #ff3b30 = VCC>4
```
