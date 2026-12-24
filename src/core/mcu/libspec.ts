import { KUTUPHANELER } from './kutuphane'
// [dönüş türü, parametreler (büyük harf = isteğe bağlı), zaman geçiriyor mu]
// n: sayı  s: metin  p: dizi/işaretçi  f: işlev  a: herhangi
export type Sig = [string, string, boolean?]
export const CONSTS: Record<string, number> = { HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, INPUT_PULLDOWN: 9, CHANGE: 1, FALLING: 2, RISING: 3, DEC: 10, HEX: 16, OCT: 8, BIN: 2, MSBFIRST: 1, LSBFIRST: 0, PI: Math.PI, HALF_PI: Math.PI / 2, TWO_PI: Math.PI * 2, DEG_TO_RAD: Math.PI / 180, RAD_TO_DEG: 180 / Math.PI, DEFAULT: 1, INTERNAL: 3, EXTERNAL: 0, SERIAL_8N1: 6,
  DEVICE_DISCONNECTED_C: -127, DHT11: 11, DHT22: 22, DHT21: 21, AM2302: 22, SSD1306_SWITCHCAPVCC: 2, SSD1306_WHITE: 1, SSD1306_BLACK: 0, SSD1306_INVERSE: 2, WHITE: 1, BLACK: 0, INVERSE: 2, NEO_GRB: 82, NEO_RGB: 6, NEO_KHZ800: 0, NEO_KHZ400: 256, NO_KEY: 0, INT16_MAX: 32767, INT16_MIN: -32768, UINT8_MAX: 255, UINT16_MAX: 65535, INT32_MAX: 2147483647, UINT32_MAX: 4294967295, ADC_0db: 0, ADC_2_5db: 1, ADC_6db: 2, ADC_11db: 3, WL_CONNECTED: 3, WL_DISCONNECTED: 6, WIFI_STA: 1, WIFI_AP: 2, WIFI_AP_STA: 3, WIFI_OFF: 0, WL_NO_SSID_AVAIL: 1, WL_IDLE_STATUS: 0, WL_CONNECT_FAILED: 4, HTTP_GET: 1, HTTP_POST: 3, HTTP_PUT: 4, HTTP_ANY: 255, HTTP_CODE_OK: 200, HTTP_CODE_CREATED: 201, HTTP_CODE_NOT_FOUND: 404 }
const sig = (s: string): Record<string, Sig> => Object.fromEntries(s.trim().split(/\s+/).map(x => { const m = x.match(/^(\w+):(\w)(\*?)\((\w*)\)$/)!; return [m[1], [m[2], m[4], !!m[3]] as Sig] }))
export const BUILTINS = sig(`pinMode:v(nn) digitalWrite:v*(nn) digitalRead:I*(n) analogRead:I*(n) analogWrite:v*(nn) analogReference:v(n) analogReadResolution:v(n) analogWriteResolution:v(n) analogSetAttenuation:v(n) analogReadMilliVolts:u*(n) analogWriteFreq:v(n) dacWrite:v*(nn) touchRead:I*(n)
 delay:v*(n) delayMicroseconds:v*(n) millis:u() micros:u() yield:v*() tone:v*(nnN) noTone:v*(n) pulseIn:u*(nnN) pulseInLong:u*(nnN) shiftOut:v*(nnnn) shiftIn:y*(nnn) _irAl:u(n) _canAt:u(nnnnn) _canAl:u(n) _canVeri:u(n)
 attachInterrupt:v(nfn) detachInterrupt:v(n) digitalPinToInterrupt:I(n) interrupts:v() noInterrupts:v() sei:v() cli:v()
 random:i(nN) randomSeed:v(n) map:i(nnnnn) sqrt:f(n) pow:f(nn) sin:f(n) cos:f(n) tan:f(n) asin:f(n) acos:f(n) atan:f(n) atan2:f(nn) exp:f(n) log:f(n) log10:f(n) floor:f(n) ceil:f(n) round:i(n) fabs:f(n) fmod:f(nn) radians:f(n) degrees:f(n) isnan:b(n) isinf:b(n) trunc:f(n)
 bitRead:I(nn) bit:u(n) lowByte:y(n) highByte:y(n) makeWord:u(nN) isDigit:b(n) isAlpha:b(n) isAlphaNumeric:b(n) isSpace:b(n) isUpperCase:b(n) isLowerCase:b(n) isPunct:b(n) isdigit:b(n) isalpha:b(n) toupper:I(n) tolower:I(n)
 atoi:I(s) atol:i(s) atof:f(s) strlen:I(s) strcmp:I(ss) strncmp:I(ssn) strcpy:v(ps) strncpy:v(psn) strcat:v(ps) memset:v(pnn) memcpy:v(ppn) dtostrf:v(nnnp) itoa:v(npn)
 ledcSetup:f(nnn) ledcAttachPin:v(nn) ledcWrite:v*(nn) ledcAttach:b(nnn) ledcWriteTone:v*(nn) ledcDetachPin:v(n)`)
