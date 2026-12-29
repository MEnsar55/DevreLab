---
ad: Espressif ESP
surum: 1.2.0
aciklama: ESP32, S2, S3, C3, C6, ESP8266, D1 mini, ESP32-CAM ve XIAO kartları
en: Espressif ESP | ESP32, S2, S3, C3, C6, ESP8266, D1 mini, ESP32-CAM and XIAO boards
---

```kart
id: esp32-devkit
ad: ESP32 DevKit V1 (30 pin)
takma: esp32 esp32dev
mcu: esp32
renk: #1b1f24
aciklama: WiFi/Bluetooth'lu yaygın ESP32 kartı
genislik: 10
sol: EN VP=36/D36/A0 VN=39/D39/A3 D34=34/A6 D35=35/A7 D32=32/A4 D33=33/A5 D25=25/DAC1 D26=26/DAC2 D27=27 D14=14 D12=12 D13=13 GND VIN=5V
sag: D23=23/MOSI D22=22/SCL TX0=1/TX RX0=3/RX D21=21/SDA D19=19/MISO D18=18/SCK D5=5/SS TX2=17/D17 RX2=16/D16 D4=4 D2=2 D15=15 GND 3V3
led: 2
```

```kart
id: esp8266-nodemcu
ad: NodeMCU ESP8266
takma: nodemcu esp8266
mcu: esp8266
renk: #1b1f24
aciklama: WiFi'li ekonomik kart
genislik: 9
sol: A0=17 RSV RSV SD3=10 SD2=9 SD1=8 CMD=11 SD0=7 CLK=6 GND 3V3 EN RST GND VIN=5V
sag: D0=16 D1=5/SCL D2=4/SDA D3=0 D4=2 3V3 GND D5=14/SCK D6=12/MISO D7=13/MOSI D8=15/SS RX=3 TX=1 GND 3V3
led: 2
```

```kart
id: esp32-s3-devkit
ad: ESP32-S3 DevKitC-1
takma: esp32s3 esp32-s3
mcu: esp32s3
renk: #1b1f24
aciklama: Yapay zekâ komutlu çift çekirdek, USB destekli ESP32
genislik: 9
bosluk: 3
sol: 3V3 3V3 RST GPIO4=4 GPIO5=5 GPIO6=6 GPIO7=7 GPIO15=15 GPIO16=16 GPIO17=17 GPIO18=18 GPIO8=8/SDA GPIO3=3 GPIO46=46 GPIO9=9/SCL GPIO10=10/SS GPIO11=11/MOSI GPIO12=12/SCK GPIO13=13/MISO GPIO14=14 5V GND
sag: GND TX=43 RX=44 GPIO1=1 GPIO2=2 GPIO42=42 GPIO41=41 GPIO40=40 GPIO39=39 GPIO38=38 GPIO37=37 GPIO36=36 GPIO35=35 GPIO0=0 GPIO45=45 GPIO48=48 GPIO47=47 GPIO21=21 GPIO20=20 GPIO19=19 GND GND
```

```kart
id: esp32-c3-supermini
ad: ESP32-C3 SuperMini
takma: esp32c3 esp32-c3 supermini
mcu: esp32c3
renk: #1b1f24
aciklama: Parmak ucu kadar Wi-Fi kartı. LED'i GPIO8'de ve ters çalışır
usb: ust
genislik: 6
bosluk: 2
sol: GPIO5=5/MISO GPIO6=6/MOSI GPIO7=7/SS GPIO8=8/SDA GPIO9=9/SCL GPIO10=10 RX=20 TX=21
sag: 5V GND 3V3 GPIO4=4/SCK GPIO3=3 GPIO2=2 GPIO1=1 GPIO0=0
led: 8
ledters: evet
```

```kart
id: wemos-d1-mini
ad: Wemos D1 mini
en: Wemos D1 mini | Small, low-cost ESP8266 board
takma: d1mini d1-mini wemos lolin-d1-mini
mcu: esp8266
renk: #1d3f8f
aciklama: Küçük ve ucuz ESP8266 kartı
genislik: 9
bosluk: 3
ustbosluk: 2
sol: RST A0=17 D0=16 D5=14/SCK D6=12/MISO D7=13/MOSI D8=15/SS 3V3
sag: TX=1 RX=3 D1=5/SCL D2=4/SDA D3=0 D4=2 GND 5V
led: 2
ledters: evet
olcu: 25.6x34.2x7
agirlik: 3
yukle: esp8266 esp8266:esp8266:d1_mini
```

