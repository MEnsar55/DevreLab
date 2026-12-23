# Weather from the Internet

An ESP32 fetches the real temperature. Turn on the computer's internet in the Network tab.

```circuit
esp = esp32-devkit
screen = oled

esp.3V3 > screen.VCC
esp.GND > screen.GND
esp.D21 > screen.SDA
esp.D22 > screen.SCL
```

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Adafruit_SSD1306.h>

// London; change latitude and longitude for your own city
const char* URL = "https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m,wind_speed_10m";
Adafruit_SSD1306 screen(128, 64, &Wire, -1);

void show(const String &top, const String &bottom) {
  screen.clearDisplay();
  screen.setTextColor(SSD1306_WHITE);
  screen.setTextSize(1);
  screen.setCursor(0, 0);
  screen.print(top);
  screen.setTextSize(3);
  screen.setCursor(0, 24);
  screen.print(bottom);
  screen.display();
}

void setup() {
  Serial.begin(115200);
  screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  show("Connecting...", "");
  WiFi.begin("HomeWiFi", "password");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
}

void loop() {
  HTTPClient http;
  http.begin(URL);
  int code = http.GET();
  if (code == HTTP_CODE_OK) {
    JsonDocument doc;
    deserializeJson(doc, http.getString());
    float t = doc["current"]["temperature_2m"];
    Serial.printf("Temperature: %.1f\n", t);
    show("London", String(t, 1) + "C");
  } else {
    show("No internet", String(code));
  }
  http.end();
  delay(60000);
}
```

```test
internet "open-meteo" "{\"current\":{\"temperature_2m\":18.4}}"
wait 3s
check serial "Temperature: 18.4"
check no errors
```
