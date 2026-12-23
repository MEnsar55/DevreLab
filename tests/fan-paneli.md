# Fan Kontrol Paneli

```devre
esp = esp32-devkit
sonar = hc-sr04
r1 = direnc 1k
r2 = direnc 2k
sur = l293d
fan = dc-motor
pil = pil-9v

esp.VIN > [sonar.VCC, sur.VCC, sur.IN1]
esp.GND > [sonar.GND, sur.GND, sur.IN2, pil.-]
pil.+ > sur.VS
esp.25 > sur.EN1
sur.OUT1 > fan > sur.OUT2
esp.5 > sonar.TRIG
sonar.ECHO > r1 > esp.18
esp.18 > r2 > esp.GND
```

```cpp
#include <WiFi.h>
#include <WebServer.h>

const int FAN_PIN = 25;
const int TRIG_PIN = 5;
const int ECHO_PIN = 18;

WebServer server(80);

int hiz = 0;        // yüzde 0-100
int mesafe = -1;    // cm, -1 = ölçüm yok
unsigned long sonOlcum = 0;

const char SAYFA[] = R"rawliteral(
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fan Kontrol Paneli</title>
<style>
body{font-family:sans-serif;background:#0f172a;color:#e2e8f0;text-align:center;margin:0;padding:20px}
.kart{background:#1e293b;border-radius:16px;padding:20px;margin:16px auto;max-width:360px}
.deger{font-size:48px;font-weight:bold;color:#38bdf8}
input[type=range]{width:100%}
button{font-size:16px;padding:10px 16px;margin:4px;border:0;border-radius:8px;background:#38bdf8}
</style>
</head>
<body>
<h1>Fan Kontrol Paneli</h1>
<div class="kart">
  <h2>Fan Hızı</h2>
  <div class="deger"><span id="hiz">0</span>%</div>
  <input type="range" id="kaydirici" min="0" max="100" value="0">
  <div>
    <button onclick="ayarla(0)">Kapat</button>
    <button onclick="ayarla(50)">Orta</button>
    <button onclick="ayarla(100)">Tam</button>
  </div>
</div>
<div class="kart">
  <h2>Mesafe</h2>
  <div class="deger" id="mesafe">--</div>
  <div id="baglanti">Bağlanıyor...</div>
</div>
<script>
const k = document.getElementById('kaydirici');
const h = document.getElementById('hiz');

function ayarla(v) {
  k.value = v;
  h.textContent = v;
  fetch('/fan', {method: 'POST', body: new URLSearchParams({v: v})});
}
k.oninput = () => h.textContent = k.value;
k.onchange = () => ayarla(k.value);

async function yenile() {
  try {
    const d = await (await fetch('/durum')).json();
    document.getElementById('mesafe').textContent =
      d.mesafe < 0 ? '--' : d.mesafe + ' cm';
    if (document.activeElement !== k) {
      k.value = d.hiz;
      h.textContent = d.hiz;
    }
    document.getElementById('baglanti').textContent = 'Bağlı';
  } catch (e) {
    document.getElementById('baglanti').textContent = 'Bağlantı yok';
  }
}
setInterval(yenile, 500);
yenile();
</script>
</body>
</html>
)rawliteral";

void fanUygula() {
  int pwm = 0;
  if (hiz > 0) {
    // Motor düşük değerde dönemediği için alt sınır 80
    pwm = map(hiz, 1, 100, 80, 255);
  }
  analogWrite(FAN_PIN, pwm);
}

void mesafeOlc() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long sure = pulseIn(ECHO_PIN, HIGH, 30000);
  if (sure == 0) {
    mesafe = -1;
  } else {
    mesafe = sure * 0.0343 / 2;
  }
  Serial.print("Mesafe: ");
  Serial.println(mesafe);
}

void anaSayfa() {
  server.send(200, "text/html; charset=utf-8", SAYFA);
}

void fanAyarla() {
  if (server.hasArg("v")) {
    hiz = constrain(server.arg("v").toInt(), 0, 100);
    fanUygula();
  }
  server.send(200, "text/plain", "hiz=" + String(hiz));
}

void durumGonder() {
  String json = "{\"hiz\":" + String(hiz) + ",\"mesafe\":" + String(mesafe) + "}";
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  pinMode(FAN_PIN, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  fanUygula();

  WiFi.mode(WIFI_AP_STA);
  WiFi.begin("EvAgi", "sifre");
  while (WiFi.status() != WL_CONNECTED) delay(200);
  Serial.print("Ev agindaki adres: http://");
  Serial.println(WiFi.localIP());
  WiFi.softAP("FanPanel", "12345678");
  Serial.print("Panel adresi: http://");
  Serial.println(WiFi.softAPIP());

  server.on("/", anaSayfa);
  server.on("/fan", fanAyarla);
  server.on("/durum", durumGonder);
  server.begin();
}

void loop() {
  server.handleClient();

  if (millis() - sonOlcum >= 200) {
    sonOlcum = millis();
    mesafeOlc();
  }
}
```
