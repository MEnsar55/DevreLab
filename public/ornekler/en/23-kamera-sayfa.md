# Camera Page (ESP32-CAM)

What the camera sees keeps refreshing on the board's web page, and the flash is switched from the page. Select the board to show your own photo or your computer's camera instead of the test scene. The page opens in the **Network** tab.

## Circuit

```circuit
cam = esp32-cam
supply = usb-power

supply.+ > cam.5V
supply.- > cam.GND
```

## Code

```cpp
#include <WiFi.h>
#include <WebServer.h>
#include "esp_camera.h"

const char *AG = "home-network";
const char *SIFRE = "password";
const int FLAS = 4;  // white LED on the board
WebServer server(80);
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
  c.jpeg_quality = 12;            // 0-63, lower means a better picture
  c.fb_count = 1;
  return esp_camera_init(&c) == ESP_OK;
}

void sayfa() {
  String s = "<meta name=viewport content='width=device-width'><style>body{font-family:sans-serif;text-align:center}img{width:100%;max-width:480px;border-radius:8px}a{display:inline-block;margin:12px;padding:10px 22px;background:#d97a22;color:#fff;border-radius:8px;text-decoration:none}</style>";
  s += "<h2>Camera</h2><img id=k src='/photo'><br><a href='/flash'>Flash: ";
  s += flas ? "on" : "off";
  s += "</a><script>const k=document.getElementById('k');k.onload=()=>setTimeout(()=>k.src='/photo?'+Date.now(),300)</script>";
  server.send(200, "text/html", s);
}

void foto() {
  camera_fb_t *fb = esp_camera_fb_get();
  if (!fb) { server.send(500, "text/plain", "No frame"); return; }
  server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len);
  esp_camera_fb_return(fb);  // forget this and the camera stops
}

void flasDegistir() {
  flas = !flas;
  digitalWrite(FLAS, flas);
  server.sendHeader("Location", "/");
  server.send(303, "text/plain", "");
}

void setup() {
  Serial.begin(115200);
  pinMode(FLAS, OUTPUT);
  if (!kameraAc()) { Serial.println("Camera did not start"); return; }
  WiFi.begin(AG, SIFRE);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  server.on("/", sayfa);
  server.on("/photo", foto);
  server.on("/flash", flasDegistir);
  server.begin();
}

void loop() {
  server.handleClient();
}
```

## Test

```test
wait 2s
request "/"
check web "Flash: off"
request "/photo"
check web 200
request "/flash"
request "/"
check web "Flash: on"
check no errors
```