```kart
id: esp32-devkitc-38
ad: ESP32 DevKitC V4 (38 pin)
en: ESP32 DevKitC V4 (38 pin) | Espressif's 38-pin ESP32 board. D0-D3, CMD and CLK belong to the internal memory, leave them alone
takma: esp32-38 esp32-38pin devkitc
mcu: esp32
renk: #1b1f24
aciklama: Espressif'in 38 pinli ESP32 kartı. D0-D3, CMD ve CLK iç belleğe aittir, kullanma
genislik: 10
bosluk: 1
sol: 3V3 EN VP=36/D36/A0 VN=39/D39/A3 D34=34/A6 D35=35/A7 D32=32/A4 D33=33/A5 D25=25/DAC1 D26=26/DAC2 D27=27 D14=14 D12=12 GND D13=13 SD2=9 SD3=10 CMD=11 5V
sag: GND D23=23/MOSI D22=22/SCL TX0=1/TX RX0=3/RX D21=21/SDA GND D19=19/MISO D18=18/SCK D5=5/SS D17=17/TX2 D16=16/RX2 D4=4 D0=0 D2=2 D15=15 SD1=8 SD0=7 CLK=6
olcu: 27.9x54.4x8
agirlik: 10
yukle: esp32 esp32:esp32:esp32
```

```kart
id: esp32-cam
ad: ESP32-CAM
en: ESP32-CAM | ESP32 with a camera. It has no USB: power it from the 5V pin and upload with a USB-serial adapter. GPIO4 is the white flash LED. Pick what the camera sees (test scene, a photo or your webcam) after selecting the board
takma: esp32cam ai-thinker-cam
mcu: esp32
usb: yok
renk: #1b1f24
aciklama: Kameralı ESP32. USB girişi yoktur: 5V pininden besle, USB-seri dönüştürücüyle yükle. GPIO4 beyaz flaş LED'idir. Kameranın gördüğünü (deneme görüntüsü, fotoğraf ya da bilgisayar kameran) kartı seçince ayarla
genislik: 9
bosluk: 6
ustbosluk: 1
sol: 5V GND D12=12 D13=13 D15=15 D14=14 D2=2 D4=4
sag: 3V3 D16=16 D0=0 GND 3V3/VCC U0R=3/RX U0T=1/TX GND
led: 33
ledters: evet
olcu: 27x40.5x12
agirlik: 10
yukle: esp32 esp32:esp32:esp32cam
kamera: 32,-1,0,26,27,35,34,39,36,21,19,18,5,25,23,22
flas: 4
```

