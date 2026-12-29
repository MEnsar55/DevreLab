---
ad: Ekranlar ve Işıklar
surum: 1.0.0
aciklama: Renkli TFT ekranlar, 20x4 LCD, NeoPixel halka ve matris
en: Displays and Lights | Colour TFT displays, 20x4 LCD, NeoPixel ring and matrix
---

```parca
id: tft-st7735
ad: Renkli TFT 1.8" (ST7735, 128x160)
en: Colour TFT 1.8" (ST7735, 128x160) | 128x160 colour display over SPI. Pin order varies by maker, go by the labels.
takma: st7735 tft-1.8 tft18
kategori: Işık ve Ekran
aciklama: SPI ile çalışan 128x160 renkli ekran. Pin sırası üreticiye göre değişir, etiketlere bak.
model: tft-st7735
besleme: 2.8..5.5
renk: #b91c1c
genislik: 12
yukseklik: 21
olcu: 34.5x56x6
agirlik: 16
alt: GND VCC SCK/SCL MOSI/SDA RST/RES DC/RS/A0 CS BL/LED
yuk: VCC 60mA
```

```parca
id: tft-st7789
ad: Renkli TFT 1.3" (ST7789, 240x240)
en: Colour TFT 1.3" (ST7789, 240x240) | Sharp 240x240 colour display over SPI. It has no CS pin: write -1 for CS in the code. Runs on 3.3 V.
takma: st7789 tft-1.3 tft13
kategori: Işık ve Ekran
aciklama: SPI ile çalışan keskin 240x240 renkli ekran. CS ucu yoktur, kodda CS yerine -1 yaz. 3,3 V ile çalışır.
model: tft-st7789
besleme: 2.8..3.6
renk: #14479c
genislik: 9
yukseklik: 14
olcu: 27.8x39.2x4
agirlik: 7
alt: GND VCC SCK/SCL MOSI/SDA RST/RES DC BL/BLK
yuk: VCC 40mA
```

```parca
id: tft-ili9341
ad: Renkli TFT 2.4" (ILI9341, 240x320)
en: Colour TFT 2.4" (ILI9341, 240x320) | Large 240x320 colour display over SPI. Use a 3.3 V board or a level shifter. Touch works: press the screen while the simulation runs.
takma: ili9341 tft-2.4 tft24 tft-2.8 xpt2046 dokunmatik-ekran
kategori: Işık ve Ekran
aciklama: SPI ile çalışan 240x320 büyük renkli ekran. 3,3 V kartla ya da seviye çeviriciyle kullan. Dokunmatiği çalışır: simülasyonda ekrana basılı tut.
model: tft-ili9341
besleme: 2.8..5.5
renk: #b91c1c
genislik: 15
yukseklik: 27
olcu: 42.7x77x6
agirlik: 27
alt: VCC GND CS RST/RESET DC MOSI/SDI SCK BL/LED MISO/SDO T_CLK T_CS T_DIN T_DO T_IRQ
surgu: dokunX 0..239 = 120
surgu: dokunY 0..319 = 160
dugme: dokun
yuk: VCC 80mA
```

