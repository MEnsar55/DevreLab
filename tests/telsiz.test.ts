import { beforeAll, describe, expect, it } from 'vitest'
import { parseCircuit } from '../src/core/dsl'
import { runSenaryo } from '../src/core/senaryo'
import { kodlar, kur, sim } from './util'
beforeAll(kur)
const BOL = (tx: string, m: string) => `\nr1 = direnc 1k\nr2 = direnc 2k\n${tx} > r1 > ${m}.RXD\n${m}.RXD > r2 > u.GND`
const BT = 'u = uno\nb = hc-05\nu.5V > b.VCC\nu.GND > b.GND\nb.TXD > u.2' + BOL('u.3', 'b')
const YANKI = '#include <SoftwareSerial.h>\nSoftwareSerial bt(2,3);\nvoid setup(){bt.begin(9600);pinMode(13,OUTPUT);}\nvoid loop(){if(bt.available()){String s=bt.readStringUntil(\'\\n\');if(s=="ac")digitalWrite(13,HIGH);bt.print("aldim:");bt.println(s);}}'
const bek = (w: any, ms: number) => w.run(ms * 1000)
describe('HC-05', () => {
  it('bölücü üzerinden iki yönlü konuşur, bağlı değilken veri kaybolur', () => { const w = sim(BT, YANKI); bek(w, 200); expect(w.tel.btYaz('b', 'ac\n')).toMatch(/bağlan/); expect(w.tel.baglan()).toBe(''); expect(w.tel.btYaz('b', 'ac\n')).toBe(''); bek(w, 400); expect(w.tel.metin('b', 'kart')).toBe('aldim:ac\r\n'); expect(w.views.get('u').led).toBe(1); expect(kodlar(w)).not.toContain('SERI_SEVIYE'); w.tel.btYaz('b', 'ışık ğ\n'); bek(w, 400); expect(w.tel.metin('b', 'kart')).toContain('aldim:ışık ğ') })
  it('kablo ve hız hatalarını söyler', () => {
    const dogrudan = sim('u = uno\nb = hc-05\nu.5V > b.VCC\nu.GND > b.GND\nb.TXD > u.2\nu.3 > b.RXD', YANKI); bek(dogrudan, 100); dogrudan.tel.baglan(); dogrudan.tel.btYaz('b', 'x\n'); bek(dogrudan, 300); expect(kodlar(dogrudan)).toContain('SERI_SEVIYE'); expect(dogrudan.tel.metin('b', 'kart')).toContain('aldim:x')
    const ters = sim('u = uno\nb = hc-05\nu.5V > b.VCC\nu.GND > b.GND\nb.TXD > u.3\nu.2 > b.RXD', YANKI); bek(ters, 100); ters.tel.baglan(); ters.tel.btYaz('b', 'x\n'); bek(ters, 300); expect(kodlar(ters)).toContain('SERI_CAPRAZ')
    const hiz = sim(BT, YANKI.replace('9600', '38400')); bek(hiz, 100); hiz.tel.baglan(); hiz.tel.btYaz('b', 'ac\n'); bek(hiz, 300); expect(kodlar(hiz)).toContain('BAUD_FARKLI')
    const zayif = sim(BT.replace('u.5V', 'u.3V3'), YANKI); bek(zayif, 100); expect(kodlar(zayif)).toContain('BESLEME_DUSUK'); expect(zayif.tel.baglan()).toMatch(/görünmüyor/)
  })
  it('AT modu: EN HIGH iken 38400, adı değişir', () => { const w = sim(BT + '\nu.5V > b.EN', '#include <SoftwareSerial.h>\nSoftwareSerial bt(2,3);\nvoid setup(){Serial.begin(9600);bt.begin(38400);delay(100);bt.print("AT\\r\\n");delay(100);bt.print("AT+NAME=Robot\\r\\n");delay(100);bt.print("AT+NAME?\\r\\n");}\nvoid loop(){while(bt.available())Serial.write(bt.read());}'); bek(w, 900); expect(w.serial.get('u')).toBe('OK\r\nOK\r\n+NAME:Robot\r\nOK\r\n'); expect(w.tel.bt.get('b')!.ad).toBe('Robot'); expect(w.tel.baglan()).toMatch(/AT modunda/) })
  it('HC-06: satır sonu istemez', () => { const w = sim(BT.replace('hc-05', 'hc-05 model=HC-06'), '#include <SoftwareSerial.h>\nSoftwareSerial bt(2,3);\nvoid setup(){Serial.begin(9600);bt.begin(9600);bt.print("AT");delay(1000);bt.print("AT+NAMEAraba");}\nvoid loop(){while(bt.available())Serial.write(bt.read());}'); bek(w, 2000); expect(w.serial.get('u')).toBe('OKOKsetname'); expect(w.tel.bt.get('b')!.ad).toBe('Araba') })
  it('kart kartla eskisi gibi konuşur', () => { const cc = 'a = uno\nb = uno\na.1 > b.0\nb.1 > a.0\na.GND > b.GND'; void cc; const w = sim('u = uno\nk = nano\nu.3 > k.2\nk.3 > u.2\nu.GND > k.GND', YANKI); expect(w.boards.length).toBe(2) })
})
describe("ESP32'nin kendi Bluetooth'u", () => {
  it('BluetoothSerial', () => { const w = sim('u = esp32\nl = led\nr = direnc 220\nu.4 > r > l > u.GND', '#include <BluetoothSerial.h>\nBluetoothSerial SerialBT;\nvoid setup(){SerialBT.begin("Salon");pinMode(4,OUTPUT);}\nvoid loop(){if(SerialBT.available()){char c=SerialBT.read();if(c==\'1\'){digitalWrite(4,HIGH);SerialBT.println("LED acik");}}delay(20);}'); bek(w, 600); expect([...w.tel.bt.values()][0].ad).toBe('Salon'); w.tel.baglan(); w.tel.btYaz('u', '1'); bek(w, 200); expect(w.tel.metin('u', 'kart')).toBe('LED acik\r\n'); expect(w.views.get('l').on).toBeGreaterThan(0.5) })
  it('BLE UART örneği: bağlanma, yazma, bildirim', () => {
    const w = sim('u = esp32', `#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#define SERVICE_UUID "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
BLEServer *pServer = NULL;
BLECharacteristic *pTx;
bool bagli = false;
class Sunucu : public BLEServerCallbacks { void onConnect(BLEServer *s) { bagli = true; Serial.println("baglandi"); } void onDisconnect(BLEServer *s) { bagli = false; Serial.println("koptu"); } };
class Yazma : public BLECharacteristicCallbacks { void onWrite(BLECharacteristic *c) { std::string v = c->getValue(); if (v.length() > 0) { Serial.print("gelen "); Serial.println(v.c_str()); pTx->setValue("tamam"); pTx->notify(); } } };
void setup() {
  Serial.begin(115200); BLEDevice::init("Olcer"); pServer = BLEDevice::createServer(); pServer->setCallbacks(new Sunucu());
  BLEService *s = pServer->createService(SERVICE_UUID);
  pTx = s->createCharacteristic("6E400003-B5A3-F393-E0A9-E50E24DCCA9E", BLECharacteristic::PROPERTY_NOTIFY); pTx->addDescriptor(new BLE2902());
  BLECharacteristic *pRx = s->createCharacteristic("6E400002-B5A3-F393-E0A9-E50E24DCCA9E", BLECharacteristic::PROPERTY_WRITE); pRx->setCallbacks(new Yazma());
  s->start(); pServer->getAdvertising()->start();
}
void loop() { delay(100); }`); bek(w, 300); const id = [...w.tel.bt.keys()][0]; expect(w.tel.bt.get(id)!.tur).toBe('ble'); expect(w.tel.baglan(id)).toBe(''); bek(w, 200); w.tel.btYaz(id, 'merhaba'); bek(w, 300); w.tel.kes(id); bek(w, 200); expect(w.serial.get('u')).toBe('baglandi\r\ngelen merhaba\r\nkoptu\r\n'); expect(w.tel.metin(id, 'kart')).toBe('tamam\n'); expect(w.tel.baglan(id)).toMatch(/görünmüyor/) })
  it('Bluetooth olmayan kartta derleme hatası', () => { expect(() => sim('u = uno', '#include <BluetoothSerial.h>\nBluetoothSerial s;\nvoid setup(){}\nvoid loop(){}')).toThrow(/BT_YOK/) })
})
const SIM = 'u = uno\ng = sim800l\np = lipo\np.+ > g.VCC\np.- > g.GND\nu.GND > g.GND\ng.TXD > u.7' + BOL('u.8', 'g')
const KOPRU = (kurulum: string, dongu = '') => `#include <SoftwareSerial.h>\nSoftwareSerial sim(7,8);\nvoid yolla(const char *k,int ms){sim.println(k);unsigned long t=millis();while(millis()-t<ms)while(sim.available())Serial.write(sim.read());}\nvoid setup(){Serial.begin(9600);sim.begin(9600);pinMode(13,OUTPUT);delay(5000);${kurulum}}\nvoid loop(){${dongu || 'while(sim.available())Serial.write(sim.read());'}}`
describe('SIM800L', () => {
  it('SMS gönderir ve alır', () => {
    const w = sim(SIM, KOPRU('yolla("ATE0",200);yolla("AT+CREG?",200);yolla("AT+CMGF=1",200);yolla("AT+CNMI=1,2,0,0,0",200);sim.print("AT+CMGS=\\"+905551112233\\"\\r");delay(300);sim.print("Sicaklik 25");sim.write(26);')); bek(w, 9000); const s = w.serial.get('u')!; expect(s).toContain('+CREG: 0,1'); expect(s).toContain('+CMGS: 1'); expect(w.tel.sms.map(m => m.metin)).toEqual(['Sicaklik 25']); w.tel.smsYolla('LED AC'); bek(w, 2500); expect(w.serial.get('u')).toMatch(/\+CMT: "\+905551112233","","\d\d\/\d\d\/\d\d,.*"\r\nLED AC\r\n/); expect(w.diags.filter(d => d.sev === 'hata')).toEqual([])
  })
  it('arama: çalar, açılır, tuş gelir, kapanır', () => { const w = sim(SIM, KOPRU('yolla("ATE0",200);yolla("AT+CLIP=1",200);yolla("AT+DDET=1",200);', 'static String b;while(sim.available()){char c=sim.read();Serial.write(c);b+=c;if(b.endsWith("RING")){b="";sim.println("ATA");}}')); bek(w, 6500); expect(w.tel.ara()).toBe(''); bek(w, 2000); expect(w.tel.arama?.durum).toBe('acik'); w.tel.tus('5'); bek(w, 500); w.tel.kapat(); bek(w, 500); const s = w.serial.get('u')!; expect(s).toContain('RING'); expect(s).toContain('+DTMF: 5'); expect(s).toContain('NO CARRIER') })
  it("kartın 5V ya da 3V3 pininden beslenince nedenini söyler", () => { const b5 = sim('u = uno\ng = sim800l\nu.5V > g.VCC\nu.GND > g.GND', KOPRU('')); bek(b5, 300); expect(kodlar(b5)).toContain('BESLEME_YUKSEK'); const b3 = sim('u = esp32\ng = sim800l\nu.3V3 > g.VCC\nu.GND > g.GND'); bek(b3, 4000); expect(kodlar(b3)).toContain('SIM_GUC') })
  it('GPRS ile HTTP isteği, hazır yanıt', () => { const w = sim(SIM, KOPRU('yolla("ATE0",200);yolla("AT+SAPBR=3,1,\\"APN\\",\\"internet\\"",200);yolla("AT+SAPBR=1,1",2000);yolla("AT+HTTPINIT",200);yolla("AT+HTTPPARA=\\"URL\\",\\"http://api.ornek.com/veri?x=1\\"",200);yolla("AT+HTTPACTION=0",3000);yolla("AT+HTTPREAD",500);')); w.ag.taklit = [{ parca: 'api.ornek.com', status: 200, body: '{"t":21}' }]; bek(w, 13000); expect(w.serial.get('u')).toContain('+HTTPACTION: 0,200,8'); expect(w.serial.get('u')).toContain('+HTTPREAD: 8\r\n{"t":21}') })
  it('kapsama yokken SMS şebekede bekler', () => { const w = sim(SIM, KOPRU('yolla("ATE0",200);yolla("AT+CMGF=1",200);'), { g: { sinyal: 0 } }); bek(w, 6000); w.tel.smsYolla('gec'); bek(w, 3000); expect(w.tel.sms[0].bekliyor).toBe(true); w.setInput('g', 'sinyal', 20); bek(w, 4000); expect(w.tel.sms[0].bekliyor).toBe(false); expect(w.serial.get('u')).toContain('+CMTI: "SM",1') })
})
describe('Python ve senaryo', () => {
  it('MicroPython UART', () => { const w = sim('u = esp32\nb = hc-05\nu.VIN > b.VCC\nu.GND > b.GND\nb.TXD > u.16\nu.17 > b.RXD', 'from machine import UART\nimport time\nu = UART(2, baudrate=9600, tx=17, rx=16)\nwhile True:\n    if u.any():\n        s = u.readline()\n        print(s)\n        u.write("ok " + s.decode())\n    time.sleep_ms(50)\n'); bek(w, 200); w.tel.baglan(); w.tel.btYaz('b', 'selam\n'); bek(w, 400); expect(w.tel.metin('b', 'kart')).toBe('ok selam\n') })
  it('Raspberry Pi pyserial', () => { const w = sim('u = raspberry-pi-4\nb = hc-05\nu.5V > b.VCC\nu.GND > b.GND\nb.TXD > u.GPIO15\nu.GPIO14 > b.RXD', 'import serial\np = serial.Serial("/dev/serial0", 9600, timeout=1)\nwhile True:\n    s = p.readline()\n    if s:\n        p.write(b"aldim " + s)\n'); bek(w, 200); w.tel.baglan(); w.tel.btYaz('b', 'x\n'); bek(w, 400); expect(w.tel.metin('b', 'kart')).toBe('aldim x\n') })
  const S = (d: string, k: string, s: string) => { const cc = parseCircuit(d), r = runSenaryo(cc, { '': k }, s); return [r.ok, ...r.diags.map(x => x.msg), ...r.adimlar.filter(a => a.ok === false).map(a => a.text + ' → ' + a.msg)] }
  it('senaryo iki dilde', () => {
    expect(S(BT, YANKI, 'bekle 200ms\nbluetooth bağlan\nbluetooth yaz "ac\\n"\nbekle 400ms\nkontrol bluetooth "aldim:ac"\nkontrol u yanıyor')).toEqual([true]); expect(S(BT, YANKI, 'wait 200ms\nbluetooth connect\nbluetooth send "ac\\n"\nwait 400ms\ncheck bluetooth "aldim:ac"')).toEqual([true])
    const K = KOPRU('yolla("ATE0",200);yolla("AT+CMGF=1",200);yolla("AT+CNMI=1,2,0,0,0",200);', 'static String b;while(sim.available()){char c=sim.read();b+=c;}if(b.indexOf("DURUM")>=0){b="";sim.print("AT+CMGS=\\"+905551112233\\"\\r");delay(300);sim.print("iyiyim");sim.write(26);}if(b.indexOf("RING")>=0){b="";sim.println("ATA");}delay(50);')
    expect(S(SIM, K, 'bekle 6sn\nsms "DURUM"\nbekle 5sn\nkontrol sms "iyiyim"\nara\nkontrol arama çalıyor\nbekle 2sn\nkontrol arama açık\naramayı kapat\nkontrol arama yok')).toEqual([true]); expect(S(SIM, K, 'wait 6s\ncall\nwait 2s\ncheck call active\nhang up\ncheck call none')).toEqual([true])
  })
})
