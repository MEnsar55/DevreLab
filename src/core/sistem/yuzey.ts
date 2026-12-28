/** Ağdan gerçek yüzey bulma: düzlem, silindir, koni, küre, halka. STEP çıktısı bunları küçük düz parçalar yerine tek yüz yazar. */
import type { V3 } from './ag3'
export const ek = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ic = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], boy = (a: V3) => Math.hypot(a[0], a[1], a[2]), bir = (a: V3): V3 => { const l = boy(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, carp = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dik = (z: V3): V3 => bir(Math.abs(z[0]) < 0.8 ? carp(z, [1, 0, 0]) : carp(z, [0, 1, 0]))
/** o: eksendeki nokta (kürede merkez, halkada merkez), z: eksen, r: yarıçap (konide o'daki), t: koninin eğimi (yarıçap/yükseklik), R: halkanın büyük yarıçapı */
export interface Yuzey { tur: 'duz' | 'sil' | 'kon' | 'kur' | 'hal'; o: V3; z: V3; r: number; t: number; R: number; /** Yüzün dışı eksenden (kürede merkezden, halkada borunun içinden) uzağa mı bakıyor */ dis: boolean }
export const duzlem = (o: V3, z: V3): Yuzey => ({ tur: 'duz', o, z, r: 0, t: 0, R: 0, dis: true })
/** Noktanın yüzeye işaretli uzaklığı ve uzaklığın arttığı yön */
export function uzak(S: Yuzey, p: V3): { d: number; g: V3 } {
  const v = ek(p, S.o, -1); if (S.tur === 'duz') return { d: ic(v, S.z), g: S.z }; if (S.tur === 'kur') { const l = boy(v); return { d: l - S.r, g: l ? [v[0] / l, v[1] / l, v[2] / l] : S.z } }
  const h = ic(v, S.z), q = ek(v, S.z, -h), ro = boy(q), u: V3 = ro > 1e-12 ? [q[0] / ro, q[1] / ro, q[2] / ro] : dik(S.z); if (S.tur === 'sil') return { d: ro - S.r, g: u }
  if (S.tur === 'kon') { const c = 1 / Math.hypot(1, S.t); return { d: (ro - S.r - S.t * h) * c, g: ek(u, S.z, -S.t).map(x => x * c) as V3 } }
  const a = ro - S.R, l = Math.hypot(a, h) || 1e-12; return { d: l - S.r, g: ek(u.map(x => x * a / l) as V3, S.z, h / l) }
}
/** Noktayı verilen yüzeylerin hepsine birden en az kaydırarak oturtur; uzağa kaçarsa null */
export function oturt(p0: V3, S: Yuzey[], enCok = 0.06): V3 | null {
  let p = p0; for (let k = 0; k < 12; k++) { const U = S.map(s => uzak(s, p)); if (Math.max(...U.map(u => Math.abs(u.d))) < 1e-7) break; /* (J Jᵗ + λ) y = d, p -= Jᵗ y */ const n = U.length, M = U.map((a, i) => [...U.map((b, j) => ic(a.g, b.g) + (i === j ? 1e-7 : 0)), a.d]); const y = coz(M, n); if (!y) return null; for (let i = 0; i < n; i++) p = ek(p, U[i].g, -y[i]); if (boy(ek(p, p0, -1)) > enCok) return null } return p
}
function coz(M: number[][], n: number): number[] | null { for (let i = 0; i < n; i++) { let k = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; if (Math.abs(M[k][i]) < 1e-14) return null; [M[i], M[k]] = [M[k], M[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let q = i; q <= n; q++) M[j][q] -= f * M[i][q] } } return M.map((r, i) => r[n] / r[i]) }
const sapma = (S: Yuzey, P: V3[]) => { let m = 0; for (const p of P) m = Math.max(m, Math.abs(uzak(S, p).d)); return m }
/** Değerleri küçük adımlarla iyileştirir (Levenberg-Marquardt) */
function iyile(S: Yuzey, P: V3[], tur = 25): Yuzey {
  const x = dik(S.z), y = carp(S.z, x), kur = (a: number[]): Yuzey => ({ ...S, o: ek(ek(ek(S.o, x, a[0]), y, a[1]), S.z, S.tur === 'kon' ? 0 : a[2]), z: S.tur === 'kur' ? S.z : bir(ek(ek(S.z, x, a[3]), y, a[4])), r: S.r + a[5], t: S.tur === 'kon' ? S.t + a[2] : 0, R: S.tur === 'hal' ? S.R + a[6] : 0 }), kul = S.tur === 'kur' ? [0, 1, 2, 5] : S.tur === 'kon' ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]
  let a = [0, 0, 0, 0, 0, 0, 0], e = P.map(p => uzak(S, p).d), E = e.reduce((s, v) => s + v * v, 0), la = 1e-4; for (let k = 0; k < tur && E > 1e-14 * P.length; k++) {
    const J = kul.map(i => { const b = [...a]; b[i] += 1e-6; const T = kur(b); return P.map((p, j) => (uzak(T, p).d - e[j]) / 1e-6) }), M = kul.map((_, i) => [...kul.map((_, j) => J[i].reduce((s, v, q) => s + v * J[j][q], 0) * (i === j ? 1 + la : 1) + (i === j ? 1e-12 : 0)), -J[i].reduce((s, v, q) => s + v * e[q], 0)]), d = coz(M, kul.length); if (!d) break
    const b = [...a]; kul.forEach((i, j) => { b[i] += d[j] }); const T = kur(b), f = P.map(p => uzak(T, p).d), F = f.reduce((s, v) => s + v * v, 0); if (F < E) { const az = E - F < E * 1e-6; a = b; e = f; E = F; la = Math.max(1e-9, la / 8); if (az) break } else { la *= 10; if (la > 1e6) break } } return kur(a)
}
/** Simetrik matrisin en küçük özdeğerli yönü (Jacobi) */
function enKucuk(A: number[][]): number[] {
  const n = A.length, V = A.map((_, i) => A.map((_, j) => +(i === j))); for (let t = 0; t < 40; t++) { let m = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) m = Math.max(m, Math.abs(A[i][j])); if (m < 1e-14) break; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (Math.abs(A[i][j]) < 1e-16) continue; const q = (A[j][j] - A[i][i]) / 2 / A[i][j], u = Math.sign(q || 1) / (Math.abs(q) + Math.hypot(q, 1)), c = 1 / Math.hypot(u, 1), s = u * c; for (let k = 0; k < n; k++) { const x = A[k][i], y = A[k][j]; A[k][i] = c * x - s * y; A[k][j] = s * x + c * y } for (let k = 0; k < n; k++) { const x = A[i][k], y = A[j][k]; A[i][k] = c * x - s * y; A[j][k] = s * x + c * y; const v = V[k][i], w = V[k][j]; V[k][i] = c * v - s * w; V[k][j] = s * v + c * w } } }
  let k = 0; for (let i = 1; i < n; i++) if (A[i][i] < A[k][k]) k = i; return V.map(r => r[k])
}
/** Doğru: y = a + b x */
const dogru = (U: [number, number][]) => { const n = U.length, mx = U.reduce((s, u) => s + u[0], 0) / n, my = U.reduce((s, u) => s + u[1], 0) / n; let a = 0, b = 0; for (const [x, y] of U) { a += (x - mx) ** 2; b += (x - mx) * (y - my) } return a < 1e-12 ? null : { a: my - b / a * mx, b: b / a } }
const cember = (U: [number, number][]) => { const n = U.length, mx = U.reduce((s, u) => s + u[0], 0) / n, my = U.reduce((s, u) => s + u[1], 0) / n; let a = 0, b = 0, c = 0, d = 0, e = 0; for (const [u, v] of U) { const p = u - mx, w = v - my, k = p * p + w * w; a += p * p; b += p * w; c += w * w; d += p * k; e += w * k } const D = a * c - b * b; if (Math.abs(D) < 1e-12) return null; const x = (d * c - e * b) / 2 / D, y = (a * e - b * d) / 2 / D; return { x: x + mx, y: y + my, r: Math.sqrt(x * x + y * y + (a + c) / n) } }
const kesiti = (o: V3, z: V3, P: V3[]) => P.map(p => { const v = ek(p, o, -1), h = ic(v, z); return [h, boy(ek(v, z, -h))] as [number, number] })
/** Ekseni bilinen dönel yüzey: koni ya da halka */
export function eksenden(o: V3, z: V3, P: V3[]): Yuzey[] {
  const K = kesiti(o, z, P), L: Yuzey[] = [], d = dogru(K), c = cember(K); if (d) L.push({ tur: 'kon', o, z, r: d.a, t: d.b, R: 0, dis: true }); if (c && c.r < 500 && c.y > 1e-3) L.push({ tur: 'hal', o: ek(o, z, c.x), z, r: c.r, t: 0, R: c.y, dis: true }); return L
}
/** Birkaç komşu yüzden olası yüzeyler. P: köşeler, N: yüz ortaları ve yönleri */
export function tahmin(P: V3[], N: { c: V3; n: V3 }[], tol: number): Yuzey[] {
  const L: Yuzey[] = [], or = P.reduce((a, p) => ek(a, p, 1 / P.length), [0, 0, 0] as V3), ol = Math.max(...P.map(p => boy(ek(p, or, -1)))) || 1
  // küre: |p|² = 2 p·c + k
  { const M = Array.from({ length: 4 }, () => Array(5).fill(0)); for (const p of P) { const v = ek(p, or, -1).map(x => x / ol), s = [2 * v[0], 2 * v[1], 2 * v[2], 1], b = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) M[i][j] += s[i] * s[j]; M[i][4] += s[i] * b } } const y = coz(M, 4); if (y) { const r = Math.sqrt(y[3] + y[0] ** 2 + y[1] ** 2 + y[2] ** 2) * ol; if (r < 500) L.push({ tur: 'kur', o: ek(or, [y[0], y[1], y[2]], ol), z: [0, 0, 1], r, t: 0, R: 0, dis: true }) } }
  // dönel yüzey: bütün yüz dikmeleri eksenden geçer; n·m + (c×n)·a = 0
  { const A = Array.from({ length: 6 }, () => Array(6).fill(0)); for (const { c, n } of N) { const v = ek(c, or, -1).map(x => x / ol) as V3, s = [...carp(v, n), ...n]; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) A[i][j] += s[i] * s[j] } const e = enKucuk(A), a: V3 = [e[0], e[1], e[2]], m: V3 = [e[3], e[4], e[5]], la = boy(a); if (la > 1e-3) { const z = bir(a), o = ek(or, carp(a, m), ol / la / la); L.push(...eksenden(o, z, P)) } }
  // tek sıra koni ya da halka: dikmeler aynı noktada buluşur, eksen yönü dikmelerin düzleminden çıkar
  { const g = N.reduce((a, q) => ek(a, q.n, 1 / N.length), [0, 0, 0] as V3), A = [0, 1, 2].map(i => [0, 1, 2].map(j => N.reduce((s, q) => s + (q.n[i] - g[i]) * (q.n[j] - g[j]), 0))), z = bir(enKucuk(A) as V3), x = dik(z), y = carp(z, x), M = [[1e-12, 0, 0], [0, 1e-12, 0]]; for (const { c, n } of N) { const v = ek(c, or, -1), a = -ic(n, y), b = ic(n, x), k = a * ic(v, x) + b * ic(v, y); M[0][0] += a * a; M[0][1] += a * b; M[1][0] += a * b; M[1][1] += b * b; M[0][2] += a * k; M[1][2] += b * k } const q = coz(M, 2); if (q) L.push(...eksenden(ek(ek(or, x, q[0]), y, q[1]), z, P)) }
  return L.filter(S => sapma(S, P) < 0.03 * ol + 0.02).map(S => sapma(S, P) < 1e-4 ? S : iyile(S, P, 8)).filter(S => S.r > (S.tur === 'kon' ? -1e9 : 0.05) && S.r < 1000 && (S.tur !== 'hal' || (S.R > 0.02 && S.R < 1000)) && Math.abs(S.t) < 50 && sapma(S, P) < tol)
}
export const duzelt = (S: Yuzey, P: V3[]): Yuzey => iyile(S, P)
export { sapma }
/** İki yüzeyin p'den geçen ortak çemberinin ekseni: düzlem–küre, düzlem–dönel, eş eksenli dönel yüzeyler */
export function ortakEksen(A: Yuzey, B: Yuzey): { o: V3; z: V3 } | null {
  if (A.tur === 'duz' && B.tur === 'duz') return null; if (A.tur === 'duz') return ortakEksen(B, A); const koaks = (o: V3, z: V3, p: V3) => { const v = ek(p, o, -1); return boy(ek(v, z, -ic(v, z))) < 2e-3 }
  if (B.tur === 'duz') return A.tur === 'kur' ? { o: A.o, z: B.z } : Math.abs(ic(A.z, B.z)) > 1 - 1e-7 ? { o: A.o, z: A.z } : null
  if (A.tur === 'kur' && B.tur === 'kur') { const v = ek(B.o, A.o, -1); return boy(v) > 1e-3 ? { o: A.o, z: bir(v) } : null } if (A.tur === 'kur') return koaks(B.o, B.z, A.o) ? { o: B.o, z: B.z } : null; if (B.tur === 'kur') return koaks(A.o, A.z, B.o) ? { o: A.o, z: A.z } : null
  return Math.abs(ic(A.z, B.z)) > 1 - 1e-7 && koaks(A.o, A.z, B.o) ? { o: A.o, z: A.z } : null
}
