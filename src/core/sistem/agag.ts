import type { V3 } from './ag3'
import type { Agac } from './carpisma'
import { uygula, type Poz } from './sistem'
/**
 * İki üçgen ağ arasındaki uzaklık ve kesişme. B ağı, M pozuyla A'nın eksenlerine taşınır.
 * Eksenin çevresindeki muaf bölge (mil, yatak) iki yolla dışarıda kalır: bütünüyle içeride olan üçgenler hiç sayılmaz,
 * kısmen içeride olanların kesişme noktası bölgenin dışındaysa sayılır.
 */
export interface Muaf { o: V3; u: V3; r: number }
const X = new Float64Array(9), Y = new Float64Array(9)
const kare = (v: number) => v * v
/** Noktanın eksene uzaklığı */
export const eksenUz = (m: Muaf, x: number, y: number, z: number) => { const a = x - m.o[0], b = y - m.o[1], c = z - m.o[2], k = a * m.u[0] + b * m.u[1] + c * m.u[2]; return Math.sqrt(Math.max(0, a * a + b * b + c * c - k * k)) }
/** Muaf silindirin bütünüyle içinde kalan üçgenler */
export function haricler(ag: Agac, m: Muaf | null): Uint8Array | null { if (!m || !(m.r > 0)) return null; const t = ag.t, n = t.length / 9, o = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) { const k = i * 9; if (eksenUz(m, t[k], t[k + 1], t[k + 2]) <= m.r && eksenUz(m, t[k + 3], t[k + 4], t[k + 5]) <= m.r && eksenUz(m, t[k + 6], t[k + 7], t[k + 8]) <= m.r) { o[i] = 1; v++ } } return v ? o : null }
/** İki doğru parçası arasındaki uzaklığın karesi */
function parca2(P: Float64Array, a: number, b: number, Q: Float64Array, c: number, d: number): number {
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = Q[d] - Q[c], vy = Q[d + 1] - Q[c + 1], vz = Q[d + 2] - Q[c + 2], rx = P[a] - Q[c], ry = P[a + 1] - Q[c + 1], rz = P[a + 2] - Q[c + 2]
  const A = ux * ux + uy * uy + uz * uz, E = vx * vx + vy * vy + vz * vz, F = vx * rx + vy * ry + vz * rz; let s = 0, t = 0
  if (A < 1e-14) t = E < 1e-14 ? 0 : Math.min(1, Math.max(0, F / E)); else { const C = ux * rx + uy * ry + uz * rz; if (E < 1e-14) s = Math.min(1, Math.max(0, -C / A)); else { const B = ux * vx + uy * vy + uz * vz, D = A * E - B * B; s = D > 1e-12 ? Math.min(1, Math.max(0, (B * F - C * E) / D)) : 0; t = (B * s + F) / E; if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -C / A)) } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (B - C) / A)) } } }
  return kare(rx + ux * s - vx * t) + kare(ry + uy * s - vy * t) + kare(rz + uz * s - vz * t)
}
/** Noktadan üçgene uzaklığın karesi */
function nokta2(px: number, py: number, pz: number, T: Float64Array): number {
  const abx = T[3] - T[0], aby = T[4] - T[1], abz = T[5] - T[2], acx = T[6] - T[0], acy = T[7] - T[1], acz = T[8] - T[2], apx = px - T[0], apy = py - T[1], apz = pz - T[2], d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz
  const bpx = px - T[3], bpy = py - T[4], bpz = pz - T[5], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1e-30); return kare(apx - abx * v) + kare(apy - aby * v) + kare(apz - abz * v) }
  const cpx = px - T[6], cpy = py - T[7], cpz = pz - T[8], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1e-30); return kare(apx - acx * w) + kare(apy - acy * w) + kare(apz - acz * w) }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1e-30); return kare(bpx - (T[6] - T[3]) * w) + kare(bpy - (T[7] - T[4]) * w) + kare(bpz - (T[8] - T[5]) * w) }
  const k = 1 / (va + vb + vc), v = vb * k, w = vc * k; return kare(apx - abx * v - acx * w) + kare(apy - aby * v - acy * w) + kare(apz - abz * v - acz * w)
}
const KN = [[0, 3], [3, 6], [6, 0]]
/** P üçgeninin kenarlarının T üçgenini deldiği noktalar; dönen değer P'nin T düzlemini aşma payı */
function del(P: Float64Array, T: Float64Array, son: number[]): number {
  const e1x = T[3] - T[0], e1y = T[4] - T[1], e1z = T[5] - T[2], e2x = T[6] - T[0], e2y = T[7] - T[1], e2z = T[8] - T[2]; let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const L = Math.sqrt(nx * nx + ny * ny + nz * nz); if (L < 1e-12) return 0; /* kıl gibi ince üçgenin yönü yuvarlama hatasından ibarettir; kesişmeyi komşusu zaten gösterir */ const uz = Math.max(e1x * e1x + e1y * e1y + e1z * e1z, e2x * e2x + e2y * e2y + e2z * e2z); if (L * L < 1e-6 * uz) return 0; nx /= L; ny /= L; nz /= L
  const D0 = (P[0] - T[0]) * nx + (P[1] - T[1]) * ny + (P[2] - T[2]) * nz, D1 = (P[3] - T[0]) * nx + (P[4] - T[1]) * ny + (P[5] - T[2]) * nz, D2 = (P[6] - T[0]) * nx + (P[7] - T[1]) * ny + (P[8] - T[2]) * nz, ust = Math.max(D0, D1, D2), alt = -Math.min(D0, D1, D2); if (ust <= 1e-6 || alt <= 1e-6) return 0
  const D = [D0, D1, D2], d00 = e1x * e1x + e1y * e1y + e1z * e1z, d01 = e1x * e2x + e1y * e2y + e1z * e2z, d11 = e2x * e2x + e2y * e2y + e2z * e2z, q = d00 * d11 - d01 * d01
  for (let i = 0; i < 3; i++) { const a = D[i], b = D[(i + 1) % 3]; if (a * b >= 0) continue; const [p, r] = KN[i], f = a / (a - b), x = P[p] + (P[r] - P[p]) * f, y = P[p + 1] + (P[r + 1] - P[p + 1]) * f, z = P[p + 2] + (P[r + 2] - P[p + 2]) * f, wx = x - T[0], wy = y - T[1], wz = z - T[2], g = wx * e1x + wy * e1y + wz * e1z, h = wx * e2x + wy * e2y + wz * e2z, v = (d11 * g - d01 * h) / q, w = (d00 * h - d01 * g) / q; if (v >= -1e-9 && w >= -1e-9 && v + w <= 1 + 1e-9) son.push(x, y, z) }
  return Math.min(ust, alt)
}
const bos: number[] = []
function ucgen2(): number { bos.length = 0; del(X, Y, bos); if (bos.length) return 0; del(Y, X, bos); if (bos.length) return 0; let m = Infinity; for (const [a, b] of KN) for (const [c, d] of KN) { const v = parca2(X, a, b, Y, c, d); if (v < m) m = v } for (let i = 0; i < 9; i += 3) { let v = nokta2(X[i], X[i + 1], X[i + 2], Y); if (v < m) m = v; v = nokta2(Y[i], Y[i + 1], Y[i + 2], X); if (v < m) m = v } return m }
/**
 * İki ağacı birlikte gezer. sinir(): bu uzaklıktan (karesi) uzak çiftlere bakılmaz; f true dönerse gezinti biter.
 * f çağrıldığında X, A üçgenini; Y, taşınmış B üçgenini tutar.
 */