```kutuphane esp_camera.h
// ESP32-CAM kamerası: camera_config_t'yi AI Thinker pinleriyle doldur, esp_camera_init(&config) == ESP_OK, camera_fb_t *fb = esp_camera_fb_get() (fb->buf, len, width, height), sonra esp_camera_fb_return(fb). Fotoğrafı sayfada göstermek için WebServer ile: server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len) ve sayfada <img src="/foto">. Biçim: PIXFORMAT_JPEG, GRAYSCALE, RGB565
// en: ESP32-CAM camera: fill camera_config_t with the AI Thinker pins, esp_camera_init(&config) == ESP_OK, camera_fb_t *fb = esp_camera_fb_get() (fb->buf, len, width, height), then esp_camera_fb_return(fb). To show the photo on a page use WebServer: server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len) and <img src="/photo"> in the page. Formats: PIXFORMAT_JPEG, GRAYSCALE, RGB565
#define ESP_OK 0
#define ESP_FAIL -1
#define CAMERA_MODEL_AI_THINKER 1
#define LEDC_CHANNEL_0 0
#define LEDC_TIMER_0 0
typedef int esp_err_t;
typedef enum { PIXFORMAT_RGB565, PIXFORMAT_YUV422, PIXFORMAT_YUV420, PIXFORMAT_GRAYSCALE, PIXFORMAT_JPEG, PIXFORMAT_RGB888 } pixformat_t;
typedef enum { FRAMESIZE_96X96, FRAMESIZE_QQVGA, FRAMESIZE_128X128, FRAMESIZE_QCIF, FRAMESIZE_HQVGA, FRAMESIZE_240X240, FRAMESIZE_QVGA, FRAMESIZE_320X320, FRAMESIZE_CIF, FRAMESIZE_HVGA, FRAMESIZE_VGA, FRAMESIZE_SVGA, FRAMESIZE_XGA, FRAMESIZE_HD, FRAMESIZE_SXGA, FRAMESIZE_UXGA } framesize_t;
typedef enum { CAMERA_GRAB_WHEN_EMPTY, CAMERA_GRAB_LATEST } camera_grab_mode_t;
typedef enum { CAMERA_FB_IN_PSRAM, CAMERA_FB_IN_DRAM } camera_fb_location_t;
struct camera_config_t { int pin_pwdn; int pin_reset; int pin_xclk; int pin_sccb_sda; int pin_sscb_sda; int pin_sccb_scl; int pin_sscb_scl; int pin_d7; int pin_d6; int pin_d5; int pin_d4; int pin_d3; int pin_d2; int pin_d1; int pin_d0; int pin_vsync; int pin_href; int pin_pclk; int xclk_freq_hz; int ledc_timer; int ledc_channel; int pixel_format; int frame_size; int jpeg_quality; size_t fb_count; int fb_location; int grab_mode; int sccb_i2c_port; };
struct camera_fb_t { uint8_t *buf; size_t len; size_t width; size_t height; int format; };
const uint16_t _kamEn[16] = { 96, 160, 128, 176, 240, 240, 320, 320, 400, 480, 640, 800, 1024, 1280, 1280, 1600 }; const uint16_t _kamBoy[16] = { 96, 120, 128, 144, 176, 240, 240, 320, 296, 320, 480, 600, 768, 720, 1024, 1200 };
int _kamBoyut = 6; int _kamBicim = 4; int _kamKal = 12; int _kamTut = 0; int _kamCok = 1; bool _kamAcik = false;
struct sensor_id_t { uint8_t MIDH; uint8_t MIDL; uint16_t PID; uint8_t VER; };
struct sensor_t { sensor_id_t id;
  int set_framesize(sensor_t *s, int v) { if (v < 0 || v > 15) return -1; _kamBoyut = v; return 0; } int set_quality(sensor_t *s, int v) { _kamKal = v; return 0; } int set_pixformat(sensor_t *s, int v) { _kamBicim = v; return 0; }
  int set_vflip(sensor_t *s, int v) { _kamAyar("ters", v); return 0; } int set_hmirror(sensor_t *s, int v) { _kamAyar("ayna", v); return 0; } int set_brightness(sensor_t *s, int v) { _kamAyar("parlak", v); return 0; } int set_contrast(sensor_t *s, int v) { _kamAyar("kontrast", v); return 0; } int set_special_effect(sensor_t *s, int v) { _kamAyar("etki", v); return 0; } int set_colorbar(sensor_t *s, int v) { _kamAyar("cubuk", v); return 0; }
  int set_saturation(sensor_t *s, int v) { return 0; } int set_sharpness(sensor_t *s, int v) { return 0; } int set_denoise(sensor_t *s, int v) { return 0; } int set_whitebal(sensor_t *s, int v) { return 0; } int set_awb_gain(sensor_t *s, int v) { return 0; } int set_wb_mode(sensor_t *s, int v) { return 0; } int set_exposure_ctrl(sensor_t *s, int v) { return 0; } int set_aec2(sensor_t *s, int v) { return 0; } int set_ae_level(sensor_t *s, int v) { return 0; } int set_aec_value(sensor_t *s, int v) { return 0; } int set_gain_ctrl(sensor_t *s, int v) { return 0; } int set_agc_gain(sensor_t *s, int v) { return 0; } int set_gainceiling(sensor_t *s, int v) { return 0; } int set_bpc(sensor_t *s, int v) { return 0; } int set_wpc(sensor_t *s, int v) { return 0; } int set_raw_gma(sensor_t *s, int v) { return 0; } int set_lenc(sensor_t *s, int v) { return 0; } int set_dcw(sensor_t *s, int v) { return 0; } };
sensor_t _kamSen;
bool psramFound() { return true; }
esp_err_t esp_camera_init(camera_config_t *c) { int p[16]; p[0] = c->pin_pwdn; p[1] = c->pin_reset; p[2] = c->pin_xclk; p[3] = c->pin_sccb_sda != 0 ? c->pin_sccb_sda : c->pin_sscb_sda; p[4] = c->pin_sccb_scl != 0 ? c->pin_sccb_scl : c->pin_sscb_scl; p[5] = c->pin_d7; p[6] = c->pin_d6; p[7] = c->pin_d5; p[8] = c->pin_d4; p[9] = c->pin_d3; p[10] = c->pin_d2; p[11] = c->pin_d1; p[12] = c->pin_d0; p[13] = c->pin_vsync; p[14] = c->pin_href; p[15] = c->pin_pclk;
  int h = _kamKur(p); if (h != 0) return h; _kamBoyut = c->frame_size; _kamBicim = c->pixel_format; _kamKal = c->jpeg_quality; _kamCok = c->fb_count > 0 ? c->fb_count : 1; _kamTut = 0; _kamAcik = true; _kamSen.id.PID = 0x26; return ESP_OK; }
esp_err_t esp_camera_deinit() { _kamAcik = false; return ESP_OK; }
camera_fb_t *esp_camera_fb_get() { if (!_kamAcik || _kamTut >= _kamCok) { _kamHata(_kamAcik); delay(4000); return NULL; } camera_fb_t *f = new camera_fb_t(); f->width = _kamEn[_kamBoyut]; f->height = _kamBoy[_kamBoyut]; f->format = _kamBicim; f->buf = (uint8_t *)_kamAl(f->width, f->height, _kamBicim, _kamKal); f->len = _kamN(); _kamTut++; return f; }
void esp_camera_fb_return(camera_fb_t *f) { if (f != NULL && _kamTut > 0) _kamTut--; }
sensor_t *esp_camera_sensor_get() { return _kamAcik ? &_kamSen : NULL; }
```

