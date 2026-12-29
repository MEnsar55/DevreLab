import { autoLayout } from './layout'
import { rotPt } from './geom'
import { gucHesapla } from './guc'
import { buildNets, type Netlist } from './netlist'
import { fmtVal, PARTS } from './parts'
import { boyutlu, elkoBoy, gercekPin, KABLOLU } from './pcb/kilif'
import { netColor, routeWires, seritle, type Route } from './router'
import { findPin } from './dsl'
import type { Circuit, Comp, End, PartDef, PinDef, Wire } from './types'
/** Devrenin breadboard'a kurulmuş hâli: parçalar deliklere oturur, ortak uçlar aynı sütunu paylaşır, kalan bağlantılar atlama kablosu olur.
 *  Asıl devreye dokunmaz; sonuç, bağlantı listesi yeniden çıkarılıp asıl devreyle karşılaştırılarak doğrulanır. */
export type Kutu = [number, number, number, number]
export interface TahtaAdim { tur: 'parca' | 'kablo'; ad: string; metin: string; not?: string; comps: string[]; kablo?: number; renk?: string }
export interface Tahta { cc: Circuit; nl: Netlist; routes: Route[]; /** Parçanın deliklerini kapattığı yer (çizim px) */ govde: Map<string, Kutu>; /** Gerçek ölçüsüne büyütülen parçaların kendi çizimi ve kayması */ asil: Map<string, { d: PartDef; kx: number; ky: number }>; tahtalar: string[]; disari: string[]; adimlar: TahtaAdim[]; uclar: { ee: number; ed: number; dd: number }; notlar: string[]; hata?: string }
interface Bicim { pins: PinDef[]; /** Gövdenin gerçek boyu: yanına parça bu kadar yaklaşabilir */ g: Kutu; /** Altındaki delikler kullanılamayan yer; yazılmazsa gövdenin tamamı */ o?: Kutu; /** Bacak telleri sayılmadan gövde: elle takılanlarda buna bakılır */ s?: Kutu; rot: number[]; ceza: number }
const HATVE = 10, EN = 320, ARA = 30, TAHTA = PARTS.find(p => p.id === 'breadboard')!, ND = TAHTA.pins.length
/** Pinleri tek sırada olsa da breadboard'a oturmayan modüller: vidalı ucu ya da arkada başlığı olanlar */
const UZAK = new Set(['irf520-modul', 'ina219', 'can-alici', 'l9110s', 'max7219-matris', 'lcd1602-i2c', 'pil-cr2032', 'keypad', 'l298n', 'joystick', 'pir'])
const DISI = new Set(['servo', 'pil-9v', 'pil-aa4', 'lipo', 'pil-18650x2', 'usb-guc', 'adaptor-12v', 'adaptor-24v', 'guc-kaynagi', 'dc-motor', 'fan', 'nema17', 'vana', 'pompa', 'yuk', 'neopixel', 'sinyal-uretec', 'voltmetre', 'ampermetre', 'basinc-sensoru', 'can-motor', 'l298n', 'ina219', 'lm2596', 'xl4015', 'mt3608', 'tp4056'])
const yay = (d: PartDef, y: number, ara: number, ox = 20): PinDef[] => d.pins.map((p, i) => ({ ...p, x: ox + (i ? ara : -ara) / 2, y }))
/** Parçanın breadboard üstündeki ayak izi: gövdenin gerçekte kapladığı yer ve bacakların açılabildiği aralıklar */
function bicimler(d: PartDef, props: Record<string, any>, buyuk: boolean): Bicim[] {
  const P = d.pins, R = [0, 180], tek = (g: Kutu, pins = P, rot = R, o?: Kutu): Bicim[] => [{ pins, g, rot, ceza: 0, o }]
  const eksen = (yar: number, kutup: boolean): Bicim[] => [40, 50, 60, 70].map((a, i) => ({ pins: yay(d, 10, a), g: [20 - a / 2, 10 - yar, 20 + a / 2, 10 + yar], s: [7.5, 10 - yar + 1.5, 32.5, 10 + yar - 1.5], rot: kutup ? [0, 90, 180, 270] : [0, 90], ceza: i * 5 }))
  const kisa = (rx: number, ry: number): Bicim[] => [20, 30, 40].map((a, i) => ({ pins: yay(d, 10, a), g: [20 - Math.max(rx, a / 2), 10 - ry, 20 + Math.max(rx, a / 2), 10 + ry], s: [20 - rx, 10 - ry, 20 + rx, 10 + ry], rot: [0, 90], ceza: i * 5 }))
  switch (d.id) {
    case 'direnc': return eksen(6.5, false)
    case 'bobin': case 'sigorta': return eksen(8, false)
    case 'diyot': case 'zener': case 'schottky': return eksen(6.5, true)
    case 'kondansator': return kisa(13, 7)
    case 'ldr': case 'ntc': return kisa(9.5, 9.5)
    case 'kristal': return tek([-2, 1, 42, 19], yay(d, 10, 20), [0])
    case 'elektrolitik': { const [cap, ara] = elkoBoy(props.deger, props.gerilim), r = cap / 2 / 0.254, p = yay(d, 40, ara > 4 ? 20 : 10, 15); return tek([15 - r, 40 - r, 15 + r, 40 + r], p) }
    case 'led': case 'ir-led': return tek([3.6, 28.6, 26.4, 51.4], P, R, [5, 30.5, 25, 49.5])
    case 'rgb-led': return tek([7, 28.6, 43, 51.4], P, R, [7, 30.5, 43, 49.5])
    case 'npn': case 'pnp': case 'lm35': case 'tmp36': case 'ds18b20': return tek([7, 31, 33, 49])
    case 'nmos': case 'pmos': case '7805': case 'lm317': case 'ams1117': return tek([1, 35, 39, 56])
    case 'potansiyometre': return tek([1, 2, 39, 54])
    case 'anahtar': return tek([1, 2, 39, 34])
    case 'buzzer': return tek([1.5, -1.5, 48.5, 45.5], yay(d, 22, 30, 25))
    case 'buton': return tek([6, 4, 34, 36], P.map(p => ({ ...p, y: p.y ? 35 : 5 })))
    case 'yedi-segment': return tek([0, 2.5, 60, 77.5], P.map(p => ({ ...p, y: p.y ? 70 : 10 })))
  }
  if (d.kat === 'Entegreler') return tek([3, -4, d.w - 3, 34])
  const xs = [...new Set(P.map(p => p.x))].sort((a, b) => a - b), ys = [...new Set(P.map(p => p.y))].sort((a, b) => a - b), sirali = (v: number[]) => v.every((q, i) => !i || q - v[i - 1] === HATVE)
  if (P.length < 2) return []
  // yatay bir ya da iki sıra pin
  if (ys.length <= 2 && ys.every(y => sirali(P.filter(p => p.y === y).map(p => p.x).sort((a, b) => a - b)))) { const a = ys[0], b = ys.at(-1)!; if (ys.length === 2 && (b - a < 30 || b - a > 110)) return []; if (buyuk) return tek([0, 0, d.w, d.h]); return tek([0, ys.length === 2 || a <= 10 ? (a >= 10 ? a - 6 : -4) : 0, d.w, ys.length === 2 || a > 10 ? Math.min(d.h, b + 6) + (b === d.h ? 4 : 0) : d.h]) }
  // solda ve sağda birer sıra (geliştirme kartları): yan yatırılır
  if (xs.length <= 2 && xs.every(x => sirali(P.filter(p => p.x === x).map(p => p.y).sort((a, b) => a - b)))) { const a = xs[0], b = xs.at(-1)!; if (xs.length === 2 && (b - a < 30 || b - a > 110)) return []; return tek(buyuk ? [0, 0, d.w, d.h] : [xs.length === 2 || a <= 10 ? a - 6 : 0, 0, xs.length === 2 || a > 10 ? b + 6 : d.w, d.h], P, d.board && /^esp|^stm/.test(d.board.fam) ? [90, 270] : [270, 90]) }
  return []
}
const donKutu = (g: Kutu, d: PartDef, r: number): Kutu => { const [a, b] = rotPt(g[0], g[1], d, r), [c, e] = rotPt(g[2], g[3], d, r); return [Math.min(a, c), Math.min(b, e), Math.max(a, c), Math.max(b, e)] }
interface Parca { c: Comp; d: PartDef; B: Bicim[]; net: number[]; key: string[]; adaylar: { b: Bicim; r: number; p: [number, number][]; g: Kutu; o: Kutu; s: Kutu }[]; yer: { a: number; x: number; y: number; del: number[]; kap: number[]; g: Kutu; o: Kutu; s: Kutu } | null; asil: { d: PartDef; kx: number; ky: number } | null; /** Kullanıcının seçtiği delik */ sabit?: number }
/** Kullanıcının devrede breadboard'a kendi yaptığı bağlantılar */
interface Tohum { u: Uc; v: Uc; n: number; s: number[]; k: string[] }
interface Elle { say: number; /** tahta ve şeridin hattı; boşsa -1 */ hat: (k: number, p: string) => number; tohum: Omit<Tohum, 's'>[] }
interface Kume { del: number[]; uc: { c: string; p: string; x?: number; y?: number; ceza: number; /** Beslemede modülün yalnız bir pini kullanılır: başkasının akımı modülün içinden geçmesin */ tek?: string }[]; ray: boolean }
export function tahtaKur(cc: Circuit, nl: Netlist): Tahta {
  const comps = cc.comps.filter(c => c.type !== 'breadboard'), D = (c: string) => cc.defs.get(c)!, bosTahta: Tahta = { cc: { comps: [], wires: [], diags: [], defs: new Map() }, nl: { nets: [], of: new Map(), at: () => -1 }, routes: [], govde: new Map(), asil: new Map(), tahtalar: [], disari: [], adimlar: [], uclar: { ee: 0, ed: 0, dd: 0 }, notlar: [] }
  if (!comps.length) return bosTahta
  // her hattın bağlanması gereken uçları (parça + iç grup)
  const anahtar = (c: string, p: PinDef) => c + '|' + (p.g ?? p.n), uclar = nl.nets.map(n => new Set(n.pins.filter(q => D(q.c).id !== 'breadboard').map(q => anahtar(q.c, q.p)))), yazili = new Set(cc.wires.flatMap(w => [w.a.c + '.' + w.a.p, w.b.c + '.' + w.b.p]))
  const G = gucHesapla(cc, nl), renk = new Map<number, string>(); for (const w of cc.wires) if (w.color) renk.set(nl.at(w.a.c, w.a.p), w.color)
  const bbler = cc.comps.filter(c => c.type === 'breadboard'), bbNo = new Map(bbler.map((c, i) => [c.id, i]))
  const parcaYap = (elle: boolean) => (c: Comp): Parca => { const d0 = gercekPin(D(c.id), c.props, true), bo = boyutlu(d0, c.props), d = bo?.d ?? d0, pk = elle && c.plug ? bbNo.get(c.plug.c) : undefined, pd = pk === undefined ? undefined : findPin(TAHTA, c.plug!.p), sabit = pd && pk! * ND + TAHTA.pins.indexOf(pd), k = String(c.props.kilif ?? ''), uzak = UZAK.has(d.id) || KABLOLU.has(d.id) && !d.id.startsWith('konnektor-') || d.kablolu || k === 'kablolu' || k === 'klemens' && !d.id.startsWith('konnektor-') || /^(arduino-(uno|mega)|raspberry-pi-)/.test(d.id), B = (uzak ? [] : bicimler(d, c.props, !!bo)).map(b => sabit === undefined ? b : { ...b, rot: [c.rot], ceza: b.pins.every((p, i) => p.x - b.pins[0].x === d.pins[i].x - d.pins[0].x) ? 0 : 50 })
    return { c, d, B, net: d.pins.map(p => nl.at(c.id, p.n)), key: d.pins.map(p => anahtar(c.id, p)), yer: null, asil: bo && { d: d0, kx: bo.kx, ky: bo.ky }, sabit, adaylar: B.flatMap(b => b.rot.map(r => ({ b, r, p: b.pins.map(p => rotPt(p.x, p.y, d, r)), g: donKutu(b.g, d, r), o: donKutu(b.o ?? b.g, d, r), s: donKutu(b.s ?? b.g, d, r) }))) } }
  const P = comps.map(parcaYap(false)), yalniz = P.map(p => !!p.B.length && !!new Alan(1, uclar, new Map()).enIyi(p))
  let ic = P.filter((_, i) => yalniz[i]), dis = P.filter((_, i) => !yalniz[i])
  // besleme rayları: en çok parçanın bağlandığı hatlar
  const say = (n: number) => new Set([...uclar[n]].map(k => k.split('|')[0])).size, rayli = nl.nets.filter(n => (n.gnd || n.volt) && say(n.id) >= 3).sort((a, b) => say(b.id) - say(a.id)), eksi = rayli.filter(n => n.gnd).slice(0, 2), arti = rayli.filter(n => !n.gnd).slice(0, 2)
  const ray = new Map<string, number>(); if (eksi[0]) { ray.set('u-', eksi[0].id); ray.set('a-', (eksi[1] ?? eksi[0]).id) } if (arti[0]) { ray.set('u+', arti[0].id); ray.set('a+', (arti[1] ?? arti[0]).id) }
  const enAz = Math.max(1, Math.ceil(ic.reduce((s, p) => s + Math.min(...p.adaylar.map(a => (a.g[2] - a.g[0]) * (a.g[3] - a.g[1] > 45 ? 1 : 0.5))), 0) / 450))
  let A: Alan | null = null; const notlar: string[] = []
  // devrede breadboard'a elle takılmış parça ya da kablo varsa o dizilim korunur
  const elleTel = cc.wires.filter(w => bbNo.has(w.a.c) || bbNo.has(w.b.c)); if (bbler.length && (elleTel.length || comps.some(c => c.plug && bbNo.has(c.plug.c)))) {
    const P2 = comps.map(parcaYap(true)), ic2 = P2.filter((p, i) => yalniz[i] || p.sabit !== undefined && p.B.length), dis2 = P2.filter(p => !ic2.includes(p)), disAd = new Set(dis2.map(p => p.c.id)), kul = new Set<number>(P2.flatMap(p => p.sabit ?? [])), uc = (e: End): Uc | null => { const k = bbNo.get(e.c); if (k === undefined) return disAd.has(e.c) ? { c: e.c, p: e.p } : null; const d = findPin(TAHTA, e.p)!, i = TAHTA.pins.indexOf(d), S = TAHTA.pins.flatMap((q, j) => q.g === d.g ? [k * ND + j] : []), h = !kul.has(k * ND + i) ? k * ND + i : S.find(h => !kul.has(h)); if (h === undefined) return null; kul.add(h); return h }
    const tohum = elleTel.flatMap(w => { const u = uc(w.a), v = uc(w.b); return u === null || v === null ? [] : [{ u, v, n: nl.at(w.a.c, w.a.p), k: [w.a, w.b].flatMap(e => disAd.has(e.c) ? [anahtar(e.c, findPin(D(e.c), e.p)!)] : []) }] })
    const E: Elle = { say: bbler.length, hat: (k, p) => { const n = nl.at(bbler[k].id, p); return uclar[n]?.size ? n : -1 }, tohum }
    for (let n = Math.max(bbler.length, Math.min(enAz, bbler.length + 1)); n <= bbler.length + 4 && !A; n++) { const q = new Alan(n, uclar, ray, E); if (q.yerlestir(ic2) && q.telle(nl, dis2, yazili, null)) { A = q; ic = ic2; dis = dis2 } }
    if (!A) notlar.push('Breadboard\'a kendi yaptığın dizilim gerçekte sığmıyor: parçalar üst üste geliyor ya da bir deliğe iki uç düşüyor. Aşağıda yeniden dizildi.')
  }
  for (let n = enAz; n <= Math.max(enAz, 12) && !A; n++) { const q = new Alan(n, uclar, ray); if (q.yerlestir(ic) && q.telle(nl, dis, yazili, null)) A = q }
  if (!A) return { ...bosTahta, hata: 'Bu devre breadboard\'a sığdırılamadı.' }
  // çizilecek devre
  const ad = (k: number) => { let s = 'bb' + (k + 1); while (comps.some(c => c.id === s)) s = '_' + s; return s }, defs = new Map<string, PartDef>(), govde = new Map<string, Kutu>(), asil: Tahta['asil'] = new Map(), yeni: Comp[] = []
  let teller = A.telle(nl, dis, yazili, null)!; const bagli = ic.length > 0 || teller.some(w => typeof w[0] === 'number' || typeof w[1] === 'number'), dolu = Math.max(0, ...ic.flatMap(p => p.yer!.del), ...teller.flatMap(w => w.slice(0, 2).map(u => typeof u === 'number' ? u : 0))), tahtalar = bagli ? Array.from({ length: Math.floor(dolu / ND) + 1 }, (_, k) => ad(k)) : []
  tahtalar.forEach((id, k) => { defs.set(id, TAHTA); yeni.push({ id, type: 'breadboard', props: {}, line: 0, x: k * (EN + ARA), y: 0, rot: 0, placed: true }) })
  for (const p of ic) { const y = p.yer!, a = p.adaylar[y.a]; defs.set(p.c.id, { ...p.d, pins: a.b.pins }); yeni.push({ ...p.c, plug: undefined, x: y.x, y: y.y, rot: a.r as Comp['rot'], placed: true }); govde.set(p.c.id, y.o); if (p.asil) asil.set(p.c.id, p.asil) }
  for (const p of dis) { defs.set(p.c.id, p.d); if (p.asil) asil.set(p.c.id, p.asil); yeni.push({ ...p.c, plug: undefined, x: 0, y: 0, rot: 0, placed: false }) }
  const ucYap = (u: Uc): End => typeof u === 'number' ? { c: tahtalar[Math.floor(u / ND)], p: TAHTA.pins[u % ND].n, fixed: true } : { c: u.c, p: u.p, fixed: true }, telYap = (T: Tel[]): Wire[] => T.map(([a, b, n]) => ({ a: ucYap(a), b: ucYap(b), color: renk.get(n) ?? netColor(nl, n), line: 0 }))
  const son: Circuit = { comps: yeni, wires: telYap(teller), diags: [], defs }; autoLayout(son)
  if (dis.length) { teller = A.telle(nl, dis, yazili, new Map(yeni.map(c => [c.id, c])))!; son.wires = telYap(teller) }
  // kablolar: elektrikle birlikte beslemeler önce
  const guc = (n: number) => nl.nets[n].gnd ? 0 : nl.nets[n].volt ? 1 : 2, sira = teller.map((_, i) => i).sort((a, b) => guc(teller[a][2]) - guc(teller[b][2]) || a - b); teller = sira.map(i => teller[i]); son.wires = sira.map(i => son.wires[i])
  const nl2 = buildNets(son), kutu = (c: Comp, d: PartDef) => { const g = govde.get(c.id); if (g) return { x0: g[0], y0: g[1], x1: g[2], y1: g[3] }; const [w, h] = c.rot % 180 ? [d.h, d.w] : [d.w, d.h]; return { x0: c.x, y0: c.y, x1: c.x + w, y1: c.y + h } }
  const T: Tahta = { cc: son, nl: nl2, routes: seritle(routeWires(son, nl2, [], { kutu, tahta: 0.1, uclar: true, tur: 6 })), govde, asil, tahtalar, disari: dis.map(p => p.c.id), adimlar: [], uclar: { ee: 0, ed: 0, dd: 0 }, notlar }
  T.hata = tahtaSina(cc, nl, T) ?? undefined; anlat(T, cc, nl, ic, dis, teller, G); return T
}
type Uc = number | { c: string; p: string }; type Tel = [Uc, Uc, number]
/** Yan yana n breadboard: delikler, sahipleri ve üstlerini örten gövdeler */
class Alan {
  hx: number[] = []; hy: number[] = []; hs: number[] = []; hr: boolean[] = []; dolu: Int16Array; ort: Uint8Array; sahip: Int32Array; seritler: number[][] = []; izgara: Int32Array; gen: number; P: Parca[] = []; taban: Int32Array; tohum: Tohum[] = []
  constructor(public n: number, public uclar: Set<string>[], public ray: Map<string, number>, elle?: Elle) {
    this.gen = n * (EN + ARA) / 10; this.izgara = new Int32Array(this.gen * 22).fill(-1); const sn = new Map<string, number>(); const own: number[] = []
    for (let k = 0; k < n; k++) for (const p of TAHTA.pins) { const i = this.hx.length, g = k + p.g!; let s = sn.get(g); if (s === undefined) { sn.set(g, s = this.seritler.length); this.seritler.push([]); const el = elle && k < elle.say ? elle.hat(k, p.n) : -1; own.push(el >= 0 ? el : /[+-]/.test(p.g!) ? ray.get(p.g!) ?? -2 : -1) } const x = k * (EN + ARA) + p.x; this.hx.push(x); this.hy.push(p.y); this.hs.push(s); this.hr.push(/[+-]/.test(p.g!)); this.seritler[s].push(i); this.izgara[x / 10 + p.y / 10 * this.gen] = i }
    this.dolu = new Int16Array(n * ND).fill(-1); this.ort = new Uint8Array(n * ND); this.sahip = Int32Array.from(own); this.taban = Int32Array.from(own)
    for (const t of elle?.tohum ?? []) { const s = [t.u, t.v].flatMap(q => typeof q === 'number' ? [this.hs[q]] : []); this.tohum.push({ ...t, s }); for (const q of [t.u, t.v]) if (typeof q === 'number') this.dolu[q] = 30000 }
  }
  bos(h: number) { return this.dolu[h] < 0 && !this.ort[h] }
  bosSay(s: number) { let n = 0; for (const h of this.seritler[s]) if (this.bos(h)) n++; return n }
  koy(i: number, p: Parca, a: number, x: number, y: number, del: number[], kap: number[]) { const { g, o, s } = p.adaylar[a]; p.yer = { a, x, y, del, kap, s: [x + s[0], y + s[1], x + s[2], y + s[3]], g: [x + g[0], y + g[1], x + g[2], y + g[3]], o: [x + o[0], y + o[1], x + o[2], y + o[3]] }; del.forEach((h, j) => { this.dolu[h] = i; if (this.sahip[this.hs[h]] === -1) this.sahip[this.hs[h]] = p.net[j] }); for (const h of kap) this.ort[h]++ }
  kaldir(p: Parca) { const y = p.yer!; p.yer = null; for (const h of y.del) this.dolu[h] = -1; for (const h of y.kap) this.ort[h]--; for (const h of y.del) { const s = this.hs[h]; if (!this.hr[h] && this.seritler[s].every(q => this.dolu[q] < 0)) this.sahip[s] = this.taban[s] } }
  /** Hattın tahtadaki öbekleri: aynı şerit ya da parçanın içinden birleşik uçlar */
  obek(n: number): { s: Set<number>; k: Set<string> }[] {
    const O: { s: Set<number>; k: Set<string> }[] = [], ek = (S: number[], A: string[]) => { const es = O.filter(o => S.some(s => o.s.has(s)) || A.some(k => o.k.has(k))), o = es[0] ?? { s: new Set<number>(), k: new Set<string>() }; if (!es.length) O.push(o); for (const e of es.slice(1)) { e.s.forEach(v => o.s.add(v)); e.k.forEach(v => o.k.add(v)); O.splice(O.indexOf(e), 1) } for (const s of S) o.s.add(s); for (const k of A) o.k.add(k) }
    for (const p of this.P) if (p.yer) p.net.forEach((m, j) => { if (m === n) ek([this.hs[p.yer!.del[j]]], [p.key[j]]) }); for (const t of this.tohum) if (t.n === n) ek(t.s, t.k); return O }
  /** Kabloya gereksinimi olan her öbekte boş ve üstü açık delik kalmış mı */
  yeter(n: number) { const O = this.obek(n); if (O.length === 1 && O[0].k.size === this.uclar[n].size) return true; return O.every(o => { for (const s of o.s) if (this.bosSay(s)) return true; return false }) }
  enIyi(p: Parca): boolean {
    const i = this.P.indexOf(p) < 0 ? this.P.push(p) - 1 : this.P.indexOf(p), sb = p.sabit !== undefined, iz: Kutu[] = this.P.filter(q => q.yer).map(q => sb ? q.yer!.s : q.yer!.g), es: { a: number; x: number; y: number; del: number[]; m: number }[] = [], cok = p.net.map(n => this.uclar[n].size > 1), ilk = p.key.map(k => p.key.indexOf(k))
    const onceki = new Map<number, number[]>(); for (const q of this.P) if (q.yer && q !== p) q.net.forEach((n, j) => { if (p.net.includes(n)) { if (!onceki.has(n)) onceki.set(n, []); onceki.get(n)!.push(q.yer!.del[j]) } })
    const rayY = p.net.map(n => [...this.ray].filter(([, v]) => v === n).map(([r]) => r === 'u-' ? 10 : r === 'u+' ? 20 : r === 'a+' ? 190 : 200))
    p.adaylar.forEach((A, a) => { const [px, py] = A.p[0], del: number[] = []
      for (let h0 = p.sabit ?? 0; h0 < (p.sabit === undefined ? this.hx.length : p.sabit + 1); h0++) {
        if (this.dolu[h0] >= 0 || this.ort[h0]) continue; const o0 = this.sahip[this.hs[h0]]; if (o0 === -2 || o0 !== -1 && o0 !== p.net[0]) continue; const x = this.hx[h0] - px, y = this.hy[h0] - py, k = Math.floor(h0 / ND), X = k * (EN + ARA), g0 = x + A.g[0], g1 = y + A.g[1], g2 = x + A.g[2], g3 = y + A.g[3]; if (g0 < X - (k ? 6 : 60) || g2 > X + EN + (k < this.n - 1 ? 6 : 60)) continue
        del.length = 0; let ok = true
        for (let j = 0; j < A.p.length && ok; j++) { const ux = Math.round((x + A.p[j][0]) / 10), uy = Math.round((y + A.p[j][1]) / 10), h = ux < 0 || ux >= this.gen || uy < 0 || uy > 21 ? -1 : this.izgara[ux + uy * this.gen]; if (h < 0 || Math.floor(h / ND) !== k || !this.bos(h)) { ok = false; break } const s = this.hs[h], o = this.sahip[s]; if (o === -2 || o !== -1 && o !== p.net[j]) { ok = false; break } for (let q = 0; q < j; q++) if (this.hs[del[q]] === s && p.net[q] !== p.net[j]) { ok = false; break } del.push(h) }
        if (!ok) continue; let m = A.b.ceza + (A.r === A.b.rot[0] ? 0 : p.d.w > 40 && p.d.kat !== 'Entegreler' ? 30 : A.r === 180 ? 2 : 1)
        for (const b of iz) { if (sb) { const s = A.s; if (x + s[0] < b[2] - 3 && x + s[2] > b[0] + 3 && y + s[1] < b[3] - 3 && y + s[3] > b[1] + 3) { ok = false; break } continue } if (g0 < b[2] && g2 > b[0] && g1 < b[3] && g3 > b[1]) { ok = false; break } if (g0 < b[2] + 12 && g2 > b[0] - 12 && g1 < b[3] && g3 > b[1]) m += 6 } if (!ok) continue
        for (let j = 0; j < del.length; j++) { if (!cok[j] || ilk[j] !== j) continue; const n = p.net[j], O = onceki.get(n), R = rayY[j]; let ray = false, ort = false, enR = 1e9, enO = 1e9
          for (let q = j; q < del.length; q++) if (ilk[q] === j) { const h = del[q]; if (this.hr[h]) { ray = true; break } for (const y of R) enR = Math.min(enR, Math.abs(this.hy[h] - y)); if (O) for (const o of O) { if (this.hs[o] === this.hs[h]) { ort = true; break } if (!R.length) enO = Math.min(enO, Math.abs(this.hx[h] - this.hx[o]) + (this.hy[h] < 105 === this.hy[o] < 105 ? 0 : 40)) } }
          m += ray ? 4 : ort ? 0 : R.length ? 45 + enR * 0.4 : O?.length ? 60 + enO * 0.5 : 20 }
        // başka hattın sütununa yapışma, rayların üstünü örtme
        for (let j = 0; j < del.length; j++) if (!this.hr[del[j]] && this.sahip[this.hs[del[j]]] === -1) for (const u of [-1, 1]) { const h = this.izgara[Math.round(this.hx[del[j]] / 10) + u + Math.round(this.hy[del[j]] / 10) * this.gen] ?? -1; if (h >= 0) { const o = this.sahip[this.hs[h]]; if (o >= 0 && o !== p.net[j]) m += 3 } }
        const en = (Math.min(g2, X + EN) - Math.max(g0, X)) / 10; if (g1 < 20) m += en * (g1 < 10 ? 1.6 : 0.8); if (g3 > 190) m += en * (g3 > 200 ? 1.6 : 0.8); if (p.d.w > 40 && !p.d.board) m += en * Math.max(0, Math.min(g3, 160) - Math.max(g1, 50)) * 0.012
        if (p.d.id === 'buton' && (g1 > 105 || g3 < 105)) m += 25 // düğme ortadaki oluğun üstüne oturur
        const sat = this.hy[del[0]]; m += p.d.board ? (g0 - X) * 0.6 + k * 400 + Math.abs(105 - (g1 + g3) / 2) * 0.2 : (g0 - X) * 0.03 + k * 12 + (A.r % 180 || this.hr[del[0]] ? 0 : Math.min(...[70, 140].map(v => Math.abs(sat - v))) * 0.08); es.push({ a, x, y, del: [...del], m })
      } })
    es.sort((q, w) => q.m - w.m); let kez = 0
    for (const e of es) { const g = p.adaylar[e.a].o, kap: number[] = [], S = new Set(e.del); let ok = true; for (let h = 0; h < this.hx.length; h++) if (this.hx[h] > e.x + g[0] && this.hx[h] < e.x + g[2] && this.hy[h] > e.y + g[1] && this.hy[h] < e.y + g[3] && !S.has(h)) { if (this.dolu[h] >= 0) { ok = false; break } kap.push(h) }
      if (!ok) continue; this.koy(i, p, e.a, e.x, e.y, e.del, kap); const etki = new Set(p.net.filter((_, j) => cok[j])); for (const h of kap) { const o = this.sahip[this.hs[h]]; if (o >= 0 && !this.hr[h]) etki.add(o) } if ([...etki].every(n => this.uclar[n].size < 2 || this.yeter(n))) return true; this.kaldir(p); if (++kez > 4000) break }
    return false
  }
  yerlestir(ic: Parca[]): boolean {
    for (const p of ic) p.yer = null; const sol = new Set(ic.filter(p => p.sabit === undefined)), kom = (p: Parca) => p.net.reduce((s, n) => s + (this.uclar[n].size > 1 && this.P.some(q => q.yer && q.net.includes(n)) ? this.ray.size && [...this.ray.values()].includes(n) ? 0.3 : 1 : 0), 0), agir = (p: Parca) => (p.d.board ? 1e6 : 0) + (p.d.pins.length > 4 ? 1e5 : 0) + p.d.pins.length * 10, sira: Parca[] = []
    for (const p of ic) if (p.sabit !== undefined && !this.enIyi(p)) return false
    while (sol.size) { let b: Parca | null = null, bs = -1; for (const p of sol) { const s = agir(p) >= 1e5 ? agir(p) : kom(p) * 1000 + agir(p); if (s > bs) { bs = s; b = p } } sol.delete(b!); if (!this.enIyi(b!)) return false; sira.push(b!) }
    for (let t = 0; t < (ic.length > 60 ? 1 : 2); t++) for (const p of sira) { const e = p.yer!, i = this.P.indexOf(p); this.kaldir(p); if (!this.enIyi(p)) this.koy(i, p, e.a, e.x, e.y, e.del, e.kap) }
    return true
  }
  /** Öbekleri kısa kablolarla ağaç biçiminde bağlar; her delik ve her uç bir kablo alır. Yer kalmazsa null */
  telle(nl: Netlist, dis: Parca[], yazili: Set<string>, yer: Map<string, Comp> | null): Tel[] | null {
    const T: Tel[] = [], bosSerit = new Set(this.seritler.map((_, s) => s).filter(s => this.sahip[s] === -1 && this.bosSay(s) === 5))
    for (const n of nl.nets) {
      const tn = this.tohum.filter(t => t.n === n.id); for (const t of tn) T.push([t.u, t.v, n.id])
      if (this.uclar[n.id].size < 2) continue; const O = this.obek(n.id), K: Kume[] = [], raylar = this.seritler.map((_, s) => s).filter(s => this.hr[this.seritler[s][0]] && this.sahip[s] === n.id)
      for (const o of O) K.push({ del: [...o.s].flatMap(s => this.seritler[s].filter(h => this.bos(h))), uc: [], ray: [...o.s].some(s => this.hr[this.seritler[s][0]]) })
      const dk = new Map<string, Kume>(), tk = new Set(tn.flatMap(t => t.k)), tu = new Set(tn.flatMap(t => [t.u, t.v]).flatMap(q => typeof q === 'number' ? [] : [q.c + '.' + q.p])); O.forEach((o, i) => { for (const k of o.k) dk.set(k, K[i]) }); for (const p of dis) p.net.forEach((m, j) => { if (m !== n.id) return; let k = dk.get(p.key[j]); if (!k) { dk.set(p.key[j], k = { del: [], uc: [], ray: false }); K.push(k) } const q = p.d.pins[j], c = yer?.get(p.c.id); if (tu.has(p.c.id + '.' + q.n) || tk.has(p.key[j]) && (n.gnd || n.volt) && !p.d.board && q.t !== 'pwr') return; let x, y; if (c) { const r = rotPt(q.x, q.y, p.d, c.rot); x = c.x + r[0]; y = c.y + r[1] } k.uc.push({ c: p.c.id, p: q.n, x, y, ceza: !p.d.board && !yazili.has(p.c.id + '.' + q.n) || q.t === 'io' && !yazili.has(p.c.id + '.' + q.n) ? 60 : 0, tek: (n.gnd || n.volt) && !p.d.board && q.t !== 'pwr' ? p.key[j] : undefined }) })
      if (K.length < 2) continue
      if (raylar.length && (K.length >= 3 || K.some(k => k.ray))) { // yakındaki rayları devreye al
        const dolu = new Set(O.flatMap(o => [...o.s])), oy = new Map<number, number>(), uz = (k: Kume, s: number) => Math.min(...k.del.flatMap(h => this.seritler[s].filter(q => this.bos(q)).map(q => Math.abs(this.hx[h] - this.hx[q]) + Math.abs(this.hy[h] - this.hy[q]))))
        for (const k of K) if (!k.ray && k.del.length) { let b = -1, bu = 1e9; for (const s of raylar) { const u = uz(k, s); if (u < bu) { bu = u; b = s } } if (b >= 0) oy.set(b, (oy.get(b) ?? 0) + 1) }
        const L = [...oy].sort((a, b) => b[1] - a[1]).filter(([s, v], i) => !dolu.has(s) && (v > 1 || !i && !K.some(k => k.ray))).map(q => q[0]); if (!L.length && !K.some(k => k.ray)) { const s = raylar.find(s => this.bosSay(s) > 3); if (s !== undefined) L.push(s) }
        for (const s of L) K.push({ del: this.seritler[s].filter(h => this.bos(h)), uc: [], ray: true })
      }
      const rayVar = K.some(k => k.ray), kapasite = (k: Kume) => k.del.length + k.uc.filter(u => !u.tek).length + new Set(k.uc.flatMap(u => u.tek ?? [])).size, kul = (u: Kume['uc'][0]) => [e0, e1].some(q => typeof q !== 'number' && q && (q === u || !!u.tek && (q as Kume['uc'][0]).tek === u.tek)); let e0: Uc | null = null, e1: Uc | null = null
      while (K.length > 1) {
        let b: { i: number; j: number; u: Uc; v: Uc; m: number } | null = null
        for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
          const A = K[i], B = K[j]; if (!kapasite(A) || !kapasite(B) || K.length > 2 && kapasite(A) + kapasite(B) < 3) continue
          const bak = (u: Uc, v: Uc, m: number) => { if (!b || m < b.m) b = { i, j, u, v, m } }
          for (const h of A.del) for (const q of B.del) { const dx = Math.abs(this.hx[h] - this.hx[q]), dy = Math.abs(this.hy[h] - this.hy[q]), rr = this.hr[h] && this.hr[q]; bak(h, q, dx + dy + (dx && dy ? 12 : 0) + (rayVar && !this.hr[h] && !this.hr[q] ? 60 : 0) + (rr ? Math.min(this.hx[h] % (EN + ARA), EN - 10 - this.hx[h] % (EN + ARA)) * 0.1 : 0)) }
          for (const [X, Y] of [[A, B], [B, A]]) for (const u of X.uc) for (const h of Y.del) { const m = u.x === undefined ? 150 + Math.min(this.hx[h], 100) * 0.01 : Math.abs(u.x - this.hx[h]) + Math.abs(u.y! - this.hy[h]); bak(u, h, m + u.ceza + (rayVar && !this.hr[h] ? 60 : 0)) }
          for (const u of A.uc) for (const v of B.uc) bak(u, v, (u.x === undefined || v.x === undefined ? 200 : Math.abs(u.x - v.x) + Math.abs(u.y! - v.y!)) + u.ceza + v.ceza + (rayVar ? 200 : 0))
        }
        if (!b) { // dağıtım için boş bir sütun aç
          let s = -1, m = 1e9; const X = K.flatMap(k => k.del.map(h => this.hx[h])), or = X.length ? X.reduce((a, v) => a + v, 0) / X.length : 150; for (const q of bosSerit) { const u = Math.abs(this.hx[this.seritler[q][0]] - or); if (u < m) { m = u; s = q } } if (s < 0 || K.filter(k => kapasite(k)).length < K.length) return null
          bosSerit.delete(s); K.push({ del: [...this.seritler[s]], uc: [], ray: false }); continue
        }
        const e = b as { i: number; j: number; u: Uc; v: Uc; m: number }, A = K[e.i], B = K[e.j]; T.push([e.u, e.v, n.id]); e0 = e.u; e1 = e.v; K.splice(e.j, 1); K[e.i] = { del: [...A.del, ...B.del].filter(h => h !== e.u && h !== e.v), uc: [...A.uc, ...B.uc].filter(u => !kul(u)), ray: A.ray || B.ray }
      }
    }
    return T
  }
}
/** Kurulan devrenin bağlantı listesi asıl devreninkiyle birebir aynı mı, her delikte tek uç mu var */
export function tahtaSina(cc: Circuit, nl: Netlist, T: Tahta): string | null {
  const a = new Map<number, number>(), b = new Map<number, number>()
  for (const c of cc.comps) if (c.type !== 'breadboard') for (const p of cc.defs.get(c.id)!.pins) { const x = nl.at(c.id, p.n), y = T.nl.at(c.id, p.n); if (y < 0) return `${c.id}.${p.n} yerleştirilmemiş`; if ((a.get(x) ?? y) !== y) return `${c.id}.${p.n} kopuk`; if ((b.get(y) ?? x) !== x) return `${c.id}.${p.n} kısa devre`; a.set(x, y); b.set(y, x) }
  const dolu = new Set<string>(); for (const c of T.cc.comps) if (T.govde.has(c.id)) { const d = T.cc.defs.get(c.id)!; for (const p of d.pins) { const [x, y] = rotPt(p.x, p.y, d, c.rot), k = (c.x + x) + ',' + (c.y + y); if (dolu.has(k)) return `${c.id}.${p.n} deliği dolu`; dolu.add(k) } }
  for (const w of T.cc.wires) for (const e of [w.a, w.b]) { const i = T.tahtalar.indexOf(e.c), q = i < 0 ? null : TAHTA.pins.find(p => p.n === e.p)!, k = q ? (i * (EN + ARA) + q.x) + ',' + q.y : e.c + '.' + e.p; if (dolu.has(k)) return `${e.c}.${e.p} deliği dolu`; dolu.add(k); if (q) for (const g of T.govde.values()) if (i * (EN + ARA) + q.x > g[0] && i * (EN + ARA) + q.x < g[2] && q.y > g[1] && q.y < g[3]) return `${e.c}.${e.p} deliğinin üstü kapalı` }
  return null
}
/** Delik adı: kullanıcının tahtada okuduğu biçimde */
export const delikAd = (p: string, tahta = 0) => { const m = p.match(/^(ust|alt)([+-])(\d+)$/); return (tahta ? `${tahta}. tahta ` : '') + (m ? m[1] === 'ust' ? m[2] === '-' ? 'üst − rayı' : 'üst + rayı' : m[2] === '-' ? 'alt − rayı' : 'alt + rayı' : p) }
function anlat(T: Tahta, cc: Circuit, nl: Netlist, ic: Parca[], dis: Parca[], teller: Tel[], G: ReturnType<typeof gucHesapla>) {
  const cokT = T.tahtalar.length > 1, no = (h: number) => cokT ? Math.floor(h / ND) + 1 : 0, del = (h: number) => delikAd(TAHTA.pins[h % ND].n),  ad = (d: PartDef, p: string) => p.replace(/\.\d+$/, '')
  for (const p of [...ic].sort((a, b) => Number(!!b.d.board) - Number(!!a.d.board) || a.yer!.g[0] - b.yer!.g[0])) {
    const { d, c } = p, y = p.yer!, a = p.adaylar[y.a], sag = a.r === 180 || a.r === 270, v = c.props.deger !== undefined ? fmtVal(c.props.deger, d.props.deger?.birim ?? '') : c.props.renk ?? '', H = y.del.map(del); let metin: string, not = ''
    if (d.board) { const n = d.pins[0]; metin = `${ad(d, n.n)} pini ${H[0]}, ${ad(d, d.pins.at(-1)!.n)} pini ${H.at(-1)} deliğine gelir`; not = a.r === a.b.rot[0] ? 'USB ucu solda' : 'USB ucu sağda' }
    else if (d.kat === 'Entegreler') { metin = `1. pin (${d.pins[0].n}) ${H[0]} deliğine gelir`; not = sag ? 'Çentik sağda, gövde ortadaki oluğun üstünde' : 'Çentik solda, gövde ortadaki oluğun üstünde' }
    else if (d.id === 'led' || d.id === 'ir-led') metin = `Uzun bacak (+) ${H[0]}, kısa bacak (−) ${H[1]}`
    else if (d.id === 'elektrolitik') { metin = `+ bacak ${H[0]}, − bacak ${H[1]}`; not = 'Gövdedeki açık renkli şerit − bacağı gösterir' }
    else if (/^(diyot|zener|schottky)$/.test(d.id)) { metin = `A ${H[0]}, K ${H[1]}`; not = 'Çizgili uç K (katot) ucudur' }
    else if (d.id === 'buton') { metin = `${H[0]}, ${H[1]}, ${H[2]} ve ${H[3]}`; if (y.g[1] < 105 && y.g[3] > 105) not = 'Ortadaki oluğun üstüne oturur' }
    else if (d.pins.length === 2 && /^[12]$/.test(d.pins[0].n)) metin = `${H[0]} ile ${H[1]} arası, yönü fark etmez`
    else metin = d.pins.length <= 5 ? d.pins.map((q, i) => `${ad(d, q.n)} ${H[i]}`).join(', ') : `${d.pins[0].n} ${H[0]}, ${d.pins.at(-1)!.n} ${H.at(-1)}`
    T.adimlar.push({ tur: 'parca', ad: c.id, metin: cokT ? `${no(y.del[0])}. tahta: ${metin}` : metin, not: not || undefined, comps: [c.id], renk: String(v) || undefined })
  }
  const disi = (c: string) => { const d = cc.defs.get(c)!; return /^arduino-(uno|mega)/.test(d.id) || DISI.has(d.id) }, uc = (u: Uc, t = 0) => typeof u === 'number' ? delikAd(TAHTA.pins[u % ND].n, t) : `${u.c}.${ad(cc.defs.get(u.c)!, u.p)}`
  teller.forEach(([a0, b0, n], i) => { const [a, b] = typeof a0 === 'number' && typeof b0 !== 'number' ? [b0, a0] : [a0, b0], fe = [a, b].filter(u => typeof u !== 'number' && !disi(u.c)).length; T.uclar[fe === 2 ? 'dd' : fe ? 'ed' : 'ee']++; T.adimlar.push({ tur: 'kablo', ad: nl.nets[n].gnd ? 'GND' : nl.nets[n].volt ? nl.nets[n].name : '', metin: typeof a === 'number' && typeof b === 'number' && no(a) === no(b) ? (cokT ? `${no(a)}. tahta: ` : '') + `${uc(a)} → ${uc(b)}` : `${uc(a, typeof a === 'number' ? no(a) : 0)} → ${uc(b, typeof b === 'number' ? no(b) : 0)}`, comps: [a, b].filter(u => typeof u !== 'number').map(u => (u as any).c), kablo: i, renk: T.cc.wires[i].color }) })
  const kul = new Set(teller.filter(t => typeof t[0] === 'number' || typeof t[1] === 'number').map(t => t[2])); for (const p of ic) p.net.forEach(n => nl.nets[n].pins.length > 1 && kul.add(n))
  for (const n of kul) { const A = G.net.get(n) ?? 0; if (A > 1) T.notlar.push(`${nl.nets[n].name} hattından ${A.toFixed(1).replace('.', ',')} A geçebilir; breadboard yaklaşık 1 A taşır. Bu hattı kalın kablo ve klemensle bağla.`) }
  const smd = ic.filter(p => !['delikli', 'modul', 'pin', 'klemens', 'pot16', 'undefined'].includes(String(p.c.props.kilif))).map(p => p.c.id); if (smd.length) T.notlar.push(`${smd.join(', ')} için yüzey montaj kılıfı seçili; breadboard'a delikli olanı takılır.`)
  void dis
}
