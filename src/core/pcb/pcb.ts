import { suggest } from '../dsl'
import { yolGenisligi } from '../guc'
import type { Netlist } from '../netlist'
import type { Circuit } from '../types'
import { daire, don, katta, Kume, nokUz, pd, sd, segUz, sekil, sekUz, sg, type Sg } from './geo'
import { KURAL, type Delik, type Dolgu, type Foot, type GucRapor, type Kural, type Nokta, type Pad, type Pcb, type PcbHata, type Track, type Via, type Yazi } from './tip'
import { yonlendir } from './yonlendir'
import { dekuplaj } from './dekuplaj'
export * from './tip'
export { footprints } from './kilif'
import { gucRapor, isinma, tasir, viaTasir, type Bellek } from './akim'
const MM = 0.254
export const IZG = 0.635
const snap = (v: number) => Math.round(v / IZG) * IZG
/** Alt yüze alınan parça ayna görüntüsü olur */
const yer = (f: Foot, x: number, y: number) => don(f.alt ? 2 * (f.ox + f.w / 2) - x : x, y, f.rot)
export const footBox = (f: Foot) => { const a = don(f.ox, f.oy, f.rot), b = don(f.ox + f.w, f.oy + f.h, f.rot); return { x0: f.x + Math.min(a[0], b[0]), y0: f.y + Math.min(a[1], b[1]), x1: f.x + Math.max(a[0], b[0]), y1: f.y + Math.max(a[1], b[1]) } }
export const absPads = (f: Foot): Pad[] => f.pads.map(p => { const [x, y] = yer(f, p.x, p.y), q = f.rot % 180 !== 0; return { ...p, c: f.c, x: f.x + x, y: f.y + y, w: q ? p.h : p.w, h: q ? p.w : p.h, kat: f.alt ? 1 : 0 } })
/** SMD parçalar alt yüzdeyken THT gövdelerle üst üste gelebilir, aynı yüzdekiler gelemez */
const ayriYuz = (a: Foot, b: Foot) => a.sm && b.sm && !!a.alt !== !!b.alt
/** Benzetimli tavlama ile otomatik yerleşim: kısa hat + küçük kart, çakışma yok */
export function autoPlace(feet: Foot[], cc: Circuit, tohum = 7, deneme = 5, gndN: Set<number> = new Set()): { w: number; h: number } {
  // birkaç başlangıçtan en kısa hatlı yerleşim seçilir; yol çizmek pahalı, yerleşim ucuzdur
  let en: [number, { w: number; h: number }, [number, number, number][]] | null = null
  for (let i = 0; i < (feet.length > 2 ? deneme : 1); i++) { const o = yerlestir(feet, cc, tohum + i * 101, gndN); if (!en || o.puan < en[0]) en = [o.puan, { w: o.w, h: o.h }, feet.map(f => [f.x, f.y, f.rot])] }
  if (en) feet.forEach((f, i) => { [f.x, f.y, f.rot] = en![2][i] }); return en ? en[1] : { w: 50, h: 40 }
}
/** Konnektörün kenardan uzaklığının ağırlığı */
const KENAR = 3
function yerlestir(feet: Foot[], cc: Circuit, tohum: number, gndN: Set<number> = new Set()): { puan: number;  w: number; h: number } {
  if (!feet.length) return { w: 50, h: 40, puan: 0 }
  let seed = tohum; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const by = new Map(cc.comps.map(c => [c.id, c])); for (const f of feet) { const c = by.get(f.c)!; f.x = snap(c.x * MM * 0.7); f.y = snap(c.y * MM * 0.7); f.rot = 0 }
  const netF = new Map<number, [Foot, number][]>(); feet.forEach(f => f.pads.forEach((p, i) => { if (!netF.has(p.net)) netF.set(p.net, []); netF.get(p.net)!.push([f, i]) }))
  const nets = [...netF.values()].filter(n => new Set(n.map(q => q[0])).size > 1)
  // Kutular ve ped yerleri parça oynadıkça güncellenir; her denemede yalnız değişen hesaplanır
  const F = feet.length, no = new Map(feet.map((f, i) => [f, i])), X0 = new Float64Array(F), Y0 = new Float64Array(F), X1 = new Float64Array(F), Y1 = new Float64Array(F)
  const kose = feet.map(f => [0, 90, 180, 270].map(r => { const a = don(f.ox, f.oy, r), b = don(f.ox + f.w, f.oy + f.h, r); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])] }))
  const kutu = (i: number) => { const f = feet[i], k = kose[i][f.rot / 90]; X0[i] = f.x + k[0]; Y0[i] = f.y + k[1]; X1[i] = f.x + k[2]; Y1[i] = f.y + k[3] }
  const NF = nets.map(n => Int32Array.from(n, q => no.get(q[0])!)), NP = nets.map(n => [0, 90, 180, 270].map(r => Float64Array.from(n.flatMap(([f, i]) => don(f.pads[i].x, f.pads[i].y, r))))), nOf = feet.map(f => nets.flatMap((n, k) => n.some(q => q[0] === f) ? [k] : []))
  const hp = (k: number) => { const I = NF[k], P = NP[k]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < I.length; i++) { const f = feet[I[i]], p = P[f.rot / 90], X = f.x + p[2 * i], Y = f.y + p[2 * i + 1]; if (X < a) a = X; if (X > c) c = X; if (Y < b) b = Y; if (Y > d) d = Y } return c - a + d - b }
  // kablo ve fiş girişlerinin önü boş kalsın: her girişin önündeki alan da yer tutar (en çok 12 mm)
  const gir = feet.map(f => (f.giris ?? []).map(({ r }) => { const k = r, X = f.ox + f.w, Y = f.oy + f.h; return [Math.max(k[0], f.ox - 12), Math.max(k[1], f.oy - 12), Math.min(k[2], X + 12), Math.min(k[3], Y + 12)] })), girD = gir.map(g => [0, 90, 180, 270].map(r => g.map(q => { const a = don(q[0], q[1], r), b = don(q[2], q[3], r); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])] }))), girli = feet.flatMap((_, i) => gir[i].length ? [i] : [])
  const kapa = (i: number, j: number) => { const f = feet[i]; let s = 0; for (const q of girD[i][f.rot / 90]) { const w = Math.min(f.x + q[2], X1[j]) - Math.max(f.x + q[0], X0[j]), h = Math.min(f.y + q[3], Y1[j]) - Math.max(f.y + q[1], Y0[j]); if (w > 0.1 && h > 0.1) s += Math.min(w, h) * 2 + 4 } return s }
  const onu = (i: number) => { let s = 0; if (gir[i].length) for (let j = 0; j < F; j++) if (j !== i) s += kapa(i, j); for (const j of girli) if (j !== i) s += kapa(j, i); return s }
  const G = 1.6, cak = (i: number) => { const x0 = X0[i], y0 = Y0[i], x1 = X1[i], y1 = Y1[i]; let s = 0; for (let j = 0; j < F; j++) { const w = Math.min(x1, X1[j]) - Math.max(x0, X0[j]) + G; if (w <= 0) continue; const h = Math.min(y1, Y1[j]) - Math.max(y0, Y0[j]) + G; if (h > 0 && j !== i && !ayriYuz(feet[i], feet[j])) s += Math.min(w, h) * 4 + 3 } return s }, ov = (i: number) => cak(i) + onu(i)
  const ext = () => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < F; i++) { if (X0[i] < a) a = X0[i]; if (Y0[i] < b) b = Y0[i]; if (X1[i] > c) c = X1[i]; if (Y1[i] > d) d = Y1[i] } return { a, b, c, d } }
  // konnektörler kenarda durur; girişi olan parçanın giriş yüzü kendi kenarına bakar
  const dis = feet.flatMap((f, i) => f.ref[0] === 'J' || gir[i].length ? [i] : []), yuzu = feet.map((_, i) => [0, 1, 2, 3].map(r => girD[i][r].map(q => { const k = kose[i][r], u = [k[0] - q[0], k[1] - q[1], q[2] - k[2], q[3] - k[3]]; return u.indexOf(Math.max(...u)) })))
  const kenar = (e: { a: number; b: number; c: number; d: number }) => { let s = 0; for (const i of dis) { const u = [X0[i] - e.a, Y0[i] - e.b, e.c - X1[i], e.d - Y1[i]], Y = yuzu[i][feet[i].rot / 90]; let m = 0; if (Y.length) for (const y of Y) m = Math.max(m, u[y]); else m = Math.min(u[0], u[1], u[2], u[3]); s += Math.min(m, 25) } return s }
  const area = () => { const e = ext(); return (e.c - e.a + e.d - e.b) * 1.5 + kenar(e) * KENAR }
  // yüksek akımlı hat kısa olsun
  const agir = nets.map(n => 1 + Math.min(3, Math.max(0, ...n.map(([q, i]) => Math.abs(q.pads[i].akim ?? 0))) * 0.5))
  const yanyana = dekuplaj(feet, n => gndN.has(n)).filter(d => d.kon).map(d => [no.get(d.ic)!, d.ped, no.get(d.kon!)!] as const), yk = ([a, p, c]: readonly [number, number, number]) => { const f = feet[a], q = f.pads[p], [x, y] = don(q.x, q.y, f.rot), X = f.x + x, Y = f.y + y; return Math.max(0, Math.hypot((X0[c] + X1[c]) / 2 - X, (Y0[c] + Y1[c]) / 2 - Y) - 4) * 4 }
  const loc = (i: number) => { let s = 0; for (const k of nOf[i]) s += hp(k) * agir[k]; for (const y of yanyana) if (y[0] === i || y[2] === i) s += yk(y); return s }
  for (let i = 0; i < F; i++) kutu(i)
  const N = Math.min(60000, 4000 + feet.length * 2500); let ar = area()
  for (let k = 0; k < N; k++) {
    const T = 25 * Math.pow(0.004, k / N), i = (rnd() * F) | 0, f = feet[i], ox = f.x, oy = f.y, or = f.rot, pw = 1 + 6 * k / N, c0 = loc(i) + ov(i) * pw + ar
    const m = rnd(); if (m < 0.2) f.rot = (f.rot + 90 * (1 + (rnd() * 3 | 0))) % 360; else if (m < 0.3) { const g = feet[(rnd() * F) | 0]; f.x = g.x + snap((rnd() - 0.5) * 30); f.y = g.y + snap((rnd() - 0.5) * 30) } else { const R = 2 + 40 * (1 - k / N); f.x = snap(f.x + (rnd() - 0.5) * R); f.y = snap(f.y + (rnd() - 0.5) * R) }
    kutu(i); const a1 = area(), d = loc(i) + ov(i) * pw + a1 - c0; if (d <= 0 || rnd() < Math.exp(-d / T)) ar = a1; else { f.x = ox; f.y = oy; f.rot = or; kutu(i) }
  }
  // kalan çakışmaları boş yere taşı
  for (const f of [...feet].sort((a, b) => a.w * a.h - b.w * b.h)) { const i = no.get(f)!; if (ov(i) > 0) { const eski = [f.x, f.y], sart = cak(i) > 0; let best: any = null, bc = 1e9; const e = ext(); for (let y = e.b - 30; y < e.d + 15; y += 1.27) for (let x = e.a - 30; x < e.c + 15; x += 1.27) { f.x = snap(x); f.y = snap(y); kutu(i); if (ov(i) === 0) { const c = loc(i) + area(); if (c < bc) { bc = c; best = [f.x, f.y] } } } if (best) [f.x, f.y] = best; else if (!sart) [f.x, f.y] = eski; kutu(i) } }
  let puan = 0; for (let k = 0; k < nets.length; k++) puan += hp(k) * agir[k]; for (const y of yanyana) puan += yk(y); for (let i = 0; i < F; i++) puan += ov(i) * 50; const b = fitBoard(feet); return { ...b, puan: puan + area() }
}
export function fitBoard(feet: Foot[], m = 3): { w: number; h: number } { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const f of feet) { const q = footBox(f); a = Math.min(a, q.x0); b = Math.min(b, q.y0); c = Math.max(c, q.x1); d = Math.max(d, q.y1) } const dx = Math.ceil((m - a) / IZG) * IZG, dy = Math.ceil((m - b) / IZG) * IZG; for (const f of feet) { f.x += dx; f.y += dy } return { w: Math.ceil(c + dx + m), h: Math.ceil(d + dy + m) } }
// ---- GND dolgusu
export const DOLGU_ARA = 0.3
const KOL = 0.4
export const dolguAra = (k: Kural) => Math.max(DOLGU_ARA, k.aralik + 0.03)
/** Isı kolunun genişliği pedden geçen akıma göre seçilir; 0: ped alana doğrudan oturur */
export const kolGen = (p: Pad) => { if (p.duz) return 0; const A = Math.abs(p.akim ?? 0); return A >= 3 ? 0 : A >= 1 ? 0.8 : KOL }
export interface Kol { p: Pad; s: Sg; w: number; /** Ped kenarından alana kadar uzunluk */ uz: number }
/** GND pedini dolguya bağlayan dört ısı kolu (lehimlemeyi kolaylaştırır) */
export function kollar(b: Pcb, kat: number, gnd: number): Kol[] {
  const o: Kol[] = [], A = dolguAra(b.kural); for (const p of b.pads) { const w = kolGen(p); if (p.net === gnd && katta(p, kat) && w) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.push({ p, w: Math.min(w, dx ? p.h : p.w), uz: A + 0.1, s: [p.x, p.y, p.x + dx * (p.w / 2 + A + 0.25), p.y + dy * (p.h / 2 + A + 0.25)] }) }
  // yabancı bakıra ya da kenara yaklaşan kol çizilmez
  return o.filter(({ s: q, w: K }) => Math.min(q[2], q[3], b.w - q[2], b.h - q[3]) > b.kural.kenar + K / 2 && !b.pads.some(p => p.net !== gnd && katta(p, kat) && segUz(sekil(p), q) - K / 2 < b.kural.aralik) && !b.tracks.some(t => t.layer === kat && t.net !== gnd && sd(sg(t), q) - (t.w + K) / 2 < b.kural.aralik) && !b.vias.some(v => v.net !== gnd && pd(v.x, v.y, ...q) - (v.w + K) / 2 < b.kural.aralik) && !b.delikler.some(d => pd(d.x, d.y, ...q) - (d.d + K) / 2 < Math.max(0.25, b.kural.aralik)))
}
/** Kolun çevresinde başka hattın alanı var mı */
function kolBos(b: Pcb, k: Kol, g: number, W: number, H: number, dolu: (i: number) => boolean) { const [x0, y0, x1, y1] = k.s, R = k.w / 2 + b.kural.aralik + DOLGU_CIZGI / 2 + g, n = Math.ceil(R / g); for (const t of [0.4, 0.7, 1]) { const cx = Math.floor((x0 + (x1 - x0) * t) / g), cy = Math.floor((y0 + (y1 - y0) * t) / g); for (let y = Math.max(0, cy - n); y <= Math.min(H - 1, cy + n); y++) for (let x = Math.max(0, cx - n); x <= Math.min(W - 1, cx + n); x++) if (Math.hypot(x - cx, y - cy) * g < R && dolu(y * W + x)) return false } return true }
/** Alanın gerçekten bakıra ulaşan kolları */
export const kolListe = (b: Pcb, d: Dolgu) => { if (d.dolu) return []; const o = b.dolgu.filter(q => q.kat === d.kat && q.net !== d.net); return kollar(b, d.kat, d.net).filter(k => bolge(d, k.s[2], k.s[3]) >= 0 && (!o.length || kolBos(b, k, d.g, d.W, d.H, i => o.some(q => q.bol[i] >= 0)))) }
/** Dolgu kenar çizgisinin kalınlığı: dolgunun hiçbir yeri bundan ince olamaz */
export const DOLGU_CIZGI = 0.2
/** Karttaki asıl toprak: en çok pedi olan GND hattı */
export const anaGnd = (b: Pcb) => { let en = -1, m = 0; const s = new Map<number, number>(); for (const p of b.pads) if (p.net >= 0 && b.nets.nets[p.net]?.gnd) { const k = (s.get(p.net) ?? 0) + 1; s.set(p.net, k); if (k > m || (k === m && p.net < en)) { m = k; en = p.net } } return en }
/** Güç alanı: hat bu akımdan sonra çevresindeki boş bakıra yayılır */
const ALAN_AKIM = 0.8
/**
 * Bakır alanlar, yabancı bakıra uzaklık alanından çıkarılan gerçek çokgenlerdir (yürüyen kareler). Alan yarım çizgi kadar içeriden alınıp
 * kenarı çizgiyle çevrilir; böylece kırıntı ve kıl gibi ince bakır oluşmaz. Hiçbir pede değmeyen adalar çizilmez.
 * Önce yüksek akımlı hatlar kendi yollarının çevresine yayılır, kalan yeri asıl GND doldurur. yalniz: güç alanları olmadan.
 */