```kutuphane soc.h
#define WRITE_PERI_REG(a, b) 
```

```kutuphane rtc_cntl_reg.h
#define RTC_CNTL_BROWN_OUT_REG 0
```

```kart
id: esp32-s2-devkitm
ad: ESP32-S2 DevKitM-1
en: ESP32-S2 DevKitM-1 | Single-core ESP32 with USB. It has no Bluetooth
takma: esp32s2 esp32-s2
mcu: esp32s2
renk: #1b1f24
aciklama: USB destekli, tek çekirdekli ESP32. Bluetooth'u yoktur
genislik: 9
bosluk: 1
sol: 3V3 GPIO0=0 GPIO1=1 GPIO2=2 GPIO3=3 GPIO4=4 GPIO5=5 GPIO6=6 GPIO7=7 GPIO8=8/SDA GPIO9=9/SCL GPIO10=10 GPIO11=11 GPIO12=12 GPIO13=13 GPIO14=14 GPIO15=15 GPIO16=16 GPIO17=17 5V GND
sag: GND RST GPIO46=46 GPIO45=45 RX=44 TX=43 GPIO42=42 GPIO41=41 GPIO40=40 GPIO39=39 GPIO38=38 GPIO37=37/MISO GPIO36=36/SCK GPIO35=35/MOSI GPIO34=34/SS GPIO33=33 GPIO26=26 GPIO21=21 GPIO20=20 GPIO19=19 GPIO18=18
olcu: 25.4x59.3x8
agirlik: 9
yukle: esp32s2 esp32:esp32:esp32s2
```

```kart
id: esp32-c3-devkitm
ad: ESP32-C3 DevKitM-1
en: ESP32-C3 DevKitM-1 | Low-cost Wi-Fi and BLE board with a RISC-V core
takma: esp32-c3-devkit
mcu: esp32c3
renk: #1b1f24
aciklama: Ucuz RISC-V çekirdekli Wi-Fi ve BLE kartı
genislik: 9
bosluk: 1
sol: GND 3V3 3V3 GPIO2=2 GPIO3=3 GND RST GND GPIO0=0 GPIO1=1 GPIO10=10 GND 5V 5V GND
sag: GND TX=21 RX=20 GND GPIO9=9/SCL GPIO8=8/SDA GND GPIO7=7/SS GPIO6=6/MOSI GPIO5=5/MISO GPIO4=4/SCK GND GPIO18=18 GPIO19=19 GND
olcu: 25.4x42.9x8
agirlik: 7
yukle: esp32c3 esp32:esp32:esp32c3
```

