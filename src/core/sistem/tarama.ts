import type { Tri, V3 } from './ag3'
import { azalt, enYakin, haricler, kesisir, kesitSuz, yakinMi, type Cift, type Muaf } from './agag'
import { Agac, kutuAg, kutuKutu, type Cisim, type Kutu } from './carpisma'
import { BIRIM_POZ, carp, donme, govdePozlari, govdeYeri, ters, uygula, type Eklem, type Poz, type Sistem, type Yer } from './sistem'
/**
 * Eklemlerin bütün aralığında çarpışma araması. Açıya göre sabit adım yerine, o duruştaki gerçek boşluk ölçülür:
 * boşluk, hareketli yanın en uçtaki noktasının alacağı yoldan büyükse aradaki bütün açılar kesin temizdir.
 */
export type Aci = Record<string, number>
export interface Nesne { ad: string; govde: string; ag: Agac; yer: Poz; cisim?: Cisim; /** Aynı işi yeniden yapmamak için */ iz: string }
export interface Hareket { a: Nesne; b: Nesne; eklem: Eklem[]; /** Eklem başına, ayrılma yarıçapı (mm) */ yol: Map<string, number>; c: Cift; /** Doğrudan bağlı gövdelerde aradaki eklem */ ara?: Eklem; muafUz: number }
export const ESIK = 0.15, PAY = 0.02, D = Math.PI / 180
/** Tek eklemde ve çok eklemde, boşluk kalmayan yerde uçtaki noktanın en büyük adımı (mm) */
const ADIM1 = 1, ADIMN = 3
const kutuUcgen = (K: Kutu[]): Tri => { const o = new Float32Array(K.length * 108); let n = 0; for (const k of K) { const p = (i: number): V3 => [k.m[0] + (i & 1 ? 1 : -1) * k.h[0], k.m[1] + (i & 2 ? 1 : -1) * k.h[1], k.m[2] + (i & 4 ? 1 : -1) * k.h[2]]; for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) for (const i of [a, b, c, a, c, d]) { o.set(p(i), n); n += 3 } } return o }
export const nesneYap = (S: Sistem, C: { y: Yer; c: Cisim }[], aglar: Map<string, Agac>): Nesne[] => [...S.govdeler.flatMap(g => { const ag = aglar.get(g.ad); return ag ? [{ ad: g.ad, govde: g.ad, ag, yer: BIRIM_POZ, iz: `${g.dosya}|${g.birim}|${ag.t.length}|${ag.s.a}|${ag.s.b}` }] : [] }), ...C.map(({ y, c }) => ({ ad: y.ad, govde: y.govde, ag: new Agac(kutuUcgen(c.kutular)), yer: { r: donme(y.don), t: y.p }, cisim: c, iz: JSON.stringify([y.p, y.don, c.kutular.map(k => [k.ad, k.m, k.h])]) }))]
const zincir = (S: Sistem, g: string): Eklem[] => { const o: Eklem[] = []; for (let k = g, i = 0; i < 60; i++) { const e = S.eklemler.find(x => x.bagli === k); if (!e) break; o.unshift(e); k = e.govde } return o }
/** Birbirine göre oynayan (ya da oynatan eklemi olmayan) iki nesne */
export function ciftYap(S: Sistem, a: Nesne, b: Nesne, suz = true): Hareket {
  let A = zincir(S, a.govde), B = zincir(S, b.govde); while (A.length && B.length && A[0] === B[0]) { A = A.slice(1); B = B.slice(1) }
  const P0 = new Map(S.govdeler.map(g => [g.ad, govdeYeri(S, g.ad)])), yer = (g: string) => P0.get(g) ?? BIRIM_POZ, yol = new Map<string, number>()
  for (const [n, Z] of [[a, A], [b, B]] as [Nesne, Eklem[]][]) if (Z.length) {
    const M = carp(yer(n.govde), n.yer), t = n.ag.t, eks = (e: Eklem) => { const p = yer(e.govde), o = uygula(p, e.merkez), q = uygula(p, [e.merkez[0] + e.eksen[0], e.merkez[1] + e.eksen[1], e.merkez[2] + e.eksen[2]]), L = Math.hypot(...e.eksen); return { o, u: [(q[0] - o[0]) / L, (q[1] - o[1]) / L, (q[2] - o[2]) / L] as V3 } }
    const E = Z.map(eks), s = E.at(-1)!; let eU = 0, nU = 0; const r = M.r, sx = M.t[0] - s.o[0], sy = M.t[1] - s.o[1], sz = M.t[2] - s.o[2]; for (let i = 0; i < t.length; i += 3) { const t0 = t[i], t1 = t[i + 1], t2 = t[i + 2], x = r[0] * t0 + r[1] * t1 + r[2] * t2 + sx, y = r[3] * t0 + r[4] * t1 + r[5] * t2 + sy, z = r[6] * t0 + r[7] * t1 + r[8] * t2 + sz, k = x * s.u[0] + y * s.u[1] + z * s.u[2], d = x * x + y * y + z * z; if (d > nU) nU = d; if (d - k * k > eU) eU = d - k * k }
    let R = Math.sqrt(nU); yol.set(Z.at(-1)!.ad, Math.sqrt(eU)); for (let i = Z.length - 2; i >= 0; i--) { R += Math.hypot(...E[i].o.map((v, k) => v - E[i + 1].o[k])); yol.set(Z[i].ad, R) } }
  const ara = A.length + B.length === 1 ? [...A, ...B][0] : undefined, h: Hareket = { a, b, eklem: [...A, ...B], yol, c: { A: a.ag, B: b.ag, tA: a.ag, tB: b.ag, muaf: null }, ara: ara && new Set([a.govde, b.govde]).has(ara.govde) && new Set([a.govde, b.govde]).has(ara.bagli) ? ara : undefined, muafUz: 0 }
  // tek eklem: eksen kesitinde karşılaşmayan üçgenler hiçbir açıda çarpışmaz
  if (ara && suz) { const [x, y] = kesitSuz(a.ag, eksenOf(S, ara, a, 0), b.ag, eksenOf(S, ara, b, 0), !a.cisim, !b.cisim); h.c.A = azalt(a.ag, x, t => new Agac(t)); h.c.B = azalt(b.ag, y, t => new Agac(t)) }
  if (h.ara?.muaf) muafYaz(S, h, h.ara.muaf); return h
}
/** Eklemin ekseni, nesnenin kendi eksenlerinde */
const eksenOf = (S: Sistem, e: Eklem, n: Nesne, r: number): Muaf => { const M = carp(ters(carp(govdeYeri(S, n.govde), n.yer)), govdeYeri(S, e.govde)), o = uygula(M, e.merkez), q = uygula(M, [e.merkez[0] + e.eksen[0], e.merkez[1] + e.eksen[1], e.merkez[2] + e.eksen[2]]), L = Math.hypot(...e.eksen); return { o, u: [(q[0] - o[0]) / L, (q[1] - o[1]) / L, (q[2] - o[2]) / L], r } }
export function muafYaz(S: Sistem, h: Hareket, r: number) { const e = h.ara!, mA = eksenOf(S, e, h.a, r), mB = eksenOf(S, e, h.b, r); h.muafUz = r; h.c = { ...h.c, A: h.a.cisim ? h.c.A : azalt(h.c.A, haricler(h.c.A, mA), t => new Agac(t)), B: h.b.cisim ? h.c.B : azalt(h.c.B, haricler(h.c.B, mB), t => new Agac(t)), muaf: h.a.cisim || h.b.cisim ? null : mA } }
export const goreli = (S: Sistem, h: Hareket, a: Aci): Poz => { const G = govdePozlari(S, a); return carp(ters(carp(G.get(h.a.govde) ?? BIRIM_POZ, h.a.yer)), carp(G.get(h.b.govde) ?? BIRIM_POZ, h.b.yer)) }
export interface Deger { p: V3; mm?: number; kutu?: string; tahmin?: boolean }
/** O duruşta değiyorlar mı? p: a'nın eksenlerinde bir nokta */
export function degiyor(h: Hareket, M: Poz): Deger | null {
  const { a, b } = h, kis = (k: Kutu): Kutu => ({ ...k, h: k.h.map(v => Math.max(0.01, v - PAY)) as V3 }); let en: Deger | null = null
  if (!a.cisim && !b.cisim) { const k = kesisir(h.c, M, ESIK); return k && { p: k.p } }
  if (a.cisim && b.cisim) { for (const x of a.cisim.kutular) for (const y of b.cisim.kutular) { const d = kutuKutu(x, BIRIM_POZ, y, M); if (d > ESIK && d > (en?.mm ?? 0)) en = { p: x.m, mm: d, kutu: x.ad + '|' + y.ad, tahmin: x.tahmin || y.tahmin } } return en }
  const [c, ag, tam, P] = a.cisim ? [a.cisim, h.c.B, h.c.tB, ters(M)] as const : [b.cisim!, h.c.A, h.c.tA, M] as const
  for (const k of c.kutular) { let d = kutuAg(kis(k), P, ag); if (!d && tam.icinde(uygula(P, k.m))) d = Math.min(...k.h); if (d > ESIK && d > (en?.mm ?? 0)) en = { p: a.cisim ? k.m : uygula(M, k.m), mm: d, kutu: k.ad, tahmin: k.tahmin } } return en
}
const uzunluk = (h: Hareket, A: Aci, B: Aci) => h.eklem.reduce((s, e) => s + (h.yol.get(e.ad) ?? 0) * Math.abs(B[e.ad] - A[e.ad]) * D, 0)
const arada = (A: Aci, B: Aci, t: number): Aci => Object.fromEntries(Object.keys(B).map(k => [k, A[k] + (B[k] - A[k]) * t]))
export interface Sure { bitis: number; /** Denenen duruş sayısı */ say: number; /** Boşluk kalmayan yerde kalan en büyük adım, mm */ adim: number; tam: boolean }
/** İki duruş arasında doğrusal ilerler; ilk değdiği duruşu 0,1 mm duyarlıkla verir */
export function yuru(S: Sistem, h: Hareket, A: Aci, B: Aci, z: Sure): { aci: Aci; d: Deger } | null {
  const L = uzunluk(h, A, B), at = (t: number) => { z.say++; return degiyor(h, goreli(S, h, arada(A, B, t))) }; let d = at(0); if (d) return { aci: A, d }; if (L < 1e-6) return null
  let t = 0, son = 8; while (t < 1) {
    const gec = Date.now() > z.bitis, enAz = gec ? 12 : ADIM1; if (gec) z.tam = false; const g = enYakin(h.c, goreli(S, h, arada(A, B, t)), Math.max(enAz, son * 4) * 1.5, false, enAz), ad = Math.max(enAz, g * 0.999); if (g < enAz) z.adim = Math.max(z.adim, enAz); son = ad
    const y = Math.min(1, t + ad / L); d = at(y); if (d) { let a = t, b = y; while ((b - a) * L > 0.1) { const m = (a + b) / 2, q = at(m); if (q) { b = m; d = q } else a = m } return { aci: arada(A, B, b), d } } t = y }
  return null
}
/** Hareketli çiftin bütün aralığında ilk çarpışma */
export function tara(S: Sistem, h: Hareket, z: Sure): { aci: Aci; d: Deger }[] {
  const su: Aci = Object.fromEntries(S.eklemler.map(e => [e.ad, e.su])), E = h.eklem.filter(e => e.cok > e.en && (h.yol.get(e.ad) ?? 0) > 1e-6)
  if (E.length <= 1) { const e = E[0]; if (!e) { z.say++; const d = degiyor(h, goreli(S, h, su)); return d ? [{ aci: su, d }] : [] } const o = [e.cok, e.en].filter(v => v !== e.su).map(v => yuru(S, h, su, { ...su, [e.ad]: v }, z)).filter(q => !!q); return o.length > 1 && o[0]!.aci === su ? [o[0]!] : o as { aci: Aci; d: Deger }[] }
  // çok eklem: aralık kutularını, boşluk yetmeyen yerde ikiye bölerek ara
  // yüzeyler uzakken geriye yalnız "biri ötekinin içinde mi" sorusu kalır; tek kutu yeter
  const ilkKutu = (n: Nesne): Nesne => n.cisim ? { ...n, cisim: { ...n.cisim, kutular: n.cisim.kutular.slice(0, 1) } } : n, tek: Hareket = { ...h, a: ilkKutu(h.a), b: ilkKutu(h.b) }
  const R = E.map(e => h.yol.get(e.ad)! * D), K: { c: number[]; h: number[] }[] = [{ c: E.map(e => (e.en + e.cok) / 2), h: E.map(e => (e.cok - e.en) / 2) }], hd = (q: typeof K[0]) => q.h.reduce((s, v, i) => s + v * R[i], 0), bas = z.say, ilk = degiyor(h, goreli(S, h, su)); if (ilk) return [{ aci: su, d: ilk }]
  for (let i = 0; i < K.length; i++) {
    const q = K[i], s = hd(q), aci = { ...su, ...Object.fromEntries(E.map((e, j) => [e.ad, q.c[j]])) }; if (Date.now() > z.bitis || z.say - bas > 60000) { z.tam = false; z.adim = Math.max(z.adim, ...K.slice(i, i + 50000).map(k => 2 * hd(k)).slice(0, 1)); break } z.say++
    const M = goreli(S, h, aci), yakin = yakinMi(h.c, M, s), d = degiyor(yakin ? h : tek, M)
    if (d) { const y = yuru(S, h, su, aci, z); return [y ?? { aci, d }] }
    if (!yakin) continue; if (2 * s <= ADIMN) { z.adim = Math.max(z.adim, 2 * s); continue }
    let j = 0; for (let k = 1; k < R.length; k++) if (q.h[k] * R[k] > q.h[j] * R[j]) j = k; for (const y of [-1, 1]) K.push({ c: q.c.map((v, k) => k === j ? v + y * q.h[k] / 2 : v), h: q.h.map((v, k) => k === j ? v / 2 : v) })
    if (i > 4096 && i % 4096 === 0) { K.splice(0, i); i = 0 }
  }
  return []
}
/** Çarpışmanın çevresinde en derin yer */
export function enDerin(S: Sistem, h: Hareket, aci: Aci, z: Sure): { aci: Aci; d: Deger } { let en = { aci, d: degiyor(h, goreli(S, h, aci)) ?? { p: [0, 0, 0] as V3, mm: 0 } }; for (const e of h.eklem) { const R = (h.yol.get(e.ad) ?? 1) * D, bas = en.aci; for (let mm = -40; mm <= 40; mm += 1) { const v = bas[e.ad] + mm / Math.max(R, 0.01); if (v < e.en || v > e.cok) continue; z.say++; const x = { ...bas, [e.ad]: v }, d = degiyor(h, goreli(S, h, x)); if (d && (d.mm ?? 0) > (en.d.mm ?? 0)) en = { aci: x, d } } } return en }
/** Her eklem açısı için en küçük boşluk; öteki eklemler şimdiki açısında durur */
export interface AcikSatir { eklem: string; aci: number; bosluk: number; nerede: string; ciftler: (number | null)[] }
export function acikListesi(S: Sistem, N: Nesne[], bitis = Infinity): { ciftler: string[]; satirlar: AcikSatir[] } {
  const H: Hareket[] = []; N.forEach((a, i) => N.slice(i + 1).forEach(b => { const h = ciftYap(S, a, b, false); if (h.eklem.length) { if (h.ara && !a.cisim && !b.cisim) { const r = zatenIcice(S, h); if (r) muafYaz(S, h, r + 0.5) } H.push(h) } })); const su: Aci = Object.fromEntries(S.eklemler.map(e => [e.ad, e.su])), satirlar: AcikSatir[] = []
  for (const e of S.eklemler) { const n = Math.min(180, Math.max(1, Math.round(e.cok - e.en))), J = H.map(h => h.eklem.includes(e)); for (let i = 0; i <= n; i++) { if (Date.now() > bitis) break; const v = e.en + (e.cok - e.en) * i / n, a = { ...su, [e.ad]: v }, B = H.map((h, j) => { if (!J[j]) return null; const M = goreli(S, h, a); return degiyor(h, M) ? 0 : enYakin(h.c, M, 1000, true) }); let k = -1; B.forEach((x, j) => { if (x !== null && (k < 0 || x < B[k]!)) k = j }); if (k >= 0) satirlar.push({ eklem: e.ad, aci: +v.toFixed(2), bosluk: B[k]!, nerede: `${H[k].a.ad}–${H[k].b.ad}`, ciftler: B }) } }
  return { ciftler: H.map(h => `${h.a.ad}–${h.b.ad}`), satirlar }
}
export const acikCsv = (L: ReturnType<typeof acikListesi>, t: (s: string) => string = s => s): string => { const n = (v: number | null) => v === null ? '' : v >= 999 ? '>999' : v.toFixed(2).replace('.', ','); return '\ufeff' + [[t('Eklem'), t('Açı (°)'), t('En küçük boşluk (mm)'), t('Nerede'), ...L.ciftler].join(';'), ...L.satirlar.map(s => [s.eklem, String(s.aci).replace('.', ','), n(s.bosluk), s.nerede, ...s.ciftler.map(n)].join(';'))].join('\r\n') }
/** Eklemle birleşen iki gövde, eklem 0 iken iç içeyse bunun eksenden en uzak noktası (mm); değilse 0 */
export function zatenIcice(S: Sistem, h: Hareket): number { const e = h.ara!, a: Aci = Object.fromEntries(S.eklemler.map(q => [q.ad, q.su])); a[e.ad] = Math.min(e.cok, Math.max(e.en, 0)); const m = h.c.muaf ?? eksenOf(S, e, h.a, 0), k = kesisir({ ...h.c, muaf: { ...m, r: Math.max(m.r, 1e-9) } }, goreli(S, h, a), ESIK, true); return k ? Math.max(k.enUz, 0.5) : 0 }
