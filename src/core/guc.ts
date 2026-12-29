import { findPin } from './dsl'
import type { Netlist } from './netlist'
import { SERVO } from './parts'
import type { Circuit, Comp, PartDef } from './types'
/** Parçaların besleme akımı (mA): [ortalama, en yüksek]. Gerçek değer koda göre değişir; hesap güvenli tarafta kalır. */
const AKIM: Record<string, [number, number]> = {
  'hc-sr04': [5, 15], dht11: [1, 3], dht22: [1, 3], pir: [1, 65], 'gaz-mq2': [150, 180], mq135: [150, 180], mq3: [150, 180], mq7: [150, 180], mq4: [150, 180], mq9: [150, 180], lcd1602: [25, 60], 'lcd1602-i2c': [30, 80], oled: [15, 30], tm1637: [20, 80], 'max7219-matris': [80, 330], role: [20, 90], 'step-motor': [160, 240], hx711: [2, 10], 'can-alici': [10, 70], 'hc-05': [20, 40], sim800l: [100, 2000],
  bmp280: [1, 2], bme280: [1, 4], mpu6050: [4, 6], bh1750: [1, 2], ds3231: [1, 3], as5600: [7, 10], 'basinc-sensoru': [5, 10], vl53l0x: [10, 40], pca9685: [6, 25], encoder: [1, 1], joystick: [1, 1], '7805': [5, 8], ne555: [5, 15], 'ir-alici': [1, 5], max6675: [1, 2], ina219: [1, 1], ads1115: [1, 1], ds18b20: [1, 2],
}
const KART: Record<string, [number, number]> = { avr: [45, 80], esp32: [110, 500], esp32s2: [90, 400], esp32s3: [110, 500], esp32c3: [70, 400], esp32c6: [80, 400], esp8266: [80, 400], rp2040: [35, 100], stm32: [35, 90], rpi: [600, 1500], ra4m1: [60, 150] }
/** Kaynağın sürekli verebildiği akım (A) */
const SINIR: Record<string, number> = { 'pil-9v': 0.4, 'pil-aa4': 1.5, lipo: 2, 'pil-18650x2': 5, 'pil-cr2032': 0.01, 'usb-guc': 2, lm2596: 2, xl4015: 5, mt3608: 1.2, '7805': 1, ams1117: 0.8, lm317: 1.5, l298n: 0.5, tp4056: 1 }
const DCDC = new Set(['lm2596', 'xl4015', 'mt3608'])
/** Motor sürücüleri: besleme ucu → çıkışlar; kanal sınırı A */
const SUR: Record<string, [string, string[]]> = { l298n: ['12V', ['OUT1', 'OUT2', 'OUT3', 'OUT4']], l293d: ['VS', ['OUT1', 'OUT2', 'OUT3', 'OUT4']], tb6612: ['VM', ['AO1', 'AO2', 'BO1', 'BO2']], a4988: ['VMOT', ['1A', '1B', '2A', '2B']], drv8833: ['VM', ['OUT1', 'OUT2', 'OUT3', 'OUT4']], l9110s: ['VCC', ['OA1', 'OA2', 'OB1', 'OB2']] }
export interface Ray { kaynak: string; pin: string; ad: string; net: number; volt: number; ort: number; tepe: number; sinir?: number; pay?: number; sure?: number; yukler: { c: string; ort: number; tepe: number }[]; uc: number }
export interface Guc { raylar: Ray[]; /** Hattın en yüksek akımı (A) */ net: Map<number, number>; /** Pin akımı: artı değer yük, eksi değer kaynak */ pin: Map<string, number> }
const LEDV: Record<string, number> = { kirmizi: 1.9, sari: 2, turuncu: 2, yesil: 2.2, mavi: 3, beyaz: 3, pembe: 3, mor: 3 }
export function gucHesapla(cc: Circuit, nl: Netlist): Guc {
  const by = new Map(cc.comps.map(c => [c.id, c])), D = (c: Comp) => cc.defs.get(c.id)!, at = (c: Comp, p: string) => { const q = findPin(D(c), p); return q ? nl.at(c.id, q.n) : -1 }, ad = (c: Comp, p: string) => c.id + '.' + (findPin(D(c), p)?.n ?? p)
  const say = nl.nets.map(n => n.pins.filter(q => D(by.get(q.c)!).id !== 'breadboard').length), bagli = (n: number) => n >= 0 && say[n] > 1
  /** ust: akımın geldiği yan. oran: üst hattan çekilen / alt hatta verilen */
  interface Gec { c: Comp; ust: string; alt: string; oran: () => number; ek?: string }
  const gec: Gec[] = [], volt = new Map<number, number>(), kok: { c: Comp; p: string; v: number; sinir?: number }[] = [], cev: { c: Comp; p: string; g: string; v: number }[] = []
  const iki = (c: Comp, a: string, b: string) => { gec.push({ c, ust: a, alt: b, oran: () => 1 }, { c, ust: b, alt: a, oran: () => 1 }) }
  for (const c of cc.comps) {
    const d = D(c), id = d.model ?? d.id
    if (['sigorta', 'ampermetre', 'ina219', 'anahtar', 'role'].includes(id)) { if (id === 'sigorta') iki(c, '1', '2'); else if (id === 'ampermetre') iki(c, '+', '-'); else if (id === 'ina219') iki(c, 'VIN+', 'VIN-'); else for (const p of id === 'role' ? ['NO', 'NC'] : ['1', '3']) iki(c, 'COM', p) }
    else if (id === 'nmos' || id === 'pmos') gec.push({ c, ust: 'S', alt: 'D', oran: () => 1 }); else if (id === 'npn' || id === 'pnp') gec.push({ c, ust: 'E', alt: 'C', oran: () => 1 })
    else if (id === 'diyot' || id === 'schottky') gec.push({ c, ust: 'A', alt: 'K', oran: () => 1 })
    else if (id === 'uln2003') for (let i = 1; i < 8; i++) gec.push({ c, ust: 'GND', alt: i + 'C', oran: () => 1 }); else if (id === 'irf520-modul') gec.push({ c, ust: 'GND', alt: 'V-', oran: () => 1 })
    if (SUR[id]) for (const o of SUR[id][1]) gec.push({ c, ust: SUR[id][0], alt: o, oran: () => 0.5, ek: 'GND' })
    if (DCDC.has(id)) cev.push({ c, p: 'OUT+', g: 'IN+', v: c.props.cikis }); else if (['7805', 'ams1117', 'lm317'].includes(id)) cev.push({ c, p: 'OUT', g: 'IN', v: id === '7805' ? 5 : +(c.props.cikis ?? 5) }); else if (id === 'l298n') cev.push({ c, p: '5V', g: '12V', v: 5 }); else if (id === 'tp4056') cev.push({ c, p: 'BAT+', g: 'IN+', v: 4.2 })
    if (d.kat === 'Güç' && c.props.gerilim !== undefined && findPin(d, '+')) kok.push({ c, p: '+', v: c.props.gerilim, sinir: c.props.akim ?? SINIR[id] })
  }
  // kaynaktan aşağı doğru her hattın nereden beslendiği
  type U = { g?: Gec; cev?: typeof cev[0]; kart?: Comp; kok?: typeof kok[0] }; const ust = new Map<number, U>(), sira: number[] = [], ekle = (n: number, u: U, v?: number) => { if (n < 0 || ust.has(n)) return; ust.set(n, u); sira.push(n); if (v !== undefined) volt.set(n, v) }
  for (const k of kok) if (bagli(at(k.c, k.p))) ekle(at(k.c, k.p), { kok: k }, k.v); for (const n of nl.nets) if (n.gnd) ekle(n.id, {})
  const kartlar = cc.comps.filter(c => D(c).board), kartRay = (c: Comp) => { const d = D(c), P = d.pins.filter(p => p.t === 'pwr'); return { v5: P.find(p => p.v === 5), v3: P.find(p => p.v === 3.3), vin: d.pins.find(p => p.n === 'VIN' && p.t === 'in') } }
  const yay = (i0: number) => { for (let i = i0; i < sira.length; i++) { const n = sira[i], v = volt.get(n)
    for (const g of gec) if (at(g.c, g.ust) === n && !(nl.nets[n].gnd && ['diyot', 'schottky'].includes(D(g.c).id))) ekle(at(g.c, g.alt), { g }, SUR[D(g.c).id] || nl.nets[n].gnd ? undefined : v)
    if (!nl.nets[n].gnd) for (const q of cev) if (at(q.c, q.g) === n) ekle(at(q.c, q.p), { cev: q }, q.v) } }
  yay(0)
  for (const c of kartlar) { const { v5, v3, vin } = kartRay(c), a = v5 ? nl.at(c.id, v5.n) : -1, i0 = sira.length; void vin; if (a >= 0 && !ust.has(a)) ekle(a, { kart: c }, 5); yay(i0); const b = v3 ? nl.at(c.id, v3.n) : -1, i1 = sira.length; if (b >= 0) ekle(b, { kart: c }, 3.3); yay(i1) }
  const ort = new Map<number, number>(), tepe = new Map<number, number>(), pin = new Map<string, number>(), yuk = new Map<number, Map<string, [number, number]>>()
  const pinEk = (c: Comp, p: string, i: number) => { const k = ad(c, p); pin.set(k, (pin.get(k) ?? 0) + i) }
  const cek = (n: number, o: number, t: number, kim: string) => { if (n < 0) return; ort.set(n, (ort.get(n) ?? 0) + o); tepe.set(n, (tepe.get(n) ?? 0) + t); let m = yuk.get(n); if (!m) yuk.set(n, m = new Map()); const e = m.get(kim) ?? [0, 0]; m.set(kim, [e[0] + o, e[1] + t]) }
  const yukle = (c: Comp, a: string, b: string, o: number, t: number) => { cek(at(c, a), o, t, c.id); pinEk(c, a, t); cek(at(c, b), o, t, c.id); pinEk(c, b, t) }
  // ---- yükler
  for (const c of cc.comps) {
    const d = D(c), id = d.model ?? d.id, p = c.props
    if (d.board) { const { v5, v3, vin } = kartRay(c), [o, t] = KART[d.board.fam], g = d.pins.find(q => q.t === 'gnd' && bagli(nl.at(c.id, q.n)) && q.g === 'GND') ?? d.pins.find(q => q.t === 'gnd'); void v3
      // kartın kendisi, dışarıdan beslenen ucundan akım çeker
      const u = [vin, v5].find(q => q && ust.has(nl.at(c.id, q.n)) && ust.get(nl.at(c.id, q.n))!.kart !== c); if (u && g) yukle(c, u.n, g.n, o / 1000, t / 1000); continue }
    if (id === 'dc-motor') { const t = p.gerilim / p.direnc; yukle(c, '1', '2', t * 0.25, t); continue }
    if (['vana', 'yuk', 'pompa', 'fan'].includes(id)) { yukle(c, '1', '2', p.akim * (id === 'pompa' ? 0.7 : 1), p.akim); continue }
    if (id === 'can-motor') { yukle(c, 'V+', 'GND', p.akim * 0.3, p.akim); continue }
    if (id === 'nema17') { yukle(c, '1A', '1B', 0.5, 1); yukle(c, '2A', '2B', 0.5, 1); continue }
    if (id === 'servo') { const M = SERVO[p.model] ?? SERVO.SG90; yukle(c, 'VCC', 'GND', M.hareket * 0.5, M.zor); continue }
    if (id === 'neopixel') { yukle(c, 'VCC', 'GND', p.adet * 0.02, p.adet * 0.06); continue }
    if (d.behav) { for (const l of d.behav.loads) { const g = d.pins.find(q => q.t === 'gnd'); if (g) yukle(c, l.pin, g.n, l.ma / 1000, l.ma / 1000) } continue }
    const v = d.pins.find(q => q.t === 'in' && /^(VCC|VDD|HV)$/.test(q.n)), g = d.pins.find(q => q.t === 'gnd'); if (v && g && d.kat !== 'Güç') { const [o, t] = AKIM[id] ?? [3, 10]; yukle(c, v.n, g.n, o / 1000, t / 1000) }
  }
  // ---- iki belli gerilim arasında kalan dirençler (tek, seri ya da ağ hâlinde; LED'li olanlar dahil)
  { const pot = (n: number, d = 0): number | undefined => { if (n < 0 || d > 20) return undefined; if (nl.nets[n].gnd) return 0; const v = volt.get(n); if (v !== undefined) return v; const g = ust.get(n)?.g; return g ? pot(at(g.c, g.ust), d + 1) : undefined }
    const K: { c: Comp; a: string; b: string; na: number; nb: number; r: number; vf: number }[] = [], uc = (c: Comp, a: string, b: string, r: number, vf = 0) => { const na = at(c, a), nb = at(c, b); if (na >= 0 && nb >= 0 && na !== nb && r > 0) K.push({ c, a, b, na, nb, r, vf }) }
    for (const c of cc.comps) { const id = D(c).id; if (id === 'direnc') uc(c, D(c).pins[0].n, D(c).pins[1].n, Number(c.props.deger)); else if (id === 'led') uc(c, 'A', 'K', 15, LEDV[c.props.renk] ?? 2) }
    const V = new Map<number, number>(), bilinen = new Set<number>(), bos: number[] = []; for (const n of new Set(K.flatMap(k => [k.na, k.nb]))) { const v = pot(n); if (v !== undefined) { V.set(n, v); bilinen.add(n) } else { V.set(n, 0); bos.push(n) } }
    const akim = (k: typeof K[0]) => { const v = V.get(k.na)! - V.get(k.nb)!; return k.vf ? Math.max(0, (v - k.vf) / k.r) : v / k.r }
    // düğüm gerilimleri: her adımda komşuların ağırlıklı ortalaması; LED yalnız iletirken sayılır
    if (bos.length < 400) for (let t = 0; t < 3000; t++) { let en = 0; for (const n of bos) { let g = 0, i = 0; for (const k of K) { if (k.na !== n && k.nb !== n) continue; const o = V.get(k.na === n ? k.nb : k.na)!, yon = k.na === n ? 1 : -1; if (k.vf && !akim(k)) continue; g += 1 / k.r; i += (o + yon * k.vf) / k.r } if (!g) continue; const v = i / g; en = Math.max(en, Math.abs(v - V.get(n)!)); V.set(n, v) } if (en < 1e-5) break }
    for (const k of K) { const i = akim(k); if (Math.abs(i) > 2e-4) i > 0 ? yukle(k.c, k.a, k.b, i, i) : yukle(k.c, k.b, k.a, -i, -i) } }
  // ---- alttan üste topla
  const gnd = (c: Comp, i: string) => D(c).pins.find(q => q.n === i) ?? D(c).pins.find(q => q.t === 'gnd')
  for (let i = sira.length - 1; i >= 0; i--) {
    const n = sira[i], u = ust.get(n)!, o = ort.get(n) ?? 0, t = tepe.get(n) ?? 0; if (!t) continue
    const git = (c: Comp, a: string, b: string, k: number) => { const m = at(c, a); pinEk(c, b, -t); pinEk(c, a, t * k); cek(m, o * k, t * k, c.id) }
    if (u.g) { const k = u.g.oran(); git(u.g.c, u.g.ust, u.g.alt, k); if (u.g.ek) { cek(at(u.g.c, u.g.ek), o * k, t * k, u.g.c.id); pinEk(u.g.c, u.g.ek, t * k) } }
    else if (u.cev) { const q = u.cev, vi = volt.get(at(q.c, q.g)) ?? q.v, k = DCDC.has(D(q.c).id) ? q.v / vi / 0.87 : 1; git(q.c, q.g, q.p, k); const a = gnd(q.c, 'IN-'); if (a && DCDC.has(D(q.c).id)) { pinEk(q.c, 'IN-', t * k); pinEk(q.c, 'OUT-', -t) } }
    else if (u.kart) { const { v5, v3, vin } = kartRay(u.kart), ben = v3 && nl.at(u.kart.id, v3.n) === n ? v3 : v5!; pinEk(u.kart, ben.n, -t); const y = [vin, v5].find(q => q && q !== ben && ust.has(nl.at(u.kart!.id, q.n)) && nl.at(u.kart!.id, q.n) !== n); if (y) { cek(nl.at(u.kart.id, y.n), o, t, u.kart.id); pinEk(u.kart, y.n, t) } }
    else if (u.kok) pinEk(u.kok.c, u.kok.p, -t)
  }
  // dönüş akımı: toprak hattında kaynakların eksi uçları
  for (const n of nl.nets) if (n.gnd && (tepe.get(n.id) ?? 0) > 0) { let top = 0; for (const q of n.pins) top += Math.max(0, pin.get(q.c + '.' + q.p.n) ?? 0) + Math.min(0, pin.get(q.c + '.' + q.p.n) ?? 0); const K = kok.filter(k => at(k.c, '-') === n.id), S = K.length ? K.map(k => ({ c: k.c, p: '-', w: -(pin.get(ad(k.c, '+')) ?? 0) })) : kartlar.flatMap(c => { const g = D(c).pins.find(p => p.t === 'gnd' && nl.at(c.id, p.n) === n.id); return g ? [{ c, p: g.n, w: 1 }] : [] }), W = S.reduce((a, s) => a + s.w, 0) || 1; if (top > 0) for (const s of S) pinEk(s.c, s.p, -top * s.w / W) }
  const net = new Map<number, number>(); for (const n of nl.nets) { let a = 0, e = 0; for (const q of n.pins) { const i = pin.get(q.c + '.' + q.p.n) ?? 0; if (i > 0) a += i; else e -= i } const m = n.gnd ? Math.min(a, e || a) : a; if (m > 0.001) net.set(n.id, m) }
  const raylar: Ray[] = []
  for (const n of sira) { const u = ust.get(n)!, k = u.kok ? { c: u.kok.c, p: u.kok.p, v: u.kok.v, s: u.kok.sinir } : u.cev ? { c: u.cev.c, p: u.cev.p, v: u.cev.v, s: SINIR[D(u.cev.c).id] } : u.kart ? (() => { const c = u.kart!, { v3 } = kartRay(c), uc3 = v3 && nl.at(c.id, v3.n) === n, f = D(c).board!.fam; return { c, p: uc3 ? v3!.n : kartRay(c).v5!.n, v: uc3 ? 3.3 : 5, s: uc3 ? (f === 'avr' ? 0.05 : 0.5) : f === 'rpi' ? 2.5 : 0.5 } })() : null
    const t = tepe.get(n) ?? 0; if (!k || (!t && u.kart)) continue; const o = ort.get(n) ?? 0, y = [...(yuk.get(n) ?? [])].map(([c, [a, b]]) => ({ c, ort: a, tepe: b })).sort((a, b) => b.tepe - a.tepe), kap = k.c.props.kapasite
    raylar.push({ kaynak: k.c.id, pin: k.p, ad: `${k.c.id}.${k.p}`, net: n, volt: k.v, ort: o, tepe: t, sinir: k.s, pay: k.s === undefined ? undefined : k.s - t, sure: kap && o ? kap / 1000 * 0.8 / o : undefined, yukler: y, uc: nl.nets[n].pins.filter(q => q.c !== k.c.id && D(by.get(q.c)!).id !== 'breadboard').length }) }
  return { raylar, net, pin }
}
/** 1 oz bakırda bu akımı 10 °C ısınmayla taşıyan yol genişliği, mm (IPC-2221) */
export const yolGenisligi = (A: number) => 0.0254 / 1.378 * Math.pow(A / (0.048 * Math.pow(10, 0.44)), 1 / 0.725)
/** Bakır kablo kesiti önerisi (mm²): gövde içi demet için A/mm² sınırı 6 */
export const KESIT = [0.14, 0.22, 0.34, 0.5, 0.75, 1, 1.5, 2.5, 4, 6]
export const kesitSec = (A: number) => KESIT.find(k => k * 6 >= A) ?? KESIT.at(-1)!
export type { PartDef }
