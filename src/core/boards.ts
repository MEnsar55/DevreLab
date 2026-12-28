import type { BoardInfo, Diag, Family, Fizik, PartDef, PinDef } from './types'
import { compileExpr } from './expr'
import { ANAHTAR } from './ingilizce'

const rng = (s: string) => { const o = new Set<number>(); for (const p of s.split(',')) { const [a, b] = p.split('-').map(Number); for (let i = a; i <= (b ?? a); i++) o.add(i) } return (g: number) => o.has(g) }
const none = () => false
type Fam = Omit<BoardInfo, 'consts' | 'led' | 'sda' | 'scl'>
export const FAMS: Record<Family, Fam> = {
  avr: { fam: 'avr', vio: 5, adcBits: 10, intBits: 16, mhz: 16, pwm: rng('3,5,6,9,10,11'), adc: rng('14-21'), inOnly: none, maxMa: 40, notes: { 0: 'D0 (RX) USB seri hattıdır; bağlı parça kod yüklemeyi bozabilir.', 1: 'D1 (TX) USB seri hattıdır; Serial kullanırken bu pini kullanma.' } },
  esp32: { fam: 'esp32', vio: 3.3, adcBits: 12, intBits: 32, mhz: 240, pwm: rng('0-5,12-19,21-23,25-27,32,33'), adc: rng('0,2,4,12-15,25-27,32-36,39'), inOnly: rng('34-39'), maxMa: 40, notes: { 0: 'GPIO0 açılış (BOOT) pinidir; açılışta LOW olursa kart programlama moduna girer.', 2: 'GPIO2 açılış pinidir; açılışta HIGH çekilirse kod yüklenemeyebilir.', 12: 'GPIO12 açılışta HIGH olursa flash gerilimi yanlış seçilir ve kart açılmaz.', 15: 'GPIO15 açılış pinidir; LOW olursa açılış mesajları kapanır.', 1: 'GPIO1 USB seri TX hattıdır.', 3: 'GPIO3 USB seri RX hattıdır.' } },
  esp32s2: { fam: 'esp32s2', vio: 3.3, adcBits: 13, intBits: 32, mhz: 240, pwm: rng('0-18,21,26,33-45'), adc: rng('1-18,20'), inOnly: rng('46'), maxMa: 40, notes: { 0: 'GPIO0 açılış (BOOT) pinidir.', 45: 'GPIO45 açılış pinidir.' } },
  esp32s3: { fam: 'esp32s3', vio: 3.3, adcBits: 12, intBits: 32, mhz: 240, pwm: rng('0-21,35-48'), adc: rng('1-20'), inOnly: none, maxMa: 40, notes: { 0: 'GPIO0 açılış (BOOT) pinidir.', 3: 'GPIO3 açılış pinidir.', 45: 'GPIO45 açılış pinidir.', 46: 'GPIO46 açılış pinidir.' } },
  esp32c3: { fam: 'esp32c3', vio: 3.3, adcBits: 12, intBits: 32, mhz: 160, pwm: rng('0-10,18-21'), adc: rng('0-5'), inOnly: none, maxMa: 40, notes: { 2: 'GPIO2 açılış pinidir.', 8: 'GPIO8 açılış pinidir.', 9: 'GPIO9 açılış (BOOT) pinidir.' } },
  esp8266: { fam: 'esp8266', vio: 3.3, adcBits: 10, intBits: 32, mhz: 80, pwm: rng('0-5,12-16'), adc: rng('17'), inOnly: none, maxMa: 12, notes: { 0: 'GPIO0 açılışta LOW olursa kart programlama moduna girer.', 2: 'GPIO2 açılışta HIGH olmalıdır.', 15: 'GPIO15 açılışta LOW olmalıdır.' } },
  stm32: { fam: 'stm32', vio: 3.3, adcBits: 10, intBits: 32, mhz: 72, pwm: rng('0-3,6-11,15-17,20-25'), adc: rng('0-7,16,17'), inOnly: none, maxMa: 25, notes: { 13: 'PA13 programlama (SWDIO) hattıdır.', 14: 'PA14 programlama (SWCLK) hattıdır.', 18: 'PB2 BOOT1 pinidir.', 45: 'PC13 en fazla 3 mA akıtabilir.' } },
  rpi: { fam: 'rpi', vio: 3.3, adcBits: 10, intBits: 32, mhz: 1500, pwm: rng('0-27'), adc: none, inOnly: none, maxMa: 16, notes: { 0: 'GPIO0 HAT kimlik (EEPROM) hattıdır, boş bırak.', 1: 'GPIO1 HAT kimlik (EEPROM) hattıdır, boş bırak.' } },
  ra4m1: { fam: 'ra4m1', vio: 5, adcBits: 10, intBits: 32, mhz: 48, pwm: rng('3,5,6,9-11'), adc: rng('14-19'), inOnly: none, maxMa: 8, notes: {} },
  rp2040: { fam: 'rp2040', vio: 3.3, adcBits: 10, intBits: 32, mhz: 133, pwm: rng('0-28'), adc: rng('26-28'), inOnly: none, maxMa: 12, notes: {} },
}
const PWR: Record<string, number> = { '5V': 5, '3V3': 3.3, '3.3V': 3.3, VBUS: 5, VSYS: 5 }
const PWRIN = new Set(['VIN', 'VBAT', 'BAT'])
const NC = new Set(['EN', 'RST', 'RESET', 'RUN', 'AREF', 'IOREF', 'NC', 'VREF', '3V3EN', 'RSV'])

