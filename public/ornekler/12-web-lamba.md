# Telefondan Lamba Kontrolü

Kart kendi web sayfasını sunar; sayfayı Ağ sekmesinden aç.

```devre
esp = esp32-c3-supermini
r1 = direnc 220
led1 = led sari

esp.GPIO4 > r1 > led1 > esp.GND
```

```cpp
#include <WiFi.h>
#include <WebServer.h>

const int LAMBA = 4;
bool acik = false;
WebServer sunucu(80);

void sayfa() {
  String html = R"(<!doctype html><meta charset="utf-8">
<style>
body{font-family:sans-serif;text-align:center;padding:24px}
a{display:inline-block;padding:14px 34px;border-radius:10px;background:#d47a2a;color:#fff;text-decoration:none;font-size:20px}
</style>
<h1>Lamba )";
  html += acik ? "açık" : "kapalı";
  html += "</h1><a href=\"/degistir\">";
  html += acik ? "Kapat" : "Aç";
  html += "</a>";
  sunucu.send(200, "text/html", html);
}

void degistir() {
  acik = !acik;
  digitalWrite(LAMBA, acik);
  sayfa();
}

void setup() {
  Serial.begin(115200);
  pinMode(LAMBA, OUTPUT);
  WiFi.begin("EvAgi", "sifre");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
  sunucu.on("/", sayfa);
  sunucu.on("/degistir", degistir);
  sunucu.begin();
}

void loop() {
  sunucu.handleClient();
}
```

```senaryo
bekle 2sn
istek "/"
kontrol web "kapalı"
kontrol led1 sönük
istek "/degistir"
kontrol web "açık"
bekle 50ms
kontrol led1 yanıyor
kontrol hata yok
```