export const LIBS: Record<string, { ctor: string | null; m: Record<string, Sig> }> = {
  Serial_: { ctor: null, m: sig('begin:v(nNNN) end:v() available:I*() read:I*() peek:I*() flush:v*() readString:S*() readStringUntil:S*(n) parseInt:i*() parseFloat:f*() setTimeout:v(n) availableForWrite:I() readBytes:I*(pn) readBytesUntil:I*(npn) setDebugOutput:v(n)') },
  SoftwareSerial: { ctor: 'nnN', m: sig('begin:v(n) available:I*() read:I*() peek:I*() listen:b() flush:v*() readString:S*() readStringUntil:S*(n) parseInt:i*() setTimeout:v(n)') },
  Servo: { ctor: '', m: sig('attach:I(nNN) write:v(n) writeMicroseconds:v(n) read:I() readMicroseconds:I() detach:v() attached:b() setPeriodHertz:v(n)') },
  LiquidCrystal: { ctor: 'nnnnnnNNNNN', m: sig('begin:v*(nnN) clear:v*() home:v*() setCursor:v*(nn) createChar:v*(np) blink:v*() noBlink:v*() cursor:v*() noCursor:v*() display:v*() noDisplay:v*() scrollDisplayLeft:v*() scrollDisplayRight:v*() autoscroll:v*() noAutoscroll:v*()') },
  LiquidCrystal_I2C: { ctor: 'nnn', m: sig('init:v*(NN) begin:v*(NNN) backlight:v*() noBacklight:v*() setBacklight:v*(n) clear:v*() home:v*() setCursor:v*(nn) createChar:v*(np) blink:v*() noBlink:v*() cursor:v*() noCursor:v*() display:v*() noDisplay:v*() scrollDisplayLeft:v*() scrollDisplayRight:v*()') },
  Adafruit_SSD1306: { ctor: 'nnPN', m: sig('begin:b*(NNNN) display:v*() clearDisplay:v() setTextSize:v(nN) setTextColor:v(nN) setCursor:v(nn) drawPixel:v(nnn) drawLine:v(nnnnn) drawRect:v(nnnnn) fillRect:v(nnnnn) drawCircle:v(nnnn) fillCircle:v(nnnn) drawTriangle:v(nnnnnnn) fillTriangle:v(nnnnnnn) drawRoundRect:v(nnnnnn) fillRoundRect:v(nnnnnn) drawFastHLine:v(nnnn) drawFastVLine:v(nnnn) drawBitmap:v(nnpnnnN) fillScreen:v(n) width:I() height:I() setRotation:v(n) invertDisplay:v*(n) dim:v(n) setTextWrap:v(n) getCursorX:I() getCursorY:I() cp437:v(N)') },
  Adafruit_NeoPixel: { ctor: 'nnN', m: sig('begin:v() show:v*() setPixelColor:v(nnNNN) setBrightness:v(n) getBrightness:y() clear:v() numPixels:I() Color:u(nnnN) ColorHSV:u(nNN) gamma32:u(n) fill:v(NNN) getPixelColor:u(n)') },
  DHT: { ctor: 'nnN', m: sig('begin:v(N) readTemperature:f*(NN) readHumidity:f*(N) computeHeatIndex:f(nnN)') },
  OneWire: { ctor: 'n', m: sig('reset:y*() skip:v() select:v(p) search:b*(p) reset_search:v()') },
  DallasTemperature: { ctor: 'a', m: sig('begin:v*() requestTemperatures:v*() getTempCByIndex:f*(n) getTempFByIndex:f*(n) getDeviceCount:y() setResolution:v(nN) setWaitForConversion:v(n) isConversionComplete:b() getDS18Count:y()') },
  TwoWire: { ctor: null, m: sig('begin:v(NNN) beginTransmission:v(n) endTransmission:y*(N) requestFrom:y*(nnN) available:I() read:I() setClock:v(n)') },
  EEPROM_: { ctor: null, m: sig('begin:b(N) read:y(n) write:v(nn) update:v(nn) commit:b() length:I() end:v()') },
  Stepper: { ctor: 'nnnNN', m: sig('setSpeed:v(n) step:v*(n)') },
  Keypad: { ctor: 'pppnn', m: sig('getKey:c*() waitForKey:c*() setDebounceTime:v(n)') },
  SPI_: { ctor: null, m: sig('begin:v(NNNN) end:v() transfer:y*(n) setBitOrder:v(n) setDataMode:v(n) setClockDivider:v(n)') },
  WiFi_: { ctor: null, m: sig('begin:I(sS) status:I() localIP:S() gatewayIP:S() mode:b(n) disconnect:b(N) reconnect:b() isConnected:b() RSSI:I(N) SSID:S(N) macAddress:S() setHostname:b(s) hostname:b(s) setAutoReconnect:b(n) persistent:v(n) setSleep:b(n) softAP:b(sSNNN) softAPIP:S() softAPgetStationNum:I() scanNetworks:I*() waitForConnectResult:I*(N)') },
  WiFiClient: { ctor: '', m: sig('available:I*() read:I*() peek:I*() readString:S*() readStringUntil:S*(n) connected:b*() stop:v() flush:v*() setTimeout:v(n) setInsecure:v() setCACert:v(p)') },
  WiFiServer: { ctor: 'N', m: sig('begin:v(N) available:K*() accept:K*() end:v() setNoDelay:v(n)') },
  HTTPClient: { ctor: '', m: sig('begin:b(aA) addHeader:v(ss) GET:I*() POST:I*(s) PUT:I*(s) DELETE:I*() getString:S() getSize:I() end:v() errorToString:S(n) setTimeout:v(n) setReuse:v(n) setFollowRedirects:v(n) setUserAgent:v(s) setAuthorization:v(ss)') },
  WebServer: { ctor: 'N', m: sig('begin:v(N) on:v(saF) onNotFound:v(f) handleClient:v*() send:v*(nSS) send_P:v*(nSS) sendHeader:v(ssN) arg:S(a) argName:S(n) args:I() hasArg:b(s) uri:S() method:I() stop:v() close:v() setContentLength:v(n) sendContent:v*(s)') },
  JsonDocument: { ctor: 'N', m: sig('clear:v() size:u() isNull:b() containsKey:b(s) garbageCollect:b()') },
  JsonVariant: { ctor: '', m: sig('size:u() isNull:b() containsKey:b(s) add:b(a) createNestedObject:J(S) createNestedArray:J(S) remove:v(a)') },
  DeserializationError: { ctor: '', m: sig('c_str:p() f_str:p()') },
}
for (const [a, b] of [['WiFiClientSecure', 'WiFiClient'], ['ESP8266WebServer', 'WebServer'], ['StaticJsonDocument', 'JsonDocument'], ['DynamicJsonDocument', 'JsonDocument'], ['JsonObject', 'JsonVariant'], ['JsonArray', 'JsonVariant']]) LIBS[a] = LIBS[b]
LIBS.JsonDocument.m = LIBS.StaticJsonDocument.m = { ...LIBS.JsonDocument.m, ...LIBS.JsonVariant.m }
export const JSONT = new Set(['JsonDocument', 'StaticJsonDocument', 'DynamicJsonDocument', 'JsonVariant', 'JsonObject', 'JsonArray'])
export const NEED_WIFI = new Set(['WiFi_', 'WiFiClient', 'WiFiClientSecure', 'WiFiServer', 'HTTPClient', 'WebServer', 'ESP8266WebServer'])
export const PRINTERS = new Set(['WiFiClient', 'WiFiClientSecure', 'Serial_', 'SoftwareSerial', 'LiquidCrystal', 'LiquidCrystal_I2C', 'Adafruit_SSD1306', 'TwoWire'])
export const GLOBALS: Record<string, string> = { Serial: 'Serial_', Serial1: 'Serial_', Serial2: 'Serial_', Wire: 'TwoWire', EEPROM: 'EEPROM_', SPI: 'SPI_', WiFi: 'WiFi_' }
export const SUPPORTED_HEADERS = new Set(['Arduino.h', 'Servo.h', 'ESP32Servo.h', 'LiquidCrystal.h', 'LiquidCrystal_I2C.h', 'Adafruit_SSD1306.h', 'Adafruit_GFX.h', 'Adafruit_NeoPixel.h', 'DHT.h', 'Adafruit_Sensor.h', 'Wire.h', 'EEPROM.h', 'Stepper.h', 'Keypad.h', 'SPI.h', 'SoftwareSerial.h', 'OneWire.h', 'DallasTemperature.h', ...KUTUPHANELER, 'WiFi.h', 'ESP8266WiFi.h', 'WiFiS3.h', 'HTTPClient.h', 'ESP8266HTTPClient.h', 'WebServer.h', 'ESP8266WebServer.h', 'WiFiClient.h', 'WiFiClientSecure.h', 'ArduinoJson.h', 'math.h', 'string.h', 'stdint.h', 'stdlib.h', 'stdio.h', 'avr/pgmspace.h', 'pgmspace.h', 'cmath', 'deneyap.h'])
