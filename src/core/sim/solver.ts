/** Düğüm gerilimleri çözücüsü. Kaynaklar Norton eşdeğeriyle eklendiği için yalnızca düğüm denklemleri vardır. */
export class Solver {
  G: Float64Array; I: Float64Array; x: Float64Array; diag: Float64Array; private lu: Float64Array; private b: Float64Array
  limited = false
  constructor(public n: number) { this.G = new Float64Array(n * n); this.lu = new Float64Array(n * n); this.I = new Float64Array(n); this.x = new Float64Array(n); this.b = new Float64Array(n); this.diag = new Float64Array(n) }
  v(a: number) { return a < 0 ? 0 : this.x[a] }
  clear(gmin: number) { this.G.fill(0); this.I.fill(0); for (let i = 0; i < this.n; i++) this.G[i * this.n + i] = gmin }
  /** a-b arasına iletkenlik */
  g(a: number, b: number, g: number) { if (a < 0 || b < 0) return; const n = this.n, G = this.G; G[a * n + a] += g; G[b * n + b] += g; G[a * n + b] -= g; G[b * n + a] -= g }
  /** toprağa (0 V referansına) iletkenlik */
  g0(a: number, g: number) { if (a >= 0) this.G[a * this.n + a] += g }
  /** elemanın içinden a'dan b'ye akan akım */
  i(a: number, b: number, i: number) { if (a >= 0) this.I[a] -= i; if (b >= 0) this.I[b] += i }
  /** a ucunu b'ye göre V voltta tutan, iç iletkenliği g olan kaynak */
  src(a: number, b: number, V: number, g: number) { if (a < 0 || b < 0) return; this.g(a, b, g); this.i(b, a, g * V) }
  /** op→on akımı = gm*(v(cp)-v(cn)) */
  gm(op: number, on: number, cp: number, cn: number, gm: number) { const n = this.n, G = this.G; if (op >= 0) { if (cp >= 0) G[op * n + cp] += gm; if (cn >= 0) G[op * n + cn] -= gm } if (on >= 0) { if (cp >= 0) G[on * n + cp] -= gm; if (cn >= 0) G[on * n + cn] += gm } }
  private ord: Int32Array | null = null; private yer!: Int32Array; private kol!: Int32Array; private pb!: Float64Array; private nz = 0; yedek = 0
  /** Eleme sırası: az bağlantılı düğümler önce (GND gibi göbekler en sona), böylece sıfırlar korunur */
  private sirala() {
    const n = this.n, N: Set<number>[] = Array.from({ length: n }, () => new Set()); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && (this.G[i * n + j] !== 0 || this.G[j * n + i] !== 0)) N[i].add(j)
    const o = this.ord = new Int32Array(n), left = new Set(N.keys()); for (let k = 0; k < n; k++) { let b = -1; for (const i of left) if (b < 0 || N[i].size < N[b].size) b = i; o[k] = b; left.delete(b); for (const i of N[b]) { N[i].delete(b); for (const j of N[b]) if (i !== j) N[i].add(j) } }
    this.yer = new Int32Array(n); o.forEach((x, k) => { this.yer[x] = k }); this.kol = new Int32Array(n); this.pb = new Float64Array(n)
  }
  /** Seyrek çözüm; köşegen güvenilmezse satır değiştirmeli yoğun çözüme döner */
  solve(): boolean {
    const n = this.n, G = this.G; let nz = 0; for (let i = 0; i < G.length; i++) if (G[i] !== 0) nz++
    if (!this.ord || nz > this.nz) { this.nz = nz; this.sirala() }
    if (n > 6 && this.seyrek()) return true; if (n > 6) this.yedek++; return this.yogun()
  }
  private seyrek(): boolean {
    const n = this.n, A = this.lu, G = this.G, o = this.ord!, c = this.kol, b = this.pb
    for (let i = 0; i < n; i++) { const p = o[i] * n; b[i] = this.I[o[i]]; this.diag[i] = G[i * n + i]; for (let j = 0; j < n; j++) A[i * n + j] = G[p + o[j]] }
    for (let k = 0; k < n; k++) {
      const pk = k * n, d = A[pk + k], ad = Math.abs(d); if (!(ad > 1e-14)) return false; let m = 0; for (let j = k + 1; j < n; j++) if (A[pk + j] !== 0) c[m++] = j
      for (let i = k + 1; i < n; i++) { const q = i * n, v = A[q + k]; if (v === 0) continue; if (Math.abs(v) > ad * 1e3) return false; const f = v / d; for (let t = 0; t < m; t++) A[q + c[t]] -= f * A[pk + c[t]]; b[i] -= f * b[k] }
    }
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; const p = i * n; for (let j = i + 1; j < n; j++) { const a = A[p + j]; if (a !== 0) s -= a * b[j] } b[i] = s / A[p + i]; if (!Number.isFinite(b[i])) return false }
    for (let i = 0; i < n; i++) this.b[o[i]] = b[i]; return true
  }
  yogun(): boolean {
    const n = this.n, A = this.lu, b = this.b; A.set(this.G); b.set(this.I)
    for (let i = 0; i < n; i++) this.diag[i] = A[i * n + i]
    for (let k = 0; k < n; k++) {
      let p = k, m = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const q = Math.abs(A[i * n + k]); if (q > m * 1.0001) { m = q; p = i } }
      if (!(m > 1e-18)) return false
      if (p !== k) { for (let j = k; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t } const t = b[k]; b[k] = b[p]; b[p] = t }
      const d = 1 / A[k * n + k]
      for (let i = k + 1; i < n; i++) { const f = A[i * n + k] * d; if (f === 0) continue; for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k] }
    }
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * b[j]; b[i] = s / A[i * n + i]; if (!Number.isFinite(b[i])) return false }
    return true
  }
  get out() { return this.b }
}