```kutuphane devrelab_tft.h
#include <SPI.h>
#include <Adafruit_GFX.h>
class _Tft {
protected:
  int16_t _cs, _dc, _rst, _mo, _ck, W, H, w, h, cx, cy; int32_t fg, bg; uint8_t ts, rot; bool sar;
  void _bas(int16_t a, int16_t b) { W = a; H = b; w = a; h = b; if (_rst >= 0) { pinMode(_rst, OUTPUT); digitalWrite(_rst, HIGH); } if (_cs >= 0) { pinMode(_cs, OUTPUT); digitalWrite(_cs, HIGH); } pinMode(_dc, OUTPUT); delay(120); _cih("tft", _dc, 0, _cs, W, H, _mo, _ck); }
public:
  _Tft(int16_t cs, int16_t dc, int16_t rst, int16_t mo = -1, int16_t ck = -1) { _cs = cs; _dc = dc; _rst = rst; _mo = mo; _ck = ck; w = 0; h = 0; W = 0; H = 0; cx = 0; cy = 0; fg = 0xFFFF; bg = -1; ts = 1; rot = 0; sar = true; }
  int16_t width() { return w; } int16_t height() { return h; } uint8_t getRotation() { return rot; } int16_t getCursorX() { return cx; } int16_t getCursorY() { return cy; }
  uint16_t color565(uint8_t r, uint8_t g, uint8_t b) { return ((r & 0xF8) << 8) | ((g & 0xFC) << 3) | (b >> 3); }
  void setRotation(uint8_t r) { rot = r & 3; if (rot & 1) { w = H; h = W; } else { w = W; h = H; } _cih("tft", _dc, 7, rot); }
  void invertDisplay(bool b) { } void setSPISpeed(uint32_t f) { } void startWrite() { } void endWrite() { } void cp437(bool b) { }
  void fillRect(int16_t x, int16_t y, int16_t a, int16_t b, uint16_t c) { _cih("tft", _dc, 1, x, y, a, b, c); }
  void fillScreen(uint16_t c) { fillRect(0, 0, w, h, c); }
  void drawPixel(int16_t x, int16_t y, uint16_t c) { _cih("tft", _dc, 2, x, y, c); }
  void drawFastHLine(int16_t x, int16_t y, int16_t a, uint16_t c) { fillRect(x, y, a, 1, c); } void drawFastVLine(int16_t x, int16_t y, int16_t b, uint16_t c) { fillRect(x, y, 1, b, c); }
  void drawLine(int16_t a, int16_t b, int16_t c, int16_t d, uint16_t k) { _cih("tft", _dc, 4, a, b, c, d, k); }
  void drawRect(int16_t x, int16_t y, int16_t a, int16_t b, uint16_t c) { drawFastHLine(x, y, a, c); drawFastHLine(x, y + b - 1, a, c); drawFastVLine(x, y, b, c); drawFastVLine(x + a - 1, y, b, c); }
  void drawCircle(int16_t x, int16_t y, int16_t r, uint16_t c) { _cih("tft", _dc, 5, x, y, r, c, 0, 15); } void fillCircle(int16_t x, int16_t y, int16_t r, uint16_t c) { _cih("tft", _dc, 5, x, y, r, c, 1, 15); }
  void drawTriangle(int16_t a, int16_t b, int16_t c, int16_t d, int16_t e, int16_t f, uint16_t k) { drawLine(a, b, c, d, k); drawLine(c, d, e, f, k); drawLine(e, f, a, b, k); }
  void fillTriangle(int16_t a, int16_t b, int16_t c, int16_t d, int16_t e, int16_t f, uint16_t k) { _cih("tft", _dc, 6, a, b, c, d, e, f, k); }
  void drawRoundRect(int16_t x, int16_t y, int16_t a, int16_t b, int16_t r, uint16_t c) { drawFastHLine(x + r, y, a - 2 * r, c); drawFastHLine(x + r, y + b - 1, a - 2 * r, c); drawFastVLine(x, y + r, b - 2 * r, c); drawFastVLine(x + a - 1, y + r, b - 2 * r, c); _cih("tft", _dc, 5, x + r, y + r, r, c, 0, 1); _cih("tft", _dc, 5, x + a - r - 1, y + r, r, c, 0, 2); _cih("tft", _dc, 5, x + a - r - 1, y + b - r - 1, r, c, 0, 4); _cih("tft", _dc, 5, x + r, y + b - r - 1, r, c, 0, 8); }
  void fillRoundRect(int16_t x, int16_t y, int16_t a, int16_t b, int16_t r, uint16_t c) { fillRect(x, y + r, a, b - 2 * r, c); fillRect(x + r, y, a - 2 * r, b, c); fillCircle(x + r, y + r, r, c); fillCircle(x + a - r - 1, y + r, r, c); fillCircle(x + r, y + b - r - 1, r, c); fillCircle(x + a - r - 1, y + b - r - 1, r, c); }
  void drawBitmap(int16_t x, int16_t y, const uint8_t *p, int16_t a, int16_t b, uint16_t c) { int16_t s = (a + 7) / 8; for (int16_t j = 0; j < b; j++) for (int16_t i = 0; i < a; i++) if (p[j * s + i / 8] & (0x80 >> (i & 7))) drawPixel(x + i, y + j, c); }
  void drawChar(int16_t x, int16_t y, unsigned char c, uint16_t f, uint16_t b, uint8_t s) { _cih("tft", _dc, 3, x, y, c, f, f == b ? -1 : (int32_t)b, s); }
  void setCursor(int16_t x, int16_t y) { cx = x; cy = y; } void setTextColor(uint16_t c) { fg = c; bg = -1; } void setTextColor(uint16_t c, uint16_t b) { fg = c; bg = b; } void setTextSize(uint8_t s) { ts = s > 0 ? s : 1; } void setTextWrap(bool b) { sar = b; }
  void getTextBounds(const String &s, int16_t x, int16_t y, int16_t *x1, int16_t *y1, uint16_t *a, uint16_t *b) { *x1 = x; *y1 = y; *a = s.length() * 6 * ts; *b = 8 * ts; }
  size_t write(uint8_t c) { if (c == '\n') { cx = 0; cy += 8 * ts; } else if (c != '\r') { if (sar && cx + 6 * ts > w) { cx = 0; cy += 8 * ts; } _cih("tft", _dc, 3, cx, cy, c, fg, bg, ts); cx += 6 * ts; } return 1; }
  void print(const String &s) { for (unsigned int i = 0; i < s.length(); i++) write((uint8_t)s.charAt(i)); }
  void print(int v) { print(String(v)); } void print(unsigned long v) { print(String(v)); } void print(double v) { print(String(v, 2)); } void print(char c) { write((uint8_t)c); }
  void print(int v, int b) { print(String(v, b)); } void print(double v, int d) { print(String(v, d)); }
  void println() { write('\n'); } void println(const String &s) { print(s); println(); } void println(int v) { print(v); println(); } void println(unsigned long v) { print(v); println(); } void println(double v) { print(v); println(); } void println(char c) { print(c); println(); }
  void println(int v, int b) { print(v, b); println(); } void println(double v, int d) { print(v, d); println(); }
};
```