/** Denemeler arasında saklananlar: çıkan alanlar ve her karenin en yakın iki farklı hatta uzaklığı */
type AlanBellek = Map<string, Dolgu | null> & { engel?: Map<string, { d1: Float32Array; n1: Int32Array; d2: Float32Array }> }
/** Kart kenarına uzaklık, kart boyuna göre saklanır */
const tabanlar = new Map<string, Float32Array>()
export function dolguYap(b: Pcb, yalniz = true, yuzler?: number[], bellek?: AlanBellek): Dolgu[] {
  const gnd = anaGnd(b), A = dolguAra(b.kural), Y = DOLGU_CIZGI / 2 + 0.005, g = Math.max(0.15, Math.sqrt(b.w * b.h / 450000)), W = Math.ceil(b.w / g), H = Math.ceil(b.h / g), e = b.kural.kenar, r = b.yar, cik: Dolgu[] = []
  const guclu = yalniz || b.kural.alan === 'yok' ? [] : [...new Set(b.pads.map(p => p.net))].filter(n => n >= 0 && (n !== gnd || b.kural.dolgu === 'yok' || !!b.cift?.includes(n)) && ((b.nets.nets[n]?.akim ?? 0) >= ALAN_AKIM || (!!b.nets.nets[n]?.gnd && b.kural.dolgu !== 'yok')) && b.pads.filter(p => p.net === n).length > 1).sort((p, q) => (b.once?.includes(q) ? 1 : 0) - (b.once?.includes(p) ? 1 : 0) || (b.nets.nets[q].akim ?? 0) - (b.nets.nets[p].akim ?? 0))
  if (gnd < 0 && !guclu.length) return []
  const D = b.kural.dolgu, gndVar = (kat: number) => D !== 'yok' && (b.kural.katman === 1 ? kat === 1 : D === 'iki' || (D === 'ust' ? 0 : 1) === kat)
  const ta = [b.w, b.h, r, e].join(), taban = tabanlar.get(ta) ?? new Float32Array(W * H); if (!tabanlar.has(ta)) { if (tabanlar.size > 3) tabanlar.clear(); tabanlar.set(ta, taban); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = (x + 0.5) * g, Z = (y + 0.5) * g; let u = Math.min(X, Z, b.w - X, b.h - Z); if (r > 0) { const dx = Math.max(r - X, X - (b.w - r)), dy = Math.max(r - Z, Z - (b.h - r)); if (dx > 0 && dy > 0) u = Math.min(u, r - Math.hypot(dx, dy)) } taban[y * W + x] = x && y && x < W - 1 && y < H - 1 ? Math.min(1, u - e - Y) : -0.01 } }
  for (const kat of (b.kural.katman === 1 ? [1] : [0, 1]) as (0 | 1)[]) {
    if (yuzler && !yuzler.includes(kat)) continue
    // daha önce yayılan alanlar: iç hücreleri kapalı, sınır hücrelerinin çevresinde boşluk payı
    const dolu = new Uint8Array(W * H), sinir: number[] = [], pay = g + A + 2 * Y, m = Math.ceil(pay / g) + 1
    let iz = kat + '|' + b.vias.length + '|' + b.tracks.length + '|' + b.pads.reduce((s, p, i) => p.duz ? s + i + ',' : s, '')
    const kur = (net: number, yayil: number): Dolgu | null => {
      const k = (iz += `|${net}:${yayil.toFixed(3)}${b.cift?.includes(net) ? 'c' : ''}`), e = bellek?.get(k); if (e !== undefined) { if (e && yayil) { const q = e.bol; for (let i = 0; i < q.length; i++) if (q[i] >= 0) { dolu[i] = 1; if (q[i - 1] < 0 || q[i + 1] < 0 || q[i - W] < 0 || q[i + W] < 0) sinir.push(i) } } return e }
      const z = kur0(net, yayil); bellek?.set(k, z); return z
    }
    const kur0 = (net: number, yayil: number): Dolgu | null => {
      // güç alanı yalnız kendi bakırının çevresinde hesaplanır
      let ax = 0, ay = 0, zx = W - 1, zy = H - 1; if (yayil) { let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9; const k = (x: number, y: number, r: number) => { X0 = Math.min(X0, x - r); Y0 = Math.min(Y0, y - r); X1 = Math.max(X1, x + r); Y1 = Math.max(Y1, y + r) }; for (const t of b.tracks) if (t.net === net) { k(t.x1, t.y1, t.w / 2); k(t.x2, t.y2, t.w / 2) } for (const v of b.vias) if (v.net === net) k(v.x, v.y, v.w / 2); for (const p of b.pads) if (p.net === net) k(p.x, p.y, Math.max(p.w, p.h) / 2); const s = (v: number, n: number) => Math.max(0, Math.min(n, Math.floor(v / g))); ax = s(X0 - yayil - 2 * g, W - 1); ay = s(Y0 - yayil - 2 * g, H - 1); zx = s(X1 + yayil + 2 * g, W - 1); zy = s(Y1 + yayil + 2 * g, H - 1) }
      const F = yayil ? new Float32Array(W * H).fill(-0.01) : taban.slice(); if (yayil) for (let y = Math.max(1, ay); y <= Math.min(H - 2, zy); y++) for (let x = Math.max(1, ax); x <= Math.min(W - 2, zx); x++) F[y * W + x] = taban[y * W + x]
      const her = (f: (i: number) => void) => { for (let y = ay; y <= zy; y++) for (let i = y * W + ax; i <= y * W + zx; i++) f(i) }
      const dam = (x0: number, y0: number, x1: number, y1: number, M: number, f: (x: number, y: number) => number, T: Float32Array, ek: number) => { for (let y = Math.max(ay, Math.floor((y0 - M) / g)); y <= Math.min(zy, Math.ceil((y1 + M) / g)); y++) for (let x = Math.max(ax, Math.floor((x0 - M) / g)); x <= Math.min(zx, Math.ceil((x1 + M) / g)); x++) { const u = f((x + 0.5) * g, (y + 0.5) * g) - ek, i = y * W + x; if (u < T[i]) T[i] = u } }
      const say = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => number) => dam(x0, y0, x1, y1, A + 1, f, F, A + Y), cizgi = (s: Sg, w: number, h = say) => h(Math.min(s[0], s[2]) - w, Math.min(s[1], s[3]) - w, Math.max(s[0], s[2]) + w, Math.max(s[1], s[3]) + w, (x, y) => pd(x, y, s[0], s[1], s[2], s[3]) - w), ped = (p: Pad, h = say) => { const s = sekil(p); h(p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2, (x, y) => nokUz(s, x, y)) }
      if (bellek) {
        const ek = kat + '|' + b.vias.length + '|' + b.tracks.length, M = bellek.engel ??= new Map(); let E = M.get(ek)
        if (!E) { M.set(ek, E = { d1: new Float32Array(W * H).fill(9), n1: new Int32Array(W * H).fill(-9), d2: new Float32Array(W * H).fill(9) }); const { d1, n1, d2 } = E, R = A + 1
          const koy = (net: number, x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => number) => { for (let y = Math.max(0, Math.floor((y0 - R) / g)); y <= Math.min(H - 1, Math.ceil((y1 + R) / g)); y++) for (let x = Math.max(0, Math.floor((x0 - R) / g)); x <= Math.min(W - 1, Math.ceil((x1 + R) / g)); x++) { const u = f((x + 0.5) * g, (y + 0.5) * g) - A - Y, i = y * W + x; if (n1[i] === net) { if (u < d1[i]) d1[i] = u } else if (u < d1[i]) { d2[i] = d1[i]; d1[i] = u; n1[i] = net } else if (u < d2[i]) d2[i] = u } }, hat = (net: number, s: Sg, w: number) => koy(net, Math.min(s[0], s[2]) - w, Math.min(s[1], s[3]) - w, Math.max(s[0], s[2]) + w, Math.max(s[1], s[3]) + w, (x, y) => pd(x, y, s[0], s[1], s[2], s[3]) - w)
          // bağlantısız pedlerin ve deliklerin hattı yoktur: herkese engeldir
          for (const t of b.tracks) if (t.layer === kat) hat(t.net, sg(t), t.w / 2); for (const v of b.vias) hat(v.net, [v.x, v.y, v.x, v.y], v.w / 2); for (const d of b.delikler) hat(-5, [d.x, d.y, d.x, d.y], d.d / 2); for (const p of b.pads) if (katta(p, kat)) { const s = sekil(p); koy(p.net < 0 ? -5 : p.net, p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2, (x, y) => nokUz(s, x, y)) } }
        const { d1, n1, d2 } = E; her(i => { const u = n1[i] === net ? d2[i] : d1[i]; if (u < F[i]) F[i] = u }); if (!yayil) for (const p of b.pads) if (katta(p, kat) && p.net === net && kolGen(p)) ped(p)
      } else {
        for (const t of b.tracks) if (t.layer === kat && t.net !== net) cizgi(sg(t), t.w / 2); for (const v of b.vias) if (v.net !== net) cizgi([v.x, v.y, v.x, v.y], v.w / 2); for (const d of b.delikler) cizgi([d.x, d.y, d.x, d.y], d.d / 2)
        for (const p of b.pads) if (katta(p, kat) && (p.net !== net || (!yayil && kolGen(p)))) ped(p)
      }
      if (sinir.length) { her(i => { if (dolu[i]) F[i] = -1 }); for (const i of sinir) { const cx = i % W, cy = (i / W) | 0; for (let y = Math.max(ay, cy - m); y <= Math.min(zy, cy + m); y++) for (let x = Math.max(ax, cx - m); x <= Math.min(zx, cx + m); x++) { const u = Math.hypot(x - cx, y - cy) * g - pay, k = y * W + x; if (u < F[k]) F[k] = u } } }
      if (yayil) { const U = new Float32Array(W * H).fill(1e3), h = (x0: number, y0: number, x1: number, y1: number, f: (x: number, y: number) => number) => dam(x0, y0, x1, y1, yayil + 0.5, f, U, 0), cf = b.cift?.includes(net); for (const t of b.tracks) if (t.net === net && (t.layer === kat || cf)) cizgi(sg(t), t.w / 2, h); for (const v of b.vias) if (v.net === net) cizgi([v.x, v.y, v.x, v.y], v.w / 2, h); for (const p of b.pads) if (p.net === net && katta(p, kat)) ped(p, h); her(i => { const u = yayil - U[i]; if (u < F[i]) F[i] = u }) }
      const bol = new Int32Array(W * H).fill(-1), q: number[] = []; let n = 0
      her(i => { if (bol[i] >= 0 || F[i] <= 0) return; bol[i] = n; q.push(i); while (q.length) { const j = q.pop()!; for (const z of [j + 1, j - 1, j + W, j - W]) if (bol[z] < 0 && F[z] > 0) { bol[z] = n; q.push(z) } } n++ })
      const canli = new Map<number, number>(), dok = (x: number, y: number, k = 1) => { const i = Math.floor(y / g) * W + Math.floor(x / g); if (bol[i] >= 0) canli.set(bol[i], (canli.get(bol[i]) ?? 0) + k) }
      if (!yayil) for (const s of kollar(b, kat, net)) if (!sinir.length || kolBos(b, s, g, W, H, i => dolu[i] === 1)) dok(s.s[2], s.s[3]); for (const p of b.pads) if (p.net === net && katta(p, kat) && (yayil || !kolGen(p))) dok(p.x, p.y); for (const v of b.vias) if (v.net === net) dok(v.x, v.y); for (const t of b.tracks) if (t.layer === kat && t.net === net) { dok(t.x1, t.y1); dok(t.x2, t.y2) }
      // güç alanı en az iki noktayı birleştirmelidir; tek pedin çevresindeki leke bir işe yaramaz
      const enAz = yayil ? 2 : 1; let var_ = false; her(i => { if (bol[i] >= 0) { if ((canli.get(bol[i]) ?? 0) < enAz) { bol[i] = -1; F[i] = -0.01 } else var_ = true } })
      if (yayil && !var_) return null; if (yayil) her(i => { if (bol[i] >= 0) { dolu[i] = 1; if (bol[i - 1] < 0 || bol[i + 1] < 0 || bol[i - W] < 0 || bol[i + W] < 0) sinir.push(i) } })
      return { kat, net, g, W, H, bol, poli: esYukselti(F, W, H, g, ax, ay, zx, zy), ...(yayil ? { dolu: true } : {}) }
    }
    for (const n of guclu) { if (n === gnd && gndVar(kat)) continue; const oran = b.dar?.[n + ':' + kat] ?? 1; if (!oran) continue; if (!b.cift?.includes(n) && !b.tracks.some(t => t.net === n && t.layer === kat)) continue; const z = kur(n, Math.min(8, Math.max(2, yolGenisligi((b.nets.nets[n].akim ?? 1) / b.kural.bakir) * 1.1)) * oran); if (z) cik.push(z) }
    if (gnd >= 0 && gndVar(kat)) { const z = kur(gnd, 0); if (z) cik.push(z) }
  }
  return cik
}
/** Sıfır düzeyinin kapalı eğrileri; büyükten küçüğe sıralı, delikler dış eğriye ters yönlü */
function esYukselti(F: Float32Array, W: number, H: number, g: number, ax = 0, ay = 0, zx = W - 1, zy = H - 1): Dolgu['poli'] {
  const son = new Int32Array(2 * W * H).fill(-1), sira: number[] = [], T = (x: number, y: number) => 2 * (y * W + x), L = (x: number, y: number) => 2 * (y * W + x) + 1
  for (let y = ay; y < zy; y++) for (let x = ax; x < zx; x++) { const i = y * W + x, k = (F[i] > 0 ? 1 : 0) | (F[i + 1] > 0 ? 2 : 0) | (F[i + W + 1] > 0 ? 4 : 0) | (F[i + W] > 0 ? 8 : 0); if (!k || k === 15) continue; const t = T(x, y), a = T(x, y + 1), l = L(x, y), r = L(x + 1, y), E = (p: number, z: number) => { if (son[p] < 0) sira.push(p); son[p] = z }
    switch (k) { case 1: E(l, t); break; case 14: E(t, l); break; case 2: E(t, r); break; case 13: E(r, t); break; case 4: E(r, a); break; case 11: E(a, r); break; case 8: E(a, l); break; case 7: E(l, a); break; case 3: E(l, r); break; case 12: E(r, l); break; case 6: E(t, a); break; case 9: E(a, t); break; case 5: E(l, t); E(r, a); break; case 10: E(t, r); E(a, l) } }
  const nok = (e: number): [number, number] => { const i = e >> 1, x = i % W, y = (i / W) | 0, j = e & 1 ? i + W : i + 1, u = F[i] / (F[i] - F[j]); return e & 1 ? [(x + 0.5) * g, (y + 0.5 + u) * g] : [(x + 0.5 + u) * g, (y + 0.5) * g] }
  const o: { p: [number, number][]; alan: number }[] = []
  for (const b of sira) { if (son[b] < 0) continue; const p: [number, number][] = []; let e = b; while (son[e] >= 0) { p.push(nok(e)); const z = son[e]; son[e] = -1; e = z } const s = sadele(p); if (s.length < 3) continue; let al = 0; s.forEach((a, i) => { const c = s[(i + 1) % s.length]; al += a[0] * c[1] - c[0] * a[1] }); o.push({ p: s, alan: al / 2 }) }
  o.sort((a, c) => Math.abs(c.alan) - Math.abs(a.alan)); const yon = Math.sign(o[0]?.alan ?? 1); return o.map(q => ({ p: q.p, delik: Math.sign(q.alan) !== yon }))
}
/** Eğriyi 0,02 mm hatayla sadeleştirir */
function sadele(p: [number, number][]) { const n = p.length; if (n < 8) return p; const tut = new Uint8Array(n); tut[0] = tut[n >> 1] = 1; const is: [number, number][] = [[0, n >> 1], [n >> 1, n]]; while (is.length) { const [a, c] = is.pop()!, A = p[a], C = p[c % n]; let m = 0.02, k = -1; for (let i = a + 1; i < c; i++) { const u = pd(p[i][0], p[i][1], A[0], A[1], C[0], C[1]); if (u > m) { m = u; k = i } } if (k >= 0) { tut[k] = 1; is.push([a, k], [k, c]) } } return p.filter((_, i) => tut[i]) }
export const bolge = (d: Dolgu, x: number, y: number) => { const X = Math.floor(x / d.g), Y = Math.floor(y / d.g); return X < 0 || Y < 0 || X >= d.W || Y >= d.H ? -1 : d.bol[Y * d.W + X] }

