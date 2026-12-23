import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit, parseDoc } from '../src/core/dsl'
import { runSenaryo } from '../src/core/senaryo'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { erc } from '../src/core/erc'
import { compileSketch } from '../src/core/mcu/codegen'
beforeAll(kur)
// Yapay zekâların sık yazdığı kalıplar: durum makinesi, sınıf, millis zamanlayıcı, struct dizisi, F(), String işleme, kesme, PROGMEM...
const P: Record<string, string> = {
  termostat: `# Termostat
\`\`\`devre
uno = arduino-uno
lcd = lcd1602-i2c
ntc1 = ntc
r1 = direnc 10k
role1 = role
btnArti = buton
btnEksi = buton
uno.5V -> [lcd.VCC, role1.VCC, ntc1.1]
uno.GND -> [lcd.GND, role1.GND]
uno.A4 -> lcd.SDA
uno.A5 -> lcd.SCL
ntc1.2 -> uno.A0
ntc1.2 -> r1 -> uno.GND
uno.7 -> role1.IN
uno.2 -> btnArti -> uno.GND
uno.3 -> btnEksi -> uno.GND
\`\`\`
\`\`\`cpp
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <EEPROM.h>
#define ROLE_PIN 7
#define HISTEREZIS 1.0f
LiquidCrystal_I2C lcd(0x27, 16, 2);
class Buton {
  private:
    uint8_t pin; bool sonDurum = HIGH; unsigned long sonZaman = 0;
  public:
    explicit Buton(uint8_t p) : pin(p) {}
    void begin() { pinMode(pin, INPUT_PULLUP); }
    bool basildi() {
      bool d = digitalRead(pin);
      if (d != sonDurum && millis() - sonZaman > 30) { sonZaman = millis(); sonDurum = d; return d == LOW; }
      return false;
    }
};
Buton arti(2), eksi(3);
float hedef = 25.0;
enum class Durum { BEKLE, ISIT };
Durum durum = Durum::BEKLE;
byte derece[8] = { B00110, B01001, B01001, B00110, 0, 0, 0, 0 };
float sicaklikOku() {
  int ham = analogRead(A0);
  float r = 10000.0 * (1023.0 / ham - 1.0);
  float k = 1.0 / (log(r / 10000.0) / 3950.0 + 1.0 / 298.15);
  return k - 273.15;
}
void ekran(float t) {
  char satir[17];
  char sayi[8];
  dtostrf(t, 4, 1, sayi);
  snprintf(satir, sizeof(satir), "T:%s H:%d", sayi, (int)hedef);
  lcd.setCursor(0, 0); lcd.print(satir); lcd.write(byte(0));
  lcd.setCursor(0, 1); lcd.print(durum == Durum::ISIT ? F("ISITMA ACIK  ") : F("ISITMA KAPALI"));
}
void setup() {
  Serial.begin(9600); lcd.init(); lcd.backlight(); lcd.createChar(0, derece);
  pinMode(ROLE_PIN, OUTPUT); arti.begin(); eksi.begin();
}
void loop() {
  static unsigned long onceki = 0;
  if (arti.basildi()) hedef += 1;
  if (eksi.basildi()) hedef--;
  if (millis() - onceki >= 200) {
    onceki = millis();
    float t = sicaklikOku();
    switch (durum) {
      case Durum::BEKLE: if (t < hedef - HISTEREZIS) durum = Durum::ISIT; break;
      case Durum::ISIT: if (t > hedef + HISTEREZIS) durum = Durum::BEKLE; break;
    }
    digitalWrite(ROLE_PIN, durum == Durum::ISIT ? HIGH : LOW);
    ekran(t);
    Serial.print(F("t=")); Serial.print(t, 1); Serial.print('\\t'); Serial.println(hedef);
  }
}
\`\`\`
\`\`\`senaryo
ayarla ntc1.sicaklik 30
bekle 1sn
kontrol role1 bırakılmış
kontrol lcd "T:30.0 H:25"
kontrol lcd "ISITMA KAPALI"
ayarla ntc1.sicaklik 18
bekle 500ms
kontrol role1 çekili
bas btnArti
bekle 100ms
bırak btnArti
bekle 400ms
kontrol lcd "H:26"
kontrol hata yok
\`\`\``,
  simon: `# Simon oyunu
\`\`\`devre
u = arduino-nano
bz = buzzer
rk = direnc 220
ry = direnc 220
k = led kirmizi
y = led yesil
bk = buton
by = buton
u.D9 -> rk -> k -> u.GND
u.D10 -> ry -> y -> u.GND
u.D2 -> bk -> u.GND
u.D3 -> by -> u.GND
u.D6 -> bz -> u.GND
\`\`\`
\`\`\`cpp
struct Tus { byte led; byte btn; int nota; };
const Tus tuslar[] = { {9, 2, 440}, {10, 3, 660} };
const int N = sizeof(tuslar) / sizeof(Tus);
int dizi[32]; int uzunluk = 0; int adim = 0;
bool bekliyor = false;
void cal(int i, unsigned int sure = 150) { digitalWrite(tuslar[i].led, HIGH); tone(tuslar[i].buzzer(), 0); }
void setup() {}
void loop() {}
\`\`\`
`.replace("void cal(int i, unsigned int sure = 150) { digitalWrite(tuslar[i].led, HIGH); tone(tuslar[i].buzzer(), 0); }\nvoid setup() {}\nvoid loop() {}", `void cal(int i, unsigned int sure = 150) {
  digitalWrite(tuslar[i].led, HIGH); tone(6, tuslar[i].nota, sure); delay(sure); digitalWrite(tuslar[i].led, LOW); delay(50);
}
int oku() { for (;;) for (int i = 0; i < N; i++) if (!digitalRead(tuslar[i].btn)) { while (!digitalRead(tuslar[i].btn)) delay(5); return i; } }
void setup() {
  Serial.begin(115200);
  for (const Tus &t : tuslar) { pinMode(t.led, OUTPUT); pinMode(t.btn, INPUT_PULLUP); }
  randomSeed(42);
  dizi[uzunluk++] = 0;
}
void loop() {
  for (int i = 0; i < uzunluk; ++i) cal(dizi[i]);
  bool dogru = true;
  for (int i = 0; i < uzunluk && dogru; i++) { int t = oku(); cal(t, 80); dogru = (t == dizi[i]); }
  if (dogru) { Serial.println("Dogru! Seviye " + String(uzunluk)); dizi[uzunluk++] = random(0, N); }
  else { Serial.println("Yanlis"); uzunluk = 1; }
  delay(200);
}`) + `\`\`\`senaryo
bekle 400ms
bas bk
bekle 50ms
bırak bk
bekle 200ms
kontrol seri "Dogru! Seviye 1"
bekle 1sn
kontrol hata yok
\`\`\``,
  komut: `# Seri komut + kesme + RGB (ESP32)
\`\`\`devre
esp = esp32-devkit
led1 = rgb-led
r1 = direnc 100
r2 = direnc 100
r3 = direnc 100
btn = buton
np = neopixel adet=4
esp.D25 -> r1 -> led1.R
esp.D26 -> r2 -> led1.G
esp.D27 -> r3 -> led1.B
led1.COM -> esp.GND
esp.D33 -> btn -> esp.GND
esp.D32 -> np.DIN
esp.VIN -> np.VCC
esp.GND -> np.GND
\`\`\`
\`\`\`cpp
#include <Adafruit_NeoPixel.h>
constexpr int PIN_R = 25, PIN_G = 26, PIN_B = 27;
constexpr uint8_t PIN_BTN = 33;
Adafruit_NeoPixel serit(4, 32, NEO_GRB + NEO_KHZ800);
volatile bool bayrak = false; volatile uint32_t sayac = 0;
void IRAM_ATTR kesme() { bayrak = true; sayac++; }
const uint8_t sinus[] PROGMEM = {0, 64, 128, 255};
typedef void (*Islem)(int);
void kirmizi(int v) { ledcWrite(PIN_R, v); }
void yesil(int v) { ledcWrite(PIN_G, v); }
Islem islemler[2] = {kirmizi, yesil};
void komut(const String &s) {
  int i = s.indexOf(' ');
  String ad = s.substring(0, i); int deger = s.substring(i + 1).toInt();
  if (ad == "R") islemler[0](deger); else if (ad.equalsIgnoreCase("g")) islemler[1](deger); else { Serial.printf("bilinmeyen: %s\\n", ad.c_str()); return; }
  Serial.printf("%s=%03d ok\\n", ad.c_str(), deger);
}
void setup() {
  Serial.begin(115200);
  ledcAttach(PIN_R, 5000, 8); ledcAttach(PIN_G, 5000, 8); ledcAttach(PIN_B, 5000, 8);
  pinMode(PIN_BTN, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(PIN_BTN), kesme, FALLING);
  serit.begin(); serit.setBrightness(50); serit.clear(); serit.show();
  for (int i = 0; i < 4; i++) { uint8_t v = pgm_read_byte(&sinus[i]); serit.setPixelColor(i, serit.Color(v, 0, 255 - v)); }
  serit.show();
}
void loop() {
  if (Serial.available() > 0) { String s = Serial.readStringUntil('\\n'); s.trim(); if (s.length()) komut(s); }
  if (bayrak) { noInterrupts(); bayrak = false; interrupts(); Serial.print("basis "); Serial.println(sayac); }
}
\`\`\`
\`\`\`senaryo
bekle 100ms
yaz "R 200\\n"
bekle 100ms
kontrol seri "R=200 ok"
kontrol esp.D25 > 0V
yaz "x 5\\n"
bekle 100ms
kontrol seri "bilinmeyen: x"
bas btn
bekle 50ms
bırak btn
bekle 50ms
kontrol seri "basis 1"
kontrol hata yok
\`\`\``,
}
describe('yapay zekâ tarzı projeler', () => { for (const [k, md] of Object.entries(P)) it(k, () => { const { doc, diags } = parseDoc(md); expect(diags).toEqual([]); const c = parseCircuit(doc.devre); expect(c.diags).toEqual([]); autoLayout(c); const b = c.comps.find(x => c.defs.get(x.id)!.board)!, cp = compileSketch(doc.kod[''], c.defs.get(b.id)!.board!); expect(cp.diags).toEqual([]); expect(erc(c, buildNets(c), new Map([[b.id, cp]])).filter(d => d.sev !== 'bilgi').map(d => d.msg)).toEqual([]); const r = runSenaryo(c, doc.kod, doc.senaryo); expect(r.diags).toEqual([]); expect(r.adimlar.filter(a => a.ok === false)).toEqual([]); expect(r.simDiags.map(d => d.msg)).toEqual([]) }) })
