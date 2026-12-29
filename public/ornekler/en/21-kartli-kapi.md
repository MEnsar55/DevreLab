# Card Door

A known card opens the lock for 2 seconds; a stranger's card lights the red LED. Press Run, select the reader and turn on the "present" switch; the "card" slider tries five different cards.

## Circuit

```circuit
esp = esp32-devkit
reader = rc522
relay1 = relay-board-2
lock = door-lock
supply = adapter-12v
d1 = diode
led1 = led green
led2 = led red
r1 = resistor 220
r2 = resistor 220

esp.3V3 > reader.VCC
esp.GND > [reader.GND, relay1.GND]
esp.D5 > reader.SDA
esp.D18 > reader.SCK
esp.D23 > reader.MOSI
esp.D19 > reader.MISO
esp.D4 > reader.RST
esp.VIN > relay1.VCC
esp.D26 > relay1.IN1
# The lock has its own 12 V supply; the diode absorbs the coil's reverse voltage
supply.+ > relay1.COM1
relay1.NO1 > [lock.1, d1.K]
lock.2 > [supply.-, d1.A]
esp.D32 > r1 > led1 > esp.GND
esp.D33 > r2 > led2 > esp.GND
```

## Code

```cpp
#include <SPI.h>
#include <MFRC522.h>

MFRC522 rfid(5, 4);  // SDA, RST
const int RELAY = 26, GREEN = 32, RED = 33;
const String KNOWN[] = {"DEADBEEF", "04A13C72"};

void setup() {
  Serial.begin(115200);
  pinMode(RELAY, OUTPUT);
  digitalWrite(RELAY, HIGH);  // the relay turns on when LOW
  pinMode(GREEN, OUTPUT);
  pinMode(RED, OUTPUT);
  SPI.begin();
  rfid.PCD_Init();
  Serial.println("Waiting for a card");
}

String readCard() {
  String id = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) id += "0";
    id += String(rfid.uid.uidByte[i], HEX);
  }
  id.toUpperCase();
  rfid.PICC_HaltA();
  return id;
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String id = readCard();
  bool known = false;
  for (int i = 0; i < 2; i++) if (id == KNOWN[i]) known = true;
  Serial.print(id);
  Serial.println(known ? " may enter" : " is not known");
  digitalWrite(known ? GREEN : RED, HIGH);
  if (known) digitalWrite(RELAY, LOW);
  delay(2000);
  digitalWrite(RELAY, HIGH);
  digitalWrite(GREEN, LOW);
  digitalWrite(RED, LOW);
}
```

## Test

```test
wait 300ms
set reader.present 1
wait 500ms
check serial "DEADBEEF may enter"
check led1 on
wait 2s
check led1 off
set reader.present 0
wait 200ms
set reader.card 4
set reader.present 1
wait 500ms
check serial "1F88E62D is not known"
check led2 on
check led1 off
check no errors
```