function gez2(A: Agac, B: Agac, M: Poz, sinir: () => number, f: (i: number, j: number) => boolean | void): void {
  const r = M.r, a0 = Math.abs(r[0]), a1 = Math.abs(r[1]), a2 = Math.abs(r[2]), a3 = Math.abs(r[3]), a4 = Math.abs(r[4]), a5 = Math.abs(r[5]), a6 = Math.abs(r[6]), a7 = Math.abs(r[7]), a8 = Math.abs(r[8]), kA = A.dugum, kB = B.dugum, Yk = [0, 0]
  const uzak = (p: number, q: number) => { const u = kA[p], v = kB[q], hx = (v.b[0] - v.a[0]) / 2, hy = (v.b[1] - v.a[1]) / 2, hz = (v.b[2] - v.a[2]) / 2, cx = v.a[0] + hx, cy = v.a[1] + hy, cz = v.a[2] + hz, x = r[0] * cx + r[1] * cy + r[2] * cz + M.t[0], y = r[3] * cx + r[4] * cy + r[5] * cz + M.t[1], z = r[6] * cx + r[7] * cy + r[8] * cz + M.t[2], ex = a0 * hx + a1 * hy + a2 * hz, ey = a3 * hx + a4 * hy + a5 * hz, ez = a6 * hx + a7 * hy + a8 * hz, dx = Math.max(0, u.a[0] - x - ex, x - ex - u.b[0]), dy = Math.max(0, u.a[1] - y - ey, y - ey - u.b[1]), dz = Math.max(0, u.a[2] - z - ez, z - ez - u.b[2]); return dx * dx + dy * dy + dz * dz }
  if (uzak(0, 0) > sinir()) return
  while (Yk.length) {
    const q = Yk.pop()!, p = Yk.pop()!, u = kA[p], v = kB[q]; if (uzak(p, q) > sinir()) continue
    if (u.sol === undefined && v.sol === undefined) {
      for (let k = v.i; k < v.i + v.n; k++) { const j = B.sira[k]; const o = j * 9, t = B.t; for (let c = 0; c < 9; c += 3) { const x = t[o + c], y = t[o + c + 1], z = t[o + c + 2]; Y[c] = r[0] * x + r[1] * y + r[2] * z + M.t[0]; Y[c + 1] = r[3] * x + r[4] * y + r[5] * z + M.t[1]; Y[c + 2] = r[6] * x + r[7] * y + r[8] * z + M.t[2] }
        const lx = Math.min(Y[0], Y[3], Y[6]), hx = Math.max(Y[0], Y[3], Y[6]), ly = Math.min(Y[1], Y[4], Y[7]), hy = Math.max(Y[1], Y[4], Y[7]), lz = Math.min(Y[2], Y[5], Y[8]), hz = Math.max(Y[2], Y[5], Y[8])
        for (let m = u.i; m < u.i + u.n; m++) { const i = A.sira[m]; const w = i * 9, s = A.t, dx = Math.max(0, Math.min(s[w], s[w + 3], s[w + 6]) - hx, lx - Math.max(s[w], s[w + 3], s[w + 6])), dy = Math.max(0, Math.min(s[w + 1], s[w + 4], s[w + 7]) - hy, ly - Math.max(s[w + 1], s[w + 4], s[w + 7])), dz = Math.max(0, Math.min(s[w + 2], s[w + 5], s[w + 8]) - hz, lz - Math.max(s[w + 2], s[w + 5], s[w + 8])); if (dx * dx + dy * dy + dz * dz > sinir()) continue; for (let c = 0; c < 9; c++) X[c] = s[w + c]; if (f(i, j)) return } }
      continue
    }
    // büyük olanı böl; yakın yarı önce gezilsin
    const bA = v.sol === undefined || (u.sol !== undefined && u.n >= v.n), c1 = bA ? [u.sol!, q] : [p, v.sol!], c2 = bA ? [u.sag!, q] : [p, v.sag!], d1 = uzak(c1[0], c1[1]), d2 = uzak(c2[0], c2[1]); if (d1 <= d2) Yk.push(c2[0], c2[1], c1[0], c1[1]); else Yk.push(c1[0], c1[1], c2[0], c2[1])
  }
}
export interface Cift { /** Çarpışabilecek üçgenler */ A: Agac; B: Agac; /** Gövdelerin tamamı (içinde mi sorusu için) */ tA: Agac; tB: Agac; /** A eksenlerinde */ muaf: Muaf | null }
/** Herhangi iki üçgen birbirine s mm'den yakın mı? */
export function yakinMi(c: Cift, M: Poz, s: number): boolean { let y = false; const k = s * s; gez2(c.A, c.B, M, () => k, () => ucgen2() <= k ? (y = true) : false); return y }
/** En küçük boşluk (mm); değiyorsa 0, ust'ten uzaksa ust. atla: muaf bölgedeki değmeler yok sayılır.
 * yeter verilirse kesin değer aranmaz: dönen sayı gerçek boşluktan büyük olmaz, yeter'den küçük çıkınca aramayı bırakıp 0 döner */