/** `kart` ve `parca` bloklarını çözer. Yerleşik kartlar da bu dille tanımlıdır. */
export function parseBoard(src: string, kind: 'kart' | 'parca', diags: Diag[] = [], base = 0): PartDef | null {
  const kv: Record<string, string> = {}, kl: Record<string, number> = {}
  const multi: { k: string; v: string; line: number }[] = []
  const err = (line: number, msg: string, coz?: string) => diags.push({ sev: 'hata', kod: 'KART', msg, coz, line: base + line, src: 'kart' })
  src.split('\n').forEach((raw, i) => {
    const s = raw.replace(/(^|\s)(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/, '').trim(); if (!s) return
    const m = s.match(/^([\wçğıöşüÇĞİÖŞÜ]+)\s*:\s*(.*)$/); if (!m) return err(i + 1, `Satır anlaşılamadı: "${s}"`, 'Biçim: anahtar: değer')
    const k0 = m[1].toLowerCase().replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c'), k = ANAHTAR[k0] ?? k0
    if (['cikis', 'surgu', 'yuk'].includes(k)) multi.push({ k, v: m[2], line: i + 1 }); else { kv[k] = m[2]; kl[k] = i + 1 }
  })
  const id = (kv.id || '').toLowerCase().trim()
  if (!id) { err(1, `${kind} bloğunda "id:" satırı eksik.`, 'Örnek → id: benim-kartim'); return null }
  const isB = kind === 'kart'
  const fam = (kv.mcu || 'esp32').toLowerCase().replace('-', '') as Family
  if (isB && !FAMS[fam]) { err(kl.mcu, `Bilinmeyen mcu: ${kv.mcu}`, 'Seçenekler: ' + Object.keys(FAMS).join(', ')); return null }
  const F = FAMS[fam]
  const sides = { sol: list(kv.sol), sag: list(kv.sag), ust: list(kv.ust), alt: list(kv.alt) }
  const rows = Math.max(sides.sol.length, sides.sag.length), cols = Math.max(sides.ust.length, sides.alt.length)
  if (!rows && !cols && !/^(arduino-uno|raspberry-pi)/.test(kv.sekil ?? '')) { err(1, 'Hiç pin tanımlanmamış.', 'sol: / sag: / ust: / alt: satırlarından en az biri gerekli.'); return null }
  const extra = isB && rows ? Number(kv.bosluk ?? 5) : 0
  const topPad = isB && rows ? Number(kv.ustbosluk ?? 2) : 1
  let gw = Number(kv.genislik) || (rows ? (isB ? 9 : 8) : 0)
  gw = Math.max(gw, cols ? cols - 1 : 0)
  const gh = rows ? rows - 1 + topPad + extra : Number(kv.yukseklik) || (isB ? 20 : 5)
  const padX = 10, w = gw * 10 + padX * 2, h = rows ? gh * 10 + 20 : gh * 10
  const pins: PinDef[] = [], consts: Record<string, number> = {}, used = new Map<string, number>()
  const put = (tok: string, x: number, y: number) => {
    if (tok === '_') return
    const [left, ...al] = tok.split('/'); const [nm0, gp] = left.split('=')
    let n = nm0.trim(); const up = n.toUpperCase(); const c = used.get(up) || 0; used.set(up, c + 1)
    const volt = gp?.match(/^([\d.]+)V$/i) // VIN=5V: USB'den beslenirken gerilim veren pin
    const gpio = gp !== undefined && !volt ? Number(gp) : undefined
    if (gp !== undefined && !volt && !Number.isInteger(gpio)) return err(1, `"${tok}" için GPIO numarası geçersiz.`, 'Örnek: D0=23')
    const p: PinDef = { n: c ? n + '.' + (c + 1) : n, x, y, a: al.map(s => s.trim()) }
    if (/^GND|^AGND|^VSS/.test(up)) { p.t = 'gnd'; p.g = 'GND'; if (n !== 'GND') p.a!.push('GND') }
    else if (volt) { p.t = 'pwr'; p.v = +volt[1]; p.g = n }
    else if (isB && PWR[up] !== undefined) { p.t = 'pwr'; p.v = PWR[up]; p.g = up === '3.3V' ? '3V3' : up; if (up === '3V3') p.a!.push('3.3V') }
    else if (!isB && /^(VCC|VDD|5V|3V3|VIN|V\+)$/.test(up)) p.t = 'in'
    else if (PWRIN.has(up)) p.t = 'in'
    else if (NC.has(up)) p.t = 'nc'
    else p.t = isB ? (gpio === undefined && !NC.has(up) ? 'nc' : 'io') : 'pas'
    if (gpio !== undefined) {
      p.gpio = gpio
      for (const nn of [n, ...al]) if (/^[A-Za-z_]\w*$/.test(nn)) consts[nn] = gpio
      if (fam === 'avr' || fam === 'ra4m1') p.a!.push('D' + gpio, String(gpio)); else p.a!.push(String(gpio), 'GPIO' + gpio, 'IO' + gpio, 'GP' + gpio)
      if (F.inOnly(gpio)) p.t = 'in'
    }
    pins.push(p)
  }
  const y0 = rows ? 10 + topPad * 10 : 0
  sides.sol.forEach((p, i) => put(p, padX, y0 + i * 10))
  sides.sag.forEach((p, i) => put(p, w - padX, y0 + i * 10))
  const cx = Math.round((w - (cols - 1) * 10) / 20) * 10
  sides.ust.forEach((p, i) => put(p, cx + i * 10, 10))
  sides.alt.forEach((p, i) => put(p, cx + i * 10, h - 10))
  for (const t of (kv.sabit || '').split(',')) { const [a, b] = t.split('=').map(s => s?.trim()); if (a && b) consts[a] = Number(b) }
  const def: PartDef = {
    id, ad: kv.ad || id, kat: isB ? 'Kartlar' : (kv.kategori || 'Özel Parçalar'), alias: list(kv.takma), w, h, pins, props: {}, acik: kv.aciklama || kv.acik || '', ref: isB ? 'U' : 'M',
    renk: kv.renk || (isB ? '#14532d' : '#1e3a5f'),
  }
  // gerçek gövde bilgisi. baglanti: kabloyla → karta oturtulabilir ama kendiliğinden kabloyla bağlanır
  let uzakta = false
  { const F: Partial<Fizik> = {}; let m: RegExpMatchArray | null
    if (kv.olcu) { if ((m = kv.olcu.match(/^([\d.]+)\s*[x×]\s*([\d.]+)(?:\s*[x×]\s*([\d.]+))?/i))) Object.assign(F, { en: +m[1], boy: +m[2], ...(m[3] ? { yukseklik: +m[3] } : {}), kaynak: 'olcum' }); else err(kl.olcu, `Anlaşılamadı → olcu: ${kv.olcu}`, 'Örnek → olcu: 43x21x14 (en x boy x yükseklik, mm)') }
    if (kv.agirlik) { if (parseFloat(kv.agirlik) > 0) F.agirlik = parseFloat(kv.agirlik); else err(kl.agirlik, `Anlaşılamadı → agirlik: ${kv.agirlik}`, 'Örnek → agirlik: 12 (gram)') }
    if (kv.delikler) { F.delikler = kv.delikler.split(/\s+/).map(s => s.split(',').map(Number)).filter(q => q.length === 3 && q.every(Number.isFinite)) as any; if (!F.delikler!.length) err(kl.delikler, `Anlaşılamadı → delikler: ${kv.delikler}`, 'Örnek → delikler: 2.5,2.5,3.2 40.5,2.5,3.2 (x,y,çap mm)') }
    if (kv.soketler) { F.soketler = kv.soketler.split(/\s+/).map(s => s.match(/^(sol|sag|ust|alt|left|right|top|bottom):([\d.]+)(?::([\d.]+))?(?::([\d.]+))?$/i)).filter(Boolean).map(m => ({ ad: 'soket', kenar: (({ left: 'sol', right: 'sag', top: 'ust', bottom: 'alt' } as any)[m![1].toLowerCase()] ?? m![1].toLowerCase()), konum: +m![2], gen: +(m![3] ?? 10), bosluk: +(m![4] ?? 20) })); if (!F.soketler.length) err(kl.soketler, `Anlaşılamadı → soketler: ${kv.soketler}`, 'Örnek → soketler: sol:10:9:25 (kenar:konum:genişlik:önündeki boşluk, mm)') }
    if (Object.keys(F).length) def.fizik = F; if (F.yukseklik) def.yukseklik = F.yukseklik
    if (kv.gerilim) { const v = parseFloat(kv.gerilim); if (v > 0) def.gerilim = v; else err(kl.gerilim, `Anlaşılamadı → gerilim: ${kv.gerilim}`, 'Örnek → gerilim: 24') }
    if (kv.baglanti) { if (/^(kabloyla|remote)$/i.test(kv.baglanti.trim())) uzakta = true; else if (/^(kablolu|cable|wired)$/i.test(kv.baglanti.trim())) { def.kablolu = true; def.props.kilif = { ad: 'PCB bağlantısı', tip: 'secim', def: 'pin', sec: ['pin', 'klemens'] } } else if (!/^(kart|pcb|board)$/i.test(kv.baglanti.trim())) err(kl.baglanti, `Anlaşılamadı → baglanti: ${kv.baglanti}`, 'Örnek → baglanti: kablolu') } }
  if (isB) {
    const led = kv.led ? Number(kv.led) : undefined
    if (led !== undefined) consts.LED_BUILTIN = led
    const pwm = kv.pwm ? rng(kv.pwm) : F.pwm, adc = kv.adc ? rng(kv.adc) : F.adc
    def.board = { ...F, pwm, adc, led, ledTers: /^[eyt]/i.test(kv.ledters || ''), kablosuz: kv.kablosuz ? /^[eyt]/i.test(kv.kablosuz) : /^esp|^rpi/.test(fam), sda: num(kv.sda) ?? consts.SDA, scl: num(kv.scl) ?? consts.SCL, consts }
    if (def.board.sda !== undefined) consts.SDA ??= def.board.sda
    if (def.board.scl !== undefined) consts.SCL ??= def.board.scl
    def.props.usb = { ad: 'USB ile besleniyor', tip: 'bool', def: true }
  } else {
    def.inputs = []; def.behav = { outs: [], loads: [] }
    for (const { k, v, line } of multi) {
      let m
      if (k === 'surgu' && (m = v.match(/^(\w+)\s+(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*(?:=\s*(-?[\d.]+))?\s*(.*)$/))) def.inputs.push({ k: m[1], ad: m[1], tip: 'surgu', min: +m[2], max: +m[3], def: +(m[4] ?? m[2]), birim: m[5] })
      else if (k === 'cikis' && (m = v.match(/^([^\s=]+)\s*=\s*(.+)$/))) {
        if (!pins.some(p => p.n === m![1])) err(line, `cikis: "${m[1]}" adlı pin yok.`)
        else try { compileExpr(m[2]); def.behav.outs.push({ pin: m[1], expr: m[2] }); pins.find(p => p.n === m![1])!.t = 'out' } catch (e: any) { err(line, `İfade hatası: ${e.message}`) }
      } else if (k === 'yuk' && (m = v.match(/^(\S+)\s+([\d.]+)\s*mA/i))) def.behav.loads.push({ pin: m[1], ma: +m[2] })
      else err(line, `Anlaşılamadı → ${k}: ${v}`, 'surgu: nem 0..100 = 50 %   |   cikis: OUT = VCC*nem/100   |   yuk: VCC 20mA')
    }
  }
  if (!isB && !def.props.kilif) def.props.kilif = { ad: 'PCB bağlantısı', tip: 'secim', def: uzakta ? 'kablolu' : 'modul', sec: ['modul', 'kablolu', 'klemens'] }
  if (kv.sekil === 'arduino-uno') shapeUno(def)
  if (kv.sekil === 'arduino-mega') shapeMega(def)
  if (kv.sekil?.startsWith('raspberry-pi')) shapePi(def, kv.sekil.endsWith('zero'))
  return def
}
const num = (s?: string) => s === undefined ? undefined : Number(s)
const list = (s?: string) => (s || '').split(/[,\s]+/).map(x => x.trim()).filter(Boolean)


// Izgaraya tam oturmayan gerçek mekanik ölçüler
function shapeUno(d: PartDef) {
  d.w = 270; d.h = 210
  const pins: PinDef[] = [], mm: Record<string, [number, number]> = {}
  const p = (n: string, xm: number, y: number, o: Partial<PinDef> = {}) => { pins.push({ n, x: Math.floor(xm / 100) * 10, y, ...o }); mm[n] = [xm * 0.0254, y * 0.254] }
  p('SCL', 740, 10, { t: 'io', gpio: 19, g: 'A5' }); p('SDA', 840, 10, { t: 'io', gpio: 18, g: 'A4' }); p('AREF', 940, 10, { t: 'nc' }); p('GND', 1040, 10, { t: 'gnd', g: 'GND' })
  for (let i = 13; i >= 8; i--) p('D' + i, 1140 + (13 - i) * 100, 10, { t: 'io', gpio: i, a: [String(i), '~' + i] })
  for (let i = 7; i >= 0; i--) p('D' + i, 1800 + (7 - i) * 100, 10, { t: 'io', gpio: i, a: [String(i), '~' + i, ...(i === 0 ? ['RX'] : i === 1 ? ['TX'] : [])] })
  p('IOREF', 1200, 200, { t: 'nc' }); p('RESET', 1300, 200, { t: 'nc', a: ['RST'] }); p('3V3', 1400, 200, { t: 'pwr', v: 3.3, g: '3V3', a: ['3.3V'] }); p('5V', 1500, 200, { t: 'pwr', v: 5, g: '5V' })
  p('GND.2', 1600, 200, { t: 'gnd', g: 'GND' }); p('GND.3', 1700, 200, { t: 'gnd', g: 'GND' }); p('VIN', 1800, 200, { t: 'in' })
  for (let i = 0; i < 6; i++) p('A' + i, 2000 + i * 100, 200, { t: 'io', gpio: 14 + i, ...(i > 3 ? { g: 'A' + i } : {}) })
  d.pins = pins; d.mm = { pins: mm, w: 68.6, h: 53.3, ox: 0, oy: 0 }
  Object.assign(d.board!.consts, Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['A' + i, 14 + i])), { SDA: 18, SCL: 19 })
}
function shapeMega(d: PartDef) {
  // sağdaki çift sıra başlık (22-53)
  d.w = 420
  for (let i = 22; i <= 53; i++) d.pins.push({ n: 'D' + i, a: [String(i)], x: i % 2 ? 410 : 400, y: 30 + ((i - 22) >> 1) * 10, t: 'io', gpio: i })
  for (const g of ['SDA', 'SCL']) { const n = g === 'SDA' ? 'D20' : 'D21'; d.pins.find(p => p.n === g)!.g = n; d.pins.find(p => p.n === n)!.g = n }
}
/** 40 pinli Raspberry Pi başlığı. Ekranda iki sıra kaydırılır ki iç sıranın kabloları dış pinlerin üstünden geçmesin; PCB ölçüsü gerçektir. */
function shapePi(d: PartDef, zero: boolean) {
  const P = '3V3 5V 2/SDA 5V 3/SCL GND 4 14/TX GND 15/RX 17 18 27 GND 22 23 3V3 24 10/MOSI GND 9/MISO 25 11/SCLK 8/CE0 GND 7/CE1 0 1 5 GND 6 12 13 GND 19 16 26 20 GND 21'.split(' '), mm: Record<string, [number, number]> = {}, cnt: Record<string, number> = {}, fiz: Record<number, number> = {}
  d.w = 440; d.h = zero ? 170 : 290
  d.pins = P.map((s, i) => {
    const [a, al] = s.split('/'), k = i >> 1, out = i % 2 === 1, no = i + 1, g = /^\d+$/.test(a) ? +a : undefined, base = g !== undefined ? 'GPIO' + g : a, c = cnt[base] = (cnt[base] ?? 0) + 1, n = c > 1 ? base + '.' + c : base
    mm[n] = [32.5 + (k - 9.5) * 2.54, out ? 2.23 : 4.77]; const p: PinDef = { n, x: (out ? 20 : 30) + k * 20, y: out ? 10 : 20, a: ['pin' + no, '#' + no] }
    if (g !== undefined) { fiz[no] = g; p.gpio = g; p.t = 'io'; p.a!.push(String(g), 'BCM' + g, 'GP' + g, 'IO' + g, ...(al ? [al] : [])) } else if (a === 'GND') { p.t = 'gnd'; p.g = 'GND'; if (c > 1) p.a!.push('GND') } else { p.t = 'pwr'; p.v = a === '5V' ? 5 : 3.3; p.g = a; if (a === '3V3') p.a!.push('3.3V') }
    return p
  })
  d.mm = { pins: mm, w: zero ? 65 : 85, h: zero ? 30 : 56, ox: 0, oy: 0 }; d.board!.fiz = fiz; d.board!.sda = 2; d.board!.scl = 3
}