```kutuphane Adafruit_ST7735.h Adafruit ST7735 and ST7789 Library
// ST7735 ekran: Adafruit_ST7735 tft(CS, DC, RST), initR(INITR_BLACKTAB), setRotation, fillScreen, fillRect, drawLine, drawCircle, setCursor, setTextColor, setTextSize, print. Renkler ST77XX_RED gibi
// en: ST7735 display: Adafruit_ST7735 tft(CS, DC, RST), initR(INITR_BLACKTAB), setRotation, fillScreen, fillRect, drawLine, drawCircle, setCursor, setTextColor, setTextSize, print. Colours such as ST77XX_RED
#include <devrelab_tft.h>
#define INITR_GREENTAB 0
#define INITR_REDTAB 1
#define INITR_BLACKTAB 2
#define INITR_144GREENTAB 1
#define ST77XX_BLACK 0x0000
#define ST77XX_WHITE 0xFFFF
#define ST77XX_RED 0xF800
#define ST77XX_GREEN 0x07E0
#define ST77XX_BLUE 0x001F
#define ST77XX_CYAN 0x07FF
#define ST77XX_MAGENTA 0xF81F
#define ST77XX_YELLOW 0xFFE0
#define ST77XX_ORANGE 0xFC00
#define ST7735_BLACK 0x0000
#define ST7735_WHITE 0xFFFF
#define ST7735_RED 0xF800
#define ST7735_GREEN 0x07E0
#define ST7735_BLUE 0x001F
#define ST7735_CYAN 0x07FF
#define ST7735_MAGENTA 0xF81F
#define ST7735_YELLOW 0xFFE0
#define ST7735_ORANGE 0xFC00
class Adafruit_ST7735 : public _Tft {
public:
  Adafruit_ST7735(int16_t cs, int16_t dc, int16_t rst) : _Tft(cs, dc, rst) { }
  Adafruit_ST7735(int16_t cs, int16_t dc, int16_t mo, int16_t ck, int16_t rst) : _Tft(cs, dc, rst, mo, ck) { }
  void initR(uint8_t t = 0) { _bas(128, 160); } void initB() { _bas(128, 160); }
};
```