/** Bir ağdaki ped, yol, via ve dolguların gerçek bakırla kurduğu bağlı gruplar */
export function gruplar(b: Pcb, net: number, ic = true): { pads: Pad[]; tracks: Track[]; vias: Via[] }[] {
  const P = b.pads.filter(p => p.net === net), T = b.tracks.filter(t => t.net === net), V = b.vias.filter(v => v.net === net), n1 = P.length, n2 = n1 + T.length, n3 = n2 + V.length
  const D = b.dolgu.filter(d => d.net === net), dk = new Map<string, number>(), id = (d: Dolgu, k: number) => { const s = d.kat + ':' + k; let i = dk.get(s); if (i === undefined) dk.set(s, i = n3 + dk.size); return i }
  const K = new Kume(n3 + 5000), S = P.map(sekil)
  P.forEach((p, i) => { P.forEach((q, j) => { if (j < i && ((ic && p.g && p.g === q.g && p.c === q.c) || (sekUz(S[i], S[j]) < 0 && (!p.smd || !q.smd || p.kat === q.kat)))) K.kat(i, j) }); T.forEach((t, j) => { if (katta(p, t.layer) && segUz(S[i], sg(t)) - t.w / 2 < -0.02) K.kat(i, n1 + j) }); V.forEach((v, j) => { if (nokUz(S[i], v.x, v.y) - v.w / 2 < -0.02) K.kat(i, n2 + j) }) })
  T.forEach((t, i) => { for (let j = 0; j < i; j++) if (T[j].layer === t.layer && sd(sg(t), sg(T[j])) - (t.w + T[j].w) / 2 < -0.02) K.kat(n1 + i, n1 + j); V.forEach((v, j) => { if (pd(v.x, v.y, ...sg(t)) - (v.w + t.w) / 2 < -0.02) K.kat(n1 + i, n2 + j) }) })
  for (const d of D) { for (const s of kolListe(b, d)) { const i = P.indexOf(s.p); if (i >= 0) K.kat(i, id(d, bolge(d, s.s[2], s.s[3]))) } P.forEach((p, i) => { if (katta(p, d.kat) && (d.dolu || !kolGen(p))) { const k = bolge(d, p.x, p.y); if (k >= 0) K.kat(i, id(d, k)) } }); T.forEach((t, i) => { if (t.layer === d.kat) for (const [x, y] of [[t.x1, t.y1], [t.x2, t.y2], [(t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2]]) { const k = bolge(d, x, y); if (k >= 0) K.kat(n1 + i, id(d, k)) } }); V.forEach((v, i) => { const k = bolge(d, v.x, v.y); if (k >= 0) K.kat(n2 + i, id(d, k)) }) }
  const G = new Map<number, { pads: Pad[]; tracks: Track[]; vias: Via[] }>(), al = (i: number) => { const r = K.bul(i); let g = G.get(r); if (!g) G.set(r, g = { pads: [], tracks: [], vias: [] }); return g }
  P.forEach((p, i) => al(i).pads.push(p)); T.forEach((t, i) => al(n1 + i).tracks.push(t)); V.forEach((v, i) => al(n2 + i).vias.push(v)); return [...G.values()]
}
const nokta = (p: Pad): Nokta => ({ x: p.x, y: p.y, ad: p.c + '.' + p.p })
/** Çizilmemiş bağlantılar: en kısa hatlarla */
export function eksikler(b: Pcb): Pcb['unrouted'] {
  const o: Pcb['unrouted'] = []
  for (const net of new Set(b.pads.map(p => p.net))) { if (net < 0) continue; const G = gruplar(b, net).filter(g => g.pads.length); while (G.length > 1) { const a = G.shift()!; let en: any = null, eu = 1e9, ek = 0; G.forEach((g, k) => { for (const p of a.pads) for (const q of g.pads) { const u = Math.hypot(p.x - q.x, p.y - q.y); if (u < eu) { eu = u; en = [p, q]; ek = k } } }); o.push({ a: nokta(en[0]), b: nokta(en[1]), net }); G[ek].pads.push(...a.pads) } }
  return o
}
const nm = (b: Pcb, n: number) => b.nets.nets[n]?.name ?? 'sahipsiz'
const f2 = (v: number) => Math.max(0, v).toFixed(2).replace('.', ',') + ' mm'
/** Tek bir yolun (elle çizerken) ihlal ettiği ilk kural */
export function yolHata(b: Pcb, t: Track, haric?: Set<unknown>): PcbHata | null {
  const s = sg(t), C = b.kural.aralik - 0.004, h = t.w / 2, son = (kod: string, msg: string, xy: [number, number], coz?: string): PcbHata => ({ sev: 'hata', kod, msg, xy, coz, src: 'pcb' })
  for (const p of b.pads) if (p.net !== t.net && katta(p, t.layer)) { const u = segUz(sekil(p), s) - h; if (u < C) return son('DRC_PED', u <= 0 ? `${nm(b, t.net)} yolu ${p.c}.${p.p} pediyle kısa devre.` : `${nm(b, t.net)} yolu ${p.c}.${p.p} pedine ${f2(u)} (en az ${f2(b.kural.aralik)}).`, [p.x, p.y]) }
  for (const q of b.tracks) if (q !== t && !haric?.has(q) && q.net !== t.net && q.layer === t.layer) { const u = sd(s, sg(q)) - h - q.w / 2; if (u < C) return son('DRC_YOL', u <= 0 ? `${nm(b, t.net)} ile ${nm(b, q.net)} yolları kesişiyor.` : `${nm(b, t.net)} ile ${nm(b, q.net)} yolları arası ${f2(u)} (en az ${f2(b.kural.aralik)}).`, [(q.x1 + q.x2) / 2, (q.y1 + q.y2) / 2]) }
  for (const v of b.vias) if (!haric?.has(v) && v.net !== t.net) { const u = pd(v.x, v.y, ...s) - h - v.w / 2; if (u < C) return son('DRC_VIA', `${nm(b, t.net)} yolu ${nm(b, v.net)} geçişine çok yakın.`, [v.x, v.y]) }
  for (const d of b.delikler) if (pd(d.x, d.y, ...s) - h - d.d / 2 < Math.max(0.25, C)) return son('DRC_DELIK', `${nm(b, t.net)} yolu montaj deliğine çok yakın.`, [d.x, d.y])
  if (Math.min(t.x1, t.x2, t.y1, t.y2, b.w - t.x1, b.w - t.x2, b.h - t.y1, b.h - t.y2) - h < b.kural.kenar - 0.01) return son('DRC_KENAR', `${nm(b, t.net)} yolu kart kenarına çok yakın.`, [(t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2])
  return null
}
export function viaHata(b: Pcb, v: Via, haric?: Set<unknown>): PcbHata | null {
  const S = daire(v.x, v.y, v.w), C = b.kural.aralik - 0.004, son = (msg: string): PcbHata => ({ sev: 'hata', kod: 'DRC_VIA', msg, xy: [v.x, v.y], src: 'pcb' })
  if (b.kural.katman === 1) return son('Tek yüzlü kartta geçiş deliği (via) kullanılamaz.')
  for (const p of b.pads) { if (p.net !== v.net && sekUz(S, sekil(p)) < C) return son(`Geçiş ${p.c}.${p.p} pedine çok yakın.`); if (p.drill && Math.hypot(p.x - v.x, p.y - v.y) - (p.drill + v.drill) / 2 < 0.25) return son(`Geçişin deliği ${p.c}.${p.p} deliğine çok yakın.`) }
  for (const q of b.vias) if (q !== v && !haric?.has(q)) { const u = Math.hypot(q.x - v.x, q.y - v.y); if ((q.net !== v.net && u - (q.w + v.w) / 2 < C) || u - (q.drill + v.drill) / 2 < 0.25) return son('İki geçiş birbirine çok yakın.') }
  for (const t of b.tracks) if (!haric?.has(t) && t.net !== v.net && pd(v.x, v.y, ...sg(t)) - (t.w + v.w) / 2 < C) return son(`Geçiş ${nm(b, t.net)} yoluna çok yakın.`)
  for (const d of b.delikler) if (Math.hypot(d.x - v.x, d.y - v.y) - (d.d + v.w) / 2 < Math.max(0.25, C)) return son('Geçiş montaj deliğine çok yakın.')
  return Math.min(v.x, v.y, b.w - v.x, b.h - v.y) - v.w / 2 < b.kural.kenar - 0.01 ? son('Geçiş kart kenarına çok yakın.') : null
}
/** Yönlendiriciden bağımsız, gerçek geometriyle tasarım kuralı denetimi */
export function drc(b: Pcb): PcbHata[] {
  const o: PcbHata[] = [], add = (sev: 'hata' | 'uyari' | 'bilgi', kod: string, msg: string, xy?: [number, number], coz?: string, comps?: string[]) => { if (o.length < 200) o.push({ sev, kod, msg, coz, src: 'pcb', comps, xy }) }
  const gor = new Set<unknown>(); for (const t of b.tracks) { gor.add(t); const h = yolHata(b, t, gor); if (h && o.length < 200) o.push(h) }
  for (const v of b.vias) { const h = viaHata(b, v); if (h) o.push(h); if ((v.w - v.drill) / 2 < 0.125) add('hata', 'DRC_HALKA', 'Geçişin bakır halkası çok ince.', [v.x, v.y], 'Geçiş çapını büyüt.') }
  for (const t of b.tracks) if (t.w < 0.127) add('hata', 'DRC_INCE', `${nm(b, t.net)} yolu ${f2(t.w)}; çoğu üretici 0,13 mm altını yapamaz.`, [t.x1, t.y1])
  const S = b.pads.map(sekil); for (let i = 0; i < b.pads.length; i++) { const p = b.pads[i]
    for (let j = i + 1; j < b.pads.length; j++) { const q = b.pads[j]; if (p.c === q.c) { if (p.net !== q.net && p.p !== q.p && (!p.smd || !q.smd || p.kat === q.kat) && sekUz(S[i], S[j]) < Math.min(0.127, b.kural.aralik) - 0.004) add('hata', 'DRC_PED', `${p.c}: ${p.p} ve ${q.p} pedleri birbirine değiyor.`, [p.x, p.y], 'Parçanın pin yerlerini düzelt.', [p.c]); continue } const bak = !p.smd || !q.smd || p.kat === q.kat; if ((bak && p.net !== q.net && sekUz(S[i], S[j]) < b.kural.aralik - 0.004) || (p.drill && q.drill && Math.hypot(p.x - q.x, p.y - q.y) - (p.drill + q.drill) / 2 < 0.25)) add('hata', 'DRC_PED', `${p.c}.${p.p} ile ${q.c}.${q.p} pedleri çok yakın.`, [p.x, p.y], 'Parçaları birbirinden uzaklaştır.', [p.c, q.c]) }
    if (Math.min(p.x - p.w / 2, p.y - p.h / 2, b.w - p.x - p.w / 2, b.h - p.y - p.h / 2) < Math.min(0.3, b.kural.kenar) - 0.01) add('hata', 'DRC_KENAR', `${p.c}.${p.p} pedi kart kenarına çok yakın.`, [p.x, p.y], 'Parçayı içeri al ya da kartı büyüt.', [p.c])
    for (const d of b.delikler) if (nokUz(S[i], d.x, d.y) - d.d / 2 < 0.25) add('hata', 'DRC_DELIK', `Montaj deliği ${p.c}.${p.p} pedine çok yakın.`, [d.x, d.y]) }
  for (const d of b.delikler) if (Math.min(d.x, d.y, b.w - d.x, b.h - d.y) - d.d / 2 < 0.8) add('uyari', 'DRC_DELIK', 'Montaj deliği kenara çok yakın, kart kırılabilir.', [d.x, d.y])
  for (const f of b.feet) { const q = footBox(f); if (q.x0 < -0.01 || q.y0 < -0.01 || q.x1 > b.w + 0.01 || q.y1 > b.h + 0.01) add('uyari', 'DRC_TASMA', `${f.ref} (${f.c}) kart sınırının dışına taşıyor.`, [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2], 'Parçayı içeri al ya da kartı büyüt.', [f.c]); for (const d of b.delikler) if (d.x + d.d / 2 > q.x0 && d.x - d.d / 2 < q.x1 && d.y + d.d / 2 > q.y0 && d.y - d.d / 2 < q.y1) add('uyari', 'DRC_GOVDE', `Montaj deliği ${f.c} parçasının altında kalıyor.`, [d.x, d.y], undefined, [f.c]) }
  for (let i = 0; i < b.feet.length; i++) for (let j = i + 1; j < b.feet.length; j++) { if (ayriYuz(b.feet[i], b.feet[j])) continue; const p = footBox(b.feet[i]), q = footBox(b.feet[j]); if (p.x0 < q.x1 - 0.01 && q.x0 < p.x1 - 0.01 && p.y0 < q.y1 - 0.01 && q.y0 < p.y1 - 0.01) add('uyari', 'DRC_GOVDE', `${b.feet[i].c} ile ${b.feet[j].c} gövdeleri üst üste.`, [(Math.max(p.x0, q.x0) + Math.min(p.x1, q.x1)) / 2, (Math.max(p.y0, q.y0) + Math.min(p.y1, q.y1)) / 2], 'Parçaları ayır.', [b.feet[i].c, b.feet[j].c]) }
  if (b.kural.katman === 1) { if (b.tracks.some(t => t.layer === 0)) add('hata', 'DRC_KATMAN', 'Tek yüzlü kartta üst katmanda yol var.', undefined, 'Kuralları iki katmana çevir ya da yolları alta al.'); for (const f of b.feet) if (f.sm && !f.alt) add('hata', 'DRC_KATMAN', `${f.c} yüzey montaj ama bakırsız üst yüzde.`, [f.x, f.y], 'Parçayı seçip F ile alt yüze al.', [f.c]) }
  b.unrouted = eksikler(b); if (b.unrouted.length) add('hata', 'DRC_EKSIK', `${b.unrouted.length} bağlantı eksik: ${b.unrouted.slice(0, 4).map(u => `${u.a.ad}–${u.b.ad}`).join(', ')}`, [b.unrouted[0].a.x, b.unrouted[0].a.y], 'Kesik çizgiyi izleyerek elle çiz ya da "Eksikleri çiz"e bas.')
  // gerçek bakırda akım, ısınma ve gerilim düşümü
  const vs = (v: number, n = 1) => v.toFixed(n).replace('.', ','), NE = { yol: 'yolu', gecis: 'geçişi', kol: 'pedinin ısı kolu', alan: 'bakır alanı' }
  for (const h of (b.guc ??= gucRapor(b)).hatlar) { if (h.oran > 1.02) add(h.isi > 20 ? 'hata' : 'uyari', 'DRC_AKIM', `${h.ad} ${NE[h.ne]} dar: ${vs(h.neA)} A${h.ne === 'alan' ? '/mm' : ''} geçiyor, ${h.isi > 100 ? '100 °C üstünde' : `yaklaşık ${Math.round(h.isi)} °C`} ısınır (en çok 10 °C olmalı).`, h.xy, b.kural.dolgu === 'iki' ? 'GND iki yüzü de kapladığı için güç hattına yer kalmıyor: kuralda GND dolgusunu tek yüze al.' : b.kural.bakir < 2 ? 'Kartı büyüt, parçaları yaklaştır ya da kuralda bakır kalınlığını 2 oz yap.' : 'Kartı büyüt ya da parçaları birbirine yaklaştır.'); if (h.kopuk.length && !b.unrouted.length) add('uyari', 'DRC_AKIM', `${h.ad}: ${h.kopuk.slice(0, 3).join(', ')} kaynağa yalnız kartın içinden bağlı.`, h.xy) }
  for (const y of b.guc.yukler) { const o = y.dusum / (y.volt ?? 5); if (o > 0.03) add(o > 0.08 ? 'hata' : 'uyari', 'DRC_DUSUM', `${y.c} beslemesi kart üstünde ${vs(y.dusum, 2)} V düşüyor (%${vs(o * 100)}).`, y.xy, 'Parçayı güç girişine yaklaştır ya da bakırı kalınlaştır.', [y.c]) }
  for (const f of b.feet) if (f.ref[0] === 'J' && f.kilif !== 'klemens') { const A = Math.max(0, ...f.pads.map(p => Math.abs(p.akim ?? 0))); if (A > 2.5) add('uyari', 'DRC_KONNEKTOR', `${f.c} ucundan ${A.toFixed(1).replace('.', ',')} A geçebilir; pin başlığı yaklaşık 2,5 A taşır.`, [f.x, f.y], 'Parçaya "klemens" yaz: vidalı klemens 10 A taşır.', [f.c]) }
  for (const k of kapaliGiris(b)) add('uyari', 'DRC_GIRIS', `${k.f.c} ${k.ad} girişinin önünde ${k.g.c} var; kablo takmak zor olur.`, [k.f.x, k.f.y], 'Parçayı döndür ya da aralarını aç.', [k.f.c, k.g.c])
  // boşta kalan uçlar
  for (const net of new Set(b.tracks.map(t => t.net))) for (const g of gruplar(b, net)) if (!g.pads.length && g.tracks.length) add('uyari', 'DRC_BOSTA', `${nm(b, net)}: hiçbir pede bağlı olmayan yol.`, [g.tracks[0].x1, g.tracks[0].y1], 'Sil ya da bir pede bağla.')
  return o
}
/** Hattın akımına göre gereken yol genişliği; dolgu taşıyorsa ve akım küçükse 0 */
export const gerekenYol = (b: Pcb, n: number) => { const t = b.nets.nets[n], A = (t?.akim ?? 0) / b.kural.bakir; return A < 0.5 || (n === anaGnd(b) && b.kural.dolgu !== 'yok') ? 0 : Math.min(4, Math.ceil(yolGenisligi(A * 1.12) * 10) / 10) }
/** Her yol parçasından geçebilecek en yüksek akım: parça sökülünce bir yanda kalan yüklerin toplamı. Dolguyla ya da ikinci bir yolla da bağlıysa 0. */
export function yolAkimi(b: Pcb): Map<Track, number> {
  const o = new Map<Track, number>()
  for (const net of new Set(b.tracks.map(t => t.net))) { if ((b.nets.nets[net]?.akim ?? 0) < 0.3) continue; const T = b.tracks.filter(t => t.net === net); if (T.length > 400) continue
    for (const t of T) { const a = { ...b, tracks: b.tracks.filter(q => q !== t && q.net === net), vias: b.vias.filter(v => v.net === net), pads: b.pads.filter(p => p.net === net) }, G = gruplar(a, net, false), s = sg(t), deg = (g: typeof G[0]) => g.pads.some(p => katta(p, t.layer) && segUz(sekil(p), s) - t.w / 2 < -0.02) || g.vias.some(v => pd(v.x, v.y, ...s) - (v.w + t.w) / 2 < -0.02) || g.tracks.some(q => q.layer === t.layer && sd(sg(q), s) - (q.w + t.w) / 2 < -0.02)
      const D = G.filter(deg); if (D.length > 1) { const A = D.map(g => Math.abs(g.pads.reduce((x, p) => x + (p.akim ?? 0), 0))); o.set(t, A.length > 2 ? Math.max(...A) : Math.min(...A)) } } }
  return o
}
/** 1 oz bakırda dış katman yolunun 10 °C ısınmayla taşıyacağı akım (IPC-2221) */
export const akimSiniri = (w: number) => tasir(w)
/**
 * Kartı bitirir: güç alanlarını yayar, yetmeyen hattı öbür yüze de yayar, yüklü geçişlerin yanına yenilerini koyar ve akımı hesaplar.
 * Yayılan alan asıl GND'yi parçalara bölecekse o yüzde yayılmaz.
 */
export function tamamla(b: Pcb, gecisEkle: boolean) {
  const bellek: Bellek = new Map()
  const gnd = anaGnd(b), parca = () => gnd < 0 || b.kural.dolgu === 'yok' ? 0 : gruplar(b, gnd, (b.nets.nets[gnd]?.akim ?? 0) < 0.5).filter(g => g.pads.length).length; b.dar = {}; b.cift = []; b.once = []; for (const p of b.pads) if (p.duz) delete p.duz; b.dolgu = dolguYap(b)
  // iki kolu sığmayan ped alana doğrudan oturur
  const tekKol = () => { const say = new Map<Pad, number>(); for (const d of b.dolgu) for (const k of kolListe(b, d)) say.set(k.p, (say.get(k.p) ?? 0) + 1); let n = 0; for (const [p, k] of say) if (k < 2) { p.duz = true; n++ } return n > 0 }; if (tekKol()) b.dolgu = dolguYap(b)
  const g0 = parca()
  const am: AlanBellek = new Map(), gk = [...new Set(b.dolgu.map(d => d.kat))], kur = (yuz?: number[]) => { b.dolgu = yuz ? [...b.dolgu.filter(d => !yuz.includes(d.kat)), ...dolguYap(b, false, yuz, am)] : dolguYap(b, false, undefined, am); return parca() <= g0 }
  // GND'yi bölen alanlar önce daraltılır, yetmezse o yüzde hiç yayılmaz; sonra bölmeyenler geri verilir
  if (!kur()) { const K = b.dolgu.filter(d => d.dolu && gk.includes(d.kat)).map(d => d.net + ':' + d.kat), hep = (o: number) => { b.dar = Object.fromEntries(K.map(k => [k, o])); return kur(gk) }; const o = [0.5, 0.25, 0].find(hep) ?? 0; for (const k of K.slice(0, 4)) { const e = b.dar![k], d = b.dolgu; b.dar![k] = o ? 1 : 0.5; if (!kur(gk)) { b.dar![k] = e; b.dolgu = d } } }
  if (gecisEkle && b.kural.katman === 2) { const n = b.vias.length; coklaGecis(b, bellek); if (b.vias.length > n) kur() } // yeni geçişlerin çevresi alanlardan açılır
  b.guc = gucRapor(b, bellek)
  // akımı ısı kollarına ya da çevresindeki dar bakıra sığmayan ped
  { let n = 0; for (const h of b.guc.hatlar) if (h.oran > 0.8 && (h.ne === 'kol' || h.ne === 'alan') && h.net === gnd) for (const p of b.pads) if (p.net === gnd && !p.duz && Math.abs(p.akim ?? 0) >= 1) { p.duz = true; n++ } if (n) { kur(gk); b.guc = gucRapor(b, bellek) } }
  // hâlâ yüklü kalan hat: öbür yüze de yayılır, yetmezse alanı komşularından önce açılır
  if (b.kural.alan !== 'yok') for (const h of [...b.guc.hatlar]) for (const L of (b.kural.katman === 2 ? [b.cift, b.once] : [b.once])) {
    const s = b.guc!.hatlar.find(q => q.net === h.net)!; if (s.oran <= 0.8 || L.includes(h.net)) continue; const eski: GucRapor = b.guc!, eskiD = b.dolgu; L.push(h.net); const iyi = kur(); if (iyi) b.guc = gucRapor(b, bellek)
    if (!iyi || b.guc!.hatlar.find(q => q.net === h.net)!.oran > s.oran * 0.95 || b.guc!.hatlar.some(q => q.oran > 0.95 && q.oran > (eski.hatlar.find(z => z.net === q.net)?.oran ?? 0) * 1.05)) { L.pop(); b.dolgu = eskiD; b.guc = eski }
  }
  const enYuk = () => Math.max(0, ...b.guc!.hatlar.map(h => h.oran)), gndYuk = () => b.guc!.hatlar.find(h => h.net === gnd)?.oran ?? 0
  // GND dar boğazda: öbür alanlar ona yer açar, sonra iki yüzdeki GND geçişlerle dikilir
  if (gndYuk() > 0.8 && b.dolgu.some(d => d.dolu && d.net !== gnd)) { const D0 = { ...b.dar }, K = b.dolgu.filter(d => d.dolu && d.net !== gnd).map(d => d.net + ':' + d.kat); let en = [enYuk(), b.dar, b.dolgu, b.guc] as const; for (const o of [0.6, 0.3, 0]) { b.dar = { ...D0, ...Object.fromEntries(K.map(k => [k, Math.min(D0[k] ?? 1, o)])) }; if (!kur()) continue; b.guc = gucRapor(b, bellek); if (enYuk() < en[0] * 0.97) en = [enYuk(), b.dar, b.dolgu, b.guc] } [, b.dar, b.dolgu, b.guc] = en }
  if (gecisEkle && gndYuk() > 0.8 && b.kural.katman === 2) { const y = [b.vias, b.dolgu, b.guc, enYuk()] as const; if (dikis(b, gnd)) { kur(); b.guc = gucRapor(b, bellek); if (enYuk() > y[3]) [b.vias, b.dolgu, b.guc] = [y[0], y[1], y[2]] } }
  if (tekKol()) kur(); b.guc = gucRapor(b)
}
/** İki yüzdeki GND alanını, en yüklü yerin çevresinden başlayarak geçişlerle birbirine diker */
function dikis(b: Pcb, gnd: number): number {
  const D = [0, 1].map(l => b.dolgu.find(d => d.net === gnd && d.kat === l)), xy = b.guc!.hatlar.find(h => h.net === gnd)?.xy; if (!D[0] || !D[1] || !xy) return 0; const w = b.kural.via, r = w / 2 + 0.1, A: [number, number, number][] = []; let n = 0
  for (let y = 2; y < b.h - 2; y += 1.27) for (let x = 2; x < b.w - 2; x += 1.27) if (D.every(d => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, c]) => bolge(d!, x + a, y + c) >= 0))) A.push([Math.hypot(x - xy[0], y - xy[1]), x, y])
  for (const [, x, y] of A.sort((p, q) => p[0] - q[0])) { if (n >= 16) break; const v: Via = { x: +x.toFixed(4), y: +y.toFixed(4), net: gnd, w, drill: b.kural.viaDelik, oto: true }; if (b.vias.some(q => Math.hypot(q.x - v.x, q.y - v.y) < 2.5) || viaHata(b, v)) continue; b.vias = [...b.vias, v]; n++ } return n
}
/** Akımı tek geçişe sığmayan yere yan yana geçişler koyar */
function coklaGecis(b: Pcb, bellek: Bellek) {
  const G = gucRapor(b, bellek); for (const [v, A] of G.via) { let gerek = Math.ceil(A / (viaTasir(v.drill) * 0.8)) - 1; if (gerek <= 0) continue; const w = Math.max(0.4, ...b.tracks.filter(t => t.net === v.net && pd(v.x, v.y, ...sg(t)) < (v.w + t.w) / 2).map(t => t.w))
    for (const R of [1.05, 1.5, 2.1]) for (let k = 0; k < 8 && gerek > 0; k++) { const a = k * Math.PI / 4, y: Via = { ...v, x: +(v.x + R * v.w * Math.cos(a)).toFixed(4), y: +(v.y + R * v.w * Math.sin(a)).toFixed(4), oto: true }, T = ([0, 1] as const).map(l => ({ x1: v.x, y1: v.y, x2: y.x, y2: y.y, layer: l, net: v.net, w: Math.min(w, v.w * 1.5), oto: true })); if (viaHata(b, y) || T.some(t => yolHata(b, t))) continue; b.vias = [...b.vias, y]; b.tracks = [...b.tracks, ...T]; gerek-- } }
}
export { gucRapor, isinma, tasir, viaTasir }

