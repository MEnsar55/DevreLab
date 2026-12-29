/** Benzetilen kartın gerçek karşılığı: derleyici tanımı, kütüphane adları ve derleme hatalarının Türkçesi. Arayüzden bağımsızdır. */
import { EK } from './mcu/kutuphane'
import type { Diag, PartDef } from './types'
export interface Hedef { ad: string; fqbn: string; not?: string }
export interface KartHedef { cip: string; hedefler: Hedef[]; /** Seri bağlantı noktası yerine ST-Link kullanır */ stlink?: boolean }
const ESP = 'Yükleme başlamazsa karttaki BOOT düğmesine basılı tut.'
const K: Record<string, [string, ...[string, string, string?][]]> = {
  'arduino-uno': ['avr', ['Arduino Uno', 'arduino:avr:uno']],
  'arduino-nano': ['avr', ['Arduino Nano', 'arduino:avr:nano:cpu=atmega328'], ['Arduino Nano (eski önyükleyici)', 'arduino:avr:nano:cpu=atmega328old', 'Uygun fiyatlı Nano kopyalarının çoğu bunu ister.']],
  'arduino-mega': ['avr', ['Arduino Mega 2560', 'arduino:avr:mega:cpu=atmega2560']],
  'arduino-uno-r4': ['ra4m1', ['Arduino Uno R4 WiFi', 'arduino:renesas_uno:unor4wifi']],
  'esp32-devkit': ['esp32', ['ESP32 Dev Module', 'esp32:esp32:esp32', ESP]],
  'esp32-s3-devkit': ['esp32s3', ['ESP32-S3 (UART girişi)', 'esp32:esp32:esp32s3', ESP], ['ESP32-S3 (USB girişi)', 'esp32:esp32:esp32s3:CDCOnBoot=cdc', ESP]],
  'esp32-c3-supermini': ['esp32c3', ['ESP32-C3 SuperMini', 'esp32:esp32:esp32c3:CDCOnBoot=cdc', ESP]],
  'esp8266-nodemcu': ['esp8266', ['NodeMCU 1.0', 'esp8266:esp8266:nodemcuv2']],
  'deneyap-kart': ['esp32', ['Deneyap Kart', 'esp32:esp32:deneyapkart']],
  'deneyap-kart-1a': ['esp32', ['Deneyap Kart 1A', 'esp32:esp32:deneyapkart1A']],
  'deneyap-kart-1a-v2': ['esp32s3', ['Deneyap Kart 1A v2', 'esp32:esp32:deneyapkart1Av2']],
  'deneyap-kart-g': ['esp32c3', ['Deneyap Kart G', 'esp32:esp32:deneyapkartg']],
  'deneyap-mini': ['esp32s2', ['Deneyap Mini', 'esp32:esp32:deneyapmini']],
  'deneyap-mini-v2': ['esp32s2', ['Deneyap Mini v2', 'esp32:esp32:deneyapminiv2']],
  'raspberry-pico': ['rp2040', ['Raspberry Pi Pico', 'rp2040:rp2040:rpipico', 'İlk yüklemede kartı BOOTSEL düğmesine basılı tutarak tak.']],
  'raspberry-pico-w': ['rp2040', ['Raspberry Pi Pico W', 'rp2040:rp2040:rpipicow', 'İlk yüklemede kartı BOOTSEL düğmesine basılı tutarak tak.']],
  'stm32-bluepill': ['stm32', ['Blue Pill F103C8 (ST-Link)', 'STMicroelectronics:stm32:GenF1:pnum=BLUEPILL_F103C8,upload_method=OpenOCDSTLink']],
  'stm32-blackpill': ['stm32', ['Black Pill F411CE (ST-Link)', 'STMicroelectronics:stm32:GenF4:pnum=BLACKPILL_F411CE,upload_method=OpenOCDSTLink']],
}
const GENEL: Partial<Record<string, [string, string]>> = { avr: ['avr', 'arduino-uno'], ra4m1: ['ra4m1', 'arduino-uno-r4'], esp8266: ['esp8266', 'esp8266-nodemcu'], rp2040: ['rp2040', 'raspberry-pico'] }
/** Kart tanımının yüklenebileceği hedefler; Raspberry Pi gibi bilgisayarlarda null */
export function hedefBul(d: PartDef): KartHedef | null {
  const f = d.board?.fam; if (!f || f === 'rpi') return null; const y = d.board!.yukle; if (y) return y.length < 2 ? null : { cip: y[0], hedefler: y.slice(1).map(fqbn => ({ ad: d.ad, fqbn, ...(/^esp32:/.test(fqbn) ? { not: ESP } : {}) })), ...(y[0] === 'stm32' ? { stlink: true } : {}) }
  const k = K[d.id] ?? (/^esp32/.test(f) ? [f, [`Genel ${f.toUpperCase()}`, `esp32:esp32:${f}`, ESP]] as (typeof K)[string] : GENEL[f] ? K[GENEL[f][1]] : undefined); if (!k) return null
  const [cip, ...h] = k; return { cip, hedefler: h.map(([ad, fqbn, not]) => ({ ad, fqbn, not })), ...(cip === 'stm32' ? { stlink: true } : {}) }
}
const LIB: Record<string, string> = {
  'Servo.h': 'Servo', 'ESP32Servo.h': 'ESP32Servo', 'LiquidCrystal.h': 'LiquidCrystal', 'LiquidCrystal_I2C.h': 'LiquidCrystal I2C', 'Adafruit_SSD1306.h': 'Adafruit SSD1306', 'Adafruit_GFX.h': 'Adafruit GFX Library', 'Adafruit_NeoPixel.h': 'Adafruit NeoPixel', 'DHT.h': 'DHT sensor library', 'Adafruit_Sensor.h': 'Adafruit Unified Sensor', 'Stepper.h': 'Stepper', 'Keypad.h': 'Keypad', 'OneWire.h': 'OneWire', 'DallasTemperature.h': 'DallasTemperature', 'ArduinoJson.h': 'ArduinoJson',
  'Adafruit_BMP280.h': 'Adafruit BMP280 Library', 'Adafruit_BME280.h': 'Adafruit BME280 Library', 'Adafruit_MPU6050.h': 'Adafruit MPU6050', 'MPU6050.h': 'MPU6050', 'RTClib.h': 'RTClib', 'BH1750.h': 'BH1750', 'HX711.h': 'HX711 Arduino Library', 'TM1637Display.h': 'TM1637', 'LedControl.h': 'LedControl', 'AccelStepper.h': 'AccelStepper',
  'NewPing.h': 'NewPing', 'RF24.h': 'RF24', 'nRF24L01.h': 'RF24', 'LoRa.h': 'LoRa', 'AS5600.h': 'AS5600', 'CAN.h': 'CAN', 'Adafruit_ADS1X15.h': 'Adafruit ADS1X15', 'Adafruit_INA219.h': 'Adafruit INA219', 'Adafruit_PWMServoDriver.h': 'Adafruit PWM Servo Driver Library', 'VL53L0X.h': 'VL53L0X', 'Adafruit_AHTX0.h': 'Adafruit AHTX0', 'Adafruit_SHT31.h': 'Adafruit SHT31 Library', 'PubSubClient.h': 'PubSubClient', 'IRremote.h': 'IRremote', 'IRremote.hpp': 'IRremote', 'MFRC522.h': 'MFRC522', 'max6675.h': 'MAX6675 library', 'PID_v1.h': 'PID', 'Adafruit_VL53L0X.h': 'Adafruit_VL53L0X', 'Encoder.h': 'Encoder', 'Bounce2.h': 'Bounce2',
}
export const basliklar = (kod: string) => [...kod.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^[ \t]*#\s*include\s*[<"]([^>"]+)[>"]/gm)].map(m => m[1])
/** Kodun istediği, derleyiciyle gelmeyen kütüphaneler */
export const kutuphaneler = (kod: string, cip: string) => [...new Set(basliklar(kod).filter(h => !(h === 'Servo.h' && /^(esp8266|rp2040|stm32)$/.test(cip))).map(h => LIB[h] ?? EK.get(h)?.ad).filter(Boolean))]
const TUR = String.raw`(?:const|static|volatile|unsigned|signed|int|long|short|byte|char|bool|boolean|float|double|word|size_t|auto|u?int(?:8|16|32|64)_t)`
/** Kartın üstünde yazan ama derleyicinin bilmediği pin adlarını (D23 gibi) sayıya çevirir; satır numaraları değişmez */
export function gercekKod(kod: string, d: PartDef): string {
  // çekirdeğin kendi bildiği adlara dokunulmaz; Pico W'nun LED'i sıradan bir pin değildir
  const C = d.board?.consts ?? {}, haric = d.custom ? /^(HIGH|LOW|INPUT|OUTPUT)$/ : d.id === 'raspberry-pico-w' ? /^(HIGH|LOW|LED_BUILTIN|SDA|SCL|MOSI|MISO|SCK|SS|A\d+)$/ : /^(HIGH|LOW|SDA|SCL|MOSI|MISO|SCK|SS|A\d+)$/, duz = kod.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"/g, ' ')
  const cevir = new Set(Object.keys(C).filter(k => /^[A-Za-z_]\w*$/.test(k) && !haric.test(k) && new RegExp(`\\b${k}\\b`).test(duz) && !new RegExp(`#\\s*define\\s+${k}\\b|\\b${TUR}[\\s*&]+${k}\\b|\\b${k}\\s*(?:=(?!=)|\\()|(?:\\.|->)\\s*${k}\\b`).test(duz)))
  if (!cevir.size) return kod
  return kod.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|^[ \t]*#\s*include[^\n]*|\b[A-Za-z_]\w*\b/gm, s => cevir.has(s) ? String(C[s]) : s)
}
const CEV: [RegExp, (m: RegExpMatchArray) => [string, string?]][] = [
  [/'(ledcSetup|ledcAttachPin|ledcDetachPin)' was not declared/, m => [`${m[1]} yeni ESP32 sürümlerinde kaldırıldı.`, 'ledcAttach(pin, frekans, çözünürlük) ve ledcWrite(pin, değer) kullan.']],
  [/'(.+?)' was not declared in this scope/, m => [`"${m[1]}" tanımlı değil.`, 'Yazımını denetle; değişkense önce tanımla, kütüphane işleviyse #include satırını ekle.']],
  [/(\S+\.h(?:pp)?): No such file or directory/, m => [`${m[1]} kütüphanesi bulunamadı.`, 'Kütüphanenin adını denetle ya da desteklenen bir kütüphane kullan.']],
  [/expected '(.)' before/, m => [`"${m[1]}" eksik.`, 'Bu satırı ve bir üstündeki satırın sonunu denetle.']], [/expected (?:declaration|unqualified-id|primary-expression)/, () => ['Burada beklenmeyen bir yazım var.', 'Üstteki satırlarda eksik ya da fazla ; } ) işareti olabilir.']],
  [/redefinition of '(.+?)'/, m => [`${m[1]} iki kez tanımlanmış.`, 'Birini sil.']], [/no matching function for call to '(.+?)'/, m => [`${m[1]} bu değerlerle çağrılamaz.`, 'Parantez içindeki değerlerin sayısını ve türünü denetle.']],
  [/'(.+?)' has no member named '(.+?)'/, m => [`${m[1]} içinde "${m[2]}" yok.`, 'İşlev adını kütüphanenin belgesinden denetle.']], [/too (few|many) arguments to function '(.+?)'/, m => [`${m[2]}: ${m[1] === 'few' ? 'eksik' : 'fazla'} değer verilmiş.`]],
  [/invalid conversion from '(.+?)' to '(.+?)'/, m => [`${m[1]} türü ${m[2]} yerine kullanılamaz.`]], [/undefined reference to `?(.+?)['`]/, m => [`${m[1]} bildirilmiş ama yazılmamış.`, 'İşlevin gövdesini ekle.']],
]
/** Derleyici çıktısındaki hataları kod satırlarına bağlar */
export function derleHatalari(cikti: string): Diag[] {
  const o: Diag[] = [], gor = new Set<string>(), ek = (msg: string, coz?: string, line?: number) => { const k = line + msg; if (!gor.has(k) && o.length < 20) { gor.add(k); o.push({ sev: 'hata', kod: 'DERLEYICI', msg, coz, line, src: 'kod' }) } }
  for (const m of cikti.matchAll(/^(.*?):(\d+)(?::\d+)?: (?:fatal )?error: (.+)$/gm)) { const biz = /taslak\.ino$/.test(m[1]); let r: [string, string?] | undefined; for (const [q, f] of CEV) { const e = m[3].match(q); if (e) { r = f(e); break } } const ad = m[1].split(/[\\/]/).pop(); ek(r?.[0] ?? m[3], biz ? r?.[1] : `Hata ${ad} dosyasında. Kütüphane bu kartla uyumsuz olabilir.`, biz ? +m[2] : undefined) }
  if (!o.length) for (const m of cikti.matchAll(/undefined reference to `?(.+?)['`]/g)) ek(`${m[1]} bildirilmiş ama yazılmamış.`, 'İşlevin gövdesini ekle.')
  if (/Sketch too big|text section exceeds|will not fit in region|region `?\w+'? overflowed/i.test(cikti)) ek('Program bu karta sığmıyor.', 'Kullanmadığın kütüphaneleri çıkar, uzun metinleri kısalt ya da belleği daha büyük bir kart seç.')
  return o
}
/** Karta yazarken oluşan hatanın nedeni ve çözümü */
export function yuklemeHatasi(c: string): [string, string] {
  if (/not in sync|stk500|programmer is not responding|butterfly_recv/i.test(c)) return ['Kart yanıt vermedi.', 'Doğru kartı ve bağlantı noktasını seçtiğini denetle. Nano kullanıyorsan "eski önyükleyici" seçeneğini dene. 0 ve 1 numaralı pinlere bağlı parça varsa yüklerken çıkar.']
  if (/Failed to connect|Wrong boot mode|No serial data received|Timed out waiting for packet/i.test(c)) return ['ESP yükleme moduna geçmedi.', 'Yükleme başlarken karttaki BOOT düğmesine basılı tut, yazma başlayınca bırak.']
  if (/Access is denied|PermissionError|busy|in use/i.test(c)) return ['Bağlantı noktası başka bir programda açık.', 'Arduino IDE gibi seri monitörü açık programları kapatıp yeniden dene.']
  if (/No STM32 target|init mode failed|open failed|Error: .*(?:ST-?Link|no device found)/i.test(c)) return ['ST-Link bulunamadı ya da karta ulaşamıyor.', 'ST-Link sürücüsünü kur; SWDIO, SWCLK, GND ve 3V3 bağlantılarını denetle.']
  if (/cannot find the file|FileNotFoundError|could not open port|No such file|no device found|unable to find/i.test(c)) return ['Kart bağlantısı koptu.', 'Kabloyu çıkarıp tak. Yalnız şarj için olan kablolar veri taşımaz, başka bir kablo dene.']
  return ['Karta yazılamadı.', 'Kabloyu, kart seçimini ve bağlantı noktasını denetle. Ayrıntı aşağıdaki çıktıda.']
}
const URETICI: Record<number, string> = { 0x2341: 'Arduino', 0x2a03: 'Arduino', 0x1a86: 'CH340 (kopya Arduino, ESP)', 0x10c4: 'CP210x (ESP, Deneyap)', 0x0403: 'FTDI', 0x303a: 'Espressif', 0x0483: 'STMicroelectronics', 0x2e8a: 'Raspberry Pi Pico', 0x239a: 'Adafruit', 0x067b: 'Prolific' }
export const portAdi = (p: { ad: string; usb: boolean; vid: number; urun: string }) => p.ad + (p.usb ? ' · ' + (URETICI[p.vid] ?? (p.urun || 'USB aygıtı')) : '')
export const seriHiz = (kod: string) => +(kod.match(/Serial\s*\.\s*begin\s*\(\s*(\d+)/)?.[1] ?? 9600)
