# SMS Alarm

Motion sends an SMS to the phone. Control it from afar by texting ARM, OFF or STATUS. The SIM module draws 2 A in bursts, so it runs from a lithium battery.

## Circuit

```circuit
uno = arduino-uno
gsm = sim800l
bat = lipo
c1 = electrolytic 1000uF
pir1 = pir
r1 = resistor 1k
r2 = resistor 2k
r3 = resistor 220
led1 = led red

bat.+ > [gsm.VCC, c1.+]
bat.- > [gsm.GND, c1.-, uno.GND]
gsm.TXD > uno.7
uno.8 > r1 > gsm.RXD
gsm.RXD > r2 > uno.GND
uno.5V > pir1.VCC
uno.GND > pir1.GND
pir1.OUT > uno.3
uno.12 > r3 > led1 > uno.GND
```

## Code

```cpp
#include <SoftwareSerial.h>

SoftwareSerial gsm(7, 8);  // RX, TX
const char PHONE[] = "+905551112233";
const int PIR = 3;
const int LED = 12;
bool armed = true;
bool last = false;

void command(const char *k) {
  gsm.println(k);
  delay(300);
  while (gsm.available()) gsm.read();
}

void sendSms(const char *text) {
  gsm.print("AT+CMGS=\"");
  gsm.print(PHONE);
  gsm.println("\"");
  delay(300);
  gsm.print(text);
  gsm.write(26);  // Ctrl+Z: send
}

void setup() {
  pinMode(PIR, INPUT);
  pinMode(LED, OUTPUT);
  gsm.begin(9600);
  delay(4000);  // wait for the network
  command("ATE0");
  command("AT+CMGF=1");
  command("AT+CNMI=1,2,0,0,0");
  digitalWrite(LED, HIGH);
}

void loop() {
  if (gsm.available()) {
    String s = gsm.readStringUntil('\n');
    s.trim();
    if (s == "ARM") { armed = true; sendSms("Alarm armed"); }
    else if (s == "OFF") { armed = false; sendSms("Alarm turned off"); }
    else if (s == "STATUS") sendSms(armed ? "Alarm is on" : "Alarm is off");
    digitalWrite(LED, armed);
  }
  bool motion = digitalRead(PIR);
  if (motion && !last && armed) sendSms("Motion detected");
  last = motion;
}
```

## Test

```test
wait 6s
set pir1.motion 1
wait 3s
check sms "Motion detected"
set pir1.motion 0
sms "OFF"
wait 5s
check sms "Alarm turned off"
check led1 off
sms "STATUS"
wait 5s
check sms "Alarm is off"
check no errors
```
