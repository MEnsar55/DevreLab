# İnternetten Hava Durumu

ESP32 gerçek sıcaklığı çeker. Ağ sekmesinden bilgisayarın internetini aç.

```devre
esp = esp32-devkit
ekran = oled

esp.3V3 > ekran.VCC
esp.GND > ekran.GND
esp.D21 > ekran.SDA
esp.D22 > ekran.SCL
```

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Adafruit_SSD1306.h>

// Ankara; kendi şehrin için enlem ve boylamı değiştir
const char* ADRES = "https://api.open-meteo.com/v1/forecast?latitude=39.93&longitude=32.86&current=temperature_2m,wind_speed_10m";
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);

void goster(const String &ust, const String &alt) {
  ekran.clearDisplay();
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setTextSize(1);
  ekran.setCursor(0, 0);
  ekran.print(ust);
  ekran.setTextSize(3);
  ekran.setCursor(0, 24);
  ekran.print(alt);
  ekran.display();
}

void setup() {
  Serial.begin(115200);
  ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  goster("Baglaniyor...", "");
  WiFi.begin("EvAgi", "sifre");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.println(WiFi.localIP());
}

void loop() {
  HTTPClient http;
  http.begin(ADRES);
  int kod = http.GET();
  if (kod == HTTP_CODE_OK) {
    JsonDocument doc;
    deserializeJson(doc, http.getString());
    float t = doc["current"]["temperature_2m"];
    Serial.printf("Sicaklik: %.1f\n", t);
    goster("Ankara", String(t, 1) + "C");
  } else {
    goster("Internet yok", String(kod));
  }
  http.end();
  delay(60000);
}
```

```senaryo
internet "open-meteo" "{\"current\":{\"temperature_2m\":18.4}}"
bekle 3sn
kontrol seri "Sicaklik: 18.4"
kontrol hata yok
```
