/**
 * Büyük direnç ağları için çözücü: eşlenik gradyan + çok kademeli ön koşullayıcı. Her kademede düğümler en güçlü komşusuyla ikişer ikişer
 * birleştirilir; geniş bakır alan ile ince yolun bir arada olduğu ağlarda da adım sayısı küçük kalır.
 */
interface Kademe { N: number; bas: Int32Array; ks: Int32Array; kg: Float64Array; kos: Float64Array; ust: Int32Array | null; x: Float64Array; r: Float64Array }
function kademe(N: number, bas: Int32Array, ks: Int32Array, kg: Float64Array, kos: Float64Array): Kademe { return { N, bas, ks, kg, kos, ust: null, x: new Float64Array(N), r: new Float64Array(N) } }
/** Düğümleri en güçlü bağıyla eşler, küçük ağı kurar */
function kucult(a: Kademe): { ust: Int32Array; k: Kademe } {
  const es = new Int32Array(a.N).fill(-1); let M = 0
  for (let i = 0; i < a.N; i++) { if (es[i] >= 0) continue; let en = -1, m = 0; for (let j = a.bas[i]; j < a.bas[i + 1]; j++) if (es[a.ks[j]] < 0 && a.ks[j] !== i && a.kg[j] > m) { m = a.kg[j]; en = a.ks[j] } es[i] = M; if (en >= 0) es[en] = M; M++ }
  const uye = new Int32Array(M * 2).fill(-1); for (let i = 0; i < a.N; i++) { const m = es[i] * 2; if (uye[m] < 0) uye[m] = i; else uye[m + 1] = i }
  const bas = new Int32Array(M + 1), ks: number[] = [], kg: number[] = [], kos = new Float64Array(M), yer = new Int32Array(M).fill(-1)
  for (let m = 0; m < M; m++) { const b0 = ks.length; for (let q = 0; q < 2; q++) { const i = uye[m * 2 + q]; if (i < 0) continue; kos[m] += a.kos[i]; for (let j = a.bas[i]; j < a.bas[i + 1]; j++) { const c = es[a.ks[j]]; if (c === m) { kos[m] -= a.kg[j]; continue } if (yer[c] >= b0 && ks[yer[c]] === c) kg[yer[c]] += a.kg[j]; else { yer[c] = ks.length; ks.push(c); kg.push(a.kg[j]) } } } bas[m + 1] = ks.length }
  for (let m = 0; m < M; m++) if (!(kos[m] > 0)) kos[m] = 1e-12
  return { ust: es, k: kademe(M, bas, Int32Array.from(ks), Float64Array.from(kg), kos) }
}
/** kom: her düğümün (komşu, iletkenlik) listesi; sabit düğüm 0 V'tur. akim: düğüme giren akım. Ulaşılamayan düğümler 0 kalır. */
export function agCoz(N: number, E: (readonly [number, number, number])[], sabit: number, akim: Float64Array): { v: Float64Array; ulasan: Uint8Array; adim: number; /** Kalan hatanın yüke oranı */ kalan: number } {
  const der = new Int32Array(N + 1); for (const [a, c] of E) if (a !== c) { der[a + 1]++; der[c + 1]++ } for (let i = 0; i < N; i++) der[i + 1] += der[i]
  const p = der.slice(), kk = new Int32Array(der[N]), kw = new Float64Array(der[N]); for (const [a, c, G] of E) if (a !== c) { kk[p[a]] = c; kw[p[a]++] = G; kk[p[c]] = a; kw[p[c]++] = G }
  const ulasan = new Uint8Array(N), yig = [sabit]; ulasan[sabit] = 1; while (yig.length) { const i = yig.pop()!; for (let j = der[i]; j < der[i + 1]; j++) if (!ulasan[kk[j]]) { ulasan[kk[j]] = 1; yig.push(kk[j]) } }
  // bilinmeyenler: ulaşılan ve sabit olmayan düğümler
  const no = new Int32Array(N).fill(-1); let M = 0; for (let i = 0; i < N; i++) if (ulasan[i] && i !== sabit) no[i] = M++; const v = new Float64Array(N); if (!M) return { v, ulasan, adim: 0, kalan: 0 }
  const bas = new Int32Array(M + 1), ks: number[] = [], kg: number[] = [], kos = new Float64Array(M), b = new Float64Array(M); for (let i = 0; i < N; i++) { const m = no[i]; if (m < 0) continue; b[m] = akim[i]; for (let j = der[i]; j < der[i + 1]; j++) { kos[m] += kw[j]; const c = no[kk[j]]; if (c >= 0) { ks.push(c); kg.push(kw[j]) } } bas[m + 1] = ks.length }
  const K: Kademe[] = [kademe(M, bas, Int32Array.from(ks), Float64Array.from(kg), kos)]; while (K.at(-1)!.N > 40 && K.length < 24) { const u = K.at(-1)!, z = kucult(u); if (z.k.N > u.N * 0.9) break; u.ust = z.ust; K.push(z.k) }
  const sup = (k: Kademe, geri: boolean) => { const { N, bas, ks, kg, kos, x, r } = k; for (let q = 0; q < N; q++) { const i = geri ? N - 1 - q : q; let s = r[i]; for (let j = bas[i]; j < bas[i + 1]; j++) s += kg[j] * x[ks[j]]; x[i] = s / kos[i] } }
  const don = (l: number) => { const k = K[l]; k.x.fill(0); if (l === K.length - 1) { for (let t = 0; t < 30; t++) { sup(k, false); sup(k, true) } return } sup(k, false); const u = K[l + 1]; u.r.fill(0); for (let i = 0; i < k.N; i++) { let s = k.r[i] - k.kos[i] * k.x[i]; for (let j = k.bas[i]; j < k.bas[i + 1]; j++) s += k.kg[j] * k.x[k.ks[j]]; u.r[k.ust![i]] += s } don(l + 1); for (let i = 0; i < k.N; i++) k.x[i] += 1.5 * u.x[k.ust![i]]; sup(k, true) }
  const a = K[0], x = new Float64Array(M), r = Float64Array.from(b), Ap = new Float64Array(M), onk = () => { a.r.set(r); don(0); return a.x }; let q = Float64Array.from(onk()), rz = 0, r0 = 0, adim = 0; for (let i = 0; i < M; i++) { rz += r[i] * q[i]; r0 += r[i] * r[i] }
  const es = new Float64Array(M); for (; adim < 400 && r0 > 0; adim++) { let qa = 0; for (let i = 0; i < M; i++) { let s = kos[i] * q[i]; for (let j = a.bas[i]; j < a.bas[i + 1]; j++) s -= a.kg[j] * q[a.ks[j]]; Ap[i] = s; qa += s * q[i] } if (!(qa > 0)) break; const al = rz / qa; let rr = 0; for (let i = 0; i < M; i++) { x[i] += al * q[i]; es[i] = r[i]; r[i] -= al * Ap[i]; rr += r[i] * r[i] } if (rr < r0 * 1e-12) break; const z = onk(); let y = 0, fark = 0; for (let i = 0; i < M; i++) { y += r[i] * z[i]; fark += (r[i] - es[i]) * z[i] } const be = Math.max(0, fark / rz); rz = y; for (let i = 0; i < M; i++) q[i] = z[i] + be * q[i] }
  // sonuç denetlenir: yakınsamadıysa sade ön koşullayıcıyla yeniden çözülür
  const kal = () => { let s = 0; for (let i = 0; i < M; i++) { let q = b[i] - kos[i] * x[i]; for (let j = a.bas[i]; j < a.bas[i + 1]; j++) q += a.kg[j] * x[a.ks[j]]; r[i] = q; s += q * q } return s }; let kalan = r0 ? kal() / r0 : 0
  if (!(kalan < 1e-8)) { for (let i = 0; i < M; i++) if (!Number.isFinite(x[i])) { x.fill(0); break } let rr = kal(), y = 0; const p = new Float64Array(M); for (let i = 0; i < M; i++) { p[i] = r[i] / kos[i]; y += r[i] * p[i] } for (let t = 0; t < 8000 && rr > r0 * 1e-12; t++, adim++) { let qa = 0; for (let i = 0; i < M; i++) { let s = kos[i] * p[i]; for (let j = a.bas[i]; j < a.bas[i + 1]; j++) s -= a.kg[j] * p[a.ks[j]]; Ap[i] = s; qa += s * p[i] } if (!(qa > 0)) break; const al = y / qa; let z = 0; rr = 0; for (let i = 0; i < M; i++) { x[i] += al * p[i]; r[i] -= al * Ap[i]; rr += r[i] * r[i]; z += r[i] * r[i] / kos[i] } const be = z / y; y = z; for (let i = 0; i < M; i++) p[i] = r[i] / kos[i] + be * p[i] } kalan = kal() / r0 }
  for (let i = 0; i < N; i++) if (no[i] >= 0) v[i] = x[no[i]]; return { v, ulasan, adim, kalan: kalan >= 0 ? kalan : Infinity }
}