```kutuphane Adafruit_ST7789.h Adafruit ST7735 and ST7789 Library
// ST7789 ekran: Adafruit_ST7789 tft(CS, DC, RST), init(240, 240, SPI_MODE3); çizim işlevleri ST7735 ile aynıdır
// en: ST7789 display: Adafruit_ST7789 tft(CS, DC, RST), init(240, 240, SPI_MODE3); drawing functions are the same as ST7735
#include <devrelab_tft.h>
#define ST77XX_BLACK 0x0000
#define ST77XX_WHITE 0xFFFF
#define ST77XX_RED 0xF800
#define ST77XX_GREEN 0x07E0
#define ST77XX_BLUE 0x001F
#define ST77XX_CYAN 0x07FF
#define ST77XX_MAGENTA 0xF81F
#define ST77XX_YELLOW 0xFFE0
#define ST77XX_ORANGE 0xFC00
class Adafruit_ST7789 : public _Tft {
public:
  Adafruit_ST7789(int16_t cs, int16_t dc, int16_t rst) : _Tft(cs, dc, rst) { }
  Adafruit_ST7789(int16_t cs, int16_t dc, int16_t mo, int16_t ck, int16_t rst) : _Tft(cs, dc, rst, mo, ck) { }
  void init(uint16_t a, uint16_t b, uint8_t m = 0) { _bas(a, b); }
};
```

```kutuphane Adafruit_ILI9341.h Adafruit ILI9341
// ILI9341 ekran: Adafruit_ILI9341 tft(CS, DC, RST), begin(); çizim işlevleri ST7735 ile aynıdır, renkler ILI9341_RED gibi
// en: ILI9341 display: Adafruit_ILI9341 tft(CS, DC, RST), begin(); drawing functions are the same as ST7735, colours such as ILI9341_RED
#include <devrelab_tft.h>
#define ILI9341_TFTWIDTH 240
#define ILI9341_TFTHEIGHT 320
#define ILI9341_BLACK 0x0000
#define ILI9341_NAVY 0x000F
#define ILI9341_DARKGREEN 0x03E0
#define ILI9341_DARKGREY 0x7BEF
#define ILI9341_LIGHTGREY 0xC618
#define ILI9341_BLUE 0x001F
#define ILI9341_GREEN 0x07E0
#define ILI9341_CYAN 0x07FF
#define ILI9341_RED 0xF800
#define ILI9341_MAGENTA 0xF81F
#define ILI9341_YELLOW 0xFFE0
#define ILI9341_ORANGE 0xFD20
#define ILI9341_WHITE 0xFFFF
class Adafruit_ILI9341 : public _Tft {
public:
  Adafruit_ILI9341(int16_t cs, int16_t dc, int16_t rst = -1) : _Tft(cs, dc, rst) { }
  Adafruit_ILI9341(int16_t cs, int16_t dc, int16_t mo, int16_t ck, int16_t rst, int16_t mi = -1) : _Tft(cs, dc, rst, mo, ck) { }
  void begin(uint32_t f = 0) { _bas(240, 320); }
};
```

```parca
id: lcd2004-i2c
ad: LCD 20x4 (I2C)
en: LCD 20x4 (I2C) | Four rows of 20 characters. Used with LiquidCrystal_I2C, just like the 16x2 display.
takma: lcd2004 lcd-20x4
kategori: Işık ve Ekran
aciklama: 20 karakterlik dört satır. 16x2 ekranla aynı biçimde LiquidCrystal_I2C ile kullanılır.
model: lcd2004-i2c
besleme: 4..5.8
renk: #1d4ed8
genislik: 37
yukseklik: 24
olcu: 98x60x20
agirlik: 60
delikler: 2.5,2.5,3 95.5,2.5,3 2.5,57.5,3 95.5,57.5,3
baglanti: kablolu
sol: GND VCC SDA SCL
ayar: adres = 0x27
yuk: VCC 80mA
```

