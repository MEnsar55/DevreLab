/**
 * İki şeklin birleştiği kenarı yuvarlar. Kesişim eğrisi boyunca iki yüzeye birden değen bir top yuvarlanır;
 * topun giremediği aralık dolgu olur (oyarken: topun taştığı kenar kesilir). Yüzeylerin eğik ya da eğri olması fark etmez.
 */
import type { Manifold, ManifoldToplevel } from 'manifold-3d'
import type { V3 } from './ag3'
import { Agac } from './carpisma'
type W = ManifoldToplevel
const ek = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ic = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], boy = (a: V3) => Math.hypot(a[0], a[1], a[2]), bir = (a: V3): V3 => { const l = boy(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, carp = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Nokta ve o noktada iki yüzeyin topa bakan yönleri; duz: yüzeyin ağına bakılmaz, düzlem sayılır */
interface Durak { p: V3; a: V3; b: V3; duz?: boolean }
const agac = (M: Manifold) => { const m = M.getMesh(), n = m.triVerts.length, t = new Float32Array(n * 3), k = m.numProp; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) t[i * 3 + j] = m.vertProperties[m.triVerts[i] * k + j]; return new Agac(t) }
/** Yalnız iki şeklin değdiği kenarları, uç uca zincir olarak verir */
function egriler(R: Manifold, xId: number, kes: boolean): { P: V3[]; a: V3[]; b: V3[]; kapali: boolean }[] {
  const m = R.getMesh(), k = m.numProp, nt = m.triVerts.length / 3, es = Uint32Array.from({ length: m.vertProperties.length / k }, (_, i) => i); for (let i = 0; i < m.mergeFromVert.length; i++) es[m.mergeFromVert[i]] = m.mergeToVert[i]
  const X = new Uint8Array(nt); for (let r = 0; r < m.runOriginalID.length; r++) if (m.runOriginalID[r] === xId) X.fill(1, m.runIndex[r] / 3, m.runIndex[r + 1] / 3)
  const V = (i: number): V3 => [m.vertProperties[i * k], m.vertProperties[i * k + 1], m.vertProperties[i * k + 2]], ks = (t: number, j: number) => es[m.triVerts[t * 3 + j]], nor = (t: number) => { const a = V(ks(t, 0)); return bir(carp(ek(V(ks(t, 1)), a, -1), ek(V(ks(t, 2)), a, -1))) }, s = kes ? -1 : 1
  const E = new Map<number, number>(), K: { u: number; v: number; a: V3; b: V3 }[] = [], N = es.length; for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const u = ks(t, j), v = ks(t, (j + 1) % 3), an = Math.min(u, v) * N + Math.max(u, v), o = E.get(an); if (o === undefined) { E.set(an, t * 3 + j); continue } const t2 = Math.floor(o / 3); if (X[t] === X[t2]) continue; const n1 = nor(t), n2 = nor(t2), kars = V(ks(t2, (o % 3 + 2) % 3)), d = ic(ek(kars, V(u), -1), n1); if (d * s < 1e-4 || ic(n1, n2) > 0.99) continue; const [a, b] = X[t] ? [n2, n1] : [n1, n2]; K.push({ u, v, a: a.map(q => q * s) as V3, b: b.map(q => q * s) as V3 }) }
  const kom = new Map<number, number[]>(); K.forEach((q, i) => { for (const v of [q.u, q.v]) { const L = kom.get(v); if (L) L.push(i); else kom.set(v, [i]) } }); const gor = new Uint8Array(K.length), o: ReturnType<typeof egriler> = []
  const yuru = (i0: number, bas: number) => { const P = [V(bas)], a: V3[] = [], b: V3[] = []; let i = i0, v = bas; for (;;) { gor[i] = 1; const q = K[i]; v = q.u === v ? q.v : q.u; P.push(V(v)); a.push(q.a); b.push(q.b); if (v === bas) return o.push({ P: P.slice(0, -1), a, b, kapali: true }); const L = kom.get(v)!, y = L.length === 2 ? L.find(j => !gor[j]) : undefined; if (y === undefined) return o.push({ P, a, b, kapali: false }); i = y } }
  for (const [v, L] of kom) if (L.length !== 2) for (const i of L) if (!gor[i]) yuru(i, v); for (let i = 0; i < K.length; i++) if (!gor[i]) yuru(i, K[i].u); return o
}
const KOSE = Math.cos(25 * Math.PI / 180)
/** Eğriyi duraklara böler: dış köşede top köşenin çevresinde döner, iç köşede kol ikiye ayrılır */
function kollar(E: ReturnType<typeof egriler>[0], r: number): { D: Durak[]; kapali: boolean }[] {
  const n = E.a.length, nk = E.P.length, sec: Durak[][] = [[]], yon = (i: number) => bir(ek(E.P[(i + 1) % nk], E.P[i], -1)), son = () => sec[sec.length - 1], orta = (x: V3, y: V3, f: number): V3 => { const w = Math.acos(Math.max(-1, Math.min(1, ic(x, y)))); return w < 1e-3 ? x : bir(ek(x.map(v => v * Math.sin((1 - f) * w)) as V3, y, Math.sin(f * w))) }, mer = (a: V3, b: V3) => ek(a, b).map(v => v / Math.max(0.05, 1 + ic(a, b))) as V3; let bolundu = false
  const gec = (i: number, j: number) => { // i. kenardan j. kenara, aradaki köşede
    const p = E.P[j % nk], A = [E.a[i], E.a[j]], B = [E.b[i], E.b[j]]; if (ic(A[0], A[1]) > KOSE && ic(B[0], B[1]) > KOSE) { son().push({ p, a: bir(ek(A[0], A[1])), b: bir(ek(B[0], B[1])) }); return }
    const c0 = mer(A[0], B[0]), c1 = mer(A[1], B[1]); if (ic(ek(c1, c0, -1), yon(i)) > 1e-3) { const w = Math.max(Math.acos(Math.max(-1, ic(A[0], A[1]))), Math.acos(Math.max(-1, ic(B[0], B[1])))), m = Math.ceil(w / 0.26); for (let k = 0; k <= m; k++) son().push({ p, a: orta(A[0], A[1], k / m), b: orta(B[0], B[1], k / m) }); return }
    const be = Math.max(Math.acos(Math.max(-1, Math.min(1, ic(A[0], A[1])))), Math.acos(Math.max(-1, Math.min(1, ic(B[0], B[1]))))), u = be < Math.PI / 2 ? Math.min(1.5 * r, r / Math.tan(be)) + 0.02 : 0.02; son().push({ p, a: A[0], b: B[0], duz: true }, { p: ek(p, yon(i), u), a: A[0], b: B[0], duz: true }); sec.push([{ p: ek(p, yon(j), -u), a: A[1], b: B[1], duz: true }, { p, a: A[1], b: B[1], duz: true }]); bolundu = true }
  if (!E.kapali) son().push({ p: E.P[0], a: E.a[0], b: E.b[0] }); for (let i = 0; i < n; i++) { const a = E.P[i], b = E.P[(i + 1) % nk], L = boy(ek(b, a, -1)), m = Math.min(60, Math.ceil(L / Math.max(0.8, r))); for (let k = 1; k < m; k++) son().push({ p: ek(a, ek(b, a, -1), k / m), a: E.a[i], b: E.b[i] }); if (i + 1 < n) gec(i, i + 1); else if (E.kapali) gec(i, 0); else son().push({ p: b, a: E.a[i], b: E.b[i] }) }
  if (E.kapali && bolundu) { const s = sec.pop()!; sec[0] = [...s, ...sec[0]] }
  // iki ucu aynı iç köşede buluşan kol kendi üstüne biner: ortadan ikiye ayrılır
  if (bolundu) for (let i = sec.length - 1; i >= 0; i--) { const D = sec[i], o = D.length >> 1; if (D.length > 5) sec.splice(i, 1, D.slice(0, o + 1), D.slice(o)) }
  return sec.filter(D => D.length > 1).map(D => ({ D, kapali: E.kapali && !bolundu }))
}
/** Bu durakta topun merkezi ve değdiği iki nokta; sığmıyorsa null */
function top(d: Durak, A: Agac, B: Agac, r: number): { c: V3; qa: V3; qb: V3 } | null {
  let c = ek(d.p, ek(d.a, d.b), r / Math.max(0.05, 1 + ic(d.a, d.b))); const bak = (T: Agac, n: V3): { u: V3; m: number } => { const duz = { u: n, m: ic(ek(c, d.p, -1), n) }; if (d.duz) return duz; const y = T.yakin(c, 3 * r), v = y && ek(c, y, -1), l = v ? boy(v) : 0; return v && l > 1e-6 && ic(v, n) / l > 0.3 ? { u: bir(v), m: l } : duz }
  for (let i = 0; i < 14; i++) { const x = bak(A, d.a), y = bak(B, d.b), ea = r - x.m, eb = r - y.m; if (Math.abs(ea) < r * 2e-3 && Math.abs(eb) < r * 2e-3) return { c, qa: ek(c, x.u, -r), qb: ek(c, y.u, -r) }; const g = ic(x.u, y.u), t = 1 - g * g; if (t < 0.01) return null; c = ek(ek(c, x.u, (ea - g * eb) / t), y.u, (eb - g * ea) / t); if (boy(ek(c, d.p, -1)) > 6 * r) return null } return null
}
const BUTCE = 5000
export interface Yuvarlanan { dolgu: Manifold | null; /** Uygulanabilen en küçük yarıçap */ r: number; /** Hiç yuvarlanamayan kenar sayısı */ kalan: number }
/** once: işlemden önceki gövde, X: eklenen ya da oyulan şekil, R: sonuç */
export function birlesimYuvarla(w: W, t: <T extends { delete(): void }>(x: T) => T, once: Manifold, X: Manifold, R: Manifold, r0: number, kes: boolean): Yuvarlanan {
  const E = egriler(R, X.originalID(), kes); if (!E.length) return { dolgu: null, r: 0, kalan: 0 }; const A = agac(once), B = agac(X)
  /** Noktanın katı yüzeyinden topun tarafına taşması (düzlem yaklaşımıyla yönlenir) */
  const tasma = (T: Agac, p: V3, u: V3) => { const y = T.yakin(p, 2 * r0); if (!y) return 0; const v = ek(p, y, -1); return ic(v, u) > 0 ? boy(v) : 0 }
  const hepsi: Manifold[] = []; let rk = r0, kalan = 0, is = 0 /* bakılan durak: vida dişi ya da yazı üstünde binlerce köşe çıkar */
  for (const e of E) { let oldu = false; if (is > BUTCE || e.a.length > BUTCE / 2) { kalan++; continue } dene: for (const r of [r0, r0 * 0.7, r0 * 0.45, r0 * 0.25, r0 * 0.12]) {
    const L: Manifold[] = []; const kol = kollar(e, r); if (kol.length > 120) break; for (const { D, kapali } of kol) {
      const H: V3[][] = [], TP: { d: Durak; k: NonNullable<ReturnType<typeof top>> }[] = []; let fm = 0; for (const d of D) { if (++is > BUTCE) break dene; const k = top(d, A, B, r); if (!k) continue dene; TP.push({ d, k }); fm = Math.max(fm, Math.acos(Math.max(-1, Math.min(1, ic(ek(k.qa, k.c, -1), ek(k.qb, k.c, -1)) / r / r)))) }
      const m = Math.max(4, Math.min(24, Math.ceil(fm / 2 / Math.acos(1 - Math.min(0.5, 0.01 / r))))) /* yay gerçeğinden en çok 0,01 mm sapar */
      for (const { d, k } of TP) { const { c, qa, qb } = k, ua = bir(ek(c, qa, -1)), ub = bir(ek(c, qb, -1)), orta = (q: V3) => ek(d.p, q).map(v => v / 2) as V3, ga = Math.min(r, d.duz ? 0 : tasma(A, orta(qa), ua) * 1.25) + 0.04, gb = Math.min(r, d.duz ? 0 : tasma(B, orta(qb), ub) * 1.25) + 0.04, va = ek(qa, c, -1), vb = ek(qb, c, -1), f = Math.acos(Math.max(-1, Math.min(1, ic(va, vb) / r / r))), sf = Math.sin(f); if (sf < 1e-3) continue dene
        const g = ic(d.a, d.b), pay = Math.max(0.05, 1 - g * g); /* tepe, iki yüzeyin de öbür yanında kalmalı */ H.push([ek(ek(d.p, d.a, -(ga - g * gb) / pay), d.b, -(gb - g * ga) / pay), ek(qa, ua, -ga), ...Array.from({ length: m + 1 }, (_, i) => ek(c, ek(va.map(v => v * Math.sin((1 - i / m) * f) / sf) as V3, vb, Math.sin(i / m * f) / sf))), ek(qb, ub, -gb)]) }
      const K = H[0].length, n = H.length, vp = new Float32Array(n * K * 3); H.forEach((h, i) => h.forEach((p, j) => vp.set(p, (i * K + j) * 3))); const T: number[] = []; for (let i = 0; i < (kapali ? n : n - 1); i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, i2 = (i + 1) % n, c = i2 * K + j, d = i2 * K + (j + 1) % K; T.push(a, b, d, a, d, c) } if (!kapali) for (let j = 1; j + 1 < K; j++) T.push(0, j + 1, j, (n - 1) * K, (n - 1) * K + j, (n - 1) * K + j + 1)
      const yap = (ters: boolean) => { const tv = Uint32Array.from(T); if (ters) for (let i = 0; i < tv.length; i += 3) [tv[i + 1], tv[i + 2]] = [tv[i + 2], tv[i + 1]]; return t(new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: vp, triVerts: tv }))) }; let M = yap(false); if (M.volume() < 0) M = yap(true); if (M.status() !== 'NoError' || M.isEmpty()) continue dene; L.push(M)
    } hepsi.push(...L); rk = Math.min(rk, r); oldu = true; break
  } if (!oldu) kalan++ }
  return { dolgu: !hepsi.length ? null : hepsi.length > 1 ? t(w.Manifold.union(hepsi)) : hepsi[0], r: rk, kalan }
}
