import { Kume, katta, nokUz, pd, segUz, sekil, sg } from './geo'
import { agCoz } from './cozucu'
import { bolge, kolListe } from './pcb'
import type { Dolgu, GucHat, GucRapor, Pad, Pcb, Track, Via } from './tip'
/**
 * Kartın gerçek bakırını direnç ağına çevirip her hattın akımını, ısınmasını ve gerilim düşümünü hesaplar.
 * Yollar kısa parçalara, bakır alanlar küçük karelere bölünür; pedler ve geçişler düğümdür. Aynı bakır iki kez sayılmaz:
 * alanın içinde kalan yolun direnci alana bırakılır. Bütün yükler aynı anda en yüksek akımını çeker (en kötü durum).
 */
/** Bakırın kare direnci (ohm), 40 °C'de, 1 oz = 35 mikron */
export const KARE = (oz: number) => 5.3e-4 / oz
/** IPC-2221, dış katman: kalınlığı oz olan bakırda w mm genişliğin 10 °C ısınmayla taşıdığı akım (A) */
export const tasir = (w: number, oz = 1) => 0.048 * Math.pow(10, 0.44) * Math.pow(w / 0.0254 * 1.378 * oz, 0.725)
/** Geçişin duvarı 20 mikron kaplama sayılır; ısısını zor attığı için iç katman katsayısı kullanılır */
export const viaTasir = (delik: number) => 0.024 * Math.pow(10, 0.44) * Math.pow(Math.PI * (delik + 0.02) * 0.02 / 0.00064516, 0.725)
/** Akımın sınıra oranından ısınma (°C) */
export const isinma = (oran: number) => 10 * Math.pow(oran, 1 / 0.44)
/** Bakır alanın dar yerinde 1 mm genişlikten geçmesine izin verilen akım (A/mm). Dar yerin ısısı iki yandaki geniş bakıra dağılır; 20 °C sınırı alınır, geniş yüzeyin toplam ısınmasına ısı haritası bakar. */
export const ALAN_SINIR = (oz: number) => tasir(1, oz) * 1.357
export interface HatCozum { net: number; /** Kaynağa göre gerilim farkı (V) */ ped: Map<Pad, number>; yol: Map<Track, number>; via: Map<Via, number>; kol: { p: Pad; A: number; w: number; x: number; y: number }[]; /** Alanın en yüklü yeri */ alan: { A: number; x: number; y: number; kat: number } | null; kaynak: Pad; /** Kaynağa bakırla ulaşmayan akım taşıyan pedler */ kopuk: Pad[]; /** 1 mm'lik karelerde bakırda doğan ısı (W) */ isi: Float32Array }
/** Alan karelerinin boyu (mm); denemelerde KABA, son hesapta ADIM */
const ADIM = 0.4, KABA = 0.8
export function hatCoz(b: Pcb, net: number, ADIM_ = ADIM): HatCozum | null {
  const P = b.pads.filter(p => p.net === net), T = b.tracks.filter(t => t.net === net), V = b.vias.filter(v => v.net === net), D = b.dolgu.filter(d => d.net === net), S = P.map(sekil), rs = KARE(b.kural.bakir)
  const kaynak = P.reduce<Pad | null>((a, p) => (p.akim ?? 0) < (a?.akim ?? -1e-6) ? p : a, null); if (!kaynak) return null
  // alanın dar yerinden geçen yolun bakırı yola sayılır, altındaki kareler alandan çıkarılır; yolun iki yanı da alansa yol alana karışır
  const kopya = D.map(d => ({ ...d, bol: d.bol.slice() })), parca = (t: Track, u0: number, u1: number) => { const L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1, ex = (t.x2 - t.x1) / L, ey = (t.y2 - t.y1) / L; return D.some(d => d.kat === t.layer && [u0, (u0 + u1) / 2, u1].every(u => { const x = t.x1 + ex * u, y = t.y1 + ey * u, r = t.w / 2 + d.g; return [-r, -r / 2, 0, r / 2, r].every(q => bolge(d, x - ey * q, y + ex * q) >= 0) })) }
  const nok: { n: number; u: number }[][] = T.map((t, i) => {
    const L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1), U = new Set<number>([0, L]), ek = (x: number, y: number) => { if (L > 1e-9) U.add(Math.max(0, Math.min(L, ((x - t.x1) * (t.x2 - t.x1) + (y - t.y1) * (t.y2 - t.y1)) / L))) }, s = sg(t)
    P.forEach((p, j) => { if (katta(p, t.layer) && segUz(S[j], s) - t.w / 2 < -0.02) ek(p.x, p.y) }); for (const v of V) if (pd(v.x, v.y, ...s) < (v.w + t.w) / 2 - 0.02) ek(v.x, v.y)
    T.forEach((q, j) => { if (j === i || q.layer !== t.layer) return; for (const [x, y] of [[q.x1, q.y1], [q.x2, q.y2]]) if (pd(x, y, ...s) < (t.w + q.w) / 2 - 0.02) ek(x, y); const dx = t.x2 - t.x1, dy = t.y2 - t.y1, ex = q.x2 - q.x1, ey = q.y2 - q.y1, z = dx * ey - dy * ex; if (Math.abs(z) > 1e-9) { const f = ((q.x1 - t.x1) * ey - (q.y1 - t.y1) * ex) / z, g = ((q.x1 - t.x1) * dy - (q.y1 - t.y1) * dx) / z; if (f > 0 && f < 1 && g > 0 && g < 1) U.add(f * L) } })
    if (D.length) for (let u = ADIM; u < L; u += ADIM) U.add(u); return [...U].sort((x, y) => x - y).filter((u, k, a) => !k || u - a[k - 1] > 1e-6).map(u => ({ n: -1, u }))
  }), icte = nok.map((Q, i) => Q.map((q, k) => k > 0 && parca(T[i], Q[k - 1].u, q.u)))
  const oy = (i: number, k: number) => { const t = T[i], L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1; const q = nok[i][k], p = nok[i][k - 1].u, x0 = t.x1 + (t.x2 - t.x1) * p / L, y0 = t.y1 + (t.y2 - t.y1) * p / L, x1 = t.x1 + (t.x2 - t.x1) * q.u / L, y1 = t.y1 + (t.y2 - t.y1) * q.u / L, r = t.w / 2; for (const d of kopya) if (d.kat === t.layer) for (let y = Math.max(0, Math.floor((Math.min(y0, y1) - r) / d.g)); y <= Math.min(d.H - 1, (Math.max(y0, y1) + r) / d.g); y++) for (let x = Math.max(0, Math.floor((Math.min(x0, x1) - r) / d.g)); x <= Math.min(d.W - 1, (Math.max(x0, x1) + r) / d.g); x++) if (d.bol[y * d.W + x] >= 0 && dikte((x + 0.5) * d.g, (y + 0.5) * d.g, x0, y0, x1, y1, r)) d.bol[y * d.W + x] = -1 }
  // oyulan yerden geçen başka yolun bakırı da artık alanda değildir: o parça da yola sayılır
  const orta = (t: Track, a: number, c: number) => { const L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1; return [a, (a + c) / 2, c].every(u => kopya.some(d => d.kat === t.layer && bolge(d, t.x1 + (t.x2 - t.x1) * u / L, t.y1 + (t.y2 - t.y1) * u / L) >= 0)) }
  T.forEach((_, i) => nok[i].forEach((_, k) => { if (k && !icte[i][k]) oy(i, k) })); for (let deg = true; deg;) { deg = false; T.forEach((t, i) => nok[i].forEach((q, k) => { if (k && icte[i][k] && !orta(t, nok[i][k - 1].u, q.u)) { icte[i][k] = false; oy(i, k); deg = true } })) }
  // ---- düğümler: pedler, geçişlerin iki yüzü, alan kareleri, yol noktaları
  let n = P.length + V.length * 2; const vn = (i: number, L: number) => P.length + i * 2 + L
  const A = kopya.map(d => { const k = Math.max(1, Math.round(ADIM_ / d.g)), W = Math.ceil(d.W / k), H = Math.ceil(d.H / k), no = new Int32Array(W * H).fill(-1); for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.bol[y * d.W + x] >= 0) { const i = ((y / k) | 0) * W + ((x / k) | 0); if (no[i] < 0) no[i] = n++ } return { d, k, W, H, no } })
  const hucre = (L: number, x: number, y: number) => { for (const a of A) if (a.d.kat === L && bolge(a.d, x, y) >= 0) return a.no[((Math.floor(y / a.d.g) / a.k) | 0) * a.W + ((Math.floor(x / a.d.g) / a.k) | 0)]; return -1 }
  /** Noktadaki kare; orası yola sayıldıysa çevresindeki en yakın kareler */
  const yakin = (L: number, x: number, y: number, r: number): number[] => { const h = hucre(L, x, y); if (h >= 0) return [h]; const o: number[] = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (let q = 0.15; q <= r; q += 0.1) { const c = hucre(L, x + q * Math.cos(a), y + q * Math.sin(a)); if (c >= 0) { o.push(c); break } } } return o }
  for (const Q of nok) for (const q of Q) q.n = n++
  const yan: [number, number, number][] = [], K = new Kume(n), xy = (t: Track, u: number): [number, number] => { const L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1; return [t.x1 + (t.x2 - t.x1) * u / L, t.y1 + (t.y2 - t.y1) * u / L] }
  T.forEach((t, i) => { for (const q of nok[i]) { const [x, y] = xy(t, q.u); P.forEach((p, j) => { if (katta(p, t.layer) && nokUz(S[j], x, y) < t.w / 2 - 0.02) K.kat(q.n, j) }); V.forEach((v, j) => { if (Math.hypot(v.x - x, v.y - y) < (v.w + t.w) / 2 - 0.02) K.kat(q.n, vn(j, t.layer)) }); { const h = hucre(t.layer, x, y); if (h >= 0) K.kat(q.n, h); else if (D.length) {
      // alandan ayrılan yol parçası, iki yanındaki alana enine bakırın direnciyle bağlıdır
      const Q = nok[i], k = Q.indexOf(q), boy = ((Q[k + 1]?.u ?? q.u) - (Q[k - 1]?.u ?? q.u)) / 2, L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1, nx = -(t.y2 - t.y1) / L, ny = (t.x2 - t.x1) / L; if (boy > 1e-3) for (const s of [1, -1]) for (let r = t.w / 2; r <= t.w / 2 + 0.3; r += 0.1) { const c = hucre(t.layer, x + nx * r * s, y + ny * r * s); if (c >= 0) { yan.push([q.n, c, boy / (rs * r)]); break } } } }
    // uçlar değdiği yolun en yakın noktasına, kesişen yollar kesişme noktasına bağlanır; kalın yolda uç, orta çizgiden uzakta olabilir
    const uc = q === nok[i][0] || q === nok[i].at(-1); T.forEach((o, j) => { if (j === i || o.layer !== t.layer || pd(x, y, ...sg(o)) > (t.w + o.w) / 2 - 0.02) return; let en = uc ? Infinity : 0.12, r = -1; nok[j].forEach((z, k) => { const [X, Y] = xy(o, z.u), u = Math.hypot(X - x, Y - y); if (u < en) { en = u; r = k } }); if (r >= 0) K.kat(q.n, nok[j][r].n) }) } })
  V.forEach((v, j) => { for (const L of [0, 1]) for (const h of yakin(L, v.x, v.y, v.w / 2 + 0.3)) K.kat(vn(j, L), h); P.forEach((p, i) => { for (const L of [0, 1]) if (katta(p, L) && nokUz(S[i], v.x, v.y) < v.w / 2) K.kat(vn(j, L), i) }) })
  const kollu = new Set<Pad>(), Rg: [number, number, number, unknown][] = [], ekle = (a: number, c: number, G: number, kim: unknown) => { Rg.push([a, c, G, kim]) }
  for (const a of A) { const KL = kolListe(b, a.d); for (const k of KL) { kollu.add(k.p); const h = yakin(a.d.kat, k.s[2], k.s[3], 0.7)[0] ?? -1; if (h >= 0) ekle(P.indexOf(k.p), h, 1 / (rs * k.uz / k.w), { p: k.p, w: k.w, x: k.s[2], y: k.s[3] }) }
    // alana doğrudan oturan pedin altındaki kareler pedle aynı gerilimdedir
    P.forEach((p, i) => { if (!katta(p, a.d.kat) || KL.some(k => k.p === p)) return; const z = a.d.g * a.k; for (let y = p.y - p.h / 2; y <= p.y + p.h / 2 + 1e-6; y += z / 2) for (let x = p.x - p.w / 2; x <= p.x + p.w / 2 + 1e-6; x += z / 2) if (nokUz(S[i], x, y) <= 0) { const h = hucre(a.d.kat, x, y); if (h >= 0) K.kat(h, i) } }) }
  // ---- dirençler
  for (const [a, c, G] of yan) ekle(a, c, G, null)
  T.forEach((t, i) => { const Q = nok[i]; for (let k = 1; k < Q.length; k++) if (!icte[i][k]) ekle(Q[k - 1].n, Q[k].n, t.w / (rs * Math.max(1e-3, Q[k].u - Q[k - 1].u)), t) })
  V.forEach((v, j) => ekle(vn(j, 0), vn(j, 1), Math.PI * (v.drill + 0.02) * 0.02 / (1.86e-5 * 1.6), v))
  const kenar0 = Rg.length, yonu: number[] = [], uc = (d: Dolgu, i: number, s: number) => ((d.bol[i - s] ?? -1) < 0 ? 0.1 / d.g : 0) + ((d.bol[i + s] ?? -1) < 0 ? 0.1 / d.g : 0); for (const a of A) { const { d, k, W, H, no } = a, G = 1 / rs / k; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = no[y * W + x]; if (i < 0) continue
    if (x + 1 < W && no[y * W + x + 1] >= 0) { let m = 0; const X = (x + 1) * k; for (let r = y * k; r < Math.min(d.H, (y + 1) * k); r++) if (d.bol[r * d.W + X] >= 0 && d.bol[r * d.W + X] === d.bol[r * d.W + X - 1]) m += 1 + uc(d, r * d.W + X, d.W); if (m) { ekle(i, no[y * W + x + 1], G * m, m * d.g); yonu.push(0) } }
    if (y + 1 < H && no[(y + 1) * W + x] >= 0) { let m = 0; const Y = (y + 1) * k; for (let c = x * k; c < Math.min(d.W, (x + 1) * k); c++) if (d.bol[Y * d.W + c] >= 0 && d.bol[Y * d.W + c] === d.bol[(Y - 1) * d.W + c]) m += 1 + uc(d, Y * d.W + c, 1); if (m) { ekle(i, no[(y + 1) * W + x], G * m, m * d.g); yonu.push(1) } } } }
  // kartın kendi içinden birleştirdiği pinler: ince yol sayılır
  P.forEach((p, i) => { if (p.g) for (let j = 0; j < i; j++) if (P[j].g === p.g && P[j].c === p.c) { ekle(i, j, 1 / 0.05, null); break } })
  // ---- çöz: kaynak 0 V, öbür pedlerin akımı verilir
  const no = new Int32Array(n).fill(-1); let N = 0; const id = (i: number) => { const r = K.bul(i); return no[r] < 0 ? (no[r] = N++) : no[r] }; const E = Rg.map(([a, c, G]) => [id(a), id(c), G] as const); for (let i = 0; i < P.length; i++) id(i)
  const ref = id(P.indexOf(kaynak)), giren = new Float64Array(N); P.forEach((p, i) => { if (p.akim) giren[id(i)] -= p.akim }); const { v, ulasan: var_, kalan } = agCoz(N, E, ref, giren); if (!(kalan < 1e-6)) throw Error(`Akım hesabı yakınsamadı (${b.nets.nets[net]?.name})`)
  // ---- akımlar
  const o: HatCozum = { net, ped: new Map(), yol: new Map(), via: new Map(), kol: [], alan: null, kaynak, kopuk: [], isi: new Float32Array(Math.ceil(b.w) * Math.ceil(b.h)) }, IW = Math.ceil(b.w), isit = (x: number, y: number, w: number) => { const i = Math.max(0, Math.min(Math.ceil(b.h) - 1, Math.floor(y))) * IW + Math.max(0, Math.min(IW - 1, Math.floor(x))); o.isi[i] += w }
  T.forEach((t, i) => { const Q = nok[i]; for (let k = 1; k < Q.length; k++) if (!icte[i][k]) { const dv = v[id(Q[k].n)] - v[id(Q[k - 1].n)]; const L = Q[k].u - Q[k - 1].u, m = Math.max(1, Math.ceil(L * 2)), I = dv * dv * t.w / (rs * Math.max(1e-3, L)) / m; for (let j = 0; j < m; j++) isit(...xy(t, Q[k - 1].u + L * (j + 0.5) / m), I) } }); V.forEach((w, j) => { const dv = v[id(vn(j, 0))] - v[id(vn(j, 1))]; isit(w.x, w.y, dv * dv * Math.PI * (w.drill + 0.02) * 0.02 / (1.86e-5 * 1.6)) })
  P.forEach((p, i) => { if (var_[id(i)]) o.ped.set(p, Math.abs(v[id(i)])); else if (Math.abs(p.akim ?? 0) > 1e-3) o.kopuk.push(p) }); for (const t of T) o.yol.set(t, 0); for (const w of V) o.via.set(w, 0)
  Rg.forEach(([, , , kim], i) => { if (i >= kenar0 && i < kenar0 + yonu.length) return; const [a, c, G] = E[i], I = Math.abs(v[a] - v[c]) * G; if (kim && typeof kim === 'object') { if ('layer' in kim) { const t = kim as Track; if (I > o.yol.get(t)!) o.yol.set(t, I) } else if ('drill' in kim) o.via.set(kim as Via, I); else o.kol.push({ ...(kim as any), A: I }) } })
  // alan yoğunluğu (A/mm): iki yöndeki akımın genişliğe oranı, yaklaşık 1,2 mm'lik komşulukta ortalama; tek karedeki sıçrama sayılmaz
  const isiH = new Float32Array(n), J = [new Float32Array(n), new Float32Array(n)]; for (let i = kenar0; i < yonu.length + kenar0; i++) { const [a, c, G] = E[i]; J[yonu[i - kenar0]][Rg[i][0]] = Math.abs(v[a] - v[c]) * G / Math.max(Rg[i][3] as number, 0.15); isiH[Rg[i][0]] += (v[a] - v[c]) ** 2 * G }
  for (const a of A) { const z = a.k * a.d.g; for (let y = 0; y < a.H; y++) for (let x = 0; x < a.W; x++) { const k = a.no[y * a.W + x]; if (k >= 0 && isiH[k]) isit((x + 0.5) * z, (y + 0.5) * z, isiH[k]) } for (let y = 1; y < a.H - 1; y++) for (let x = 1; x < a.W - 1; x++) { if (a.no[y * a.W + x] < 0) continue; let sx = 0, sy = 0, m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = a.no[(y + j) * a.W + x + i]; if (k >= 0) { sx += J[0][k]; sy += J[1][k]; m++ } } const t = Math.hypot(sx, sy) / m; if (t > (o.alan?.A ?? 0)) o.alan = { A: t, x: (x + 0.5) * z, y: (y + 0.5) * z, kat: a.d.kat } } }
  return o
}
/** Hangi hatlar incelenir: akımı 0,3 A'yı geçenler */
export const ONEMLI = 0.3
/** Denemeler için: bakırı değişmeyen hattın çözümü yeniden kullanılır, alanlar kaba karelerle çözülür, ısı haritası çıkarılmaz */
export type Bellek = Map<string, HatCozum | null>
/** Nokta, yol parçasının tam üstünde mi (uçların ötesi sayılmaz) */
const dikte = (x: number, y: number, a: number, b: number, c: number, d: number, r: number) => { const u = c - a, v = d - b, L = Math.hypot(u, v) || 1, t = ((x - a) * u + (y - b) * v) / L; return t >= 0 && t <= L && Math.abs((x - a) * v - (y - b) * u) / L < r }
const oz = new WeakMap<object, number>()
const iz = (b: Pcb, net: number) => { let s = net + '|' + b.pads.reduce((s, p, i) => p.duz && p.net === net ? s + i + ',' : s, '') + '|' + b.tracks.filter(t => t.net === net).length + '|' + b.vias.filter(v => v.net === net).length; for (const d of b.dolgu) if (d.net === net) { let h = oz.get(d); if (h === undefined) { h = d.kat + 1; for (let i = 0; i < d.bol.length; i++) if (d.bol[i] >= 0) h = (Math.imul(h, 31) + i + d.bol[i] * 7) | 0; oz.set(d, h) } s += '|' + d.kat + ':' + h } return s }
export function gucRapor(b: Pcb, bellek?: Bellek): GucRapor {
  const coz = (net: number) => { if (!bellek) return hatCoz(b, net); const k = iz(b, net); let c = bellek.get(k); if (c === undefined) bellek.set(k, c = hatCoz(b, net, KABA)); return c }
  const oz = b.kural.bakir, hatlar: GucHat[] = [], yol: GucRapor['yol'] = new Map(), via: GucRapor['via'] = new Map(), dus = new Map<Pad, number>(), topla = new Float32Array(Math.ceil(b.w) * Math.ceil(b.h))
  for (const net of new Set(b.pads.map(p => p.net))) {
    const N = b.nets.nets[net]; if (!N || (N.akim ?? 0) < ONEMLI) continue; const c = coz(net); if (!c) continue; for (let i = 0; i < topla.length; i++) topla[i] += c.isi[i]
    let en = { oran: 0, A: 0, sinir: 1, ne: 'yol' as GucHat['ne'], xy: [c.kaynak.x, c.kaynak.y] as [number, number], w: 0 }; const bak = (oran: number, A: number, sinir: number, ne: GucHat['ne'], xy: [number, number], w: number) => { if (oran > en.oran) en = { oran, A, sinir, ne, xy, w } }
    for (const [t, A] of c.yol) { yol.set(t, A); const s = tasir(t.w, oz); bak(A / s, A, s, 'yol', [(t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2], t.w) } for (const [v, A] of c.via) { via.set(v, A); const s = viaTasir(v.drill); bak(A / s, A, s, 'gecis', [v.x, v.y], v.drill) }
    // ısı kolu yarım milimetreliktir, ısısını iki yanındaki geniş bakıra verir: 20 °C sınırıyla bakılır
    for (const k of c.kol) { const s = tasir(k.w, oz) * 1.357; bak(k.A / s, k.A, s, 'kol', [k.x, k.y], k.w) } if (c.alan) bak(c.alan.A / ALAN_SINIR(oz), c.alan.A, ALAN_SINIR(oz), 'alan', [c.alan.x, c.alan.y], 1)
    let d = 0, uc = ''; for (const [p, x] of c.ped) { dus.set(p, x); if ((p.akim ?? 0) > 0.01 && x > d) { d = x; uc = p.c + '.' + p.p } }
    hatlar.push({ net, ad: N.name, gnd: !!N.gnd, volt: N.volt, A: N.akim!, oran: en.oran, isi: isinma(en.oran), ne: en.ne, neA: en.A, sinir: en.sinir, w: en.w, xy: en.xy, dusum: d, uc, alan: b.dolgu.some(q => q.net === net), kopuk: c.kopuk.map(p => p.c + '.' + p.p) })
  }
  // yükün gördüğü toplam düşüm: gidiş + dönüş
  const yukler: GucRapor['yukler'] = [], C = new Map<string, Pad[]>(); for (const p of b.pads) if (dus.has(p) && (p.akim ?? 0) > 0.01) C.set(p.c, [...(C.get(p.c) ?? []), p])
  for (const [c, L] of C) { const g = L.filter(p => b.nets.nets[p.net].gnd), a = L.filter(p => !b.nets.nets[p.net].gnd); if (!a.length) continue; const p = a.reduce((x, y) => dus.get(y)! > dus.get(x)! ? y : x), dv = dus.get(p)! + Math.max(0, ...g.map(q => dus.get(q)!)); yukler.push({ c, pin: p.p, A: p.akim!, volt: b.nets.nets[p.net].volt, dusum: dv, xy: [p.x, p.y] }) }
  hatlar.sort((a, c) => c.oran - a.oran); yukler.sort((a, c) => c.dusum / (c.volt ?? 5) - a.dusum / (a.volt ?? 5)); return { hatlar, yukler, yol, via, isi: bellek ? { w: 0, h: 0, T: topla, en: 0, xy: [0, 0] } : isiHarita(b, topla) }
}
/**
 * Kartın ısı haritası (ortamdan kaç °C sıcak, 1 mm'lik kareler). Bakırda doğan ısı bakır ve FR-4 içinde yayılır, iki yüzden durgun havaya atılır.
 * Tek yol için IPC-2221 ile aynı sonucu verir; yan yana yüklü hatların birbirini ısıtmasını da sayar. Parçaların kendi ısısı dahil değildir.
 */
export function isiHarita(b: Pcb, W: Float32Array): GucRapor['isi'] {
  const w = Math.ceil(b.w), h = Math.ceil(b.h), FR4 = 0.8e-3 * 1.6, BAKIR = 0.385 * 0.035 * b.kural.bakir * 0.7, HAVA = 20e-6, k = new Float32Array(w * h), E: [number, number, number][] = [], T = new Float32Array(w * h); if (!W.some(x => x > 0)) return { w, h, T, en: 0, xy: [0, 0] }
  for (const d of b.dolgu) { const p = d.g * d.g; for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.bol[y * d.W + x] >= 0) { const X = Math.floor((x + 0.5) * d.g), Y = Math.floor((y + 0.5) * d.g); if (X < w && Y < h) k[Y * w + X] += p } }
  for (const t of b.tracks) { const L = Math.hypot(t.x2 - t.x1, t.y2 - t.y1), n = Math.max(1, Math.ceil(L * 2)); for (let i = 0; i < n; i++) { const X = Math.floor(t.x1 + (t.x2 - t.x1) * (i + 0.5) / n), Y = Math.floor(t.y1 + (t.y2 - t.y1) * (i + 0.5) / n); if (X >= 0 && Y >= 0 && X < w && Y < h) k[Y * w + X] += Math.min(1, t.w) * L / n } }
  for (let i = 0; i < k.length; i++) k[i] = Math.min(b.kural.katman, k[i]); const g = (a: number, c: number) => FR4 + BAKIR * Math.min(k[a], k[c])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x + 1 < w) E.push([i, i + 1, g(i, i + 1)]); if (y + 1 < h) E.push([i, i + w, g(i, i + w)]); E.push([i, w * h, HAVA]) }
  const { v } = agCoz(w * h + 1, E, w * h, Float64Array.from([...W, 0])); let en = 0, xy: [number, number] = [0, 0]; for (let i = 0; i < T.length; i++) { T[i] = v[i]; if (v[i] > en) { en = v[i]; xy = [i % w + 0.5, ((i / w) | 0) + 0.5] } } return { w, h, T, en, xy }
}
export type { Dolgu }
