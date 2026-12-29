import { sablon } from './sim/sablon'
import type { BoardInfo, Cizim, Davranis, Diag, Family, Fizik, PartDef, PinDef } from './types'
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
  esp32c6: { fam: 'esp32c6', vio: 3.3, adcBits: 12, intBits: 32, mhz: 160, pwm: rng('0-23'), adc: rng('0-6'), inOnly: none, maxMa: 40, notes: { 8: 'GPIO8 açılış pinidir.', 9: 'GPIO9 açılış (BOOT) pinidir.', 15: 'GPIO15 açılış pinidir.' } },
  esp8266: { fam: 'esp8266', vio: 3.3, adcBits: 10, intBits: 32, mhz: 80, pwm: rng('0-5,12-16'), adc: rng('17'), inOnly: none, maxMa: 12, notes: { 0: 'GPIO0 açılışta LOW olursa kart programlama moduna girer.', 2: 'GPIO2 açılışta HIGH olmalıdır.', 15: 'GPIO15 açılışta LOW olmalıdır.' } },
  stm32: { fam: 'stm32', vio: 3.3, adcBits: 10, intBits: 32, mhz: 72, pwm: rng('0-3,6-11,15-17,20-25'), adc: rng('0-7,16,17'), inOnly: none, maxMa: 25, notes: { 13: 'PA13 programlama (SWDIO) hattıdır.', 14: 'PA14 programlama (SWCLK) hattıdır.', 18: 'PB2 BOOT1 pinidir.', 45: 'PC13 en fazla 3 mA akıtabilir.' } },
  rpi: { fam: 'rpi', vio: 3.3, adcBits: 10, intBits: 32, mhz: 1500, pwm: rng('0-27'), adc: none, inOnly: none, maxMa: 16, notes: { 0: 'GPIO0 HAT kimlik (EEPROM) hattıdır, boş bırak.', 1: 'GPIO1 HAT kimlik (EEPROM) hattıdır, boş bırak.' } },
  ra4m1: { fam: 'ra4m1', vio: 5, adcBits: 10, intBits: 32, mhz: 48, pwm: rng('3,5,6,9-11'), adc: rng('14-19'), inOnly: none, maxMa: 8, notes: {} },
  rp2040: { fam: 'rp2040', vio: 3.3, adcBits: 10, intBits: 32, mhz: 133, pwm: rng('0-28'), adc: rng('26-28'), inOnly: none, maxMa: 12, notes: {} },
}
const PWR: Record<string, number> = { '5V': 5, '3V3': 3.3, '3.3V': 3.3, VBUS: 5, VSYS: 5 }
const PWRIN = new Set(['VIN', 'RAW', 'VBAT', 'BAT'])
const NC = new Set(['EN', 'RST', 'RESET', 'RUN', 'AREF', 'IOREF', 'NC', 'VREF', '3V3EN', 'RSV'])

