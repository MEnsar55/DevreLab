# Control a Lamp from Your Phone

The board serves its own web page; open it from the Network tab.

```circuit
esp = esp32-c3-supermini
r1 = resistor 220
led1 = led yellow

esp.GPIO4 > r1 > led1 > esp.GND
```

```cpp
#include <WiFi.h>
#include <WebServer.h>

const int LAMP = 4;
bool isOn = false;
WebServer server(80);

void page() {
  String html = R"(<!doctype html><meta charset="utf-8">
<style>
body{font-family:sans-serif;text-align:center;padding:24px}
a{display:inline-block;padding:14px 34px;border-radius:10px;background:#d47a2a;color:#fff;text-decoration:none;font-size:20px}
</style>
<h1>Lamp )";
  html += isOn ? "on" : "off";
  html += "</h1><a href=\"/toggle\">";
  html += isOn ? "Turn off" : "Turn on";
  html += "</a>";
  server.send(200, "text/html", html);
}

void toggle() {
  isOn = !isOn;
  digitalWrite(LAMP, isOn);
  page();
}

void setup() {
  Serial.begin(115200);
  pinMode(LAMP, OUTPUT);
  WiFi.begin("HomeWiFi", "password");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
  server.on("/", page);
  server.on("/toggle", toggle);
  server.begin();
}

void loop() {
  server.handleClient();
}
```

```test
wait 2s
request "/"
check web "off"
check led1 off
request "/toggle"
check web "on"
wait 50ms
check led1 on
check no errors
```
