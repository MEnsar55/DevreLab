/** Osiloskop belleği: sabit boyutlu halka tampon. Örnek başına nesne üretilmez, bellek büyümez. */
export class Kayit {
  t: Float64Array; v: Float32Array[]; n = 0; son: Float32Array
  constructor(public k: number, public N = 1 << 16) { this.t = new Float64Array(N); this.v = Array.from({ length: k }, () => new Float32Array(N)); this.son = new Float32Array(k) }
  get ilk() { return Math.max(0, this.n - this.N) }
  T(i: number) { return this.t[i & (this.N - 1)] } V(c: number, i: number) { return this.v[c][i & (this.N - 1)] }
  /** Değişmeyen örnekler ara süreden kısaysa atlanır. basamak: ara değer düz çizgi değil, basamak sayılır */
  ekle(t: number, d: Float32Array, ara: number, basamak: boolean) {
    const m = this.N - 1; if (this.n) { const p = (this.n - 1) & m; let f = false; for (let c = 0; c < this.k; c++) if (Math.abs(d[c] - this.v[c][p]) > 0.02) { f = true; break } const u = t - this.t[p]; if (!f && u < ara) return; if (u <= 0 && (!f || (this.n > 1 && this.t[(this.n - 2) & m] === t))) { for (let c = 0; c < this.k; c++) this.v[c][p] = d[c]; return } if (f && basamak && u > 0) { const i = this.n++ & m; this.t[i] = t; for (let c = 0; c < this.k; c++) this.v[c][i] = this.v[c][p] } }
    const i = this.n++ & m; this.t[i] = t; for (let c = 0; c < this.k; c++) this.v[c][i] = d[c]
  }
  /** t anından önceki son örnek */
  bul(t: number) { let a = this.ilk, b = this.n - 1; if (b < a || this.T(a) > t) return a; while (a < b) { const m = (a + b + 1) >> 1; if (this.T(m) <= t) a = m; else b = m - 1 } return a }
  /** [s, e] aralığında ölçüm. Değerler örnekler arasında doğrusal kabul edilir. */
  olc(c: number, s: number, e: number) {
    let a = Infinity, b = -Infinity, top = 0, kare = 0, sure = 0; const i0 = this.bul(s), i1 = this.bul(e); if (!this.n) return null
    for (let i = i0; i <= i1; i++) { const v = this.V(c, i); if (this.T(i) >= s || i === i0) { if (v < a) a = v; if (v > b) b = v } if (i < i1) { const t0 = Math.max(s, this.T(i)), t1 = this.T(i + 1), d = t1 - t0, w = this.V(c, i + 1); if (d > 0) { top += (v + w) / 2 * d; kare += (v * v + v * w + w * w) / 3 * d; sure += d } } }
    const ge = b - a, ust = a + ge * 0.6, alt = a + ge * 0.4; let yuk = this.V(c, i0) > (a + b) / 2, f1 = NaN, fs = NaN, n = 0, yt = 0, yb = NaN, yt1 = 0
    if (ge > 0.15) for (let i = i0 + 1; i <= i1; i++) { const p = this.V(c, i - 1), v = this.V(c, i), t0 = this.T(i - 1), t1 = this.T(i), kes = (h: number) => v === p ? t1 : t0 + (t1 - t0) * (h - p) / (v - p); if (!yuk && v >= ust) { yuk = true; const t = kes((a + b) / 2); if (t >= s) { if (Number.isNaN(f1)) f1 = t; else { n++; yt = yt1 } fs = t; yb = t } } else if (yuk && v <= alt) { yuk = false; if (!Number.isNaN(yb)) yt1 += kes((a + b) / 2) - yb } }
    const per = n ? (fs - f1) / n : 0; return { min: a, max: b, ort: sure ? top / sure : a, etkin: sure ? Math.sqrt(kare / sure) : Math.abs(a), f: per ? 1e6 / per : 0, doluluk: per ? 100 * yt / (fs - f1) : 0 }
  }
  /** En son yükselen kenarın anı (c kanalı, h düzeyi, en geç e) */
  kenar(c: number, h: number, s: number, e: number) { for (let i = this.bul(e); i > this.bul(s); i--) { const p = this.V(c, i - 1), v = this.V(c, i); if (p < h && v >= h) return this.T(i - 1) + (this.T(i) - this.T(i - 1)) * (h - p) / (v - p) } return NaN }
}
