import { Kova } from '../router'
import { katta, nokUz, pd, sekil } from './geo'
import { gerekenYol, gruplar, kolGen } from './pcb'
import type { Pad, Pcb, Track, Via } from './tip'
/**
 * İki katmanlı otomatik yönlendirici. Her ağ gerçek genişliğiyle çizilir; ağlar önce birbirinin üstünden geçebilir,
 * çakışma her turda pahalılaşır ve sonunda herkes kendine yer bulur. Var olan yollar engel ve başlangıç olarak kullanılır.
 */
const S = 0.3175, PAY = 0.02, VIA = 18
const DX = [1, 0, -1, 0, 1, -1, -1, 1], DY = [0, 1, 0, -1, 1, 1, -1, -1]
type Yol = number[]
interface Sinif { r: number; sahip: Int32Array[]; say: Uint16Array[] }
interface Hucre { c: number; L: number; x: number; y: number; /** Pedin dar kenarı: yolun son parçası en az bu kadar kalın olabilir */ en?: number }
/** Yüksek akımlı hat, kartların içindeki ortak pinlerden geçirilmez: motor akımı ESP32 kartının kendi GND yolundan akmasın */
const icten = (b: Pcb, n: number) => (b.nets.nets[n]?.akim ?? 0) < 0.5
export function yonlendir(b: Pcb, sec: (net: number) => boolean): { tracks: Track[]; vias: Via[]; basarisiz: number[] } {
  const K = b.kural, W = Math.floor(b.w / S) + 1, H = Math.floor(b.h / S) + 1, N = W * H, kat = K.katman === 1 ? [1] : [0, 1], bos = { tracks: [], vias: [], basarisiz: [] as number[] }
  const nets = [...new Set(b.pads.map(p => p.net))].filter(n => n >= 0 && sec(n)).map(n => ({ n, G: gruplar(b, n, icten(b, n)).filter(g => g.pads.length) })).filter(q => q.G.length > 1); if (!nets.length) return bos
  // ağ genişliği: kural, kullanıcı ayarı ve en dar ped aralığı
  const gen = new Map<number, number>()
  for (const { n } of nets) { const t = b.nets.nets[n], ak = t?.gnd || t?.volt !== undefined, w = b.genis.get(n) ?? Math.max(ak ? K.guc : K.iz, gerekenYol(b, n) * (b.kalin ?? 1)); let mx = w; for (const p of b.pads) if (p.net === n) for (const q of b.pads) if (q.net !== n && Math.hypot(p.x - q.x, p.y - q.y) < 2.3 && (!p.smd || !q.smd || p.kat === q.kat)) mx = Math.min(mx, 2 * (nokUz(sekil(q), p.x, p.y) - K.aralik - PAY)); gen.set(n, Math.max(0.15, Math.min(w, Math.floor(mx * 20) / 20))) }
  const sinif = new Map<number, Sinif>()
  const damga = (d: Int32Array, x0: number, y0: number, x1: number, y1: number, n: number, uz: (x: number, y: number) => number) => { for (let y = Math.max(0, Math.floor(y0 / S)); y <= Math.min(H - 1, Math.ceil(y1 / S)); y++) for (let x = Math.max(0, Math.floor(x0 / S)); x <= Math.min(W - 1, Math.ceil(x1 / S)); x++) if (uz(x * S, y * S) < -1e-6) { const i = y * W + x; d[i] = d[i] === -1 || d[i] === n ? n : -2 } }
  const ped = b.pads.map(p => ({ p, s: sekil(p) }))
  /** r: çizilecek şeyin yarıçapı. Sabit engeller: -1 boş, -2 herkese kapalı, n: yalnız o ağ */
  const kur = (r: number, via: boolean): Sinif => {
    const sahip = [0, 1].map(() => new Int32Array(N).fill(-1)), A = K.aralik + r + PAY, kn = K.kenar + r
    for (const L of kat) { const d = sahip[L]
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.min(x * S, y * S, b.w - x * S, b.h - y * S) < kn - 1e-6) d[y * W + x] = -2
      for (const { p, s } of ped) if (katta(p, L) || (via && p.drill)) { damga(d, p.x - p.w / 2 - A, p.y - p.h / 2 - A, p.x + p.w / 2 + A, p.y + p.h / 2 + A, p.net < 0 ? -2 : p.net, (x, y) => nokUz(s, x, y) - A)
        if (via) { const q = p.drill ? p.drill / 2 + K.viaDelik / 2 + 0.27 : 0; damga(d, p.x - p.w - r, p.y - p.h - r, p.x + p.w + r, p.y + p.h + r, -2, (x, y) => p.drill ? Math.hypot(x - p.x, y - p.y) - q : nokUz(s, x, y) - r) } }
      for (const t of b.tracks) if (t.layer === L) { const q = t.w / 2 + A; damga(d, Math.min(t.x1, t.x2) - q, Math.min(t.y1, t.y2) - q, Math.max(t.x1, t.x2) + q, Math.max(t.y1, t.y2) + q, t.net < 0 ? -2 : t.net, (x, y) => pd(x, y, t.x1, t.y1, t.x2, t.y2) - q) }
      for (const v of b.vias) { const q = v.w / 2 + A; damga(d, v.x - q, v.y - q, v.x + q, v.y + q, v.net < 0 ? -2 : v.net, (x, y) => Math.hypot(x - v.x, y - v.y) - q); if (via) { const z = (v.drill + K.viaDelik) / 2 + 0.27; damga(d, v.x - z, v.y - z, v.x + z, v.y + z, -2, (x, y) => Math.hypot(x - v.x, y - v.y) - z) } }
      for (const e of b.delikler) { const q = e.d / 2 + Math.max(0.25, K.aralik) + r + PAY; damga(d, e.x - q, e.y - q, e.x + q, e.y + q, -2, (x, y) => Math.hypot(x - e.x, y - e.y) - q) } }
    return { r, sahip, say: [new Uint16Array(N), new Uint16Array(N)] }
  }
  for (const w of new Set(gen.values())) sinif.set(w, kur(w / 2, false)); const VS = kur(K.via / 2, true), hepsi = [...sinif.values(), VS]
  // THT ped içinde katman değiştirmek bedavadır
  const gecit = new Int32Array(N).fill(-1); if (kat.length > 1) for (const { p, s } of ped) if (p.drill && p.net >= 0) damga(gecit, p.x - p.w / 2, p.y - p.h / 2, p.x + p.w / 2, p.y + p.h / 2, p.net, (x, y) => nokUz(s, x, y) + 0.1)
  const gecis = new Float32Array(N * 2)
  // ---- çizilen ağların kapladığı yer
  interface Cizim { yollar: Yol[]; iz: [Uint16Array, Int32Array][]; baglar: (Track & { en: number })[] }
  const biten = new Map<number, Cizim>(), isaret = new Int32Array(N); let is = 0
  /** Yarıçap R içindeki hücrelerin satır satır yarı genişliği */
  const disk = new Map<number, Int32Array>(), diskOf = (R: number) => { let d = disk.get(R); if (!d) { const m = Math.ceil(R / S), q = (R - 1e-6) * (R - 1e-6) / S / S; d = new Int32Array(2 * m + 1).fill(-1); for (let y = -m; y <= m; y++) for (let x = 0; x <= m; x++) if (x * x + y * y < q) d[y + m] = x; disk.set(R, d) } return d }
  const kapla = (n: number, c: Cizim) => { const w = gen.get(n)!; for (const s of hepsi) for (const L of kat) { is++; const o: number[] = [], R1 = w / 2 + s.r + K.aralik + PAY, R2 = K.via / 2 + s.r + K.aralik + PAY, D1 = diskOf(R1), D2 = diskOf(R2), daire = (i: number, D: Int32Array) => { const m = D.length >> 1, x0 = i % W, y0 = (i / W) | 0; for (let y = Math.max(-m, -y0); y <= m && y0 + y < H; y++) { const u = D[y + m]; if (u < 0) continue; const r = (y0 + y) * W, b = r + Math.min(W - 1, x0 + u); for (let j = r + Math.max(0, x0 - u); j <= b; j++) if (isaret[j] !== is) { isaret[j] = is; o.push(j) } } }
    for (const P of c.yollar) P.forEach((st, k) => { const i = st >> 1; if ((st & 1) === L) daire(i, D1); if (k && P[k - 1] >> 1 === i && gecit[i] !== n) daire(i, D2) }); const A = Int32Array.from(o), T = s.say[L]; for (const j of A) T[j]++; c.iz.push([T, A]) } }
  const sok = (n: number) => { const c = biten.get(n); if (!c) return; for (const [T, A] of c.iz) for (const j of A) T[j]--; biten.delete(n) }
  // ---- A*
  const g = new Float32Array(N * 2), nere = new Int32Array(N * 2), st = new Int32Array(N * 2), kap = new Int32Array(N * 2), hd = new Int32Array(N * 2), hv = new Float64Array(N), hs = new Int32Array(N); let tur = 0; const hp = new Kova()
  const pedHucre = (p: Pad, sn: Sinif, n: number): Hucre[] => { const o: Hucre[] = [], s = sekil(p), acik = (i: number, L: number) => sn.sahip[L][i] === -1 || sn.sahip[L][i] === n; for (const L of kat) if (katta(p, L)) { const m = Math.round(p.y / S) * W + Math.round(p.x / S); let en = -1, eu = 1e9; for (let y = Math.max(0, Math.floor((p.y - p.h / 2) / S)); y <= Math.min(H - 1, Math.ceil((p.y + p.h / 2) / S)); y++) for (let x = Math.max(0, Math.floor((p.x - p.w / 2) / S)); x <= Math.min(W - 1, Math.ceil((p.x + p.w / 2) / S)); x++) { const i = y * W + x, u = Math.hypot(x * S - p.x, y * S - p.y); if (nokUz(s, x * S, y * S) < -0.05 && acik(i, L) && u < eu) { eu = u; en = i } } o.push({ c: en < 0 ? m : en, L, x: p.x, y: p.y, en: Math.min(p.w, p.h) }) } return o }
  const grupHucre = (q: ReturnType<typeof gruplar>[0], sn: Sinif, n: number): Hucre[] => {
    const o = q.pads.flatMap(p => pedHucre(p, sn, n))
    for (const t of q.tracks) { const u = Math.hypot(t.x2 - t.x1, t.y2 - t.y1), m = Math.max(1, Math.ceil(u / S)); for (let i = 0; i <= m; i++) { const x = t.x1 + (t.x2 - t.x1) * i / m, y = t.y1 + (t.y2 - t.y1) * i / m; o.push({ c: Math.round(y / S) * W + Math.round(x / S), L: t.layer, x, y }) } }
    for (const v of q.vias) for (const L of kat) o.push({ c: Math.round(v.y / S) * W + Math.round(v.x / S), L, x: v.x, y: v.y })
    // yuvarlanan başlangıç noktası komşu hattın payına düşmesin
    const ic = o.filter(h => h.c >= 0 && h.c < N), uy = ic.filter(h => { const s = sn.sahip[h.L][h.c]; return s === -1 || s === n }); return uy.length ? uy : ic
  }
  // GND dolgusunun içindeki her nokta bir hedeftir: üst yüzdeki ped tek bir geçişle bağlanır
  const dolguHucre = (n: number, grup: ReturnType<typeof gruplar>) => { const o = grup.map(() => [] as Hucre[]); for (const d of b.dolgu) if (d.net === n) { const sahibi = new Map<number, number>(); const bak = (k: number, x: number, y: number) => { const X = Math.floor(x / d.g), Y = Math.floor(y / d.g), v = X >= 0 && Y >= 0 && X < d.W && Y < d.H ? d.bol[Y * d.W + X] : -1; if (v >= 0) sahibi.set(v, k) }
    grup.forEach((q, k) => { for (const p of q.pads) if (katta(p, d.kat)) if (d.dolu || !kolGen(p)) bak(k, p.x, p.y); else for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bak(k, p.x + i * (p.w / 2 + Math.max(0.3, K.aralik) + 0.25), p.y + j * (p.h / 2 + Math.max(0.3, K.aralik) + 0.25)); for (const v of q.vias) bak(k, v.x, v.y); for (const t of q.tracks) if (t.layer === d.kat) bak(k, t.x1, t.y1) })
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const at = (dx: number, dy: number) => { const X = Math.floor((x * S + dx) / d.g), Y = Math.floor((y * S + dy) / d.g); return X < d.W && Y < d.H && X >= 0 && Y >= 0 ? d.bol[Y * d.W + X] : -1 }, v = at(0, 0); if (v < 0 || at(0.3, 0) !== v || at(-0.3, 0) !== v || at(0, 0.3) !== v || at(0, -0.3) !== v) continue; const k = sahibi.get(v); if (k !== undefined) o[k].push({ c: y * W + x, L: d.kat, x: x * S, y: y * S }) } } return o }
  const ciz = (n: number, G: Hucre[][], pf: number, eksikOlur = false): Cizim | null => {
    const sn = sinif.get(gen.get(n)!)!, yollar: Yol[] = [], baglar: Cizim['baglar'] = [], w = gen.get(n)!, ucu = new Map<number, Hucre>()
    for (const q of G) for (const h of q) { const s = h.c * 2 + h.L; if (!ucu.has(s)) ucu.set(s, h) }
    // en küçük gruptan başla ki dev dolgu hedef olsun
    const kalan = [...G].sort((a, c) => a.length - c.length), agac = new Set<number>(kalan.shift()!.map(h => h.c * 2 + h.L))
    while (kalan.length) {
      const hedef = new Map<number, number>(); tur++; kalan.forEach((q, k) => { for (const h of q) { const s = h.c * 2 + h.L; hedef.set(s, k); hd[s] = tur } }); hp.temizle()
      const hl = hedef.size <= 90 ? [...new Set([...hedef.keys()].map(s => s >> 1))] : null, hx = Int32Array.from(hl ?? [], c => c % W), hy = Int32Array.from(hl ?? [], c => (c / W) | 0)
      const kes = (c: number) => { if (!hl) return 0; if (hs[c] === tur) return hv[c]; const x = c % W, y = (c / W) | 0; let m = 1e9; for (let i = 0; i < hx.length; i++) { const a = Math.abs(hx[i] - x), e = Math.abs(hy[i] - y), t = a > e ? a + 0.414 * e : e + 0.414 * a; if (t < m) m = t } hs[c] = tur; return hv[c] = m }
      const gev = (s: number, c: number, f: number) => { if (st[s] === tur && g[s] <= c + 1e-6) return; st[s] = tur; g[s] = c; nere[s] = f; hp.push(c + kes(s >> 1), s) }
      for (const s of agac) gev(s, 0, -1); let son = -1
      while (hp.size) {
        const s = hp.pop(); if (kap[s] === tur) continue; kap[s] = tur; if (hd[s] === tur) { son = s; break }
        const c = s >> 1, L = s & 1, x = c % W, y = (c / W) | 0, g0 = g[s], f = nere[s], fd = f >= 0 && (f >> 1) !== c ? c - (f >> 1) : 0, sb = sn.sahip[L], sy = sn.say[L]
        for (let k = 0; k < 8; k++) {
          const nx = x + DX[k], ny = y + DY[k]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const d = ny * W + nx, ds = d * 2 + L, o = sb[d]
          if (o !== -1 && o !== n && !(hd[ds] === tur && o === -2)) continue; let a = k < 4 ? 1 : 1.4142
          if (k > 3) { const e = y * W + nx, q = ny * W + x; if ((sb[e] !== -1 && sb[e] !== n) || (sb[q] !== -1 && sb[q] !== n)) continue; if (sy[e] || sy[q]) { if (!pf) continue; a += pf * 0.5 } } else if (kat.length > 1 && (k & 1) !== L) a = 1.18
          if (sy[d]) { if (!pf) continue; a += pf * sy[d] } a += gecis[ds] * (pf ? 1 : 0.1)
          if (fd) { const e = DX[k] + DY[k] * W; if (e !== fd) a += 0.35 }
          gev(ds, g0 + a, s)
        }
        if (kat.length > 1) { const t = c * 2 + 1 - L, o0 = sn.sahip[1 - L][c]; if (gecit[c] === n) { const q = sn.say[1 - L][c]; if ((o0 === -1 || o0 === n || hd[t] === tur) && (!q || pf)) gev(t, g0 + 0.3 + q * pf, s) } else if (VS.sahip[0][c] === -1 || VS.sahip[0][c] === n) if ((VS.sahip[1][c] === -1 || VS.sahip[1][c] === n) && (o0 === -1 || o0 === n)) { const q = VS.say[0][c] + VS.say[1][c]; if (!q || pf) gev(t, g0 + VIA + q * pf * 1.5 + gecis[t] * (pf ? 1 : 0.1), s) } }
      }
      if (son < 0) { if (!eksikOlur) return null; agac.clear(); for (const h of kalan.shift()!) agac.add(h.c * 2 + h.L); continue }
      const P: Yol = []; for (let s = son; s >= 0; s = nere[s]) P.push(s); P.reverse(); yollar.push(P); for (const s of P) agac.add(s)
      for (const u of [P[0], P.at(-1)!]) { const h = ucu.get(u); if (h) { const X = (h.c % W) * S, Y = ((h.c / W) | 0) * S; if (Math.hypot(h.x - X, h.y - Y) > 0.01) baglar.push({ x1: X, y1: Y, x2: h.x, y2: h.y, layer: h.L as 0 | 1, net: n, w, oto: true, en: Math.min(w, h.en ?? K.iz) }) } }
      const k = hedef.get(son)!; for (const h of kalan.splice(k, 1)[0]) agac.add(h.c * 2 + h.L)
    }
    return { yollar, iz: [], baglar }
  }
  const cakisan = (n: number) => { const c = biten.get(n)!, sn = sinif.get(gen.get(n)!)!; let k = 0; for (const P of c.yollar) P.forEach((s, i) => { const h = s >> 1; if (sn.say[s & 1][h] > 1) { gecis[s] += 1.5; k++ } if (i && P[i - 1] >> 1 === h && gecit[h] !== n && (VS.say[0][h] > 1 || VS.say[1][h] > 1)) { gecis[h * 2] += 3; gecis[h * 2 + 1] += 3; k++ } }); return k }
  const acik = (q: ReturnType<typeof gruplar>[0]) => { const X = q.pads.map(p => p.x), Y = q.pads.map(p => p.y); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)] }
  const hucreler = new Map(nets.map(({ n, G }) => { const sn = sinif.get(gen.get(n)!)!, D = dolguHucre(n, G); return [n, G.map((q, i) => [...grupHucre(q, sn, n), ...D[i]])] })), boy = new Map(nets.map(({ n, G }) => { const a = G.map(acik); return [n, Math.max(...a.map(q => q[1])) - Math.min(...a.map(q => q[0])) + Math.max(...a.map(q => q[3])) - Math.min(...a.map(q => q[2]))] }))
  const sirali = nets.map(q => q.n).sort((a, c) => boy.get(a)! - boy.get(c)!), t0 = Date.now(), sure = 6000; const basarisiz: number[] = []
  const koy = (n: number, c: Cizim) => { biten.set(n, c); kapla(n, c) }
  // ilerleme durduysa kalan çakışma bu yerleşimde çözülemiyordur; sürdürmek yalnız bekletir
  let isler = [...sirali], pf = 0.6, enAz = Infinity, enTur = 0, eniyi: [number, Cizim][] = []
  for (let k = 0; k < 45 && isler.length && Date.now() - t0 < sure; k++) { for (const n of isler) { sok(n); const c = ciz(n, hucreler.get(n)!, pf); if (c) koy(n, c) } isler = sirali.filter(n => biten.has(n) && cakisan(n)); if (isler.length < enAz) { enAz = isler.length; enTur = k; eniyi = [...biten] } else if (k - enTur > 16) break; pf = Math.min(60, pf * 1.45) }
  // hâlâ çakışanları sök, kalan boşluğa kesin kuralla çiz
  if (isler.length > enAz) { for (const n of [...biten.keys()]) sok(n); for (const [n, c] of eniyi) koy(n, { ...c, iz: [] }); isler = sirali.filter(n => biten.has(n) && cakisan(n)) }
  if (isler.length) { for (const n of isler.sort((a, c) => cakisan(c) - cakisan(a))) if (cakisan(n)) sok(n) }
  for (const n of sirali) if (!biten.has(n)) { const c = ciz(n, hucreler.get(n)!, 0, true); if (c) koy(n, c); if (!c || c.yollar.length < hucreler.get(n)!.length - 1) basarisiz.push(n) }
  // kısaltma turu: herkes boşalan yerden daha kısa yol arar
  gecis.fill(0); if (Date.now() - t0 < sure) for (const n of sirali) { const e = biten.get(n); if (!e || basarisiz.includes(n)) continue; sok(n); const c = ciz(n, hucreler.get(n)!, 0); koy(n, c ?? { ...e, iz: [] }) }
  // ---- yolları çizgilere çevir
  const tracks: Track[] = [], vias: Via[] = []
  for (const [n, c] of biten) { const w = gen.get(n)!, X = (s: number) => +(((s >> 1) % W) * S).toFixed(4), Y = (s: number) => +((((s >> 1) / W) | 0) * S).toFixed(4), gv = new Set<number>(), gs = new Set<string>()
    for (const P of c.yollar) { let i = 0; while (i < P.length - 1) { if (P[i] >> 1 === P[i + 1] >> 1) { const h = P[i] >> 1; if (!gv.has(h) && gecit[h] !== n) { gv.add(h); vias.push({ x: X(P[i]), y: Y(P[i]), net: n, w: K.via, drill: K.viaDelik, oto: true }) } i++; continue } const d = (P[i + 1] >> 1) - (P[i] >> 1); let j = i + 1; while (j < P.length - 1 && (P[j + 1] >> 1) - (P[j] >> 1) === d) j++; const k = [P[i], P[j]].sort((a, e) => a - e).join(); if (!gs.has(k)) { gs.add(k); tracks.push({ x1: X(P[i]), y1: Y(P[i]), x2: X(P[j]), y2: Y(P[j]), layer: (P[i] & 1) as 0 | 1, net: n, w, oto: true }) } i = j } }
  }
  // ızgaradan pedin ortasına giden son parça ızgarada denetlenmedi: komşusuna yaklaştığı yerde inceltilir. Kalın yolun ucu zaten pedin içindedir.
  const dar = (t: Cizim['baglar'][0]) => { let m = t.w / 2 + K.aralik + PAY; for (let i = 0; i < 6; i++) { const x = t.x1 + (t.x2 - t.x1) * i / 5, y = t.y1 + (t.y2 - t.y1) * i / 5
    for (const { p, s } of ped) if (p.net !== t.net && katta(p, t.layer)) m = Math.min(m, nokUz(s, x, y)); for (const q of [...b.tracks, ...tracks]) if (q.net !== t.net && q.layer === t.layer) m = Math.min(m, pd(x, y, q.x1, q.y1, q.x2, q.y2) - q.w / 2); for (const v of [...b.vias, ...vias]) if (v.net !== t.net) m = Math.min(m, Math.hypot(x - v.x, y - v.y) - v.w / 2); for (const d of b.delikler) m = Math.min(m, Math.hypot(x - d.x, y - d.y) - d.d / 2 - Math.max(0, 0.25 - K.aralik)); m = Math.min(m, Math.min(x, y, b.w - x, b.h - y) - K.kenar + K.aralik + PAY) } return Math.max(t.en, Math.min(t.w, Math.floor((m - K.aralik - PAY) * 40) / 20)) }
  for (const [, c] of biten) {
    const gb = new Set<string>(); for (const { en, ...q } of c.baglar) { const t: Track = { ...q, w: dar({ ...q, en }) }; const k = [t.x1, t.y1, t.x2, t.y2, t.layer].join(); if (!gb.has(k)) { gb.add(k); tracks.push({ ...t, x1: +t.x1.toFixed(4), y1: +t.y1.toFixed(4) }) } } }
  return { tracks, vias, basarisiz }
}