export function enYakin(c: Cift, M: Poz, ust = 1e6, atla = false, yeter = 0): number { const kb = yeter ? 1 / 1.5 : 1, kb2 = kb * kb, dur = yeter * yeter; let m = ust * ust, sn = m * kb2; gez2(c.A, c.B, M, () => sn, () => { const v = ucgen2(); if (v < m) { if (atla && c.muaf && v === 0 && !disarida(c.muaf)) return; m = v; sn = m * kb2 } return m <= dur }); return yeter && m <= dur ? 0 : Math.sqrt(m) * kb }
const son: number[] = []
const disarida = (m: Muaf) => { son.length = 0; del(X, Y, son); del(Y, X, son); for (let i = 0; i < son.length; i += 3) if (eksenUz(m, son[i], son[i + 1], son[i + 2]) > m.r) return true; return false }
/** Noktanın ağın yüzeyine uzaklığı */
function yuzeye(ag: Agac, p: V3, ust: number): number { let m = ust * ust; ag.gez((a, b) => { let d = 0; for (let k = 0; k < 3; k++) d += kare(Math.max(0, a[k] - p[k], p[k] - b[k])); return d < m }, i => { for (let c = 0; c < 9; c++) Y[c] = ag.t[i + c]; const v = nokta2(p[0], p[1], p[2], Y); if (v < m) m = v }); return Math.sqrt(m) }
/** Yüzeyler birbirini eşik (mm) kadar aşıyor mu? Yalnız değen ya da aynı düzlemde duran yüzler sayılmaz. enUz: kesişmenin eksene en uzak noktası */
export function kesisir(c: Cift, M: Poz, esik: number, hepsi = false): { p: V3; enUz: number } | null {
  const N: V3[] = []; let cok = 0, bulunan: V3 | null = null, enUz = 0; const m = c.muaf
  gez2(c.A, c.B, M, () => 0, () => { son.length = 0; /* biri ötekinin düzlemini aşmıyorsa (0) yalnız değiyorlardır */ let d = Math.min(del(X, Y, son), del(Y, X, son)); if (!son.length) return; /* kesişme çizgisi kısaysa giriş de sığdır */ let boy = 0; for (let i = 3; i < son.length; i += 3) boy = Math.max(boy, Math.hypot(son[i] - son[0], son[i + 1] - son[1], son[i + 2] - son[2])); d = Math.min(d, boy); let var_ = false; for (let i = 0; i < son.length; i += 3) { const r = m ? eksenUz(m, son[i], son[i + 1], son[i + 2]) : 0; if (m && r <= m.r) continue; var_ = true; if (d < Infinity && d > 0.01) enUz = Math.max(enUz, r) } if (!var_) return; const p: V3 = [son[0], son[1], son[2]]; if (d < Infinity && d > esik) { bulunan ??= p; return !hepsi } if (N.length < 4000) N.push(p); return !hepsi && N.length >= 4000 || ++cok > 400000 })
  if (!bulunan && N.length) {
    // sık örülmüş yüzeylerde tek üçgenin payı küçüktür: kesişme çizgisinin çevresindeki köşelerin ne kadar içeride kaldığına bak
    const adim = Math.max(1, Math.floor(N.length / 8)), T = { r: [M.r[0], M.r[3], M.r[6], M.r[1], M.r[4], M.r[7], M.r[2], M.r[5], M.r[8]], t: [0, 0, 0] as V3 }, geri = (p: V3): V3 => uygula(T, [p[0] - M.t[0], p[1] - M.t[1], p[2] - M.t[2]]), cap = Math.max(1.5, esik * 12)
    dis: for (let k = 0; k < N.length; k += adim) for (const [ag, og, q, don] of [[c.tA, c.tB, N[k], geri], [c.tB, c.tA, geri(N[k]), (p: V3) => uygula(M, p)]] as [Agac, Agac, V3, (p: V3) => V3][]) { let say = 0, iyi: V3 | null = null; ag.gez((a, b) => a.every((v, i) => v <= q[i] + cap && b[i] >= q[i] - cap), i => { for (let j = 0; j < 9; j += 3) { const p: V3 = [ag.t[i + j], ag.t[i + j + 1], ag.t[i + j + 2]]; if (kare(p[0] - q[0]) + kare(p[1] - q[1]) + kare(p[2] - q[2]) > cap * cap) continue; const o = don(p); if (yuzeye(og, o, esik * 1.01) > esik && og.icinde(o)) { iyi = ag === c.tA ? p : o; return true } } return ++say > 24 }); if (iyi) { if (m && eksenUz(m, iyi[0], iyi[1], iyi[2]) <= m.r) continue; bulunan = iyi; break dis } }
  }
  if (bulunan) return { p: bulunan, enUz }
  // biri ötekinin dolu malzemesinin içinde yüzüyor olabilir
  if (!N.length) for (const [ag, og, don] of [[c.tB, c.tA, (p: V3) => uygula(M, p)], [c.tA, c.tB, (p: V3) => uygula({ r: [M.r[0], M.r[3], M.r[6], M.r[1], M.r[4], M.r[7], M.r[2], M.r[5], M.r[8]], t: [0, 0, 0] }, [p[0] - M.t[0], p[1] - M.t[1], p[2] - M.t[2]])]] as [Agac, Agac, (p: V3) => V3][]) { if (!ag.t.length) continue; const p: V3 = [ag.t[0], ag.t[1], ag.t[2]], o = don(p); if (og.icinde(o) && yuzeye(og, o, esik * 1.01) > esik) { const q = ag === c.tB ? o : p, r = m ? eksenUz(m, q[0], q[1], q[2]) : 0; if (!m || r > m.r) return { p: q, enUz: r } } }
  return null
}
/** İşaretli üçgenler çıkarılmış ağ */
export function azalt(ag: Agac, cikar: Uint8Array | null, yap: (t: Float32Array) => Agac): Agac { if (!cikar) return ag; const n = cikar.length; let k = 0; for (let i = 0; i < n; i++) if (!cikar[i]) k++; if (k === n) return ag; const o = new Float32Array(k * 9); let j = 0; for (let i = 0; i < n; i++) if (!cikar[i]) { o.set(ag.t.subarray(i * 9, i * 9 + 9), j); j += 9 } return yap(o) }
/**
 * Tek eksende dönen iki ağ: noktanın eksene uzaklığı (r) ve eksen boyunca yeri (z) dönerken değişmez.
 * (r, z) kesitinde karşı ağın hiçbir yerine rastlamayan üçgen hiçbir açıda çarpışamaz; çıkarılacakları işaretler.
 */
