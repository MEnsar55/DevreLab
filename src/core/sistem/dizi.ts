/** Yerleştirme yardımcıları: hizalama, eşit dağıtma, yapışan kılavuzlar, tablaya ve kutuya dizme, baskı yönü. Hepsi mm. */
import type { Tri, V3 } from './ag3'
import { uygula, type Poz } from './sistem'
export interface K3 { a: V3; b: V3 }
export const birlesim = (K: K3[]): K3 => ({ a: [0, 1, 2].map(i => Math.min(...K.map(k => k.a[i]))) as V3, b: [0, 1, 2].map(i => Math.max(...K.map(k => k.b[i]))) as V3 })
/** Döndürülmüş kutunun eksenlere paralel sınırı */
export const donKutu = (P: Poz, k: K3): K3 => birlesim([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const p = uygula(P, [i & 1 ? k.b[0] : k.a[0], i & 2 ? k.b[1] : k.a[1], i & 4 ? k.b[2] : k.a[2]]); return { a: p, b: p } }))
/** Her cismin kayması: hepsi başa (-1), ortaya (0) ya da sona (1) hizalanır */
export function hizala(K: K3[], e: 0 | 1 | 2, yer: -1 | 0 | 1): number[] { const B = birlesim(K); return K.map(k => yer < 0 ? B.a[e] - k.a[e] : yer > 0 ? B.b[e] - k.b[e] : (B.a[e] + B.b[e] - k.a[e] - k.b[e]) / 2) }
/** Uçtakiler yerinde kalır, aralarındaki boşluklar eşitlenir; sığmıyorsa merkezler eşit aralıklı olur */
export function dagit(K: K3[], e: 0 | 1 | 2): number[] {
  const o = K.map(() => 0); if (K.length < 3) return o; const S = K.map((k, i) => ({ k, i })).sort((x, y) => x.k.a[e] + x.k.b[e] - y.k.a[e] - y.k.b[e]), boy = (k: K3) => k.b[e] - k.a[e], ilk = S[0].k, son = S.at(-1)!.k, bos = son.a[e] - ilk.b[e] - S.slice(1, -1).reduce((s, q) => s + boy(q.k), 0)
  if (bos >= 0) { const g = bos / (S.length - 1); let x = ilk.b[e]; for (const { k, i } of S.slice(1, -1)) { o[i] = x + g - k.a[e]; x += g + boy(k) } } else { const m = (k: K3) => (k.a[e] + k.b[e]) / 2, ad = (m(son) - m(ilk)) / (S.length - 1); S.slice(1, -1).forEach(({ k, i }, j) => { o[i] = m(ilk) + ad * (j + 1) - m(k) }) } return o
}
/** Taşınan cismin kenarı ya da ortası başka birininkine yaklaşınca oraya yapışır; ekseni eşleşen yerlere kılavuz çizgisi verir */
export function yapistir(ben: K3, D: K3[], esik: number, eksenler: (0 | 1 | 2)[] = [0, 1, 2]): { d: V3; cizgi: [V3, V3][] } {
  const d: V3 = [0, 0, 0], cizgi: [V3, V3][] = [], uc = (k: K3, e: number) => [k.a[e], (k.a[e] + k.b[e]) / 2, k.b[e]], bul: { e: number; v: number; k: K3 }[] = []
  for (const e of eksenler) { let en = esik, b: { v: number; k: K3 } | null = null; const B = uc(ben, e); for (const k of D) uc(k, e).forEach((v, j) => B.forEach((w, i) => { /* orta yalnız ortaya, kenar kenara */ if ((i === 1) !== (j === 1)) return; const f = Math.abs(v - w); if (f < en - 1e-6) { en = f; d[e] = v - w; b = { v, k } } })); if (b) bul.push({ e, ...(b as { v: number; k: K3 }) }) }
  const y: K3 = { a: ben.a.map((v, i) => v + d[i]) as V3, b: ben.b.map((v, i) => v + d[i]) as V3 }
  for (const { e, v, k } of bul) { const u = [0, 1, 2].filter(i => i !== e), g = u.reduce((p, q) => Math.abs((k.a[p] + k.b[p] - y.a[p] - y.b[p])) >= Math.abs(k.a[q] + k.b[q] - y.a[q] - y.b[q]) ? p : q), o = u.find(i => i !== g)!, p: V3 = [0, 0, 0], q: V3 = [0, 0, 0]; p[e] = q[e] = v; p[g] = Math.min(k.a[g], y.a[g]) - 4; q[g] = Math.max(k.b[g], y.b[g]) + 4; p[o] = q[o] = (y.a[o] + y.b[o]) / 2; cizgi.push([p, q]) }
  return { d, cizgi }
}
// ---- baskı yönü ve tabla
export interface Yon { /** Gövdeyi tablaya çeviren dönme */ r: number[]; /** Destek isteyen yüzey, mm² */ destek: number; /** Tablaya değen yüzey, mm² */ taban: number }
const YONLER: number[][] = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 0, 0, -1, 0, 0, 0, -1], [1, 0, 0, 0, 0, 1, 0, -1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, -1, 0, 1, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0]]
/** Altı ana yönden en az destek isteyeni, eşitse tablaya en geniş oturanı ve en alçak duranı seçer */
export function baskiYonu(t: Tri): Yon {
  const n = t.length / 9, N = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const o = i * 9, u = [t[o + 3] - t[o], t[o + 4] - t[o + 1], t[o + 5] - t[o + 2]], v = [t[o + 6] - t[o], t[o + 7] - t[o + 1], t[o + 8] - t[o + 2]], c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...c) || 1; N.set([c[0] / L, c[1] / L, c[2] / L, L / 2], i * 4) }
  let en: (Yon & { p: number }) | null = null
  for (const r of YONLER) { const z = (i: number) => r[6] * t[i] + r[7] * t[i + 1] + r[8] * t[i + 2]; let zn = Infinity, zx = -Infinity; for (let i = 0; i < t.length; i += 3) { const v = z(i); if (v < zn) zn = v; if (v > zx) zx = v } let destek = 0, taban = 0; for (let i = 0; i < n; i++) { const nz = r[6] * N[i * 4] + r[7] * N[i * 4 + 1] + r[8] * N[i * 4 + 2]; if (nz > -0.72) continue; const o = i * 9, y = Math.min(z(o), z(o + 3), z(o + 6)); if (y < zn + 0.05) { if (nz < -0.99) taban += N[i * 4 + 3] } else if (y > zn + 0.4) destek += N[i * 4 + 3] } const p = destek + (taban < 20 ? 400 : 0) - Math.min(taban, 5000) * 0.05 + (zx - zn) * 0.5; if (!en || p < en.p - 1e-3) en = { r, destek, taban, p } }
  return { r: en!.r, destek: en!.destek, taban: en!.taban }
}
export interface Konan { x: number; y: number; /** 90° döndürüldü */ don: boolean; tabla: number }
/** Dikdörtgenleri tablalara dizer; konum köşeden ölçülür. Tablaya hiç sığmayan için tabla -1 */
export function tablaDiz(P: { en: number; boy: number }[], W: number, H: number, ara = 5): Konan[] {
  const o: Konan[] = P.map(() => ({ x: 0, y: 0, don: false, tabla: -1 })), T: { x: number; y: number; w: number; h: number }[][] = []
  for (const i of P.map((_, i) => i).sort((a, b) => Math.max(P[b].en, P[b].boy) - Math.max(P[a].en, P[a].boy) || P[b].en * P[b].boy - P[a].en * P[a].boy)) for (let k = 0; k <= T.length; k++) {
    if (k === T.length) { if (!((P[i].en <= W && P[i].boy <= H) || (P[i].en <= H && P[i].boy <= W))) break; T.push([]) } let b: { x: number; y: number; w: number; h: number; don: boolean; p: number } | null = null; const K = T[k]
    for (const don of [false, true]) { const w = don ? P[i].boy : P[i].en, h = don ? P[i].en : P[i].boy; for (const x of [0, ...K.map(q => q.x + q.w + ara)]) for (const y of [0, ...K.map(q => q.y + q.h + ara)]) { if (x + w > W + 1e-6 || y + h > H + 1e-6 || K.some(q => x < q.x + q.w + ara - 1e-6 && x + w + ara > q.x + 1e-6 && y < q.y + q.h + ara - 1e-6 && y + h + ara > q.y + 1e-6)) continue; const p = Math.max(x + w, y + h) * 10 + x + y + (don ? 0.5 : 0); if (!b || p < b.p) b = { x, y, w, h, don, p } } }
    if (b) { K.push(b); o[i] = { x: b.x, y: b.y, don: b.don, tabla: k }; break } }
  // her tabladaki takım ortaya alınır
  T.forEach((K, k) => { const w = Math.max(...K.map(q => q.x + q.w)), h = Math.max(...K.map(q => q.y + q.h)); for (const q of o) if (q.tabla === k) { q.x += (W - w) / 2; q.y += (H - h) / 2 } }); return o
}
export interface Dizilecek { en: number; boy: number; /** Merkezine göre, başkasının giremeyeceği yerler (fiş önü) */ yasak?: { a: [number, number]; b: [number, number] }[]; /** Dışarı bakması gereken kenarları */ disa?: ('sag' | 'sol' | 'arka' | 'on')[] }
/** Parçaları en küçük dikdörtgene dizer; ilk parça yerinde kalır, ötekiler çevresine gelir. Dönen: merkezler ve takımın sınırı */
export function paketle(P: Dizilecek[], ara = 3): { yer: { x: number; y: number; don: 0 | 90 }[]; a: [number, number]; b: [number, number] } {
  const K: { x: number; y: number; w: number; h: number }[] = [], yer = P.map(() => ({ x: 0, y: 0, don: 0 as 0 | 90 })), sira = [0, ...P.map((_, i) => i).slice(1).sort((a, b) => P[b].en * P[b].boy - P[a].en * P[a].boy)], ilk = P[0]; let yas: { a: [number, number]; b: [number, number] }[] = []
  for (const i of sira) { const p = P[i]; if (i === 0) { K.push({ x: -p.en / 2, y: -p.boy / 2, w: p.en, h: p.boy }); yas = p.yasak ?? []; continue }
    let b: { x: number; y: number; w: number; h: number; don: 0 | 90; p: number } | null = null
    for (const don of [0, 90] as const) { const w = don ? p.boy : p.en, h = don ? p.en : p.boy, X = K.flatMap(q => [q.x + q.w + ara, q.x - w - ara, q.x, q.x + q.w - w, q.x + (q.w - w) / 2]), Y = K.flatMap(q => [q.y + q.h + ara, q.y - h - ara, q.y, q.y + q.h - h, q.y + (q.h - h) / 2]); for (const x of X) for (const y of Y) { if (K.some(q => x < q.x + q.w + ara - 1e-6 && x + w + ara > q.x + 1e-6 && y < q.y + q.h + ara - 1e-6 && y + h + ara > q.y + 1e-6) || yas.some(q => x < q.b[0] && x + w > q.a[0] && y < q.b[1] && y + h > q.a[1])) continue; const A = [...K, { x, y, w, h }], x0 = Math.min(...A.map(q => q.x)), x1 = Math.max(...A.map(q => q.x + q.w)), y0 = Math.min(...A.map(q => q.y)), y1 = Math.max(...A.map(q => q.y + q.h)), W = x1 - x0, H = y1 - y0, uz = (ilk.disa ?? []).reduce((s, d) => s + (d === 'sag' ? x1 - ilk.en / 2 : d === 'sol' ? -ilk.en / 2 - x0 : d === 'arka' ? y1 - ilk.boy / 2 : -ilk.boy / 2 - y0), 0), pu = W * H + Math.abs(W - H) * 6 + uz * 400 + Math.hypot(x + w / 2, y + h / 2) + (don ? 1 : 0); if (!b || pu < b.p) b = { x, y, w, h, don, p: pu } } }
    K.push(b!); yer[i] = { x: b!.x + b!.w / 2, y: b!.y + b!.h / 2, don: b!.don } }
  const a: [number, number] = [Math.min(...K.map(q => q.x)), Math.min(...K.map(q => q.y))], c: [number, number] = [Math.max(...K.map(q => q.x + q.w)), Math.max(...K.map(q => q.y + q.h))]; return { yer, a, b: c }
}
export interface Basilan { ad: string; /** Yerine ve yönüne getirilmiş üçgenler */ tri: Tri; boy: V3; /** PLA, dolgusu %20 */ gram: number; destek: number; tabla: number }
const yonler = new WeakMap<Tri, Yon>()
/** Gövdeleri baskı yönüne çevirip tablalara dizer; sığmayanın tablası -1 */
export function tablaHesap(G: { ad: string; tri: Tri }[], W: number, H: number, Z: number): Basilan[] {
  const L = G.map(({ ad, tri }) => {
    let y = yonler.get(tri); if (!y) { y = baskiYonu(tri); yonler.set(tri, y) } const r = y.r, t = new Float32Array(tri.length), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { const v = r[k * 3] * tri[i] + r[k * 3 + 1] * tri[i + 1] + r[k * 3 + 2] * tri[i + 2]; t[i + k] = v; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v }
    let V = 0, A = 0; for (let i = 0; i < t.length; i += 9) { const [x, p, q, u, v, w, k, l, m] = t.subarray(i, i + 9); V += (x * (v * m - w * l) - p * (u * m - w * k) + q * (u * l - v * k)) / 6; const e = [u - x, v - p, w - q], f = [k - x, l - p, m - q]; A += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2 }
    const kabuk = Math.min(V, A * 0.8); return { ad, t, a, boy: [0, 1, 2].map(i => b[i] - a[i]) as V3, gram: (kabuk + (V - kabuk) * 0.2) * 0.00124, destek: y.destek } })
  const o = tablaDiz(L.map(q => q.boy[2] > Z ? { en: Infinity, boy: Infinity } : { en: q.boy[0], boy: q.boy[1] }), W, H)
  return L.map((q, i) => { const { x, y, don, tabla } = o[i], t = q.t; for (let j = 0; j < t.length; j += 3) { const u = t[j] - q.a[0], v = t[j + 1] - q.a[1]; t[j] = x + (don ? q.boy[1] - v : u); t[j + 1] = y + (don ? u : v); t[j + 2] -= q.a[2] } return { ad: q.ad, tri: t, boy: q.boy, gram: q.gram, destek: q.destek, tabla } })
}