```kart
id: esp32-c6-devkit
ad: ESP32-C6 DevKitC-1
en: ESP32-C6 DevKitC-1 | New-generation ESP32 with Wi-Fi 6, BLE and Zigbee hardware
takma: esp32c6 esp32-c6
mcu: esp32c6
renk: #1b1f24
aciklama: Wi-Fi 6, BLE ve Zigbee donanımlı yeni nesil ESP32
genislik: 9
bosluk: 1
sol: 3V3 RST GPIO4=4 GPIO5=5 GPIO6=6 GPIO7=7 GPIO0=0 GPIO1=1 GPIO8=8 GPIO10=10 GPIO11=11 GPIO2=2 GPIO3=3 5V GND NC
sag: GND TX=16 RX=17 GPIO15=15 GPIO23=23/SDA GPIO22=22/SCL GPIO21=21/SCK GPIO20=20/MISO GPIO19=19/MOSI GPIO18=18/SS GPIO9=9 GND GPIO13=13 GPIO12=12 GND NC
olcu: 25.4x51.8x8
agirlik: 9
yukle: esp32c6 esp32:esp32:esp32c6
```

```kart
id: xiao-esp32c3
ad: XIAO ESP32C3
en: XIAO ESP32C3 | Thumb-sized Wi-Fi and BLE board with a battery circuit. It has no user LED
takma: xiao-c3 seeed-xiao-c3
mcu: esp32c3
usb: ust
renk: #1b1f24
aciklama: Başparmak kadar Wi-Fi ve BLE kartı, pil devresi üstünde. Kullanıcı LED'i yoktur
genislik: 6
bosluk: 0
ustbosluk: 1
sol: D0=2/A0 D1=3/A1 D2=4/A2 D3=5 D4=6/SDA D5=7/SCL D6=21/TX
sag: 5V GND 3V3 D10=10/MOSI D9=9/MISO D8=8/SCK D7=20/RX
sabit: SERIUSB=1,TX1=21,RX1=20,SS=20
olcu: 17.8x21x5
agirlik: 3
yukle: esp32c3 esp32:esp32:XIAO_ESP32C3
```

```kart
id: xiao-esp32s3
ad: XIAO ESP32S3
en: XIAO ESP32S3 | Thumb-sized dual-core ESP32-S3 with a battery circuit
takma: xiao-s3 seeed-xiao-s3
mcu: esp32s3
usb: ust
renk: #1b1f24
aciklama: Başparmak kadar, çift çekirdekli ESP32-S3. Pil devresi üstünde
genislik: 6
bosluk: 0
ustbosluk: 1
sol: D0=1/A0 D1=2/A1 D2=3/A2 D3=4/A3 D4=5/A4/SDA D5=6/A5/SCL D6=43/TX
sag: 5V GND 3V3 D10=9/A10/MOSI D9=8/A9/MISO D8=7/A8/SCK D7=44/RX
led: 21
ledters: evet
sabit: SERIUSB=1,TX1=43,RX1=44,SS=44
olcu: 17.8x21x5
agirlik: 3
yukle: esp32s3 esp32:esp32:XIAO_ESP32S3
```

```kart
id: xiao-esp32c6
ad: XIAO ESP32C6
en: XIAO ESP32C6 | Thumb-sized board with Wi-Fi 6, BLE and Zigbee hardware
takma: xiao-c6 seeed-xiao-c6
mcu: esp32c6
usb: ust
renk: #1b1f24
aciklama: Başparmak kadar Wi-Fi 6, BLE ve Zigbee donanımlı kart
genislik: 6
bosluk: 0
ustbosluk: 1
sol: D0=0/A0 D1=1/A1 D2=2/A2 D3=21/SS D4=22/SDA D5=23/SCL D6=16/TX
sag: 5V GND 3V3 D10=18/MOSI D9=20/MISO D8=19/SCK D7=17/RX
led: 15
ledters: evet
sabit: SERIUSB=1,TX1=16,RX1=17
olcu: 17.8x21x5
agirlik: 3
yukle: esp32c6 esp32:esp32:XIAO_ESP32C6
```
