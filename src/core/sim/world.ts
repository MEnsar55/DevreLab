import type { Circuit, Comp, Diag, PartDef } from '../types'
import { buildNets, type Netlist } from '../netlist'
import { findPin } from '../dsl'
import { Solver } from './solver'
import { DEVICES } from './devices'
import type { Compiled } from '../mcu/codegen'
import { derle } from '../mcu/derle'
import { Sketch } from '../mcu/runtime'
import { Telefon } from './telsiz'

export interface AgYanit { status: number; body: string; err?: string }
export interface AgIstek { method: string; url: string; headers: Record<string, string>; body: string }
/** Benzetilen Wi-Fi ağı. sanal: bağlanır ama internet yok; internet: bilgisayarın bağlantısı; yok: ağ bulunamaz */
export interface Ag { mod: 'sanal' | 'internet' | 'yok'; iste?: (r: AgIstek) => Promise<AgYanit>; gunluk: { t: number; c: string; method: string; url: string; status: number }[]; taklit: { parca: string; status: number; body: string }[] }
export interface WebIstek { method: string; path: string; body: string; cevap: (status: number, tur: string, body: string, bas: Record<string, string>) => void }
export interface Dev {
  stamp?(s: Solver, h: number): void       // h: saniye; her Newton adımında çağrılır
  nl?: boolean; dyn?: boolean
  accept?(h: number): void                 // zaman adımı kabul edildi (saniye)
  acc?(us: number): void                   // çözüm bu süre boyunca geçerliydi
  logic?(): boolean | void                 // çözüm sonrası; true → yeniden çöz
  frame?(us: number): void                 // arayüz karesi sonu
  kala?(h: number): number                 // bu gidişle bir eşiğin geçilmesine kalan süre (us); adım ona göre kısalır
  i2c?: { addr: number; sda: number; scl: number; ok: () => boolean; rx: (b: number[]) => void; tx?: (n: number) => number[] }
  /** I2C çoklayıcının seçili kolları */ i2cKol?: () => [number, number][]
  burst?(kind: string, node: number, data: any): boolean
}
/** Seri hattı dinleyen uç. seviye: alıcı pinin o an okuduğu mantık düzeyi, belirsizse -1 */
export interface SeriUc { ad: string; dev?: boolean; rx: number; tx: number; seviye: () => number; hiz: () => number; al: (s: string, baud: number, kim: string) => void }
export interface Ctx { c: Comp; def: PartDef; w: World; n: (p: string) => number; inp: (k: string) => any; view: any; v: (a: number, b: number) => number }
/** Kart: GPIO durumu + besleme */
export class BoardPins {
  mode = new Map<number, number>(); level = new Map<number, number>(); pwm = new Map<number, { per: number; hi: number; id: number }>(); dac = new Map<number, number>(); node = new Map<number, number>(); last = new Map<number, number>()
  gnd = -1; v5 = -1; v33 = -1; vin = -1; powered = true; tripped = false; sketch: Sketch | null = null; cur = new Map<number, number>()
  constructor(public c: Comp, public def: PartDef) { }
  get b() { return this.def.board! }
}
const R_OUT = 1 / 25, R_PU = 1 / 35000
export class World {
  t = 0; nl: Netlist; s: Solver; devs: Dev[] = []; boards: BoardPins[] = []; views = new Map<string, any>(); inputs: Record<string, Record<string, any>>
  diags: Diag[] = []; private dk = new Set<string>(); nodeOf: Int32Array; names: string[] = []
  dyn = false; nl_ = false; private dt = 50; private dtMax = 500; dirty = true; private q: { t: number; f: () => void }[] = []
  tel = new Telefon(this); /** Seri konuşan modüllerin alıcıları */ seriUclar: SeriUc[] = []; private hatlar = new Map<string, { t: number; l: SeriUc[] }>()
  /** Arayüz verirse kameranın gördüğü gerçek görüntü */ kamera?: (kart: string, w: number, h: number, t: number) => Uint8ClampedArray | null
  ag: Ag = { mod: 'sanal', gunluk: [], taklit: [] }; web = new Map<string, WebIstek[]>(); webSon: { status: number; tur: string; body: string } | null = null
  serial = new Map<string, string>(); compiled = new Map<string, Compiled>(); solves = 0; paused = false; stopAt: { c: string; line: number } | null = null; onSample: ((t: number) => void) | null = null; private ref = -1; burnt = new Set<string>()
  constructor(public cc: Circuit, codes: Record<string, string>, inputs: Record<string, Record<string, any>> = {}) {
    this.inputs = inputs; const nl = this.nl = buildNets(cc); this.nodeOf = new Int32Array(nl.nets.length).fill(-1)
    const active = cc.comps.filter(c => c.type !== 'breadboard'); let k = 0
    for (const n of nl.nets) { const r = n.pins.filter(p => cc.defs.get(p.c)!.id !== 'breadboard'); const cs = new Set(r.map(p => p.c + (p.p.g ?? p.p.n))); if (cs.size > 1 || r.some(p => p.p.t === 'gnd' || p.p.t === 'pwr')) { this.nodeOf[n.id] = k++; this.names.push(n.name) } }
    this.s = new Solver(k)
    for (const c of active) {
      const def = cc.defs.get(c.id)!, view: any = {}; this.views.set(c.id, view)
      const n = (p: string) => { const q = findPin(def, p); return q ? this.nodeOf[nl.at(c.id, q.n)] : -1 }
      const inp = (k: string) => this.inputs[c.id]?.[k] ?? def.inputs?.find(i => i.k === k)?.def
      if (def.board) this.mkBoard(c, def, n, codes, view)
      const f = DEVICES[def.model ?? def.id] ?? (def.behav ? DEVICES._ozel : undefined); const d = f?.({ c, def, w: this, n, inp, view, v: (a, b) => this.s.v(a) - this.s.v(b) }); if (d) this.devs.push(d)
    }
    this.dyn = this.devs.some(d => d.dyn); this.nl_ = this.devs.some(d => d.nl)
    this.ref = this.boards[0]?.gnd ?? -1; if (this.ref < 0) { const g = nl.nets.find(n => n.gnd && this.nodeOf[n.id] >= 0); this.ref = g ? this.nodeOf[g.id] : k ? 0 : -1 }
    this.solveNow(); for (const b of this.boards) b.sketch?.start()
  }
  diag(sev: Diag['sev'], kod: string, comps: string[], msg: string, neden?: string, coz?: string, line?: number) { const k = kod + comps.join() + (line ?? '') + (kod === 'SIM_KOD' ? msg : ''); if (this.dk.has(k)) return; this.dk.add(k); this.diags.push({ sev, kod, comps, msg, neden, coz, line, src: 'sim', t: this.t }) }
  private mkBoard(c: Comp, def: PartDef, n: (p: string) => number, codes: Record<string, string>, view: any) {
    const b = new BoardPins(c, def); for (const p of def.pins) if (p.gpio !== undefined) { const x = n(p.n); if (x >= 0 || !b.node.has(p.gpio)) b.node.set(p.gpio, x) }
    b.gnd = n('GND'); { const q = def.pins.find(p => p.t === 'pwr' && p.v === 5); b.v5 = q ? n(q.n) : -1 } b.v33 = n('3V3'); b.vin = n('VIN'); this.boards.push(b); b.powered = c.props.usb
    const src = codes[c.id] ?? (this.cc.comps.find(q => this.cc.defs.get(q.id)!.board)?.id === c.id ? codes[''] : undefined)
    if (src?.trim()) { const cp = derle(src, def.board!); this.compiled.set(c.id, cp); if (cp.ok) b.sketch = new Sketch(this, b, cp) }
    let i5 = 0, i33 = 0; const G5 = 1 / 0.08, G3 = 1 / 0.15; const self = this, ov = new Map<number, number>()
    const usb = () => c.props.usb && !b.tripped
    this.devs.push({
      stamp(s) {
        const g = b.gnd; if (!b.powered) { for (const x of b.node.values()) s.g(x, g, 1e-7); s.g(b.vin, g, 1e-4); s.g(b.v5, g, 1e-4); return }
        if (b.v5 >= 0 && b.v5 === b.vin ? usb() && s.v(b.v5) - s.v(g) < 5.3 : b.v5 >= 0 && (usb() || s.v(b.vin) - s.v(g) > 6)) s.src(b.v5, g, usb() ? 5 : Math.min(5, s.v(b.vin) - s.v(g) - 1), G5); else s.g(b.v5, g, 0.01)
        s.src(b.v33, g, 3.3, G3); s.g(b.vin, g, 5e-3)
        for (const [p, x] of b.node) { if (x < 0) continue; const m = b.mode.get(p) ?? 0; if (b.dac.has(p)) s.src(x, g, b.dac.get(p)!, 1 / 200); else if (m === 1) s.src(x, g, b.level.get(p) ? b.b.vio : 0, R_OUT); else if (m === 2) s.src(x, g, b.b.vio, R_PU); else if (m === 9) s.g(x, g, R_PU); else s.g(x, g, 1e-8) }
      },
      logic() {
        const s = self.s, vin = s.v(b.vin) - s.v(b.gnd), v5 = s.v(b.v5) - s.v(b.gnd), v3 = s.v(b.v33) - s.v(b.gnd), was = b.powered
        b.powered = usb() || (b.vin >= 0 && vin > (b.b.fam === 'avr' ? 6 : 4.2)) || (b.v5 >= 0 && !b.powered && v5 > 4.2) || (b.powered && b.v5 >= 0 && v5 > 4) || (b.b.vio === 3.3 && b.v33 >= 0 && !b.powered && v3 > 2.9)
        if (b.powered) { b.sketch?.irq() }
        if (was !== b.powered) { if (b.powered) b.sketch?.start(); return true }
        return false
      },
      acc(us) {
        const s = self.s; if (!b.powered) return; const g = s.v(b.gnd)
        if (b.v5 >= 0 && usb()) { const i = (5 - (s.v(b.v5) - g)) * G5; i5 += (i - i5) * Math.min(1, us / 20000); const piV = b.b.fam === 'rpi' ? 2.5 : 1; if (i5 > 0.9 * piV) { b.tripped = true; self.dirty = true; self.diag('hata', 'KISA_DEVRE', [c.id], `${c.id} 5V hattından ${(i5 * 1000).toFixed(0)} mA çekiliyor; USB sigortası attı.`, '5V ile GND arasında çok düşük direnç var. Gerçekte USB portu kapanır ya da kart ısınır.', '5V hattına bağlı parçaları ve kutup yönlerini kontrol et; motorları ayrı güç kaynağından besle.') } else if (i5 > 0.5 * piV) self.diag('uyari', 'ASIRI_AKIM', [c.id], `${c.id} 5V hattından ${(i5 * 1000).toFixed(0)} mA çekiliyor (sınır ${500 * piV} mA).`, 'USB portu bu akımı güvenle veremez, kart yeniden başlayabilir.', 'Motor, servo ve LED şeritlerini harici kaynaktan besle; GND hatlarını birleştir.') }
        if (b.v33 >= 0) { const i = (3.3 - (s.v(b.v33) - g)) * G3, lim = b.b.fam === 'avr' ? 0.05 : 0.5; i33 += (i - i33) * Math.min(1, us / 20000); if (i33 > lim) self.diag(i33 > lim * 3 ? 'hata' : 'uyari', 'ASIRI_AKIM_3V3', [c.id], `${c.id} 3V3 hattından ${(i33 * 1000).toFixed(0)} mA çekiliyor (sınır ${lim * 1000} mA).`, 'Karttaki küçük regülatör bu yükü kaldıramaz.', 'Yükü 5V hattına veya ayrı bir kaynağa taşı.') }
        for (const [p, x] of b.node) { if (x < 0) continue; const m = b.mode.get(p) ?? 0, v = s.v(x) - g; let i = 0; if (m === 1 && !b.dac.has(p)) i = ((b.level.get(p) ? b.b.vio : 0) - v) * R_OUT; const a = (b.cur.get(p) ?? 0) + (Math.abs(i) - (b.cur.get(p) ?? 0)) * Math.min(1, us / 5000); b.cur.set(p, a)
          const nm = self.pname(b, p)
          if (a > b.b.maxMa / 1000) self.diag(a > b.b.maxMa / 500 ? 'hata' : 'uyari', 'PIN_AKIMI', [c.id, nm], `${c.id}.${nm} pininden ${(a * 1000).toFixed(0)} mA geçiyor (sınır ${b.b.maxMa} mA).`, 'Bu akım mikrodenetleyicinin pinini kalıcı olarak bozabilir.', 'LED ise seri direnç ekle (220 Ω). Motor veya röle ise transistör ya da sürücü kullan.')
          const over = m !== 1 && v > b.b.vio + 0.6 ? (ov.get(p) ?? 0) + us : 0; ov.set(p, over); if (over > 20) self.diag('hata', 'ASIRI_GERILIM', [c.id, nm], `${c.id}.${nm} pinine ${v.toFixed(1)} V geliyor; bu kart en fazla ${b.b.vio} V kaldırır.`, 'Pin ve büyük olasılıkla kart bozulur.', 'Gerilim bölücü (ör. 1k + 2k) veya seviye dönüştürücü kullan.') }
      },
      frame() { view.i5 = i5; view.on = b.powered; const L = b.b.led, fl = b.b.flas; if (fl !== undefined) view.flas = b.powered && b.mode.get(fl) === 1 ? b.pwm.has(fl) ? b.pwm.get(fl)!.hi / b.pwm.get(fl)!.per : b.level.get(fl) ? 1 : 0 : 0; view.led = b.powered && L !== undefined ? (b.mode.get(L) === 1 ? (b.pwm.has(L) ? b.pwm.get(L)!.hi / b.pwm.get(L)!.per : b.level.get(L) ? 1 : 0) : 0) : 0; if (b.powered && b.b.ledTers && b.mode.get(L!) === 1) view.led = 1 - view.led; view.line = b.sketch?.R.line },
    })
  }
  pname(b: BoardPins, g: number) { return b.def.pins.find(p => p.gpio === g)?.n ?? 'GPIO' + g }
  at(t: number, f: () => void) { const q = this.q; let i = q.length; while (i && q[i - 1].t > t) i--; q.splice(i, 0, { t, f }); for (const b of this.boards) b.sketch?.shrink(t) }
  /** Değişken adımlı BDF2 katsayıları. Ani değişimden sonraki ilk adımda (r = 0) geri Euler'e iner. dx/dt ≈ (a·x − b·x₀ + c·x₁)/h */
  bdf = { a: 1, b: 1, c: 0 }; private hOnce = 0; private sicrama = true
  private katsayi(r: number) { const q = this.bdf; q.a = (1 + 2 * r) / (1 + r); q.b = 1 + r; q.c = r * r / (1 + r) }
  private newton(h: number): boolean {
    const s = this.s; if (!s.n) return true
    for (const gx of [0, 1e-4, 1e-2]) {
      if (gx) { /* zor yakınsayan devre: önce kolaylaştırılmış hâlini çöz */ for (let i = 0; i < 80; i++) if (this.iter(h, gx) < 1e-3) break; }
      for (let i = 0; i < (this.nl_ ? 100 : 2); i++) { const e = this.iter(h, 0); if (e < 1e-5 || (!this.nl_ && i)) return true; if (e === Infinity) break }
      if (!this.nl_) return true
    }
    this.diag('uyari', 'YAKINSAMA', [], 'Devre denklemi bu anda tam çözülemedi; sonuçlar yaklaşık olabilir.', 'Kısa devre veya çok hızlı geri besleme olabilir.'); return false
  }
  private iter(h: number, gx: number): number { const s = this.s; s.clear(1e-10 + gx); s.limited = false; s.g0(this.ref, 10); for (const d of this.devs) d.stamp?.(s, h); this.solves++; if (!s.solve()) return Infinity; let e = 0; const o = s.out, x = s.x; for (let i = 0; i < s.n; i++) { const d = Math.abs(o[i] - x[i]); if (d > e) e = d; x[i] = o[i] } return s.limited ? Math.max(e, 1) : e }
  /** Zaman ilerlemeden yeni duruma otur (dijital değişimler) */
  solveNow() {
    this.dirty = false; this.sicrama = true; this.katsayi(0)
    for (let k = 0; k < 40; k++) { this.newton(1e-8); let ch = false; for (const d of this.devs) if (d.logic?.()) ch = true; if (!ch && !this.dirty) { this.onSample?.(this.t); return } this.dirty = false }
  }
  advance(to: number) {
    if (this.dirty) this.solveNow()
    if (to <= this.t) return
    if (!this.dyn) { const d = to - this.t; for (const x of this.devs) x.acc?.(d); this.t = to; if (this.dirty) this.solveNow(); return }
    const s = this.s, prev = new Float64Array(s.n)
    while (this.t < to - 1e-6) {
      // sona küçücük bir artık adım bırakma; büyürken en çok iki katına çık, daha hızlı büyümek gerekirse kısa bir geri Euler adımı at
      const kalan = to - this.t; let h = kalan <= this.dt ? kalan : kalan < 2 * this.dt ? kalan / 2 : this.dt, q = this.sicrama || !this.hOnce ? 0 : h / this.hOnce
      if (q > 2) { const u = Math.min(h, this.dt / 8); if (u > 2 * this.hOnce) { h = u; q = 0 } else { h = Math.min(h, 2 * this.hOnce); q = h / this.hOnce } }
      prev.set(s.x); this.katsayi(q); this.newton(h * 1e-6)
      let m = 0; for (let i = 0; i < s.n; i++) m = Math.max(m, Math.abs(s.x[i] - prev[i]))
      if (m > (this.sicrama ? 0.05 : 0.2) && h > 1) { s.x.set(prev); this.dt = Math.max(1, h / 3); continue }
      this.hOnce = h; this.sicrama = false
      for (const x of this.devs) x.accept?.(h * 1e-6)
      this.t += h; for (const x of this.devs) x.acc?.(h)
      if (m < 0.07) this.dt = Math.min(this.dtMax, Math.max(this.dt, h) * 1.5)
      let ch = this.dirty; for (const x of this.devs) if (x.logic?.()) ch = true
      if (ch) this.solveNow(); else this.onSample?.(this.t)
      for (const x of this.devs) if (x.kala) { const k = x.kala(h); if (k < this.dt * 1.4) this.dt = Math.max(0.5, k * 0.75) }
    }
    this.t = to
  }
  /** us kadar benzetim süresi çalıştırır; budgetMs dolarsa erken döner. */
  run(us: number, budgetMs = Infinity): number {
    const t0 = this.t, end = t0 + us, w0 = budgetMs < Infinity ? performance.now() : 0; let k = 0
    while (this.t < end && !this.paused) {
      const lim = Math.min(end, this.t + (this.boards.length > 1 ? 100 : 1000), this.q[0]?.t ?? Infinity)
      if (lim > this.t) { for (const b of this.boards) if (b.sketch && b.powered) b.sketch.run(lim); if (this.paused) break; this.advance(Math.min(lim, this.q[0]?.t ?? lim)) }
      while (this.q.length && this.q[0].t <= this.t + 1e-6) this.q.shift()!.f()
      if (this.dirty) this.solveNow()
      if (budgetMs < Infinity && (++k & 7) === 0 && performance.now() - w0 > budgetMs) break
    }
    const d = this.t - t0; if (d > 0) for (const x of this.devs) x.frame?.(d); return d
  }
  /** Tek kartın eşzamanlı (yield'siz) ölçümü için: olayları işleterek verilen ana ilerler */
  adimla(to: number) { while (this.t < to) { const e = this.q[0]?.t ?? Infinity; this.advance(Math.min(to, Math.max(this.t, e))); while (this.q.length && this.q[0].t <= this.t + 1e-6) this.q.shift()!.f(); if (this.dirty) this.solveNow(); if (e === Infinity) break } }
  setInput(c: string, k: string, v: any) { (this.inputs[c] ??= {})[k] = v; this.hatlar.clear(); this.dirty = true }
  // ---- kart arabirimi
  setPin(b: BoardPins, g: number, mode: number | null, level: number | null) {
    const om = b.mode.get(g) ?? 0, ol = b.level.get(g) ?? 0; if (mode !== null) b.mode.set(g, mode); if (level !== null) b.level.set(g, level)
    if ((b.node.get(g) ?? -1) >= 0 && ((mode !== null && mode !== om) || (level !== null && level !== ol && (b.mode.get(g) ?? 0) === 1))) this.dirty = true
  }
  setPwm(b: BoardPins, g: number, per: number, hi: number) {
    const o = b.pwm.get(g); if (o && o.per === per && o.hi === hi) return; if (o) o.id = -1; b.pwm.delete(g)
    if (hi <= 0 || hi >= per) { this.setPin(b, g, 1, hi > 0 ? 1 : 0); return }
    const p = { per, hi, id: 1 }; b.pwm.set(g, p); b.mode.set(g, 1); let up = true
    const edge = (t: number) => { if (p.id < 0) return; this.setPin(b, g, null, up ? 1 : 0); const n = t + (up ? p.hi : p.per - p.hi); up = !up; this.at(n, () => edge(n)) }
    if ((b.node.get(g) ?? -1) < 0) { b.level.set(g, 1); return }
    edge(this.t)
  }
  stopPwm(b: BoardPins, g: number) { const o = b.pwm.get(g); if (o) { o.id = -1; b.pwm.delete(g) } }
  floating(node: number) { return node < 0 || this.s.diag[node] < 3e-7 }
  readV(b: BoardPins, g: number) { const x = b.node.get(g) ?? -1; if (x < 0) return NaN; return this.s.v(x) - this.s.v(b.gnd) }
  readD(b: BoardPins, g: number): number {
    const x = b.node.get(g) ?? -1, m = b.mode.get(g) ?? 0
    if (m === 1) return b.level.get(g) ?? 0
    if (x < 0) { if (m === 2) return 1; if (m === 9) return 0; return this.float(b, g) }
    if (m === 0 && this.floating(x)) return this.float(b, g)
    const v = this.readV(b, g) / b.b.vio, r = v > 0.6 ? 1 : v < 0.3 ? 0 : b.last.get(g) ?? 0; b.last.set(g, r); return r
  }
  private float(b: BoardPins, g: number) { const n = this.pname(b, g); this.diag('uyari', 'BOSTA_GIRIS', [b.c.id, n], `${b.c.id}.${n} girişi boşta: okunan değer rastgele.`, 'Buton basılı değilken pin hiçbir yere bağlı değilse havadaki gürültüyü okur.', b.b.inOnly(g) ? 'Bu pinde dahili direnç yok; 10k direnç ile GND veya 3V3 hattına bağla.' : b.sketch?.cp.py ? `Dahili direnci aç (Pin.PULL_UP, pull_up_down=GPIO.PUD_UP ya da gpiozero Button) veya 10k direnç kullan.` : `pinMode(..., INPUT_PULLUP) kullan ya da 10k direnç ile GND'ye bağla.`); return Math.random() < 0.5 ? 1 : 0 }
  /** Karttan görülen I2C hatları: asıl hat ve çoklayıcıların açık kolları */
  i2cHat(a: number, c: number): [number, number][] { const o: [number, number][] = [[a, c]]; for (let i = 0; i < o.length && o.length < 32; i++) for (const d of this.devs) if (d.i2cKol && d.i2c!.sda === o[i][0] && d.i2c!.scl === o[i][1]) for (const k of d.i2cKol()) if (k[0] >= 0 && k[1] >= 0 && !o.some(q => q[0] === k[0])) o.push(k); return o }
  i2cFind(b: BoardPins, sda: number, scl: number, addr: number) {
    const a = b.node.get(sda) ?? -1, c = b.node.get(scl) ?? -1, H = this.i2cHat(a, c); let near: Dev | undefined
    for (const d of this.devs) if (d.i2c) { if (a >= 0 && H.some(q => d.i2c!.sda === q[0] && d.i2c!.scl === q[1])) { if (d.i2c.addr === addr) return d.i2c.ok() ? d.i2c : null; near = d } else if (a >= 0 && c >= 0 && d.i2c.sda === c && d.i2c.scl === a) this.diag('hata', 'I2C_TERS', [b.c.id], 'I2C hatları ters: SDA ile SCL yer değiştirmiş.', undefined, 'SDA → SDA, SCL → SCL olacak şekilde bağla.') }
    this.diag('hata', 'I2C_YOK', [b.c.id, '0x' + addr.toString(16)], `I2C adresi 0x${addr.toString(16).toUpperCase()} yanıt vermiyor.`, near ? `Hatta 0x${near.i2c!.addr.toString(16).toUpperCase()} adresli bir cihaz var.` : `Kart ${this.pname(b, sda)} (SDA) ve ${this.pname(b, scl)} (SCL) pinlerini kullanıyor.`, near ? 'Koddaki adresi değiştir.' : 'SDA, SCL, VCC ve GND bağlantılarını kontrol et.'); return null
  }
  /** Verici ucu dinleyenleri bulur: hat bir LOW bir HIGH yapılır, hangi alıcıların izlediğine bakılır. Böylece araya giren gerilim bölücü,
   *  seviye çevirici ya da transistör kendiliğinden hesaba katılır. Sonuç kısa süre saklanır */
  seriHat(k: string, sur: (v: 0 | 1) => void): SeriUc[] {
    const c = this.hatlar.get(k), H = [...this.seriUclar, ...this.boards.flatMap(b => b.sketch?.R.uarts.filter(u => u.baud).map(u => u.uc) ?? [])]; if (c && this.t - c.t < (c.l.length ? 200000 : 20000) && c.l.every(u => H.includes(u))) return c.l
    sur(0); this.solveNow(); const a = H.map(u => u.seviye()); sur(1); this.solveNow(); const l = H.filter((u, i) => a[i] === 0 && u.seviye() === 1); this.hatlar.set(k, { t: this.t, l }); return l
  }
  seriUnut() { this.hatlar.clear() }
  burst(kind: string, node: number, data: any): boolean { let ok = false; if (node >= 0) for (const d of this.devs) if (d.burst?.(kind, node, data)) ok = true; return ok }
}