const COKLU = new Set(['cikis', 'surgu', 'yuk', 'dugme', 'anahtar', 'ayar', 'kontak', 'darbe', 'seri', 'yazmac', 'yanit', 'cizim', 'kaynak', 'okuma'])
const RENK = /^#[\da-f]{6}$/i, HEX = (s: string) => (s.replace(/^0x/i, '').match(/../g) ?? []).map(q => parseInt(q, 16))
/** Hazır bir parçanın davranışını kullanan tanım, onun ayar ve girdilerini de alır; kendi yazdığı değerler geçerlidir */
export function modelKur(d: PartDef, get: (id: string) => PartDef | undefined): PartDef {
  const m = d.model ? get(d.model) : undefined; if (!m || m === d) return d; const own = d.props; d.props = { ...m.props }; delete d.props.sira; delete d.props.kilif // pin aralığı ve kılıf tanımın kendisinden gelir
  for (const [k, p] of Object.entries(own)) d.props[k] = m.props[k] && k !== 'kilif' ? { ...m.props[k], def: p.def } : p
  if (!d.inputs?.length) d.inputs = m.inputs; return d
}
/** Virgüllerden böler, parantez içindekilere dokunmaz */
const ayir = (s: string) => { const o = ['']; let d = 0; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === ',' && !d) o.push(''); else o[o.length - 1] += c } return o.map(q => q.trim()) }
/** Modülün görünüşü: "cip 40,20 20,14 BME280; daire 30,20 12 #c9ced6 h=3; isik 70,12 #ff3b30 = DO<1" */
function cizimCoz(s: string, isik: string[]): Cizim[] {
  return s.split(';').map(q => q.trim()).filter(Boolean).map(q => {
    const m = q.match(/^(cip|metal|kutu|daire|cam|anten|yazi|isik|delik)\s+(-?[\d.]+),(-?[\d.]+)\s*(.*)$/i); if (!m) throw Error(q); const t = m[1].toLowerCase() as Cizim['t'], o: Cizim = { t, x: +m[2], y: +m[3], w: 0, b: 0 }; let r = m[4]
    if (t === 'isik') { const i = r.indexOf('='); if (i >= 0) { const e = r.slice(i + 1).trim(); compileExpr(e); o.i = isik.push(e) - 1; r = r.slice(0, i) } }
    r = r.replace(/(?:^|\s)h=([\d.]+)/, (_, h) => { o.h = +h; return '' }).replace(/(?:^|\s)z=([\d.]+)/, (_, z) => { o.z = +z; return '' }).replace(/(?:^|\s)(#[\da-f]{6})\b/i, (_, c) => { o.c = c; return '' }).trim()
    if (['cip', 'metal', 'kutu', 'cam', 'anten'].includes(t)) { const k = r.match(/^([\d.]+),([\d.]+)\s*(.*)$/); if (!k) throw Error(q); o.w = +k[1]; o.b = +k[2]; r = k[3] } else if (t === 'daire' || t === 'delik') { const k = r.match(/^([\d.]+)\s*(.*)$/); if (!k) throw Error(q); o.w = o.b = +k[1]; r = k[2] }
    if (r.trim()) o.m = r.trim(); return o }) }
/** `kart` ve `parca` bloklarını çözer. Yerleşik kartlar da bu dille tanımlıdır. */
export function parseBoard(src: string, kind: 'kart' | 'parca', diags: Diag[] = [], base = 0): PartDef | null {
  const kv: Record<string, string> = {}, kl: Record<string, number> = {}
  const multi: { k: string; v: string; line: number }[] = []
  const err = (line: number, msg: string, coz?: string) => diags.push({ sev: 'hata', kod: 'KART', msg, coz, line: base + line, src: 'kart' })
  src.split('\n').forEach((raw, i) => {
    const s = raw.replace(/(^|\s)(#(?![0-9a-fA-F]{6}\b)|\/\/).*$/, '').trim(); if (!s) return
    const m = s.match(/^([\wçğıöşüÇĞİÖŞÜ]+)\s*:\s*(.*)$/); if (!m) return err(i + 1, `Satır anlaşılamadı: "${s}"`, 'Biçim: anahtar: değer')
    const k0 = m[1].toLowerCase().replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c'), k = ANAHTAR[k0] ?? k0
    if (COKLU.has(k) || k === 'direnc' && kind === 'parca') multi.push({ k, v: m[2], line: i + 1 }); else { kv[k] = m[2]; kl[k] = i + 1 }
  })
  const id = (kv.id || '').toLowerCase().trim()
  if (!id) { err(1, `${kind} bloğunda "id:" satırı eksik.`, 'Örnek → id: benim-kartim'); return null }
  const isB = kind === 'kart'
  const fam = (kv.mcu || 'esp32').toLowerCase().replace('-', '') as Family
  if (isB && !FAMS[fam]) { err(kl.mcu, `Bilinmeyen mcu: ${kv.mcu}`, 'Seçenekler: ' + Object.keys(FAMS).join(', ')); return null }
  const F = FAMS[fam]
  const sides = { sol: list(kv.sol), sag: list(kv.sag), ust: list(kv.ust), alt: list(kv.alt) }
  const rows = Math.max(sides.sol.length, sides.sag.length), cols = Math.max(sides.ust.length, sides.alt.length)
  const dip = list(kv.dip)
  if (!rows && !cols && !dip.length && !/^(arduino-uno|raspberry-pi)/.test(kv.sekil ?? '')) { err(1, 'Hiç pin tanımlanmamış.', 'sol: / sag: / ust: / alt: satırlarından en az biri gerekli.'); return null }
  const extra = isB && rows ? Number(kv.bosluk ?? 5) : 0
  const topPad = isB && rows ? Number(kv.ustbosluk ?? 2) : 1
  let gw = Number(kv.genislik) || (rows ? (isB ? 9 : 8) : 0)
  gw = Math.max(gw, cols ? cols - 1 : 0)
  const gh = rows ? rows - 1 + topPad + extra : Number(kv.yukseklik) || (isB ? 20 : 5)
  const padX = 10, w = dip.length ? dip.length * 5 + 10 : gw * 10 + padX * 2, h = dip.length ? 30 : rows ? Math.max(gh * 10 + 20, isB ? 0 : (Number(kv.yukseklik) || 0) * 10) : gh * 10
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
  const y0 = !rows ? 0 : isB || !kv.yukseklik ? 10 + topPad * 10 : Math.round((h / 2 - (rows - 1) * 5) / 10) * 10
  sides.sol.forEach((p, i) => put(p, padX, y0 + i * 10))
  sides.sag.forEach((p, i) => put(p, w - padX, y0 + i * 10))
  const cx = Math.round((w - (cols - 1) * 10) / 20) * 10
  sides.ust.forEach((p, i) => put(p, cx + i * 10, 10))
  sides.alt.forEach((p, i) => put(p, cx + i * 10, h - 10))
  /* 1. pin sol altta, saat yönünün tersine */ dip.forEach((p, i) => { const y = dip.length / 2; put(p, 10 + (i < y ? i : dip.length - 1 - i) * 10, i < y ? 30 : 0); pins.at(-1)?.a!.push('#' + (i + 1)) })
  for (const t of (kv.sabit || '').split(',')) { const [a, b] = t.split('=').map(s => s?.trim()); if (a && b) consts[a] = Number(b) }
  const def: PartDef = {
    id, ad: kv.ad || id, kat: isB ? 'Kartlar' : (kv.kategori || (dip.length ? 'Entegreler' : 'Özel Parçalar')), alias: list(kv.takma), w, h, pins, props: {}, acik: kv.aciklama || kv.acik || '', ref: isB || dip.length ? 'U' : 'M',
    renk: kv.renk || (isB ? '#14532d' : '#1e3a5f'),
  }
  if (kv.en) { const [a, b] = kv.en.split(/\s*\|\s*/); def.en = [a, b ?? ''] }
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
    { const u = ({ ust: 'ust', top: 'ust', alt: 'alt', bottom: 'alt', yok: 'yok', none: 'yok' } as const)[(kv.usb ?? '').trim().toLowerCase() as 'ust']; if (u) def.board.usbYer = u; if (kv.yonga) def.board.yonga = kv.yonga }
    if (kv.kamera) { const q = kv.kamera.split(/[\s,]+/).map(Number); if (q.length === 16 && q.every(Number.isInteger)) def.board.kamera = q; else err(kl.kamera, `Anlaşılamadı → kamera: ${kv.kamera}`, '16 pin yaz: pwdn,reset,xclk,sda,scl,d7,d6,d5,d4,d3,d2,d1,d0,vsync,href,pclk') }
    if (kv.flas) def.board.flas = num(kv.flas)
    if (kv.vio) def.board.vio = parseFloat(kv.vio) || F.vio
    if (kv.yukle) def.board.yukle = /^(yok|none)$/i.test(kv.yukle) ? [] : list(kv.yukle)
    if (consts.SERIUSB) def.board.notes = {} // USB'si doğrudan işlemcide: D0/D1 serbesttir
    if (def.board.sda !== undefined) consts.SDA ??= def.board.sda
    if (def.board.scl !== undefined) consts.SCL ??= def.board.scl
    def.props.usb = { ad: 'USB ile besleniyor', tip: 'bool', def: def.board.usbYer !== 'yok' }
  } else {
    const B: Davranis = def.behav = { outs: [], loads: [] }; def.inputs = []; const var_ = (n: string) => pins.some(p => p.n === n), ifade = (line: number, e: string) => { try { compileExpr(e); return true } catch (h: any) { err(line, `İfade hatası: ${h.message}`); return false } }
    if (kv.model) def.model = kv.model
    if (kv.besleme) { const m = kv.besleme.match(/^([\d.]+)\s*\.\.\s*([\d.]+)/); if (m) def.besleme = [+m[1], +m[2]]; else err(kl.besleme, `Anlaşılamadı → besleme: ${kv.besleme}`, 'Örnek → besleme: 3..5.5') }
    if (kv.verim) B.verim = parseFloat(kv.verim) || undefined
    if (kv.zemin) def.zeminsiz = /^(yok|none)$/i.test(kv.zemin)
    if (kv.i2c) { const m = kv.i2c.match(/^(0x[\da-f]{1,2})\b(.*)$/i); if (m) { B.i2c = { adres: Number(m[1]), kelime: /\b(kelime|word)\b/i.test(m[2]), maske: Number(m[2].match(/(?:maske|mask)=(0x[\da-f]+)/i)?.[1] ?? 0) || undefined, yazmac: [], yanit: [] }; def.props.adres = { ad: 'I2C adresi', tip: 'metin', def: '0x' + Number(m[1]).toString(16).toUpperCase() } } else err(kl.i2c, `Anlaşılamadı → i2c: ${kv.i2c}`, 'Örnek → i2c: 0x39') }
    for (const { k, v, line } of multi) {
      let m
      if (k === 'surgu' && (m = v.match(/^(\w+)\s+(-?[\d.]+)\s*\.\.\s*(-?[\d.]+)\s*(?:=\s*(-?[\d.]+))?\s*(.*)$/))) def.inputs.push({ k: m[1], ad: m[1], tip: 'surgu', min: +m[2], max: +m[3], def: +(m[4] ?? m[2]), birim: m[5] })
      else if (k === 'cikis' && (m = v.match(/^([^\s=]+)\s*=\s*(.+)$/))) {
        if (!pins.some(p => p.n === m![1])) err(line, `cikis: "${m[1]}" adlı pin yok.`)
        else try { compileExpr(m[2]); def.behav.outs.push({ pin: m[1], expr: m[2] }); pins.find(p => p.n === m![1])!.t = 'out' } catch (e: any) { err(line, `İfade hatası: ${e.message}`) }
      } else if (k === 'yuk' && (m = v.match(/^(\S+)\s+([\d.]+)\s*mA/i))) def.behav.loads.push({ pin: m[1], ma: +m[2] })
      else if ((k === 'dugme' || k === 'anahtar') && /^\w+$/.test(v)) def.inputs.push({ k: v, ad: v, tip: k, def: 0 })
      else if (k === 'ayar' && (m = v.match(/^(\w+)\s*=\s*(-?[\d.]+)\s*(.*)$/))) def.props[m[1]] = { ad: m[1], tip: 'sayi', def: +m[2], birim: m[3] || undefined }
      else if (k === 'ayar' && (m = v.match(/^(\w+)\s*=\s*(\S.*)$/))) def.props[m[1]] = { ad: m[1], tip: 'metin', def: m[2] }
      else if ((k === 'kontak' || k === 'direnc') && (m = v.match(/^(\S+)\s+(\S+)\s*=\s*(.+)$/))) { if (!var_(m[1]) || !var_(m[2])) err(line, `${k}: "${var_(m[1]) ? m[2] : m[1]}" adlı pin yok.`); else if (ifade(line, m[3])) (B[k] ??= []).push({ a: m[1], b: m[2], expr: m[3] }) }
      else if (k === 'darbe' && (m = v.match(/^(\S+)\s*=\s*(.+)$/))) { if (!var_(m[1])) err(line, `darbe: "${m[1]}" adlı pin yok.`); else if (ifade(line, m[2])) { (B.darbe ??= []).push({ pin: m[1], expr: m[2] }); pins.find(p => p.n === m![1])!.t = 'out' } }
      else if (k === 'kaynak' && (m = v.match(/^(\S+)\s*=\s*(.+)$/))) { if (!var_(m[1])) err(line, `kaynak: "${m[1]}" adlı pin yok.`); else if (ifade(line, m[2])) { (B.kaynak ??= []).push({ pin: m[1], expr: m[2] }); const p = pins.find(q => q.n === m![1])!, sabitV = m[2].match(/^eger\(\w+>[\d.]+,([\d.]+),0\)$/); p.t = 'pwr'; if (sabitV) p.v = +sabitV[1] } }
      else if (k === 'okuma' && (m = v.match(/^(\S+)\s+(\d+)\s*=\s*(.+)$/))) { if (!var_(m[1])) err(line, `okuma: "${m[1]}" adlı pin yok.`); else if (ifade(line, m[3])) (B.okuma ??= []).push({ pin: m[1], k: +m[2], expr: m[3] }) }
      else if (k === 'yazmac' && B.i2c && (m = v.match(/^(0x[\da-f]{1,2})(?::(\d)(k?))?\s*=\s*(.+)$/i))) { if (ifade(line, m[4])) B.i2c.yazmac.push({ r: Number(m[1]), n: +(m[2] ?? (B.i2c.kelime ? 2 : 1)), le: !!m[3], expr: m[4] }) }
      else if (k === 'yanit' && B.i2c && (m = v.match(/^0x((?:[\da-f]{2})+)\s*=\s*(.+?)(\s+crc)?$/i))) { const w = ayir(m[2]).map(q => { const u = q.match(/^(.*?)(?::(\d))?$/)!; return { expr: u[1], n: +(u[2] ?? 2) } }); if (w.every(q => ifade(line, q.expr))) B.i2c.yanit.push({ k: HEX(m[1]), w, crc: !!m[3] }) }
      else if (k === 'seri' && (m = v.match(/^(\S+)\s+(\d+)\s+(?:(\d+)\s*ms|(\S+?)=([\da-f]+))\s*=\s*(.+)$/i))) { if (!var_(m[1]) || m[4] && !var_(m[4])) err(line, `seri: "${var_(m[1]) ? m[4] : m[1]}" adlı pin yok.`); else try { sablon(m[6]); (B.seri ??= []).push({ pin: m[1], baud: +m[2], ...(m[3] ? { ms: +m[3] } : { rx: m[4], istek: String.fromCharCode(...HEX(m[5])) }), ileti: m[6] }); pins.find(p => p.n === m![1])!.t = 'out' } catch (h: any) { err(line, `İfade hatası: ${h.message}`) } }
      else if (k === 'cizim') { try { (def.cizim ??= []).push(...cizimCoz(v, B.isik ??= [])) } catch (h: any) { err(line, `Anlaşılamadı → cizim: ${h.message}`, 'Örnek → cizim: cip 40,20 20,14 BME280; daire 30,20 12 #c9ced6; isik 70,12 #ff3b30 = DO<1') } }
      else err(line, `Anlaşılamadı → ${k}: ${v}`, 'surgu: nem 0..100 = 50 %   |   cikis: OUT = VCC*nem/100   |   yuk: VCC 20mA')
    }
  }
  if (dip.length && !def.props.kilif) { def.props.kilif = { ad: 'PCB kılıfı', tip: 'secim', def: 'delikli', sec: ['delikli', 'soic'] }; def.yukseklik ??= 4 }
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
