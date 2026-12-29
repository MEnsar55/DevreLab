# SMS'li Alarm

Hareket olunca telefona SMS gelir. KUR, KAPAT ve DURUM yazan SMS'lerle uzaktan yönetilir. SIM modülü anlık 2 A çektiği için lityum pilden beslenir.

## Devre

```devre
uno = arduino-uno
gsm = sim800l
pil = lipo
c1 = elektrolitik 1000uF
pir1 = pir
r1 = direnc 1k
r2 = direnc 2k
r3 = direnc 220
led1 = led kirmizi

pil.+ > [gsm.VCC, c1.+]
pil.- > [gsm.GND, c1.-, uno.GND]
gsm.TXD > uno.7
uno.8 > r1 > gsm.RXD
gsm.RXD > r2 > uno.GND
uno.5V > pir1.VCC
uno.GND > pir1.GND
pir1.OUT > uno.3
uno.12 > r3 > led1 > uno.GND
```

## Kod

```cpp
#include <SoftwareSerial.h>

SoftwareSerial gsm(7, 8);  // RX, TX
const char TELEFON[] = "+905551112233";
const int PIR = 3;
const int LED = 12;
bool kurulu = true;
bool eski = false;

void komut(const char *k) {
  gsm.println(k);
  delay(300);
  while (gsm.available()) gsm.read();
}

void smsAt(const char *metin) {
  gsm.print("AT+CMGS=\"");
  gsm.print(TELEFON);
  gsm.println("\"");
  delay(300);
  gsm.print(metin);
  gsm.write(26);  // Ctrl+Z: gönder
}

void setup() {
  pinMode(PIR, INPUT);
  pinMode(LED, OUTPUT);
  gsm.begin(9600);
  delay(4000);  // şebekeye bağlansın
  komut("ATE0");
  komut("AT+CMGF=1");
  komut("AT+CNMI=1,2,0,0,0");
  digitalWrite(LED, HIGH);
}

void loop() {
  if (gsm.available()) {
    String s = gsm.readStringUntil('\n');
    s.trim();
    if (s == "KUR") { kurulu = true; smsAt("Alarm kuruldu"); }
    else if (s == "KAPAT") { kurulu = false; smsAt("Alarm kapandi"); }
    else if (s == "DURUM") smsAt(kurulu ? "Alarm kurulu" : "Alarm kapali");
    digitalWrite(LED, kurulu);
  }
  bool hareket = digitalRead(PIR);
  if (hareket && !eski && kurulu) smsAt("Hareket algilandi");
  eski = hareket;
}
```

## Senaryo

```senaryo
bekle 6sn
ayarla pir1.hareket 1
bekle 3sn
kontrol sms "Hareket algilandi"
ayarla pir1.hareket 0
sms "KAPAT"
bekle 5sn
kontrol sms "Alarm kapandi"
kontrol led1 sönük
sms "DURUM"
bekle 5sn
kontrol sms "Alarm kapali"
kontrol hata yok
```
