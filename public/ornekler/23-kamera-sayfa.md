# Kameralı Sayfa (ESP32-CAM)

Kameranın gördüğü kartın web sayfasında sürekli yenilenir; flaş sayfadan açılır. Kartı seçip deneme görüntüsü yerine kendi fotoğrafını ya da bilgisayarının kamerasını gösterebilirsin. Sayfa **Ağ** sekmesinde açılır.

## Devre

```devre
cam = esp32-cam
guc = usb-guc

guc.+ > cam.5V
guc.- > cam.GND
```

## Kod

```cpp
#include <WiFi.h>
#include <WebServer.h>
#include "esp_camera.h"

const char *AG = "ev-agi";
const char *SIFRE = "sifre";
const int FLAS = 4;  // kartın üstündeki beyaz LED
WebServer sunucu(80);
bool flas = false;

bool kameraAc() {
  camera_config_t c = {};
  c.pin_pwdn = 32;  c.pin_reset = -1;  c.pin_xclk = 0;
  c.pin_sccb_sda = 26;  c.pin_sccb_scl = 27;
  c.pin_d7 = 35;  c.pin_d6 = 34;  c.pin_d5 = 39;  c.pin_d4 = 36;
  c.pin_d3 = 21;  c.pin_d2 = 19;  c.pin_d1 = 18;  c.pin_d0 = 5;
  c.pin_vsync = 25;  c.pin_href = 23;  c.pin_pclk = 22;
  c.xclk_freq_hz = 20000000;
  c.ledc_timer = LEDC_TIMER_0;  c.ledc_channel = LEDC_CHANNEL_0;
  c.pixel_format = PIXFORMAT_JPEG;
  c.frame_size = FRAMESIZE_QVGA;  // 320x240
  c.jpeg_quality = 12;            // 0-63, küçüldükçe görüntü iyileşir
  c.fb_count = 1;
  return esp_camera_init(&c) == ESP_OK;
}

void sayfa() {
  String s = "<meta name=viewport content='width=device-width'><style>body{font-family:sans-serif;text-align:center}img{width:100%;max-width:480px;border-radius:8px}a{display:inline-block;margin:12px;padding:10px 22px;background:#d97a22;color:#fff;border-radius:8px;text-decoration:none}</style>";
  s += "<h2>Kamera</h2><img id=k src='/foto'><br><a href='/flas'>Flaş: ";
  s += flas ? "açık" : "kapalı";
  s += "</a><script>const k=document.getElementById('k');k.onload=()=>setTimeout(()=>k.src='/foto?'+Date.now(),300)</script>";
  sunucu.send(200, "text/html", s);
}

void foto() {
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) { sunucu.send(500, "text/plain", "Kare alınamadı"); return; }
  sunucu.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);  // unutulursa kamera durur
}

void flasDegistir() {
  flas = !flas;
  digitalWrite(FLAS, flas);
  sunucu.sendHeader("Location", "/");
  sunucu.send(303, "text/plain", "");
}

void setup() {
  Serial.begin(115200);
  pinMode(FLAS, OUTPUT);
  if (!kameraAc()) { Serial.println("Kamera açılmadı"); return; }
  WiFi.begin(AG, SIFRE);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  sunucu.on("/", sayfa);
  sunucu.on("/foto", foto);
  sunucu.on("/flas", flasDegistir);
  sunucu.begin();
}

void loop() {
  sunucu.handleClient();
}
```

## Senaryo

```senaryo
bekle 2sn
istek "/"
kontrol web "kapalı"
istek "/foto"
kontrol web 200
istek "/flas"
istek "/"
kontrol web "açık"
kontrol hata yok
```