```parca
id: neopixel-halka
ad: NeoPixel Halka (16 LED)
en: NeoPixel Ring (16 LEDs) | Ring of individually controlled colour LEDs. Used with Adafruit_NeoPixel.
takma: neopixel-ring ws2812-halka led-halka
kategori: Işık ve Ekran
aciklama: Her LED'i ayrı renk alan halka. Adafruit_NeoPixel ile kullanılır.
model: neopixel
besleme: 3.4..5.6
zemin: yok
genislik: 25
yukseklik: 28
olcu: 68x68x3.5
agirlik: 9
baglanti: kablolu
alt: VCC GND DIN DOUT
ayar: adet = 16
```

```parca
id: neopixel-matris
ad: NeoPixel Matris (8x8)
en: NeoPixel Matrix (8x8) | 64 individually controlled colour LEDs. At full white it draws close to 4 A.
takma: neopixel-matrix ws2812-matris
kategori: Işık ve Ekran
aciklama: Her biri ayrı renk alan 64 LED. Hepsi tam beyazken 4 A'e yakın akım çeker.
model: neopixel
besleme: 3.4..5.6
zemin: yok
genislik: 25
yukseklik: 28
olcu: 65x65x3.5
agirlik: 14
baglanti: kablolu
alt: VCC GND DIN DOUT
ayar: adet = 64
```

```kutuphane XPT2046_Touchscreen.h XPT2046_Touchscreen
// Dokunmatik: XPT2046_Touchscreen ts(T_CS, T_IRQ), begin() ya da begin(SPIClass), setRotation(1), touched(), getPoint() → x, y ham 0-4095. Ekrana çevirmek için: x = map(p.x, 200, 3700, 0, tft.width()), y = map(p.y, 240, 3800, 0, tft.height())
// en: Touch: XPT2046_Touchscreen ts(T_CS, T_IRQ), begin() or begin(SPIClass), setRotation(1), touched(), getPoint() → raw x, y 0-4095. To map to the screen: x = map(p.x, 200, 3700, 0, tft.width()), y = map(p.y, 240, 3800, 0, tft.height())
#include <SPI.h>
class TS_Point { public: int16_t x, y, z; TS_Point() { x = 0; y = 0; z = 0; } TS_Point(int16_t a, int16_t b, int16_t c) { x = a; y = b; z = c; } };
class XPT2046_Touchscreen {
  uint8_t _cs, _irq, _rot; bool _ok; int16_t _x, _y, _z;
  void _al() { _z = 0; if (!_ok) return; _z = _cih("xpt", _cs, 1); if (_z < 300) { _z = 0; return; } int16_t a = _cih("xpt", _cs, 2), b = _cih("xpt", _cs, 3); if (_rot == 0) { _x = 4095 - b; _y = a; } else if (_rot == 1) { _x = a; _y = b; } else if (_rot == 2) { _x = b; _y = 4095 - a; } else { _x = 4095 - a; _y = 4095 - b; } }
public:
  XPT2046_Touchscreen(uint8_t cs, uint8_t irq = 255) { _cs = cs; _irq = irq; _rot = 1; _ok = false; _x = 0; _y = 0; _z = 0; }
  bool begin() { return begin(SPI); }
  bool begin(SPIClass &s) { pinMode(_cs, OUTPUT); digitalWrite(_cs, HIGH); if (_irq != 255) pinMode(_irq, INPUT); _ok = _cih("xpt", _cs, 0, s._pin(0), s._pin(1), s._pin(2)) == 1; return true; }
  void setRotation(uint8_t r) { _rot = r % 4; }
  bool tirqTouched() { return _irq == 255 || digitalRead(_irq) == LOW; }
  bool touched() { _al(); return _z >= 300; }
  TS_Point getPoint() { _al(); return TS_Point(_x, _y, _z); }
  void readData(uint16_t *x, uint16_t *y, uint8_t *z) { _al(); *x = _x; *y = _y; *z = _z; }
  bool bufferEmpty() { return true; }
};
```
