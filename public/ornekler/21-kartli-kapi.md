# Kartlı Kapı

Tanınan kart okutulunca kilit 2 saniye açılır, yabancı kartta kırmızı ışık yanar. Çalıştır'a bas, okuyucuyu seç, "okut" anahtarını aç; "kart" sürgüsü beş ayrı kartı dener.

## Devre

```devre
esp = esp32-devkit
okuyucu = rc522
role1 = role-2
kilit = kapi-kilidi
guc = adaptor-12v
d1 = diyot
led1 = led yesil
led2 = led kirmizi
r1 = direnc 220
r2 = direnc 220

esp.3V3 > okuyucu.VCC
esp.GND > [okuyucu.GND, role1.GND]
esp.D5 > okuyucu.SDA
esp.D18 > okuyucu.SCK
esp.D23 > okuyucu.MOSI
esp.D19 > okuyucu.MISO
esp.D4 > okuyucu.RST
esp.VIN > role1.VCC
esp.D26 > role1.IN1
# Kilit kendi 12 V kaynağından beslenir; diyot bobinin ters gerilimini yutar
guc.+ > role1.COM1
role1.NO1 > [kilit.1, d1.K]
kilit.2 > [guc.-, d1.A]
esp.D32 > r1 > led1 > esp.GND
esp.D33 > r2 > led2 > esp.GND
```

## Kod

```cpp
#include <SPI.h>
#include <MFRC522.h>

MFRC522 rfid(5, 4);  // SDA, RST
const int ROLE = 26, YESIL = 32, KIRMIZI = 33;
const String TANIDIK[] = {"DEADBEEF", "04A13C72"};

void setup() {
  Serial.begin(115200);
  pinMode(ROLE, OUTPUT);
  digitalWrite(ROLE, HIGH);  // röle LOW olunca çeker
  pinMode(YESIL, OUTPUT);
  pinMode(KIRMIZI, OUTPUT);
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("Kart bekleniyor");
}

String kartOku() {
  String no = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) no += "0";
    no += String(rfid.uid.uidByte[i], HEX);
  }
  no.toUpperCase();
  rfid.PICC_HaltA();
  return no;
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String no = kartOku();
  bool acik = false;
  for (int i = 0; i < 2; i++) if (no == TANIDIK[i]) acik = true;
  Serial.print(no);
  Serial.println(acik ? " girebilir" : " tanınmıyor");
  digitalWrite(acik ? YESIL : KIRMIZI, HIGH);
  if (acik) digitalWrite(ROLE, LOW);
  delay(2000);
  digitalWrite(ROLE, HIGH);
  digitalWrite(YESIL, LOW);
  digitalWrite(KIRMIZI, LOW);
}
```

## Senaryo

```senaryo
bekle 300ms
ayarla okuyucu.okut 1
bekle 500ms
kontrol seri "DEADBEEF girebilir"
kontrol led1 yanıyor
bekle 2sn
kontrol led1 sönük
ayarla okuyucu.okut 0
bekle 200ms
ayarla okuyucu.kart 4
ayarla okuyucu.okut 1
bekle 500ms
kontrol seri "1F88E62D tanınmıyor"
kontrol led2 yanıyor
kontrol led1 sönük
kontrol hata yok
```
