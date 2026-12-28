import { box, DX, DY, pinDir, pinPos, type Pt } from './geom'
import { findPin, pinGroup } from './dsl'
import type { Netlist } from './netlist'
import type { Circuit, Comp, PartDef, Wire } from './types'
export interface Route { wire: Wire; pts: Pt[]; net: number; a: string; b: string }
/** Kova kuyruğu: maliyetler tek yönde büyüdüğü için sıralı yığından çok daha hızlıdır. Eşit maliyette son bulunan önce denenir. */
export class Kova {
  k: number[][] = []; i = 0; size = 0
  push(c: number, v: number) { const j = c < 4096 ? (c * 8) | 0 : Math.min(98304, 32768 + ((c - 4096) >> 3)); (this.k[j] ??= []).push(v); if (j < this.i) this.i = j; this.size++ }
  pop() { let b = this.k[this.i]; while (!b || !b.length) b = this.k[++this.i]; this.size--; return b.pop()! }
  temizle() { if (this.size) for (let j = this.i; j < this.k.length && this.size > 0; j++) { const b = this.k[j]; if (b) { this.size -= b.length; b.length = 0 } } this.i = 0; this.size = 0 }
}
const G = 10
/** Tüm kabloları dik açılı, birbirinin üstüne binmeyen yollarla çizer. */
/** Breadboard görünümünün ayarları: gövdenin gerçek kapladığı yer, tahta üstünden geçme bedeli, takılı uçların üstünden geçmeme */
export interface YolSecim { kutu?: (c: Comp, d: PartDef) => { x0: number; y0: number; x1: number; y1: number }; tahta?: number; uclar?: boolean; /** Çakışan kabloların yeniden çizilme sayısı */ tur?: number; /** Kullanıcının elle çektiği yollar; aynen çizilir, ötekiler onlardan kaçınır */ elle?: Map<Wire, KabloYolu> }
/** Kablonun gerçekte takıldığı pinler ve aradaki köşeler */
export interface KabloYolu { a: string; b: string; pts: Pt[] }
export function routeWires(cc: Circuit, nl: Netlist, avoid: Pt[] = [], sec: YolSecim = {}): Route[] {
  if (!cc.wires.length) return []
  const by = new Map(cc.comps.map(c => [c.id, c]))
  let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9
  for (const c of cc.comps) { const b = box(c, cc.defs.get(c.id)!); X0 = Math.min(X0, b.x0); Y0 = Math.min(Y0, b.y0); X1 = Math.max(X1, b.x1); Y1 = Math.max(Y1, b.y1) }
  for (const k of sec.elle?.values() ?? []) for (const [x, y] of k.pts) { X0 = Math.min(X0, x); Y0 = Math.min(Y0, y); X1 = Math.max(X1, x); Y1 = Math.max(Y1, y) }
  const M = 15; const gx0 = Math.floor(X0 / G) - M, gy0 = Math.floor(Y0 / G) - M, W = Math.ceil(X1 / G) + M - gx0 + 1, H = Math.ceil(Y1 / G) + M - gy0 + 1
  const NC = W * H, blk = new Uint8Array(NC), cost = new Float32Array(NC), pinNet = new Int32Array(NC).fill(-1)
  const cell = (x: number, y: number) => (Math.round(y / G) - gy0) * W + Math.round(x / G) - gx0
  for (const c of cc.comps) {
    const d = cc.defs.get(c.id)!, bb = d.id === 'breadboard', b = (!bb && sec.kutu || box)(c, d), T = sec.tahta ?? 1
    for (let y = Math.floor(b.y0 / G) * G - G; y <= b.y1 + G; y += G) for (let x = Math.floor(b.x0 / G) * G - G; x <= b.x1 + G; x += G) { const i = cell(x, y), ins = x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; if (i < 0 || i >= NC) continue; if (bb) { if (ins) cost[i] = Math.max(cost[i], T) } else if (ins) blk[i] = 1; else cost[i] += 0.8 }
    for (const p of d.pins) { const [x, y] = pinPos(c, d, p), i = cell(x, y); if (bb) cost[i] += 1.5 * T; else pinNet[i] = nl.at(c.id, p.n); if (!bb) { const k = pinDir(d, p, c.rot); cost[cell(x + DX[k] * G, y + DY[k] * G)] += 1.5 } }
  }
  if (sec.uclar) for (const w of cc.wires) for (const e of [w.a, w.b]) { const c = by.get(e.c)!, d = cc.defs.get(e.c)!; if (d.id === 'breadboard') { const [x, y] = pinPos(c, d, findPin(d, e.p)!); pinNet[cell(x, y)] = nl.at(e.c, e.p) } }
  for (const [x, y] of avoid) { const i = cell(x, y); if (i >= 0 && i < NC) cost[i] += 25 }
  // her hücrede yatay/dikey geçen ağ
  const occ = [new Int32Array(NC).fill(-1), new Int32Array(NC).fill(-1)], use = new Map<string, number>()
  type Opt = { n: string; start: number; dir: number; pre: Pt[]; pen: number }
  const opts = (e: Wire['a'], net: number): Opt[] => {
    const c = by.get(e.c)!, d = cc.defs.get(e.c)!, p = findPin(d, e.p)!, ps = e.fixed ? [p] : pinGroup(d, p)
    return ps.map(q => {
      const [x, y] = pinPos(c, d, q), pen = (use.get(e.c + '.' + q.n) || 0) * 4; if (d.id === 'breadboard') return { n: q.n, start: cell(x, y), dir: -1, pre: [[x, y]] as Pt[], pen }
      const k = pinDir(d, q, c.rot), b = box(c, d); let u = x, v = y; do { u += DX[k] * G; v += DY[k] * G } while (u >= b.x0 && u <= b.x1 && v >= b.y0 && v <= b.y1)
      const i = cell(u, v), su = (i % W + gx0) * G, sv = (((i / W) | 0) + gy0) * G; return { n: q.n, start: i, dir: k, pre: [[x, y], k & 1 ? [x, sv] : [su, y]] as Pt[] /* ızgara dışındaki pinden de dik çıkılır */, pen }
    })
  }
  const kapali = new Int32Array(NC * 4), g = new Float64Array(NC * 4), from = new Int32Array(NC * 4), stamp = new Int32Array(NC * 4), hv = new Float32Array(NC), hs = new Int32Array(NC), hp = new Kova(); let run = 0
  const solve = (w: Wire): { r: Route; cells: number[]; bad: number } => {
    const net = nl.at(w.a.c, w.a.p), A = opts(w.a, net), B = opts(w.b, net); run++
    const goal = new Map<number, Opt>(); for (const o of B) { const q = goal.get(o.start); if (!q || o.pen < q.pen) goal.set(o.start, o) }
    const gs = [...goal.keys()].slice(0, 12).map(i => [i % W, (i / W) | 0]), many = goal.size > 12
    /* kalan yol: uzaklık, iki yönde de gidilecekse en az bir köşe */ const h = (i: number) => { if (many) return 0; if (hs[i] === run) return hv[i]; const x = i % W, y = (i / W) | 0; let m = 1e9; for (const q of gs) { const u = Math.abs(q[0] - x), v = Math.abs(q[1] - y), t = u + v + (u && v ? 3 : 0); if (t < m) m = t } hs[i] = run; return hv[i] = m }
    hp.temizle(); const src = new Map<number, Opt>()
    const relax = (s: number, c: number, f: number) => { if (stamp[s] === run && g[s] <= c) return; stamp[s] = run; g[s] = c; from[s] = f; hp.push(c + h(s >> 2), s) }
    for (const o of A) for (let k = 0; k < 4; k++) if (o.dir < 0 || k === o.dir) { const s = o.start * 4 + k; if (!src.has(s) || src.get(s)!.pen > o.pen) { src.set(s, o); relax(s, o.pen, -1) } }
    let end = -1, eo: Opt | null = null, bestEnd = 1e18
    while (hp.size) {
      const s = hp.pop(); if (kapali[s] === run) continue; kapali[s] = run; const i = s >> 2, k = s & 3, c = g[s]
      if (c + h(i) >= bestEnd) break // kalan her yol bundan uzun
      const o = goal.get(i); if (o) { const back = (o.dir + 2) % 4, t = c + o.pen + (o.dir < 0 ? 0 : k === back ? 0 : k === o.dir ? 12 : 3); if (t < bestEnd) { bestEnd = t; end = s; eo = o } }
      const x = i % W, y = (i / W) | 0
      for (let q = 0; q < 4; q++) {
        if (q === (k + 2) % 4) continue; const nx = x + DX[q], ny = y + DY[q]; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue
        const j = ny * W + nx, ax = q & 1; let a = 1 + cost[j]
        if (blk[j] && !goal.has(j)) a += 400
        if (pinNet[j] >= 0 && pinNet[j] !== net) a += 400
        const o1 = occ[ax][j], o2 = occ[1 - ax][j], here = occ[ax][i]
        if (o1 >= 0 && o1 !== net) a += 60; else if (o1 === net) a -= 0.35
        if (here >= 0 && here !== net && q !== k) a += 60
        if (o2 >= 0 && o2 !== net) a += 2.5
        if (q !== k) { a += 3; if (occ[k & 1 ? 0 : 1][i] >= 0 && occ[k & 1 ? 0 : 1][i] !== net) a += 60 } // başka kablonun üstünde köşe yapma
        relax(j * 4 + q, c + Math.max(0.2, a), s)
      }
    }
    const cells: number[] = []; let s = end; while (s >= 0) { cells.push(s); if (from[s] < 0) break; s = from[s] } cells.reverse()
    const so = src.get(cells[0]) ?? A[0]; eo ??= B[0]
    const pts: Pt[] = [...so.pre, ...cells.map(q => { const i = q >> 2; return [((i % W) + gx0) * G, (((i / W) | 0) + gy0) * G] as Pt }), ...[...eo.pre].reverse()]
    return { r: { wire: w, pts: simplify(pts), net, a: so.n, b: eo.n }, cells, bad: bestEnd }
  }
  /** Aynı pine giden kablolar: hedeften geriye tek arama hepsinin en kısa yolunu birden verir; yollar kendiliğinden ortak hatta birleşir */
  const topluCoz = (L: Wire[]): ReturnType<typeof solve>[] => {
    const net = nl.at(L[0].a.c, L[0].a.p), B = opts(L[0].b, net), goal = new Map<number, Opt>(), so = new Map<number, Opt>(); run++; hp.temizle(); for (const o of B) if (!goal.has(o.start)) goal.set(o.start, o)
    const Q = L.map(w => opts(w.a, net)), bek = new Set(Q.flatMap(A => A.map(o => o.start))), tam = (o: Opt) => { let b = -1, m = 1e18; for (let k = 0; k < 4; k++) if (o.dir < 0 || k === o.dir) { const s = o.start * 4 + k; if (stamp[s] === run && g[s] < m) { m = g[s]; b = s } } return [b, m] as const }
    const relax = (s: number, c: number, f: number, o: Opt) => { if (stamp[s] === run && g[s] <= c) return; stamp[s] = run; g[s] = c; from[s] = f; so.set(s, o); hp.push(c, s) }
    for (const o of goal.values()) for (let k = 0; k < 4; k++) relax(o.start * 4 + k, o.pen + (o.dir < 0 ? 0 : k === (o.dir + 2) % 4 ? 0 : k === o.dir ? 12 : 3), -1, o)
    const kal = new Map<number, number>(); for (const i of bek) kal.set(i, 4); let n = kal.size
    while (hp.size && n) {
      const s = hp.pop(); if (kapali[s] === run) continue; kapali[s] = run; const j = s >> 2, q = s & 3, c = g[s], so0 = so.get(s)!, r = kal.get(j); if (r) { kal.set(j, r - 1); if (r === 1) n-- }
      // (j,q) durumuna gelen adım: i = j'nin bir önceki hücresi, k = oraya geliş yönü
      const i = j - DX[q] - DY[q] * W, x = i % W, y = (i / W) | 0; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue
      const ax = q & 1; let a = 1 + cost[j]; if (blk[j] && !goal.has(j)) a += 400; if (pinNet[j] >= 0 && pinNet[j] !== net) a += 400
      const o1 = occ[ax][j], o2 = occ[1 - ax][j], here = occ[ax][i], dik = occ[1 - ax][i]; if (o1 >= 0 && o1 !== net) a += 60; else if (o1 === net) a -= 0.35; if (o2 >= 0 && o2 !== net) a += 2.5
      for (let k = 0; k < 4; k++) { if (q === (k + 2) % 4) continue; const e = k === q ? a : a + 3 + (here >= 0 && here !== net ? 60 : 0) + (dik >= 0 && dik !== net && (k & 1) !== ax ? 60 : 0); relax(i * 4 + k, c + Math.max(0.2, e), s, so0) }
    }
    return L.map((w, t) => { let b = -1, m = 1e18, A = Q[t][0]; for (const o of Q[t]) { const [s, c] = tam(o); if (s >= 0 && c + o.pen < m) { b = s; m = c + o.pen; A = o } } if (b < 0) return solve(w); const cells: number[] = []; for (let s = b; s >= 0; s = from[s]) cells.push(s); const e = so.get(b)!
      return { r: { wire: w, pts: simplify([...A.pre, ...cells.map(q => { const i = q >> 2; return [((i % W) + gx0) * G, (((i / W) | 0) + gy0) * G] as Pt }), ...[...e.pre].reverse()]), net, a: A.n, b: e.n }, cells, bad: m } })
  }
  // elle çekilmiş kablo: yolu hazır, yalnız kapladığı hücreler işaretlenir
  const sabit = (w: Wire, k: KabloYolu): ReturnType<typeof solve> => { const u = (e: Wire['a'], n: string): Pt => { const d = cc.defs.get(e.c)!; return pinPos(by.get(e.c)!, d, findPin(d, n)!) }, pts = dikYap([u(w.a, k.a), ...k.pts, u(w.b, k.b)]), cells: number[] = []; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) / G, q = bx > ax ? 0 : by > ay ? 1 : bx < ax ? 2 : 3; for (let j = i > 1 ? 1 : 0; j <= n; j++) cells.push(cell(ax + (bx - ax) * j / n, ay + (by - ay) * j / n) * 4 + q) } return { r: { wire: w, pts, net: nl.at(w.a.c, w.a.p), a: k.a, b: k.b }, cells, bad: 0 } }
  const coz = (w: Wire) => { const k = sec.elle?.get(w); return k ? sabit(w, k) : solve(w) }
  const mark = (cells: number[], net: number) => { for (let i = 0; i < cells.length; i++) { const c = cells[i] >> 2, k = cells[i] & 1; occ[k][c] = net; if (i + 1 < cells.length) occ[cells[i + 1] & 1][c] = net } }
  const len = (w: Wire) => { const p = (e: Wire['a']) => pinPos(by.get(e.c)!, cc.defs.get(e.c)!, findPin(cc.defs.get(e.c)!, e.p)!); const a = p(w.a), b = p(w.b); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) }
  const inc = (r: Route, d: number) => { for (const k of [r.wire.a.c + '.' + r.a, r.wire.b.c + '.' + r.b]) use.set(k, (use.get(k) || 0) + d) }
  const order = [...cc.wires].sort((a, b) => +!!sec.elle?.has(b) - +!!sec.elle?.has(a) || len(a) - len(b)), res = new Map<Wire, ReturnType<typeof solve>>()
  const grup = new Map<string, Wire[]>(); for (const w of order) if (!sec.elle?.has(w) && !sec.uclar) { const k = nl.at(w.a.c, w.a.p) + '|' + w.b.c + '.' + w.b.p; grup.set(k, [...(grup.get(k) ?? []), w]) }
  const toplu = new Map<Wire, Wire[]>(); for (const L of grup.values()) if (L.length > 3) for (const w of L) toplu.set(w, L)
  const isler: Wire[][] = [], gor = new Set<Wire[]>(); for (const w of [...order].reverse()) { const L = toplu.get(w); if (!L) isler.push([w]); else if (!gor.has(L)) { gor.add(L); isler.push(L) } } isler.reverse() // ortak hatlar en sonda: sinyaller düz gider
  const cozL = (L: Wire[]) => L.length > 1 ? topluCoz(L) : [coz(L[0])], yaz = (L: Wire[]) => cozL(L).forEach((s, i) => { res.set(L[i], s); mark(s.cells, s.r.net); inc(s.r, 1) })
  for (const L of isler) yaz(L)
  // Sök-yeniden çiz: çakışan ya da pahalı kabloları iyileştir
  for (let it = 0; it < (sec.tur ?? 2); it++) for (const L of isler) {
    if (it && L.every(w => res.get(w)!.bad < 60) || sec.elle?.has(L[0])) continue
    occ[0].fill(-1); occ[1].fill(-1); for (const [q, s] of res) if (!L.includes(q)) mark(s.cells, s.r.net)
    for (const w of L) inc(res.get(w)!.r, -1); yaz(L)
  }
  return cc.wires.map(w => res.get(w)!.r)
}
export function simplify(p: Pt[]): Pt[] { const o: Pt[] = []; for (const q of p) { const n = o.length; if (n && o[n - 1][0] === q[0] && o[n - 1][1] === q[1]) continue; if (n > 1) { const [a, b] = [o[n - 2], o[n - 1]]; if ((a[0] === b[0] && b[0] === q[0]) || (a[1] === b[1] && b[1] === q[1])) { o[n - 1] = q; continue } } o.push(q) } return o }
/** Aynı kanaldan geçen farklı kabloları otoyol şeridi gibi yan yana ayırır; uçlar yerinde kalır, dönenler döndüğü yana düşer ki birbirini kesmesin */
export function seritle(R: Route[], en = 3.5): Route[] {
  interface P { r: number; i: number; d: boolean; c: number; lo: number; hi: number; yan: number; o: number }
  const K = new Map<string, P[]>(); R.forEach((q, r) => { for (let i = 0; i + 1 < q.pts.length; i++) { const [a, b] = [q.pts[i], q.pts[i + 1]], d = a[0] === b[0], u = d ? 1 : 0, c = a[1 - u], y = (t: Pt | undefined) => t ? Math.sign(t[1 - u] - c) : 0, p: P = { r, i, d, c, lo: Math.min(a[u], b[u]), hi: Math.max(a[u], b[u]), yan: y(q.pts[i - 1]) + y(q.pts[i + 2]), o: 0 }, k = d + '|' + c; if (!K.has(k)) K.set(k, []); K.get(k)!.push(p) } })
  const kay = R.map(q => new Float64Array(q.pts.length))
  for (const L of K.values()) { L.sort((a, b) => a.lo - b.lo || b.hi - a.hi); const degen = (a: P, b: P) => a.r !== b.r && Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) > 0
    for (let i = 0; i < L.length;) { let hi = L[i].hi, j = i + 1; while (j < L.length && L[j].lo < hi) hi = Math.max(hi, L[j++].hi); const O = L.slice(i, j); i = j; if (O.length < 2) continue
      // en az şerit: yana göre sırala, sığan ilk şeride koy
      const S: P[][] = []; for (const p of [...O].sort((a, b) => a.yan - b.yan || a.lo - b.lo)) { let s = S.length; while (s > 0 && !S[s - 1].some(q => degen(p, q))) s--; (S[s] ??= []).push(p) }
      if (S.length > 1) S.forEach((q, s) => { for (const p of q) kay[p.r][p.i] = (s - (S.length - 1) / 2) * Math.min(en, 2 * en / (S.length - 1)) }) } }
  return R.map((q, r) => { const k = kay[r]; if (!k.some(Boolean)) return q; const n = q.pts.length, o: Pt[] = [q.pts[0]], don = (i: number) => q.pts[i][0] === q.pts[i + 1][0] ? 0 : 1 /* kayan eksen */
    const at = (i: number, j: number): Pt => { const p: Pt = [...q.pts[j]]; p[don(i)] += k[i]; return p }
    for (let i = 0; i + 1 < n; i++) { if (i === 0 && k[0]) o.push(at(0, 0)); if (i + 2 < n) { const p = at(i, i + 1); p[don(i + 1)] = q.pts[i + 1][don(i + 1)] + k[i + 1]; o.push(p) } else { if (k[i]) o.push(at(i, i + 1)); o.push(q.pts[i + 1]) } } return { ...q, pts: simplify(o) } })
}
/** Çapraz kalan parçaları dik köşeyle böler */
export function dikYap(p: Pt[]): Pt[] { const o: Pt[] = []; for (const q of p) { const s = o.at(-1); if (s && s[0] !== q[0] && s[1] !== q[1]) { const e = o.at(-2), yatay = e ? e[0] === s[0] : false; o.push(yatay ? [q[0], s[1]] : [s[0], q[1]]) } o.push([...q]) } return simplify(o) }
/** Yolun i. parçasını kendine dik yönde d kadar kaydırır; pine giren kısa parça yerinde kalır */
export function parcaKaydir(p: Pt[], i: number, d: number): Pt[] {
  if (!d || p.length < 2) return p; const k = p[i][1] === p[i + 1][1] ? 1 : 0, u = 1 - k, a: Pt = [...p[i]], b: Pt = [...p[i + 1]], boy = Math.abs(b[u] - a[u]), y = Math.sign(b[u] - a[u]), pay = boy >= 30 ? 10 : 0, on: Pt[] = [], son: Pt[] = []
  if (i === 0) { on.push([...a]); if (pay) { a[u] += y * pay; on.push([...a]) } } if (i === p.length - 2) { if (pay) { b[u] -= y * pay; son.push([...b]) } son.push([...p[i + 1]]) }
  a[k] += d; b[k] += d; return simplify([...p.slice(0, i), ...on, a, b, ...son, ...p.slice(i + 2)])
}
/** Noktaya en yakın yol parçası */
export function yakinParca(p: Pt[], x: number, y: number): number { let b = 0, m = 1e9; for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)), d = Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); if (d < m) { m = d; b = i } } return b }
/** Parçalar taşınırken kablonun geçici yolu: taşınan uç peşinden gelir */
export function tasinanYol(r: Route, ids: Set<string>, dx: number, dy: number): Pt[] {
  const a = ids.has(r.wire.a.c), b = ids.has(r.wire.b.c); if (!a && !b) return r.pts; if (a && b) return r.pts.map(([x, y]) => [x + dx, y + dy])
  const p = r.pts.map(q => [...q] as Pt), s = a ? p : p.reverse(), v0 = [...s[0]]; s[0] = [s[0][0] + dx, s[0][1] + dy]; if (s.length > 2) s[1] = v0[0] === s[1][0] ? [s[0][0], s[1][1]] : [s[1][0], s[0][1]]; else s.splice(1, 0, [s[0][0], s[1][1]]); return simplify(a ? s : s.reverse())
}
const PAL = ['#2f7de1', '#2a9d4a', '#e9b91a', '#8b5cf6', '#12a5b8', '#ec4899', '#9a6a3a', '#84a917', '#6b8fb3', '#c084fc']
const colC = new WeakMap<Netlist, Map<number, string>>()
/** GND siyah, besleme kırmızı/turuncu; sinyaller pin sırasına göre, komşular farklı renkte */
export function netColor(nl: Netlist, net: number): string {
  let m = colC.get(nl)
  if (!m) { m = new Map(); const key = (n: Netlist['nets'][0]) => n.pins.find(q => q.p.gpio !== undefined)?.p.gpio ?? 1000 + n.id; nl.nets.filter(n => !n.gnd && !n.volt && n.pins.length > 1).sort((a, b) => key(a) - key(b)).forEach((n, i) => m!.set(n.id, PAL[i % PAL.length])); colC.set(nl, m) }
  const n = nl.nets[net]; return !n ? PAL[0] : n.gnd ? '#2b2d31' : n.volt ? (n.volt === 3.3 ? '#f3722c' : '#e5383b') : m.get(net) ?? PAL[0]
}
