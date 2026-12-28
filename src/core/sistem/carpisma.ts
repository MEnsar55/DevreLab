import type { Circuit, Diag } from '../types'
import { fizikOf } from '../fizik'
import type { Pcb } from '../pcb/pcb'
import { don } from '../pcb/geo'
import { KALINLIK, kartKutulari, milKare } from '../pcb/kart3b'
import { footBox } from '../pcb/pcb'
import { ACIK, GOZ, type AcikTanim } from './aciklik'
import { sinir, type Tri, type V3 } from './ag3'
import { ciftYap, enDerin, muafYaz, nesneYap, tara, zatenIcice, type Aci, type Deger, type Hareket, type Sure } from './tarama'
import { BIRIM_POZ, carp, govdePozlari, ters, uygula, yerPozu, type Poz, type Sistem } from './sistem'
/** Yerel eksenlerinde kutu: merkez + yarı boylar */
export interface Kutu { ad: string; tur: 'kart' | 'parca' | 'bacak' | 'soket'; m: V3; h: V3; tahmin: boolean; sicak: boolean; etiket?: string; /** Kapaktan dışarı çıkabilen ince uç */ mil?: boolean }
/** Kapakta açılması gereken yer: p ortası, ust parçanın üstü */
export interface Acik3 { ad: string; tur: AcikTanim['tur']; p: [number, number]; b: [number, number]; ust: number; dokun?: boolean }
export interface Delik3 { ad: string; p: V3; r: number }
/** Yerleştirilen şeyin (kart ya da parça) gövde kutuları, soketleri ve vida delikleri; başlangıç noktası tabanının ortası */
export interface Cisim { ad: string; kutular: Kutu[]; soketler: Kutu[]; delikler: Delik3[]; taban: number; tahmin: boolean; acik: Acik3[]; /** Dışarıya kablo giden bağlantılar: başlığın ortası, eni ve z'si */ kablo: { ad: string; p: V3; en: number }[]; /** Yönü bilinmeyen sensörler */ goz: string[] }
const kt = (ad: string, tur: Kutu['tur'], a: V3, b: V3, x: Partial<Kutu> = {}): Kutu => ({ ad, tur, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], h: [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2], tahmin: false, sicak: false, ...x })
const PAY = 0.02
/** Yüksek girişlerin (USB-B, güç, USB-A, Ethernet) kartın üst yüzünden ölçülen yeri; alçak olanlarda null */
const girisZ = (id: string, ad: string, gen: number): [number, number] | null => gen >= 15 ? [0, 16.5] : ad === 'DC' || (ad === 'USB' && /^arduino-(uno|mega)$/.test(id)) ? [0.2, 11.4] : null
export function cisimYap(ad: string, cc: Circuit, pcb: Pcb | null): Cisim | null {
  if (ad === 'pcb') {
    if (!pcb) return null; const w = pcb.w / 2, h = pcb.h / 2, soketler: Kutu[] = []
    const K = kartKutulari(pcb, cc).map(k => kt(k.ad, k.tur, [k.x0 - w, k.y0 - h, k.z0], [k.x1 - w, k.y1 - h, k.z1], { tahmin: k.tahmin, sicak: k.sicak, ...(k.mil ? { mil: true } : {}) })), acik: Acik3[] = [], kablo: Cisim['kablo'] = [], goz: string[] = []
    for (const f of pcb.feet) { const q = footBox(f), x = (q.x0 + q.x1) / 2 - w, y = pcb.h - (q.y0 + q.y1) / 2 - h; if (f.ref[0] === 'J') { kablo.push({ ad: f.c, p: [x, y, KALINLIK + 5.5], en: Math.max(f.w, f.h) }); continue } if (f.alt || f.sm) continue; if (GOZ.has(f.type)) goz.push(f.c); const A = ACIK[f.type]; if (A) for (const o of A.yer ?? [[0, 0]]) { const k = don(o[0], o[1], f.rot); acik.push({ ad: f.c, tur: A.tur, p: [x + k[0], y - k[1]], b: f.rot % 180 ? [A.b[1], A.b[0]] : A.b, ust: Math.max(...K.filter(k => k.ad === f.c && k.tur === 'parca').map(k => k.m[2] + k.h[2])), dokun: A.dokun }) } }
    for (const f of pcb.feet) { const d = cc.defs.get(f.c); if (!d) continue
      for (const s of f.giris ?? []) { const q = s.r, a = don(q[0], q[1], f.rot), b = don(q[2], q[3], f.rot), gz = d.board && !f.alt ? girisZ(d.id, s.ad, fizikOf(d).soketler?.find(k => k.ad === s.ad)?.gen ?? 0) : null, z = f.alt ? -10 : KALINLIK + (gz ? 4.1 + gz[0] : d.board ? 3 : 1), zu = gz ? KALINLIK + 4.1 + gz[1] : z + 7
        soketler.push(kt(f.c, 'soket', [f.x + Math.min(a[0], b[0]) - w, pcb.h - f.y - Math.max(a[1], b[1]) - h, z], [f.x + Math.max(a[0], b[0]) - w, pcb.h - f.y - Math.min(a[1], b[1]) - h, zu], { etiket: s.ad })) } }
    return { ad, kutular: K, soketler, delikler: pcb.delikler.map(d => ({ ad, p: [d.x - w, pcb.h - d.y - h, 0], r: d.d / 2 })), taban: 0, tahmin: false, acik, kablo, goz }
  }
  const c = cc.comps.find(q => q.id === ad); if (!c) return null; const F = fizikOf(cc.defs.get(ad)!, c.props), w = F.en / 2, h = F.boy / 2, z = F.yukseklik
  const soketler = (F.soketler ?? []).map(s => { const g = s.gen / 2, x = s.konum - w, y = h - s.konum, q: [number, number, number, number] = s.kenar === 'ust' ? [x - g, h, x + g, h + s.bosluk] : s.kenar === 'alt' ? [x - g, -h - s.bosluk, x + g, -h] : s.kenar === 'sol' ? [-w - s.bosluk, y - g, -w, y + g] : [w, y - g, w + s.bosluk, y + g], gz = girisZ(cc.defs.get(ad)!.id, s.ad ?? '', s.gen); return kt(ad, 'soket', [q[0], q[1], gz ? 1.6 + gz[0] : Math.min(1, z / 4)], [q[2], q[3], gz ? 1.6 + gz[1] : Math.min(z, 9)], { etiket: s.ad }) })
  const A = ACIK[c.type], uc = A?.mil ? Math.max(0, Math.min(A.mil[1], z - 2)) : 0, yer = A?.yer ?? [[0, 0]], th = F.kaynak === 'tahmin'
  return { ad, acik: A ? yer.map(o => ({ ad, tur: A.tur, p: [o[0], -o[1]], b: A.b, ust: z, dokun: A.dokun })) : [], kablo: [], goz: GOZ.has(c.type) ? [ad] : [], kutular: [kt(ad, 'parca', [-w, -h, 0], [w, h, z - uc], { tahmin: th, sicak: !!F.sicak }), ...(uc ? yer.map(o => { const r = milKare(A.mil![0]); return kt(ad, 'parca', [o[0] - r, -o[1] - r, z - uc], [o[0] + r, -o[1] + r, z], { tahmin: th, mil: true }) }) : [])], soketler, delikler: (F.delikler ?? []).map(([x, y, d]) => ({ ad, p: [x - w, h - y, 0], r: d / 2 })), taban: 0, tahmin: F.kaynak === 'tahmin' }
}
/** İki eğik kutu: artı sonuç iç içe geçme derinliği, eksi sonuç aradaki boşluk (mm) */
export function kutuKutu(a: Kutu, A: Poz, b: Kutu, B: Poz): number {
  const ma = uygula(A, a.m), mb = uygula(B, b.m), t: V3 = [mb[0] - ma[0], mb[1] - ma[1], mb[2] - ma[2]], ea = [0, 1, 2].map(i => [A.r[i], A.r[3 + i], A.r[6 + i]] as V3), eb = [0, 1, 2].map(i => [B.r[i], B.r[3 + i], B.r[6 + i]] as V3), nk = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; let m = Infinity
  const bak = (e: V3) => { const L = Math.hypot(...e); if (L < 1e-6) return; let r = 0; for (let i = 0; i < 3; i++) r += a.h[i] * Math.abs(nk(ea[i], e)) + b.h[i] * Math.abs(nk(eb[i], e)); const d = (r - Math.abs(nk(t, e))) / L; if (d < m) m = d }
  ea.forEach(bak); eb.forEach(bak); for (const u of ea) for (const v of eb) bak([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); return m
}
/** Üçgenin noktaya en yakın yeri */
function enYakin(p: V3, t: Tri, i: number): V3 {
  const a: V3 = [t[i], t[i + 1], t[i + 2]], b: V3 = [t[i + 3], t[i + 4], t[i + 5]], c: V3 = [t[i + 6], t[i + 7], t[i + 8]], f = (x: V3, y: V3): V3 => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], nk = (x: V3, y: V3) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], g = (x: V3, u: V3, k: number): V3 => [x[0] + u[0] * k, x[1] + u[1] * k, x[2] + u[2] * k]
  const ab = f(b, a), ac = f(c, a), ap = f(p, a), d1 = nk(ab, ap), d2 = nk(ac, ap); if (d1 <= 0 && d2 <= 0) return a; const bp = f(p, b), d3 = nk(ab, bp), d4 = nk(ac, bp); if (d3 >= 0 && d4 <= d3) return b; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return g(a, ab, d1 / (d1 - d3)); const cp = f(p, c), d5 = nk(ab, cp), d6 = nk(ac, cp); if (d6 >= 0 && d5 <= d6) return c; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return g(a, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return g(b, f(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)); const s = 1 / (va + vb + vc); return g(g(a, ab, vb * s), ac, vc * s)
}
/** Üçgenleri kutu ağacında tutar: büyük gövdelerde yalnız yakındakilere bakılır */
export class Agac {
  s: ReturnType<typeof sinir>; private ix: Int32Array; get dugum() { return this.d } get sira() { return this.ix } private d: { a: V3; b: V3; i: number; n: number; sol?: number; sag?: number }[] = []
  constructor(public t: Tri) { this.s = sinir(t); const n = t.length / 9; this.ix = Int32Array.from({ length: n }, (_, i) => i); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (t[i * 9 + k] + t[i * 9 + 3 + k] + t[i * 9 + 6 + k]) / 3; this.kur(0, n, c) }
  private kur(i: number, n: number, c: Float32Array): number { const a: V3 = [1e9, 1e9, 1e9], b: V3 = [-1e9, -1e9, -1e9], t = this.t; for (let j = i; j < i + n; j++) for (let q = 0; q < 9; q++) { const v = t[this.ix[j] * 9 + q], k = q % 3; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v } const no = this.d.push({ a, b, i, n }) - 1; if (n > 8) { const e = b.map((v, k) => v - a[k]), k = e.indexOf(Math.max(...e)); this.ix.subarray(i, i + n).sort((p, q) => c[p * 3 + k] - c[q * 3 + k]); const m = n >> 1; this.d[no].sol = this.kur(i, m, c); this.d[no].sag = this.kur(i + m, n - m, c) } return no }
  gez(uyar: (a: V3, b: V3) => boolean, f: (i: number) => boolean | void) { const y = [0]; while (y.length) { const d = this.d[y.pop()!]; if (!uyar(d.a, d.b)) continue; if (d.sol !== undefined) y.push(d.sol, d.sag!); else for (let j = d.i; j < d.i + d.n; j++) if (f(this.ix[j] * 9)) return } }
  /** Yüzeyin noktaya en yakın yeri; en uzaklığından yakında yoksa null */
  yakin(p: V3, en = Infinity): V3 | null { const t = this.t; let m = en * en, o: V3 | null = null; this.gez((a, b) => { let d = 0; for (let k = 0; k < 3; k++) { const v = p[k] < a[k] ? a[k] - p[k] : p[k] > b[k] ? p[k] - b[k] : 0; d += v * v } return d < m }, i => { const q = enYakin(p, t, i), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < m) { m = d; o = q } }); return o }
  /** Işının değdiği uzaklıklar (sıralı) */
  isin(o: V3, y: V3, en = Infinity): number[] { const t = this.t, R: number[] = [], g = y.map(v => 1 / (v || 1e-12)); this.gez((a, b) => { let l = 0, h = en; for (let k = 0; k < 3; k++) { let p = (a[k] - 1e-4 - o[k]) * g[k], q = (b[k] + 1e-4 - o[k]) * g[k]; if (p > q) [p, q] = [q, p]; l = Math.max(l, p); h = Math.min(h, q) } return l <= h }, i => { const e1 = [t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], e2 = [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]], p = [y[1] * e2[2] - y[2] * e2[1], y[2] * e2[0] - y[0] * e2[2], y[0] * e2[1] - y[1] * e2[0]], d = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(d) < 1e-9) return; const s = [o[0] - t[i], o[1] - t[i + 1], o[2] - t[i + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / d; if (u < 0 || u > 1) return; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (y[0] * q[0] + y[1] * q[1] + y[2] * q[2]) / d; if (v < 0 || u + v > 1) return; const m = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / d; if (m > 1e-6 && m <= en) R.push(m) }); return R.sort((a, b) => a - b) }
  /** Nokta kapalı ağın dolu malzemesinin içinde mi? Üç ayrı yönün çoğunluğu */
  icinde(p: V3): boolean { let n = 0; for (const y of [[0.5773, 0.5774, 0.5775], [-0.7071, 0.05, 0.7053], [0.11, -0.991, 0.0772]] as V3[]) { const R = this.isin(p, y); let k = 0; R.forEach((v, i) => { if (!i || v - R[i - 1] > 1e-5) k++ }); if (k % 2) n++ } return n >= 2 }
}
/** Kutu ile gövde yüzeyi: yüzeyin kutuya girdiği derinlik (mm); değmiyorsa 0. P: kutunun gövde eksenlerindeki yeri */
export function kutuAg(k: Kutu, P: Poz, ag: Agac, pay = 0): number {
  const m = uygula(P, k.m), h = k.h.map(v => v + pay) as V3, R = P.r, e: V3 = [0, 1, 2].map(i => Math.abs(R[i * 3]) * h[0] + Math.abs(R[i * 3 + 1]) * h[1] + Math.abs(R[i * 3 + 2]) * h[2]) as V3, t = ag.t; let en = 0
  ag.gez((a, b) => a[0] < m[0] + e[0] && b[0] > m[0] - e[0] && a[1] < m[1] + e[1] && b[1] > m[1] - e[1] && a[2] < m[2] + e[2] && b[2] > m[2] - e[2], i => {
    let p: V3[] = [0, 3, 6].map(j => { const x = t[i + j] - m[0], y = t[i + j + 1] - m[1], z = t[i + j + 2] - m[2]; return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z] })
    for (let a = 0; a < 3 && p.length; a++) for (const s of [1, -1]) { const o: V3[] = []; p.forEach((q, j) => { const r = p[(j + 1) % p.length], u = h[a] - s * q[a], v = h[a] - s * r[a]; if (u >= 0) o.push(q); if (u * v < 0) { const f = u / (u - v); o.push([q[0] + (r[0] - q[0]) * f, q[1] + (r[1] - q[1]) * f, q[2] + (r[2] - q[2]) * f]) } }); p = o; if (!p.length) break }
    if (p.length < 3) return; const dr = (q: V3) => Math.min(h[0] - Math.abs(q[0]), h[1] - Math.abs(q[1]), h[2] - Math.abs(q[2])), c: V3 = [0, 1, 2].map(a => p.reduce((s, q) => s + q[a], 0) / p.length) as V3; let d = dr(c); p.forEach((q, j) => { const r = p[(j + 1) % p.length]; d = Math.max(d, dr(q), dr([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2, (q[2] + r[2]) / 2])) })
    // yüz kutunun ortasından geçiyorsa en derin nokta köşelerde değildir
    if (p.length >= 3) for (let g = 1; g < 6; g++) { let x: V3 = c, dx = d; for (const q of p) { const f = g / 6, z: V3 = [q[0] + (x[0] - q[0]) * f, q[1] + (x[1] - q[1]) * f, q[2] + (x[2] - q[2]) * f], y = dr(z); if (y > dx) { dx = y; x = z } } d = Math.max(d, dx) }
    if (d > en) en = d })
  return en
}
export interface Bulgu extends Diag { mm?: number; aci?: Record<string, number>; /** İlk değdiği açılar */ basla?: Record<string, number>; p?: V3 }
export interface Denetim { diags: Bulgu[]; aralik: Record<string, [number, number]>; sayi: { cisim: number; ucgen: number; poz: number }; /** Eklem aralığının nasıl denendiği */ tarama: { cift: number; /** Boşluk kalmayan yerde uçtaki noktanın en büyük adımı, mm */ adim: number; /** Aynı adımın eklem başına açısı */ derece: Record<string, number>; /** false: süre yetmedi, adım büyütüldü */ tam: boolean } }
const f1 = (v: number) => v.toFixed(1).replace('.', ',') + ' mm', dr = (v: number) => String(Math.round(v))
/** Eklemlerin denenecek açıları: tek eklemde 5°'de bir, çok eklemde seyrek; şimdiki açı hep var */
export function acilariSec(S: Sistem): Record<string, number>[] { let o: Record<string, number>[] = [{}]; const n = S.eklemler.length, ad = n <= 1 ? 5 : n === 2 ? 15 : 45; for (const e of S.eklemler) { const A = new Set([e.su, e.en, e.cok]); for (let a = e.en; a < e.cok; a += ad) A.add(a); o = o.flatMap(q => [...A].sort((x, y) => x - y).map(a => ({ ...q, [e.ad]: a }))); if (o.length > 1500) o = o.filter((_, i) => i % Math.ceil(o.length / 1500) === 0) } return o }
export const cisimler = (S: Sistem, cc: Circuit, pcb: Pcb | null) => S.yerler.map(y => ({ y, c: cisimYap(y.ad, cc, pcb) })).filter((q): q is { y: typeof q.y; c: Cisim } => !!q.c)
export const sistemDenetle = (S: Sistem, cc: Circuit, pcb: Pcb | null, aglar: Map<string, Agac>, x: Secenek = {}) => { const r = cisimDenetle(S, cisimler(S, cc, pcb), aglar, x), y = yerlesmeyen(S, cc, pcb); if (y) r.diags.push(y); return r }
export interface Secenek { /** Tarama için en çok süre (ms) */ sure?: number; /** Değişmeyen çiftlerin sonucu yeniden hesaplanmaz */ bellek?: Map<string, Tarama> }
export interface Tarama { bul: { aci: Aci; d: Deger; derin?: { aci: Aci; d: Deger } }[]; icice: number; adim: number; tam: boolean; say: number }
/** Kabloyla bağlanan ama gövdeye konmamış parçalar */
export function yerlesmeyen(S: Sistem, cc: Circuit, pcb: Pcb | null): Diag | null { if (!S.yerler.length) return null; const var_ = new Set(S.yerler.map(y => y.ad)), kart = !!pcb?.feet.length, A = [...(kart && !var_.has('pcb') ? ['pcb'] : []), ...cc.comps.filter(c => c.type !== 'breadboard' && !var_.has(c.id) && (!kart || pcb!.feet.find(f => f.c === c.id)?.ref[0] === 'J')).map(c => c.id)]; return A.length ? { sev: 'bilgi', kod: 'SISTEM_YERSIZ', msg: `Yerleştirilmedi: ${A.join(', ')}.`, coz: 'Gövdenin dışında duracaksa sorun yok; içindeyse bir satır ekle: parça @ gövde x,y,z', src: 'sistem', comps: A.filter(a => a !== 'pcb') } : null }
export function cisimDenetle(S: Sistem, C: ReturnType<typeof cisimler>, aglar: Map<string, Agac>, x: Secenek = {}): Denetim {
  const diags: Bulgu[] = [], pozlar = acilariSec(S), kok = (g: string): string => { const e = S.eklemler.find(x => x.bagli === g); return e ? e.ad + '/' + kok(e.govde) : '' }
  const zincirde = (g: string, e: string) => kok(g).split('/').includes(e)
  const add = (sev: Diag['sev'], kod: string, comps: string[], msg: string, coz?: string, x: Partial<Bulgu> = {}, neden?: string) => { comps = comps.map(c => c.replace(/^pcb\.(?=.)/, '')); if (diags.length < 100) diags.push({ sev, kod, msg, coz, neden, comps, src: 'sistem', line: C.find(q => q.y.ad === comps[0])?.y.satir, ...x }) }
  // en kötü iç içe geçme: çift → derinlik ve açı
  const kotu = new Map<string, { a: string; b: string; d: number; aci: Record<string, number>; ilk: Record<string, number>; son: Record<string, number>; p: V3; tahmin: boolean; ne: 'govde' | 'parca' | 'soket'; et?: string }>(), koy = (k: string, a: string, b: string, d: number, aci: Record<string, number>, p: V3, tahmin: boolean, ne: 'govde' | 'parca' | 'soket', et?: string) => { const e = kotu.get(k); if (!e) kotu.set(k, { a, b, d, aci, ilk: aci, son: aci, p, tahmin, ne, et }); else { e.son = aci; if (d > e.d) Object.assign(e, { d, aci, p }) } }
  const ESIK = Math.max(0.15, 0), ad = (c: Cisim, k: Kutu) => c.ad === 'pcb' && k.ad !== 'pcb' ? 'pcb.' + k.ad : c.ad
  pozlar.forEach((aci, pi) => {
    const G = govdePozlari(S, aci), P = C.map(q => yerPozu(q.y, G)), T = new Map([...G].map(([k, v]) => [k, ters(v)]))
    C.forEach((q, i) => {
      for (const g of S.govdeler) { const ag = aglar.get(g.ad); if (!ag || (pi && kok(g.ad) === kok(q.y.govde))) continue; const M = carp(T.get(g.ad)!, P[i])
        for (const k of q.c.kutular) { let d = kutuAg({ ...k, h: k.h.map(v => Math.max(0.01, v - PAY)) as V3 }, M, ag); const m = uygula(M, k.m); if (!d && ag.icinde(m)) d = Math.min(...k.h); if (d > ESIK) koy(`${i}|${k.ad}|${g.ad}`, ad(q.c, k), g.ad, d, aci, uygula(P[i], k.m), k.tahmin, 'govde') }
        for (const k of q.c.soketler) { const d = kutuAg(k, M, ag); if (d > 0.8) koy(`s${i}|${k.ad}|${k.etiket}`, ad(q.c, k), g.ad, d, aci, uygula(P[i], k.m), false, 'soket', k.etiket) } }
      C.forEach((r, j) => { if (pi && kok(q.y.govde) === kok(r.y.govde)) return
        for (const b of r.c.kutular) { if (j > i) for (const a of q.c.kutular) { const d = kutuKutu(a, P[i], b, P[j]); if (d > ESIK) koy(`${i}|${a.ad}|${j}|${b.ad}`, ad(q.c, a), ad(r.c, b), d, aci, uygula(P[i], a.m), a.tahmin || b.tahmin, 'parca') }
          if (j !== i || q.c.ad === 'pcb') for (const s of q.c.soketler) { if (j === i && (b.ad === s.ad || b.tur !== 'parca')) continue; const d = kutuKutu({ ...s, h: s.h.map(v => v * 0.92) as V3 }, P[i], b, P[j]); if (d > 1) koy(`s${i}|${s.ad}|${s.etiket}`, ad(q.c, s), ad(r.c, b), d, aci, uygula(P[i], s.m), false, 'soket', s.etiket) } } })
    })
  })
  // ---- hareketli çiftlerin bütün aralığı: boşluğa göre seçilen adımla
  const N = nesneYap(S, C, aglar), H: Hareket[] = [], ayri: Hareket[] = []; N.forEach((a, i) => N.slice(i + 1).forEach(b => { const h = ciftYap(S, a, b); if (h.eklem.length) H.push(h); else if (!a.cisim && !b.cisim) ayri.push(h) }))
  const T0: Sure = { bitis: Date.now() + (x.sure ?? 20000), say: 0, adim: 0, tam: true }, basla = new Map<string, Aci>(), ek: Record<string, number> = Object.fromEntries(S.govdeler.map(g => [g.ad, kok(g.ad).split('/').length])), eklemIz = JSON.stringify([S.eklemler, S.govdeler.map(g => [g.ad, g.konum, g.don])]), govdeC: { a: string; b: string; aci: Aci; p: V3 }[] = []
  const gorunen = (h: Hareket, q: { d: Deger; aci: Aci }): V3 => { const G = govdePozlari(S, q.aci); return uygula(carp(G.get(h.a.govde) ?? BIRIM_POZ, h.a.yer), q.d.p) }
  // önce kısa işler: süre yetmezse kalan az olsun
  for (const h of [...ayri, ...H.sort((a, b) => a.eklem.length - b.eklem.length)]) {
    const iz = [h.a.ad, h.b.ad, h.a.iz, h.b.iz, eklemIz].join('\u0001'); let r = x.bellek?.get(iz)
    if (!r) { const z: Sure = { ...T0, say: 0, adim: 0, tam: true }; let icice = 0; if (h.ara && !h.a.cisim && !h.b.cisim) { icice = zatenIcice(S, h); /* mil ve yatak eksenin yakınındadır; uzaktaki değme gerçek çarpışmadır */ if (icice > Math.max(20, h.ara.muaf, 0.35 * Math.max(...h.yol.values()))) icice = 0; if (icice) muafYaz(S, h, icice + 0.5) }
      const bul = tara(S, h, z).map(q => ({ ...q, ...(h.a.cisim || h.b.cisim ? { derin: enDerin(S, h, q.aci, z) } : {}) })); r = { bul, icice, adim: z.adim, tam: z.tam, say: z.say }; if (z.tam) x.bellek?.set(iz, r) }
    T0.say += r.say; T0.adim = Math.max(T0.adim, r.adim); T0.tam &&= r.tam
    if (r.icice) add('uyari', 'SISTEM_ICICE', [h.a.ad, h.b.ad], `${h.a.ad} ile ${h.b.ad}, ${h.ara!.ad} eklemi ${Math.min(h.ara!.cok, Math.max(h.ara!.en, 0))}° iken zaten iç içe; eksenden ${Math.ceil(r.icice - 0.05)} mm uzağa kadar olan bölge denetlenmedi.`, `Mil ya da yatak ise eklem satırına muaf=${Math.ceil(r.icice - 0.05)} yaz; değilse gövdelerin yerini düzelt.`, { mm: r.icice, line: h.ara!.satir })
    if (!h.a.cisim && !h.b.cisim) { const [a, b] = ek[h.a.ad] >= ek[h.b.ad] && h.eklem.length ? [h.a.ad, h.b.ad] : [h.b.ad, h.a.ad]; if (!h.eklem.length) { if (r.bul.length) add('uyari', 'SISTEM_ICICE', [a, b], `${a} ile ${b} gövdeleri iç içe duruyor.`, 'Aralarında eklem yok, hep böyle kalırlar. Yerini konum= ve don= ile düzelt; bilerek geçmeliyse sorun yok.', { p: r.bul[0].d.p, line: S.govdeler.find(g => g.ad === a)?.satir }) } else for (const q of r.bul) govdeC.push({ a, b, aci: q.aci, p: gorunen(h, q) }); continue }
    for (const q of r.bul) { const D0 = q.derin ?? q, [ka, kb] = (D0.d.kutu ?? '').split('|'), adi = (n: typeof h.a, k?: string) => n.cisim?.ad === 'pcb' && k && k !== 'pcb' ? 'pcb.' + k : n.ad, iki = !!(h.a.cisim && h.b.cisim), A = h.a.cisim ? adi(h.a, ka) : adi(h.b, ka), B = iki ? adi(h.b, kb) : h.a.cisim ? h.b.ad : h.a.ad, i = C.findIndex(c => c.y.ad === (h.a.cisim ? h.a.ad : h.b.ad)), j = C.findIndex(c => c.y.ad === h.b.ad), k = iki ? `${i}|${ka}|${j}|${kb}` : `${i}|${ka}|${B}`
      if ((D0.d.mm ?? 0) > ESIK) { koy(k, A, B, D0.d.mm!, D0.aci, gorunen(h, D0), !!D0.d.tahmin, iki ? 'parca' : 'govde'); const e = kotu.get(k)!; if (e.d < D0.d.mm!) Object.assign(e, { d: D0.d.mm, aci: D0.aci }) } if (!basla.has(k)) basla.set(k, q.aci) }
  }
  const derece = Object.fromEntries(S.eklemler.map(e => { const R = Math.max(0, ...H.map(h => h.yol.get(e.ad) ?? 0)); return [e.ad, R ? +(T0.adim / R * 180 / Math.PI).toFixed(2) : 0] }))
  if (!T0.tam) add('uyari', 'SISTEM_SURE', [], `Eklem aralığının tamamı ince denenemedi: uçtaki nokta en çok ${Math.ceil(T0.adim)} mm adımla ilerletildi.`, 'Eklem aralığını daralt ya da daha az üçgenli gövde kullan.')
  const yaz = (a: Record<string, number>) => Object.entries(a).map(([k, v]) => `${k} ${Math.round(v)}°`).join(', ')
  for (const q of govdeC) { const E = S.eklemler.filter(e => zincirde(q.a, e.ad) !== zincirde(q.b, e.ad)); add('hata', 'SISTEM_GOVDELER', [q.a, q.b], E.length === 1 ? `${q.a}, ${q.b} gövdesine ${dr(q.aci[E[0].ad])} derecede giriyor${S.eklemler.length > 1 ? ` (${E[0].ad})` : ''}.` : `${q.a}, ${q.b} gövdesine giriyor (${E.map(e => `${e.ad} ${dr(q.aci[e.ad])}°`).join(', ')}).`, 'Eklemin açı aralığını daralt ya da gövdeyi değiştir. Mil ve yatak için eklem satırına muaf=yarıçap yaz.', { aci: q.aci, basla: q.aci, p: q.p, line: S.eklemler.find(e => e.bagli === q.a)?.satir }) }
  for (const [anah, e] of [...kotu].sort((a, b) => b[1].d - a[1].d)) { const bs = basla.get(anah); const ac = S.eklemler.length && Object.keys(e.aci).some(k => e.ilk[k] !== e.son[k] || pozlar.length > 1 && kok(C.find(c => c.y.ad === e.a || (c.y.ad === 'pcb' && e.a.startsWith('pcb.')))?.y.govde ?? '') !== kok(e.b)) ? bs ? ` (${yaz(e.aci)}, ilk değme ${yaz(bs)})` : ` (${yaz(e.aci)})` : ''
    if (e.ne === 'soket') add('uyari', 'SISTEM_SOKET', [e.a, e.b], `${e.a} ${e.et} girişinin önü kapalı: ${e.b}${ac}.`, 'Kartı döndür ya da gövdeye fiş için açıklık bırak.', { mm: e.d, aci: e.aci, p: e.p })
    else add('hata', e.ne === 'govde' ? 'SISTEM_GOVDE' : 'SISTEM_CARPISMA', [e.a, e.b], e.ne === 'govde' ? `${e.a}, ${e.b} gövdesine ${f1(e.d)} giriyor${ac}.` : `${e.a} ile ${e.b} ${f1(e.d)} iç içe${ac}.`, 'Parçayı taşı, döndür ya da gövdeyi büyüt.', { mm: e.d, aci: e.aci, basla: bs, p: e.p }, e.tahmin ? 'Ölçülerden biri tahmindir; kesin karar için parçayı ölç.' : undefined) }
  // ---- şimdiki açıda: ısı, vida, dışarıda kalan
  const G = govdePozlari(S), P = C.map(q => yerPozu(q.y, G)), degen = new Set([...kotu.values()].map(e => e.a + '|' + e.b))
  C.forEach((q, i) => {
    for (const g of S.govdeler) { const ag = aglar.get(g.ad); if (!ag) continue; const M = carp(ters(G.get(g.ad)!), P[i]); for (const k of q.c.kutular) if (k.sicak && !degen.has(k.ad + '|' + g.ad) && kutuAg(k, M, ag, S.ayar.isi) > 0.05) add('uyari', 'SISTEM_ISI', [k.ad, g.ad], `Isınan ${k.ad}, ${g.ad} gövdesine ${f1(S.ayar.isi)} payından yakın.`, 'Hava boşluğu bırak ya da soğutucu tak; PLA yaklaşık 55 °C’de yumuşar.', { p: uygula(P[i], k.m) }) }
    // istenen boşluk (ayar bosluk=1): değmese de yakın duranlar
    if (S.ayar.bosluk > 0) { const B = S.ayar.bosluk, yak = new Set<string>(); for (const g of S.govdeler) { const ag = aglar.get(g.ad); if (!ag) continue; const M = carp(ters(G.get(g.ad)!), P[i]); for (const k of q.c.kutular) if (k.tur === 'parca' && !degen.has(ad(q.c, k) + '|' + g.ad) && kutuAg(k, M, ag, B - PAY) > 0.02) yak.add(ad(q.c, k) + '|' + g.ad) } C.forEach((r, j) => { if (j > i) for (const a of q.c.kutular) for (const b of r.c.kutular) if (a.tur === 'parca' && b.tur === 'parca' && !degen.has(ad(q.c, a) + '|' + ad(r.c, b)) && kutuKutu(a, P[i], b, P[j]) > PAY - B) yak.add(ad(q.c, a) + '|' + ad(r.c, b)) })
      for (const s of yak) { const [a, b] = s.split('|'); add('uyari', 'SISTEM_BOSLUK', [a, b], `${a} ile ${b} arası istenen ${f1(B)} boşluktan az.`, 'Parçayı biraz uzaklaştır ya da ayar satırındaki boşluğu küçült.', { p: P[i].t }) } }
    const ev = aglar.get(q.y.govde); if (!ev) return; const M = carp(ters(G.get(q.y.govde)!), P[i]), yon = (v: V3): V3 => { const o = uygula(M, [0, 0, 0]), u = uygula(M, v); return [u[0] - o[0], u[1] - o[1], u[2] - o[2]] }, asagi = yon([0, 0, -1]), yukari = yon([0, 0, 1])
    // kapağa asılan parça kapağın altında durur; altı boştur
    const kapakta = S.govdeler.find(g => g.ad === q.y.govde)?.kapak, yer = kapakta || ev.s.b[2] - ev.s.a[2] < 12 /* düz levhanın üstünde durulur */ ? [0, 1] : [0, 1, 2]
    if (q.c.kutular.every(k => { const m = uygula(M, k.m); return m.some((v, a) => yer.includes(a) && (v < ev.s.a[a] - 1 || v > ev.s.b[a] + 1)) })) add('uyari', 'SISTEM_DISARI', [q.y.ad, q.y.govde], `${q.y.ad}, ${q.y.govde} gövdesinin dışında duruyor.`, 'Konumunu denetle.', { p: P[i].t })
    if (!q.c.delikler.length || kapakta) return; let bos = 0, kapali = 0, enUz = 0; const ust = q.c.ad === 'pcb' ? KALINLIK : 0
    for (const d of q.c.delikler) { const R = [0, 1, 2, 3, 4, 5].map(a => { const o = uygula(M, [d.p[0] + Math.cos(a * Math.PI / 3) * (d.r + 0.9), d.p[1] + Math.sin(a * Math.PI / 3) * (d.r + 0.9), 0.3]); return ev.isin(o, asagi, 60)[0] ?? 60 }).sort((a, b) => a - b); if (R[1] > 1.1) { bos++; enUz = Math.max(enUz, R[1] - 0.3) }
      const u = uygula(M, [d.p[0], d.p[1], ust + 0.5]), en = S.govdeler.some(g => { const a = aglar.get(g.ad); if (!a || g.kapak) return false; const N = carp(ters(G.get(g.ad)!), P[i]), o = uygula(N, [d.p[0], d.p[1], ust + 0.5]), y0 = uygula(N, [0, 0, 0]), y1 = uygula(N, [0, 0, 1]); return a.isin(o, [y1[0] - y0[0], y1[1] - y0[1], y1[2] - y0[2]], 60).length > 0 }); void u; void yukari; if (en) kapali++ }
    if (bos) add('uyari', 'SISTEM_DELIK', [q.y.ad, q.y.govde], `${q.y.ad} montaj deliklerinden ${bos} tanesinin altı boş${enUz < 59 ? ` (en çok ${f1(enUz)})` : ''}.`, 'Gövdeye bu deliklerin altına ayak ekle ya da kartı ayaklara oturt.', { p: P[i].t }); if (kapali) add('uyari', 'SISTEM_VIDA', [q.y.ad, q.y.govde], `${q.y.ad} üzerindeki ${kapali} vidaya yukarıdan ulaşılamıyor.`, 'Tornavida için açıklık bırak; üstteki parça sökülüyorsa gövde satırına kapak=evet yaz.', { p: P[i].t })
  })
  const R = { hata: 0, uyari: 1, bilgi: 2 }; diags.sort((a, b) => R[a.sev] - R[b.sev]); return { diags, aralik: Object.fromEntries(S.eklemler.map(e => [e.ad, [e.en, e.cok]])), sayi: { cisim: C.length, ucgen: [...aglar.values()].reduce((s, a) => s + a.t.length / 9, 0), poz: pozlar.length + T0.say }, tarama: { cift: H.length, adim: +T0.adim.toFixed(2), derece, tam: T0.tam } }
}
export { BIRIM_POZ }