export function kesitSuz(A: Agac, mA: Muaf, B: Agac, mB: Muaf, kA = true, kB = true): [Uint8Array | null, Uint8Array | null] {
  const taban = (m: Muaf): [V3, V3] => { const u = m.u, a: V3 = Math.abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], x: V3 = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]], L = Math.hypot(...x); x[0] /= L; x[1] /= L; x[2] /= L; return [x, [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]]] }
  // eksen koordinatları: iki düzlem ekseni + eksen boyunca
  const cevir = (g: Agac, m: Muaf) => { const [x, y] = taban(m), t = g.t, o = new Float64Array(t.length); for (let i = 0; i < t.length; i += 3) { const a = t[i] - m.o[0], b = t[i + 1] - m.o[1], c = t[i + 2] - m.o[2]; o[i] = a * x[0] + b * x[1] + c * x[2]; o[i + 1] = a * y[0] + b * y[1] + c * y[2]; o[i + 2] = a * m.u[0] + b * m.u[1] + c * m.u[2] } return o }
  const TA = cevir(A, mA), TB = cevir(B, mB), sin = (T: Float64Array) => { let r = 0, a = Infinity, b = -Infinity; for (let i = 0; i < T.length; i += 3) { r = Math.max(r, T[i] * T[i] + T[i + 1] * T[i + 1]); a = Math.min(a, T[i + 2]); b = Math.max(b, T[i + 2]) } return [Math.sqrt(r), a, b] }, [ra, a0, a1] = sin(TA), [rb, b0, b1] = sin(TB), oA = new Uint8Array(TA.length / 9), oB = new Uint8Array(TB.length / 9)
  const rm = Math.min(ra, rb) + 1, z0 = Math.max(a0, b0) - 1, z1 = Math.min(a1, b1) + 1; if (z1 <= z0) return [oA.fill(1), oB.fill(1)]
  const h = Math.max(0.2, Math.max(rm, z1 - z0) / 2000), W = Math.ceil(rm / h) + 2, H = Math.ceil((z1 - z0) / h) + 2
  /** Üçgeni küçük parçalara bölüp (r, z) aralıklarını gezer; f true dönerse durur */
  const gez = (T: Float64Array, i: number, enB: number, f: (r0: number, r1: number, z0: number, z1: number) => boolean, bosMu?: (r0: number, r1: number, z0: number, z1: number) => boolean): boolean => {
    const bol = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, d: number): boolean => {
      const l1 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, l2 = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, l3 = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, L = Math.max(l1, l2, l3), zn = Math.min(az, bz, cz), zx = Math.max(az, bz, cz); if (zx < z0 || zn > z1) return false
      const kn = (px: number, py: number, qx: number, qy: number) => { const ux = qx - px, uy = qy - py, k = ux * ux + uy * uy, t = k > 0 ? Math.min(1, Math.max(0, -(px * ux + py * uy) / k)) : 0; return Math.hypot(px + ux * t, py + uy * t) }, s1 = ax * by - ay * bx, s2 = bx * cy - by * cx, s3 = cx * ay - cy * ax, ic = (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0), rn = ic ? 0 : Math.min(kn(ax, ay, bx, by), kn(bx, by, cx, cy), kn(cx, cy, ax, ay)), rx = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by), Math.hypot(cx, cy)); if (rn > rm || bosMu?.(rn, rx, zn, zx)) return false
      if (L > enB * enB && d < 40) { if (L === l1) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; return bol(ax, ay, az, x, y, z, cx, cy, cz, d + 1) || bol(x, y, z, bx, by, bz, cx, cy, cz, d + 1) } if (L === l2) { const x = (bx + cx) / 2, y = (by + cy) / 2, z = (bz + cz) / 2; return bol(ax, ay, az, bx, by, bz, x, y, z, d + 1) || bol(ax, ay, az, x, y, z, cx, cy, cz, d + 1) } const x = (cx + ax) / 2, y = (cy + ay) / 2, z = (cz + az) / 2; return bol(ax, ay, az, bx, by, bz, x, y, z, d + 1) || bol(x, y, z, bx, by, bz, cx, cy, cz, d + 1) }
      return f(rn, rx, zn, zx) }
    const k = i * 9; return bol(T[k], T[k + 1], T[k + 2], T[k + 3], T[k + 4], T[k + 5], T[k + 6], T[k + 7], T[k + 8], 0) }
  const alan = (T: Float64Array) => { let s = 0; for (let k = 0; k < T.length; k += 9) { const a = [T[k + 3] - T[k], T[k + 4] - T[k + 1], T[k + 5] - T[k + 2]], b = [T[k + 6] - T[k], T[k + 7] - T[k + 1], T[k + 8] - T[k + 2]]; s += Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2 } return s }
  const boya = (T: Float64Array) => { const g = new Uint8Array(W * H), enB = Math.max(h * 3, Math.sqrt(alan(T) / 150000)); for (let i = 0; i * 9 < T.length; i++) gez(T, i, enB, (r0, r1, a, b) => { const x0 = Math.max(0, Math.floor(r0 / h - 0.5)), x1 = Math.min(W - 1, Math.floor(r1 / h + 0.5)), y0 = Math.max(0, Math.floor((a - z0) / h - 0.5)), y1 = Math.min(H - 1, Math.floor((b - z0) / h + 0.5)); for (let y = y0; y <= y1; y++) g.fill(1, y * W + x0, y * W + x1 + 1); return false }); return g }
  // dolu hücre sayılarının birikimli toplamı: bir aralıkta dolu yer var mı sorusu tek işlemde yanıtlanır; boş aralıktaki üçgen hiç bölünmez
  const topla = (g: Uint8Array) => { const s = new Int32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let k = 0; for (let x = 0; x < W; x++) { k += g[y * W + x]; s[(y + 1) * (W + 1) + x + 1] = s[y * (W + 1) + x + 1] + k } } return s }
  const isaret = (T: Float64Array, g: Uint8Array, o: Uint8Array) => { const s = topla(g), enB = Math.max(h * 3, Math.sqrt(alan(T) / 150000)); for (let i = 0; i < o.length; i++) if (!gez(T, i, enB, () => true, (r0, r1, a, b) => { const x0 = Math.max(0, Math.floor(r0 / h)), x1 = Math.min(W - 1, Math.floor(r1 / h)) + 1, y0 = Math.max(0, Math.floor((a - z0) / h)), y1 = Math.min(H - 1, Math.floor((b - z0) / h)) + 1; return x1 <= x0 || y1 <= y0 || s[y1 * (W + 1) + x1] - s[y0 * (W + 1) + x1] - s[y1 * (W + 1) + x0] + s[y0 * (W + 1) + x0] === 0 })) o[i] = 1 }
  if (kB) isaret(TB, boya(TA), oB); if (kA) isaret(TA, boya(TB), oA); return [kA ? oA : null, kB ? oB : null]
}
