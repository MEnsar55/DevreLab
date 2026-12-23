import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { registry } from '../src/core/registry'
import { parseBoard } from '../src/core/boards'
import { derleHatalari, gercekKod, hedefBul, kutuphaneler, portAdi, seriHiz, yuklemeHatasi } from '../src/core/yukle'
import { SUPPORTED_HEADERS } from '../src/core/mcu/libspec'
beforeAll(kur)
const kart = (id: string) => registry.all().find(d => d.id === id)!
describe('karta yükleme', () => {
  it('Raspberry Pi dışındaki her kartın gerçek hedefi var', () => { const B = registry.all().filter(d => d.board); expect(B.length).toBeGreaterThan(20); for (const d of B) { const h = hedefBul(d); if (d.board!.fam === 'rpi') expect(h, d.id).toBeNull(); else { expect(h, d.id).not.toBeNull(); expect(h!.cip, d.id).toBe(d.board!.fam); expect(h!.hedefler[0].ad, d.id).not.toMatch(/^Genel/) } } })
  it('özel kart çipine göre yüklenir', () => { const d = parseBoard('id: benim\nad: Benim\nmcu: esp32c3\nsol: 3V3 GND YESIL=4\nsag: 5V D1=5', 'kart')!; expect(hedefBul(d)!.hedefler[0].fqbn).toBe('esp32:esp32:esp32c3'); d.custom = true; expect(gercekKod('digitalWrite(YESIL, HIGH); // YESIL\nSerial.print("YESIL");', d)).toBe('digitalWrite(4, HIGH); // YESIL\nSerial.print("YESIL");') })
  it('kullanıcının kendi tanımladığı ada dokunmaz', () => { const d = kart('esp32-devkit'); expect(gercekKod('#include <D23.h>\nint x = D23;', d)).toBe('#include <D23.h>\nint x = 23;'); for (const k of ['const int D23 = 5;\nint a = D23;', '#define D23 7\nint a = D23;', 'void f(int D23) { g(D23); }']) expect(gercekKod(k, d)).toBe(k) ; expect(gercekKod('pinMode(LED_BUILTIN, OUTPUT);', d)).toContain('pinMode(2,'); expect(gercekKod('pinMode(LED_BUILTIN, OUTPUT);', kart('raspberry-pico-w'))).toContain('LED_BUILTIN') })
  it('benzetimdeki her ek kütüphanenin gerçek adı biliniyor', () => { const hazir = /^(Arduino|deneyap|Wire|SPI|EEPROM|SoftwareSerial|WiFi\w*|ESP8266\w*|HTTPClient|WebServer|avr\/.*|math|string|stdio|stdlib|stdint|stdbool|esp_\w+|pgmspace|ESPmDNS|cstdint|cmath|limits|float|ctype|time|inttypes)\.h$/; for (const h of SUPPORTED_HEADERS) if (/\.h$/.test(h) && !hazir.test(h)) expect(kutuphaneler(`#include <${h}>`, 'avr'), h).toHaveLength(1) })
  it('derleyici hatası Türkçe ve doğru satırda', () => { const [a, b, c] = derleHatalari("D:\\DevreLab-Araclar\\taslak\\taslak.ino: In function 'void setup()':\nD:\\DevreLab-Araclar\\taslak\\taslak.ino:4:3: error: 'ledcSetup' was not declared in this scope\nD:\\x\\taslak.ino:9:1: error: expected ';' before '}' token\nC:\\k\\Foo.cpp:12:2: error: 'bar' was not declared in this scope"); expect([a.line, b.line, c.line]).toEqual([4, 9, undefined]); expect(a.coz).toContain('ledcAttach'); expect(b.msg).toBe('";" eksik.'); expect(c.coz).toContain('Foo.cpp') })
  it('yükleme hatası, hız ve port adı', () => { expect(yuklemeHatasi('avrdude: stk500_recv(): programmer is not responding')[1]).toContain('eski önyükleyici'); expect(yuklemeHatasi('A fatal error occurred: Failed to connect to ESP32')[1]).toContain('BOOT'); expect(seriHiz('void setup(){Serial.begin( 115200 );}')).toBe(115200); expect(portAdi({ ad: 'COM5', usb: true, vid: 0x1a86, urun: '' })).toContain('CH340') })
})
