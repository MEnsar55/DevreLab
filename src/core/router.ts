import { box, DX, DY, pinDir, pinPos, type Pt } from './geom'
import { findPin, pinGroup } from './dsl'
import type { Netlist } from './netlist'
import type { Circuit, Wire } from './types'
export interface Route { wire: Wire; pts: Pt[]; net: number; a: string; b: string }
export class Heap { k: number[] = []; v: number[] = []
  get size() { return this.k.length }
  push(k: number, v: number) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p } K[i] = k; V[i] = v }
  pop() { const K = this.k, V = this.v, r = V[0], k = K.pop()!, v = V.pop()!; const n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c } K[i] = k; V[i] = v } return r }
}
const G = 10
/** Tüm kabloları dik açılı, birbirinin üstüne binmeyen yollarla çizer. */
export function routeWires(cc: Circuit, nl: Netlist, avoid: Pt[] = []): Route[] {
  if (!cc.wires.length) return []
  const by = new Map(cc.comps.map(c => [c.id, c]))
  let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9
  for (const c of cc.comps) { const b = box(c, cc.defs.get(c.id)!); X0 = Math.min(X0, b.x0); Y0 = Math.min(Y0, b.y0); X1 = Math.max(X1, b.x1); Y1 = Math.max(Y1, b.y1) }
  const M = 15; const gx0 = Math.floor(X0 / G) - M, gy0 = Math.floor(Y0 / G) - M, W = Math.ceil(X1 / G) + M - gx0 + 1, H = Math.ceil(Y1 / G) + M - gy0 + 1
  const NC = W * H, blk = new Uint8Array(NC), cost = new Float32Array(NC), pinNet = new Int32Array(NC).fill(-1)
  const cell = (x: number, y: number) => (Math.round(y / G) - gy0) * W + Math.round(x / G) - gx0
  for (const c of cc.comps) {
    const d = cc.defs.get(c.id)!, b = box(c, d), bb = d.id === 'breadboard'
    for (let y = b.y0 - G; y <= b.y1 + G; y += G) for (let x = b.x0 - G; x <= b.x1 + G; x += G) { const i = cell(x, y), ins = x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; if (bb) { if (ins) cost[i] = Math.max(cost[i], 1) } else if (ins) blk[i] = 1; else cost[i] += 0.8 }
    for (const p of d.pins) { const [x, y] = pinPos(c, d, p), i = cell(x, y); if (bb) cost[i] += 1.5; else pinNet[i] = nl.at(c.id, p.n); if (!bb) { const k = pinDir(d, p, c.rot); cost[cell(x + DX[k] * G, y + DY[k] * G)] += 1.5 } }
  }
  for (const [x, y] of avoid) { const i = cell(x, y); if (i >= 0 && i < NC) cost[i] += 25 }
  // her hücrede yatay/dikey geçen ağ
  const occ = [new Int32Array(NC).fill(-1), new Int32Array(NC).fill(-1)], use = new Map<string, number>()
  type Opt = { n: string; start: number; dir: number; pre: Pt[]; pen: number }
  const opts = (e: Wire['a'], net: number): Opt[] => {
    const c = by.get(e.c)!, d = cc.defs.get(e.c)!, p = findPin(d, e.p)!, ps = e.fixed ? [p] : pinGroup(d, p)
    return ps.map(q => {
      const [x, y] = pinPos(c, d, q), pen = (use.get(e.c + '.' + q.n) || 0) * 4; if (d.id === 'breadboard') return { n: q.n, start: cell(x, y), dir: -1, pre: [[x, y]] as Pt[], pen }
      const k = pinDir(d, q, c.rot), b = box(c, d); let u = x, v = y; do { u += DX[k] * G; v += DY[k] * G } while (u >= b.x0 && u <= b.x1 && v >= b.y0 && v <= b.y1)
      return { n: q.n, start: cell(u, v), dir: k, pre: [[x, y]] as Pt[], pen }
    })
  }
  const kapali = new Int32Array(NC * 4), g = new Float64Array(NC * 4), from = new Int32Array(NC * 4), stamp = new Int32Array(NC * 4); let run = 0
  const solve = (w: Wire): { r: Route; cells: number[]; bad: number } => {
    const net = nl.at(w.a.c, w.a.p), A = opts(w.a, net), B = opts(w.b, net); run++
    const goal = new Map<number, Opt>(); for (const o of B) { const q = goal.get(o.start); if (!q || o.pen < q.pen) goal.set(o.start, o) }
    const gs = [...goal.keys()].slice(0, 12).map(i => [i % W, (i / W) | 0]), many = goal.size > 12
    const h = (i: number) => { if (many) return 0; const x = i % W, y = (i / W) | 0; let m = 1e9; for (const q of gs) { const t = Math.abs(q[0] - x) + Math.abs(q[1] - y); if (t < m) m = t } return m }
    const hp = new Heap(), src = new Map<number, Opt>()
    const relax = (s: number, c: number, f: number) => { if (stamp[s] === run && g[s] <= c) return; stamp[s] = run; g[s] = c; from[s] = f; hp.push(c + h(s >> 2), s) }
    for (const o of A) for (let k = 0; k < 4; k++) if (o.dir < 0 || k === o.dir) { const s = o.start * 4 + k; if (!src.has(s) || src.get(s)!.pen > o.pen) { src.set(s, o); relax(s, o.pen, -1) } }
    let end = -1, eo: Opt | null = null, bestEnd = 1e18
    while (hp.size) {
      const s = hp.pop(); if (kapali[s] === run) continue; kapali[s] = run; const i = s >> 2, k = s & 3, c = g[s]
      if (c >= bestEnd) break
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
    const pts: Pt[] = [...so.pre, ...cells.map(q => { const i = q >> 2; return [((i % W) + gx0) * G, (((i / W) | 0) + gy0) * G] as Pt }), eo.pre[0]]
    return { r: { wire: w, pts: simplify(pts), net, a: so.n, b: eo.n }, cells, bad: bestEnd }
  }
  const mark = (cells: number[], net: number) => { for (let i = 0; i < cells.length; i++) { const c = cells[i] >> 2, k = cells[i] & 1; occ[k][c] = net; if (i + 1 < cells.length) occ[cells[i + 1] & 1][c] = net } }
  const len = (w: Wire) => { const p = (e: Wire['a']) => pinPos(by.get(e.c)!, cc.defs.get(e.c)!, findPin(cc.defs.get(e.c)!, e.p)!); const a = p(w.a), b = p(w.b); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) }
  const inc = (r: Route, d: number) => { for (const k of [r.wire.a.c + '.' + r.a, r.wire.b.c + '.' + r.b]) use.set(k, (use.get(k) || 0) + d) }
  const order = [...cc.wires].sort((a, b) => len(a) - len(b)), res = new Map<Wire, ReturnType<typeof solve>>()
  for (const w of order) { const s = solve(w); res.set(w, s); mark(s.cells, s.r.net); inc(s.r, 1) }
  // Sök-yeniden çiz: çakışan ya da pahalı kabloları iyileştir
  for (let it = 0; it < 2; it++) for (const w of order) {
    const old = res.get(w)!; if (old.bad < 60 && it) continue
    occ[0].fill(-1); occ[1].fill(-1); for (const [q, s] of res) if (q !== w) mark(s.cells, s.r.net)
    inc(old.r, -1); const s = solve(w); res.set(w, s); inc(s.r, 1)
  }
  return cc.wires.map(w => res.get(w)!.r)
}
export function simplify(p: Pt[]): Pt[] { const o: Pt[] = []; for (const q of p) { const n = o.length; if (n && o[n - 1][0] === q[0] && o[n - 1][1] === q[1]) continue; if (n > 1) { const [a, b] = [o[n - 2], o[n - 1]]; if ((a[0] === b[0] && b[0] === q[0]) || (a[1] === b[1] && b[1] === q[1])) { o[n - 1] = q; continue } } o.push(q) } return o }
const PAL = ['#2f7de1', '#2a9d4a', '#e9b91a', '#8b5cf6', '#12a5b8', '#ec4899', '#9a6a3a', '#84a917', '#6b8fb3', '#c084fc']
const colC = new WeakMap<Netlist, Map<number, string>>()
/** GND siyah, besleme kırmızı/turuncu; sinyaller pin sırasına göre, komşular farklı renkte */
export function netColor(nl: Netlist, net: number): string {
  let m = colC.get(nl)
  if (!m) { m = new Map(); const key = (n: Netlist['nets'][0]) => n.pins.find(q => q.p.gpio !== undefined)?.p.gpio ?? 1000 + n.id; nl.nets.filter(n => !n.gnd && !n.volt && n.pins.length > 1).sort((a, b) => key(a) - key(b)).forEach((n, i) => m!.set(n.id, PAL[i % PAL.length])); colC.set(nl, m) }
  const n = nl.nets[net]; return !n ? PAL[0] : n.gnd ? '#2b2d31' : n.volt ? (n.volt === 3.3 ? '#f3722c' : '#e5383b') : m.get(net) ?? PAL[0]
}