// ---- kartı kurma
/** Eksik bağlantıları çizer; var olan yollara dokunmaz */
export function eksikCiz(b: Pcb): void {
  const gnd = b.kural.dolgu !== 'yok' ? anaGnd(b) : -1, sabit = new Set<unknown>([...b.tracks, ...b.vias])
  /** once: yüzey montaj GND ayakları sinyallerden önce karşı yüzdeki dolguya indirilir, sonradan çizilen yollar onları hapsedemez */
  const cek = (once = false) => { b.dolgu = []; if (once) { const K = b.kural, ust = b.pads.some(p => p.net === gnd && p.smd && !p.kat); b.kural = { ...K, dolgu: ust ? 'alt' : 'ust' }; b.dolgu = dolguYap(b); ekle(b, yonlendir(b, n => n === gnd)); b.kural = K; b.dolgu = [] } ekle(b, yonlendir(b, n => n !== gnd)); if (gnd >= 0) toprakla(b, gnd); onar(b, sabit, gnd); return eksikler(b).length }, ilk = [b.tracks, b.vias] as const; b.kalin = 1; let e = cek()
  if (e && gnd >= 0 && b.kural.katman === 2 && b.pads.some(p => p.net === gnd && p.smd)) { const y = [b.tracks, b.vias, b.dolgu] as const; [b.tracks, b.vias] = ilk; const n = cek(true); if (n < e) e = n; else [b.tracks, b.vias, b.dolgu] = y }
  // akıma göre kalınlaşan yollar yer bırakmadıysa kural genişliğiyle dene; ince kalanı denetim söyler
  for (const k of [0.7, 0.45, 0]) { if (!e || !b.nets.nets.some(n => gerekenYol(b, n.id) > b.kural.iz)) break; const y = [b.tracks, b.vias, b.dolgu] as const; [b.tracks, b.vias] = ilk; b.kalin = k; const n = cek(); if (n < e) e = n; else [b.tracks, b.vias, b.dolgu] = y }
}
function toprakla(b: Pcb, gnd: number) { b.dolgu = dolguYap(b); ekle(b, yonlendir(b, n => n === gnd)); b.dolgu = dolguYap(b); if (gruplar(b, gnd).filter(g => g.pads.length).length > 1) { ekle(b, yonlendir(b, n => n === gnd)); b.dolgu = dolguYap(b) } }
/** Eksik kalan bağlantının çevresindeki otomatik yolları söker, önce eksiği sonra sökülenleri çizer. Eksik azalmazsa geri alır. */
function onar(b: Pcb, sabit: Set<unknown>, gnd: number) {
  const t0 = Date.now(); let U = eksikler(b); if (U.length > 6) return
  for (let tur = 0; tur < 8 && U.length && Date.now() - t0 < 4000; tur++) {
    let iyi = false
    for (const u of U.slice(0, 4)) for (const R of [3, 7]) {
      if (iyi || Date.now() - t0 > 4000) break
      const eski = [b.tracks, b.vias, b.dolgu] as const, yakin = (x: number, y: number, p: Nokta) => Math.hypot(x - p.x, y - p.y) < R
      const sok = new Set(b.tracks.filter(t => t.net !== u.net && !sabit.has(t) && [u.a, u.b].some(p => pd(p.x, p.y, t.x1, t.y1, t.x2, t.y2) < R)).map(t => t.net)); for (const v of b.vias) if (v.net !== u.net && !sabit.has(v) && (yakin(v.x, v.y, u.a) || yakin(v.x, v.y, u.b))) sok.add(v.net)
      if (!sok.size) continue
      b.tracks = b.tracks.filter(t => sabit.has(t) || !sok.has(t.net)); b.vias = b.vias.filter(v => sabit.has(v) || !sok.has(v.net))
      if (gnd >= 0) b.dolgu = dolguYap(b)
      ekle(b, yonlendir(b, n => n === u.net)); ekle(b, yonlendir(b, n => sok.has(n) && n !== gnd)); if (gnd >= 0) toprakla(b, gnd)
      const Y = eksikler(b); if (Y.length < U.length) { U = Y; iyi = true } else [b.tracks, b.vias, b.dolgu] = eski
    }
    if (!iyi) break
  }
}
const ekle = (b: Pcb, r: { tracks: Track[]; vias: Via[] }) => { b.tracks = [...b.tracks, ...r.tracks]; b.vias = [...b.vias, ...r.vias] }
export interface PcbMetin { size: [number, number] | null; yar: number; pos: Map<string, { x: number; y: number; rot: number; alt: boolean; kilit: boolean }>; kural: Kural; genis: [string, number][]; izler: { kat: 0 | 1; w: number; ref: string; pts: [number, number][]; oto: boolean }[]; vialar: { ref: string; x: number; y: number; w: number; drill: number; oto: boolean }[]; delikler: Delik[]; /** Köşelere konacak montaj deliğinin çapı */ kose?: number; yazilar: Yazi[]; elle: boolean; /** Anlaşılmayan satır ve ayarlar */ sorun?: { satir: number; msg: string; coz?: string }[] }
const N2 = String.raw`(-?[\d.]+),(-?[\d.]+)`
export function parsePcb(s: string): PcbMetin {
  const o: PcbMetin = { size: null, yar: 0, pos: new Map(), kural: { ...KURAL }, genis: [], izler: [], vialar: [], delikler: [], yazilar: [], elle: false, sorun: [] }
  s.split('\n').forEach((l0, i) => { const l = l0.trim(); let m; const bil = (msg: string, coz?: string) => o.sorun!.push({ satir: i + 1, msg, coz }); if (!l || /^(#|\/\/)/.test(l)) return
    if ((m = l.match(/^kart\s+([\d.]+)x([\d.]+)(?:\s+yaricap=([\d.]+))?/))) { o.size = [+m[1], +m[2]]; o.yar = +(m[3] ?? 0); const ek = l.slice(m[0].length).trim(); if (ek) bil(`Anlaşılamadı: "${ek}"`, 'Örnek: kart 60x40 yaricap=2') }
    else if (l === 'elle') o.elle = true
    else if ((m = l.match(/^delik\s+kose(?:\s+([\d.]+))?$/))) { const d = +(m[1] ?? 3.2); if (d >= 1 && d <= 8) o.kose = d; else bil(`Anlaşılamadı: "${l}"`, 'Örnek: delik kose 3.2') }
    else if (/^kural\s/.test(l)) for (const q of l.split(/\s+/).slice(1)) { const [k, v] = q.split('='), K = o.kural as any; if (k === 'via') { const [a, b] = (v ?? '').split('/').map(Number); if (a > b && b > 0) { K.via = a; K.viaDelik = b } else bil(`Anlaşılamadı: "${q}"`, 'Örnek: via=0.8/0.4') } else if (k === 'dolgu') { if (/^(yok|alt|ust|iki)$/.test(v)) K.dolgu = v; else bil(`Anlaşılamadı: "${q}"`, 'dolgu: yok, alt, ust ya da iki') } else if (k === 'alan') { if (/^(oto|yok)$/.test(v)) K.alan = v; else bil(`Anlaşılamadı: "${q}"`, 'alan: oto ya da yok') } else if (k === 'katman') K.katman = v === '1' ? 1 : 2; else if (k in K && +v > 0) K[k] = +v; else if (k in K) bil(`Anlaşılamadı: "${q}"`, 'Değer sıfırdan büyük bir sayı olmalı.'); else { const g = suggest(k, Object.keys(KURAL)); bil(`"${k}" ayarı yok.`, g ? `Bunu mu demek istedin: ${g}` : 'Ayarlar: iz, guc, aralik, via, kenar, katman, dolgu, bakir, alan') } }
    else if ((m = l.match(/^genislik\s+(\S+)\s+([\d.]+)/))) o.genis.push([m[1], +m[2]])
    else if ((m = l.match(/^iz\s+(ust|alt)\s+([\d.]+)\s+(\S+)\s+(.+?)(\s+oto)?$/))) { const pts = [...m[4].matchAll(new RegExp(N2, 'g'))].map(q => [+q[1], +q[2]] as [number, number]); if (pts.length > 1 && +m[2] > 0) o.izler.push({ kat: m[1] === 'alt' ? 1 : 0, w: +m[2], ref: m[3], pts, oto: !!m[5] }) }
    else if ((m = l.match(new RegExp(`^via\\s+([^\\s,]+)\\s+${N2}\\s+([\\d.]+)/([\\d.]+)(\\s+oto)?$`)))) o.vialar.push({ ref: m[1], x: +m[2], y: +m[3], w: +m[4], drill: +m[5], oto: !!m[6] })
    else if ((m = l.match(new RegExp(`^delik\\s+([\\d.]+)\\s+${N2}$`)))) o.delikler.push({ d: +m[1], x: +m[2], y: +m[3] })
    else if ((m = l.match(new RegExp(`^yazi\\s+(ust|alt)\\s+([\\d.]+)\\s+${N2}(?:\\s+(\\d+))?\\s+"(.*)"$`)))) o.yazilar.push({ kat: m[1] === 'alt' ? 1 : 0, h: +m[2], x: +m[3], y: +m[4], rot: +(m[5] ?? 0) % 360, s: m[6] })
    else if ((m = l.match(new RegExp(`^(\\S+)\\s+${N2}(?:\\s+(\\d+))?(\\s+alt)?(\\s+kilit)?$`)))) o.pos.set(m[1], { x: +m[2], y: +m[3], rot: Math.round(+(m[4] || 0) / 90) * 90 % 360, alt: !!m[5], kilit: !!m[6] })
    else bil(`Satır anlaşılamadı: "${l}"`, 'Örnekler: kart 60x40 | kural iz=0.4 | led1 12,8 90 | delik 3.2 3,3 | yazi ust 1.5 20,37 "Projem"')
  })
  return o
}
const nf = (v: number) => String(+v.toFixed(4)), nk = (x: number, y: number) => nf(x) + ',' + nf(y)
/** Ağ numarası her derlemede değişebilir; dosyada ağın bir pedi yazılır */
const refOf = (b: Pcb, n: number) => { const p = b.pads.find(p => p.net === n); return p ? p.c + '.' + p.p : '?' }
export function writePcb(b: Pcb, yollar = b.elle): string {
  const o = [`kart ${nf(b.w)}x${nf(b.h)}${b.yar ? ' yaricap=' + nf(b.yar) : ''}`], K = b.kural
  if (JSON.stringify(K) !== JSON.stringify(KURAL)) o.push(`kural iz=${K.iz} guc=${K.guc} aralik=${K.aralik} via=${K.via}/${K.viaDelik} kenar=${K.kenar} katman=${K.katman} dolgu=${K.dolgu}${K.bakir !== 1 ? ` bakir=${K.bakir}` : ''}${K.alan !== 'oto' ? ` alan=${K.alan}` : ''}`)
  for (const [n, w] of b.genis) o.push(`genislik ${refOf(b, n)} ${nf(w)}`)
  for (const f of b.feet) o.push(`${f.c} ${nk(f.x, f.y)}${f.rot || f.alt || f.kilit ? ' ' + f.rot : ''}${f.alt ? ' alt' : ''}${f.kilit ? ' kilit' : ''}`)
  for (const d of b.delikler) o.push(`delik ${nf(d.d)} ${nk(d.x, d.y)}`); for (const y of b.yazilar) o.push(`yazi ${y.kat ? 'alt' : 'ust'} ${nf(y.h)} ${nk(y.x, y.y)}${y.rot ? ' ' + y.rot : ''} "${y.s.replace(/"/g, "'")}"`)
  if (!yollar) return o.join('\n'); o.push('elle')
  // art arda gelen parçaları tek satırda topla
  const kalan = new Set(b.tracks); for (const t of b.tracks) { if (!kalan.delete(t)) continue; const pts: [number, number][] = [[t.x1, t.y1], [t.x2, t.y2]]; for (let d = true; d;) { d = false; for (const q of kalan) if (q.net === t.net && q.layer === t.layer && q.w === t.w && !!q.oto === !!t.oto) { const e = pts.at(-1)!, i = pts[0], es = (a: number, c: number, p: [number, number]) => Math.abs(a - p[0]) < 1e-4 && Math.abs(c - p[1]) < 1e-4; if (es(q.x1, q.y1, e)) pts.push([q.x2, q.y2]); else if (es(q.x2, q.y2, e)) pts.push([q.x1, q.y1]); else if (es(q.x2, q.y2, i)) pts.unshift([q.x1, q.y1]); else if (es(q.x1, q.y1, i)) pts.unshift([q.x2, q.y2]); else continue; kalan.delete(q); d = true; break } } o.push(`iz ${t.layer ? 'alt' : 'ust'} ${nf(t.w)} ${refOf(b, t.net)} ${pts.map(p => nk(...p)).join(' ')}${t.oto ? ' oto' : ''}`) }
  for (const v of b.vias) o.push(`via ${refOf(b, v.net)} ${nk(v.x, v.y)} ${nf(v.w)}/${nf(v.drill)}${v.oto ? ' oto' : ''}`)
  return o.join('\n')
}
/** Metin + devreden kart kurar. Elle düzenlenen kartta yollar metinden gelir, diğerinde otomatik çizilir. */
/** Hatasız ve her hattın bakırı yeterli */
const iyiMi = (b: Pcb) => !b.diags.some(d => d.sev === 'hata') && !b.guc!.hatlar.some(h => h.oran > 1.02)
export function kartKur(feet: Foot[], nl: Netlist, m: PcbMetin, cc: Circuit, ciz = true, taslak = false, tohum = 7): Pcb {
  const b = kur1(feet, nl, m, cc, ciz, taslak, tohum); if (taslak || !ciz || m.elle || tohum !== 7 || iyiMi(b)) return b
  if (feet.some(f => m.pos.has(f.c))) { if (!feet.some(f => !m.pos.has(f.c))) return b; const F = feet.map(f => ({ ...f, pads: f.pads.map(q => ({ ...q })) })), k = kur1(F, nl, m, cc, ciz, taslak, tohum, 5, true); return kartPuan(k) < kartPuan(b) ? k : b } // yeni parça sığmadı: kartı kenarından büyüt
  return enIyiKart(feet, nl, m, cc, 6, 3500, b, undefined, iyiMi) // çizilemeyen hat ya da yetmeyen güç yolu kaldı: başka yerleşimler dene
}
/** Önü başka parçayla kapanan kablo ve fiş girişleri */
export function kapaliGiris(b: Pcb): { f: Foot; ad: string; g: Foot }[] { const o: { f: Foot; ad: string; g: Foot }[] = [], K = b.feet.map(footBox); for (const f of b.feet) for (const { ad, r } of f.giris ?? []) { const q = [Math.max(r[0], f.ox - 11.5), Math.max(r[1], f.oy - 11.5), Math.min(r[2], f.ox + f.w + 11.5), Math.min(r[3], f.oy + f.h + 11.5)], a = don(q[0], q[1], f.rot), c = don(q[2], q[3], f.rot), x0 = f.x + Math.min(a[0], c[0]), x1 = f.x + Math.max(a[0], c[0]), y0 = f.y + Math.min(a[1], c[1]), y1 = f.y + Math.max(a[1], c[1]), i = b.feet.findIndex((g, i) => g !== f && !!g.alt === !!f.alt && Math.min(x1, K[i].x1) - Math.max(x0, K[i].x0) > 0.8 && Math.min(y1, K[i].y1) - Math.max(y0, K[i].y0) > 0.8); if (i >= 0) o.push({ f, ad, g: b.feet[i] }) } return o }
/** Küçük puan iyidir: önce eksik hat, sonra hatalar, geçişler, yol boyu ve kart boyu */
export const kartPuan = (b: Pcb) => b.unrouted.length * 2000 + b.diags.filter(d => d.sev !== 'bilgi' && d.kod !== 'DRC_GIRIS').length * 300 + (b.guc?.hatlar ?? []).reduce((s, h) => s + Math.max(0, h.oran - 1) * 1500, 0) + b.vias.length * 6 + kapaliGiris(b).length * 60 + b.tracks.reduce((s, t) => s + Math.hypot(t.x2 - t.x1, t.y2 - t.y1), 0) * 0.5 + b.w + b.h
/** Farklı başlangıçlarla birçok kart kurar, en iyisini verir. Elle yerleştirilmiş parça varsa onların yeri değişmez, sonuç aynıdır. */
export function enIyiKart(feet: Foot[], nl: Netlist, m: PcbMetin, cc: Circuit, adet: number, ms: number, ilk?: Pcb, haber?: (n: number, b: Pcb) => void, yeter?: (b: Pcb) => boolean): Pcb {
  const t0 = Date.now(), m2 = { ...m, pos: new Map([...m.pos].filter(([, p]) => p.kilit)), elle: false, izler: [], vialar: [] }; let en = ilk, p = ilk ? kartPuan(ilk) : Infinity
  // yerleşim ucuz, yol çizmek pahalı: önce hepsi yerleştirilip puanlanır, yollar yalnız en iyilerde çizilir
  const aday: [number, number][] = []; for (let i = 1; i <= adet && (Date.now() - t0 < ms * 0.35 || i < 3); i++) { const F = feet.map(f => ({ ...f })); aday.push([yerlestir(F, cc, 7 + i * 7919, gndNo(nl)).puan, i]) } aday.sort((a, c) => a[0] - c[0])
  for (const [k, [, i]] of aday.entries()) { if (k && (Date.now() - t0 > ms || k >= Math.max(yeter ? 4 : 3, adet / 5))) break; const F = feet.map(f => ({ ...f, pads: f.pads.map(q => ({ ...q })), alt: undefined, kilit: undefined })), b = kur1(F, nl, m2, cc, true, false, 7 + i * 7919, 1), q = kartPuan(b); if (q < p) { p = q; en = b } haber?.(k + 1, en!); if (yeter?.(en!)) break }
  return en!
}
const gndNo = (nl: Netlist) => new Set(nl.nets.filter(n => n.gnd).map(n => n.id))
function kur1(feet: Foot[], nl: Netlist, m: PcbMetin, cc: Circuit, ciz: boolean, taslak: boolean, tohum: number, deneme = 5, kenar = false): Pcb {
  let w = 50, h = 40; const eski = feet.some(f => m.pos.has(f.c)), yeni: Foot[] = []
  for (const f of feet) { const p = m.pos.get(f.c); if (p) Object.assign(f, { x: p.x, y: p.y, rot: p.rot, alt: p.alt && f.sm, kilit: p.kilit }); else yeni.push(f) }
  if (m.kural.katman === 1) for (const f of feet) if (f.sm) f.alt = true // tek yüzlü kartta bakır altta
  let sigmaz = ''
  if (!eski) {
    ({ w, h } = autoPlace(feet, cc, tohum, deneme, gndNo(nl)))
    if (m.kose) { const e = m.kose / 2 + 1.9; for (const f of feet) { f.x += snap(e); f.y += snap(e) } w = Math.ceil(w + 2 * e); h = Math.ceil(h + 2 * e) }
    // yalnız kart boyu istenmişse yerleşim o boya ortalanır
    if (m.size && feet.length) { const [W, H] = m.size; if (W >= w && H >= h) { const dx = snap((W - w) / 2), dy = snap((H - h) / 2); for (const f of feet) { f.x += dx; f.y += dy } w = W; h = H } else sigmaz = `Parçalar ${W}x${H} mm karta sığmadı, kart ${w}x${h} mm yapıldı.` }
  } else { if (m.size) [w, h] = m.size; else { const k = feet.filter(f => m.pos.has(f.c)).map(footBox); w = Math.ceil(Math.max(...k.map(q => q.x1)) + 3); h = Math.ceil(Math.max(...k.map(q => q.y1)) + 3) } if (yeni.length) ({ w, h } = yeniKoy(feet, yeni, w, h, gndNo(nl), m.delikler, kenar)) }
  if (m.kose && feet.length) { const d = m.kose, e = d / 2 + 1.9; m = { ...m, delikler: [...m.delikler, ...[[e, e], [w - e, e], [e, h - e], [w - e, h - e]].map(([x, y]) => ({ x: +x.toFixed(3), y: +y.toFixed(3), d }))] } }
  const at = new Map<string, number>(); for (const f of feet) for (const p of f.pads) at.set(f.c + '.' + p.p, p.net)
  const b: Pcb = { w, h, yar: Math.min(m.yar, w / 2, h / 2), feet, tracks: [], vias: [], pads: feet.flatMap(absPads), delikler: m.delikler, yazilar: m.yazilar, kural: m.kural, genis: new Map(m.genis.filter(([r]) => at.has(r)).map(([r, v]) => [at.get(r)!, v])), elle: m.elle, unrouted: [], diags: [], nets: nl, dolgu: [] }
  // başvurulan ped silindiyse yolun ağı, değdiği pedden bulunur
  const bul = (ref: string, pts: [number, number][], kat: number) => at.get(ref) ?? b.pads.find(p => katta(p, kat) && pts.some(q => nokUz(sekil(p), q[0], q[1]) < 0))?.net ?? -1
  if (m.elle) { for (const z of m.izler) { const net = bul(z.ref, z.pts, z.kat); for (let i = 1; i < z.pts.length; i++) b.tracks.push({ x1: z.pts[i - 1][0], y1: z.pts[i - 1][1], x2: z.pts[i][0], y2: z.pts[i][1], layer: z.kat, net, w: z.w, ...(z.oto ? { oto: true } : {}) }) } for (const v of m.vialar) b.vias.push({ x: v.x, y: v.y, w: v.w, drill: v.drill, net: bul(v.ref, [[v.x, v.y]], 0), ...(v.oto ? { oto: true } : {}) }) }
  if (taslak) return b
  if (!m.elle && ciz) eksikCiz(b); tamamla(b, !m.elle && ciz)
  b.diags = [...drc(b), ...(m.sorun ?? []).map(q => ({ sev: 'uyari', kod: 'PCB_METIN', msg: q.msg, coz: q.coz, line: q.satir, src: 'pcb' } as PcbHata))]; if (sigmaz) b.diags.push({ sev: 'uyari', kod: 'KART_KUCUK', msg: sigmaz, coz: 'Kart boyunu büyüt ya da parçaları elle yerleştir.', src: 'pcb' } as PcbHata); return b
}
/** Sonradan eklenen parçaları kartın yanındaki boş yere koyar, var olanları oynatmaz */
function yeniKoy(feet: Foot[], yeni: Foot[], w: number, h: number, gndN: Set<number> = new Set(), delik: Delik[] = [], kenar = false) {
  const Y = new Set(yeni), kon = feet.filter(f => !Y.has(f))
  for (const f of yeni) {
    // bağlandığı pedlere en yakın boş yer; GND her yerde olduğundan sayılmaz, kondansatör entegrenin besleme ayağını arar
    const hedef = (K: Foot[]) => K.flatMap(g => g.pads.filter(p => p.net >= 0 && !gndN.has(p.net) && f.pads.some(q => q.net === p.net)).map(p => { const [x, y] = don(p.x, p.y, g.rot); return [g.x + x, g.y + y] as [number, number] })), IC = f.type === 'kondansator' ? hedef(kon.filter(g => g.ic)) : [], H = IC.length ? IC : hedef(kon), K = kon.map(footBox)
    let en = Infinity, yer: { x: number; y: number; rot: number } | null = null
    if (!kenar) for (const rot of f.pads.length === 2 ? [0, 90] : [0]) { f.x = 0; f.y = 0; f.rot = rot; const q0 = footBox(f), fw = q0.x1 - q0.x0, fh = q0.y1 - q0.y0, ara = f.pads.length === 2 ? 0.8 : 1.2, bos = (x: number, y: number) => K.every(q => x >= q.x1 + ara || x + fw <= q.x0 - ara || y >= q.y1 + ara || y + fh <= q.y0 - ara) && delik.every(d => Math.hypot(Math.max(0, x - d.x, d.x - x - fw), Math.max(0, y - d.y, d.y - y - fh)) > d.d + 0.3)
      for (let y = 1.5; y + fh < h - 1.5; y += IZG / 2) for (let x = 1.5; x + fw < w - 1.5; x += IZG / 2) { const X = snap(x - q0.x0), Z = snap(y - q0.y0), bx = X + q0.x0, by = Z + q0.y0, u = H.length ? Math.min(...H.map(([a, c]) => Math.hypot(bx + fw / 2 - a, by + fh / 2 - c))) : by * 1000 + bx; if (u < en && bos(bx, by)) { en = u; yer = { x: X, y: Z, rot } } } }
    if (yer) Object.assign(f, yer); else {
      // kart, hedefe yakın olan kenarından büyütülür
      f.x = 0; f.y = 0; f.rot = 0; const [a, c] = H[0] ?? [w, 2], sag = w - a < h - c; if (f.pads.length === 2 && sag) f.rot = 90; const q = footBox(f), fw = q.x1 - q.x0, fh = q.y1 - q.y0, S = (v: number, m: number) => Math.max(2, Math.min(m, v))
      if (sag) { f.x = snap(w - q.x0); f.y = snap(S(c - fh / 2, h - fh - 2) - q.y0); w = Math.ceil(w + fw + 3); h = Math.max(h, Math.ceil(fh + 5)) } else { f.y = snap(h - q.y0); f.x = snap(S(a - fw / 2, w - fw - 2) - q.x0); h = Math.ceil(h + fh + 3); w = Math.max(w, Math.ceil(fw + 5)) } } kon.push(f)
  } return { w, h }
}
/** İşlenmemiş metinden kart; testler ve arayüz aynı yolu kullanır */
export const kartBoyutla = fitBoard
