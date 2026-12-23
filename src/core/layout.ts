import { applyPlugs, box, DX, DY, pinDir, pinPos, size, type Pt } from './geom'
import { findPin, pinGroup } from './dsl'
import type { Circuit, Comp } from './types'
/** Yerleşimi olmayan parçaları bağlı oldukları pinlere göre, kablolar kısa ve kesişmesiz olacak biçimde dizer. */
export function autoLayout(cc: Circuit, all = false) {
  if (all) for (const c of cc.comps) if (!c.plug) { c.placed = false; c.rot = 0 }
  applyPlugs(cc)
  const def = (c: Comp) => cc.defs.get(c.id)!, byId = new Map(cc.comps.map(c => [c.id, c]))
  const plugged = new Set(cc.comps.filter(c => c.plug).map(c => c.id))
  const todo = cc.comps.filter(c => !c.placed && !c.plug); if (!todo.length) return
  const adj = new Map<string, { me: string; o: string; op: string; w: number }[]>(cc.comps.map(c => [c.id, []]))
  const isPw = (c: string, p: string) => { const q = findPin(def(byId.get(c)!), p); return q?.t === 'gnd' || q?.t === 'pwr' }
  for (const w of cc.wires) { if (w.a.c === w.b.c) continue; const k = isPw(w.a.c, w.a.p) || isPw(w.b.c, w.b.p) ? 0.35 : 1; adj.get(w.a.c)!.push({ me: w.a.p, o: w.b.c, op: w.b.p, w: k }); adj.get(w.b.c)!.push({ me: w.b.p, o: w.a.c, op: w.a.p, w: k }) }
  const area = (c: Comp) => def(c).w * def(c).h
  // Sıra: en büyük kart merkez, sonra yerleşenlere en güçlü bağlı olan
  const order: Comp[] = [], done = new Set(cc.comps.filter(c => c.placed).map(c => c.id)), left = new Set(todo)
  const score = (c: Comp) => adj.get(c.id)!.reduce((s, e) => s + (done.has(e.o) ? e.w : 0), 0)
  const rank = (c: Comp) => (def(c).board ? 1e7 : c.type === 'breadboard' ? 2e7 : 0) + area(c) + adj.get(c.id)!.length * 500
  while (left.size) { let b: Comp | null = null, bs = -1; for (const c of left) { const s = done.size ? score(c) * 1e8 + rank(c) : rank(c); if (s > bs) { bs = s; b = c } } order.push(b!); left.delete(b!); done.add(b!.id) }
  const placed = new Set(cc.comps.filter(c => c.placed))
  const isBB = (c: Comp) => c.type === 'breadboard'
  const gap = (a: Comp, b: Comp) => { const n = def(a).pins.length + def(b).pins.length; return n > 25 ? 50 : 30 }
  const best = (c: Comp) => {
    const d = def(c), E = adj.get(c.id)!.filter(e => placed.has(byId.get(e.o)!)), others = [...placed].filter(o => o !== c && !(plugged.has(o.id)))
    if (!others.length) { c.x = 0; c.y = 0; c.placed = true; return }
    let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9; const bx = others.map(o => { const b = box(o, def(o)); X0 = Math.min(X0, b.x0); Y0 = Math.min(Y0, b.y0); X1 = Math.max(X1, b.x1); Y1 = Math.max(Y1, b.y1); return { ...b, g: gap(c, o) } })
    const tg = E.map(e => { const o = byId.get(e.o)!, od = def(o), p = findPin(od, e.op)!; return { w: e.w, me: findPin(d, e.me)!, ps: (isPw(e.o, e.op) ? pinGroup(od, p) : [p]).slice(0, 8).map(q => { const [x, y] = pinPos(o, od, q); return { x, y, dir: isBB(o) ? -1 : pinDir(od, q, o.rot) } }) } })
    const rots = d.pins.length <= 3 && d.w <= 60 ? (d.pins[0].y === d.pins[1]?.y && d.pins[0].x === 0 ? [0, 90, 180, 270] : [0, 180]) : [0]
    let bc = 1e18, bp: [number, number, number] = [0, 0, 0]
    for (const rot of rots) {
      const [w, h] = size(d, rot), M = 80
      const mp = tg.map(t => { const q = { ...c, x: 0, y: 0, rot: rot as any }; const [x, y] = pinPos(q, d, t.me); return { x, y, dir: pinDir(d, t.me, rot) } })
      for (let y = Math.floor((Y0 - h - M) / 20) * 20; y <= Y1 + M; y += 20) for (let x = Math.floor((X0 - w - M) / 20) * 20; x <= X1 + M; x += 20) {
        let bad = false; for (const b of bx) if (x < b.x1 + b.g && x + w > b.x0 - b.g && y < b.y1 + b.g && y + h > b.y0 - b.g) { bad = true; break }
        if (bad) continue
        let s = rot === 180 ? 12 : rot ? 6 : 0
        for (let i = 0; i < tg.length; i++) {
          const m = mp[i], px = x + m.x + DX[m.dir] * 20, py = y + m.y + DY[m.dir] * 20; let mb = 1e9
          for (const t of tg[i].ps) {
            const qx = t.x + (t.dir < 0 ? 0 : DX[t.dir] * 20), qy = t.y + (t.dir < 0 ? 0 : DY[t.dir] * 20), dx = px - qx, dy = py - qy
            let k = Math.abs(dx) + Math.abs(dy) + (dx && dy ? 15 : 0)
            if (t.dir >= 0 && dx * DX[t.dir] + dy * DY[t.dir] < 0) k += 160           // pinin arkasında kalıyor
            if (-dx * DX[m.dir] - dy * DY[m.dir] < 0) k += 60                          // kendi pini ters yöne bakıyor
            if (k < mb) mb = k
          }
          s += mb * tg[i].w
          if (s - 14 >= bc) break // kalan terimler yalnız artırır
        }
        if (tg.length && s - 14 >= bc) continue
        const cx = x + w / 2, cy = y + h / 2; s += (Math.max(0, X0 - x) + Math.max(0, x + w - X1) + Math.max(0, Y0 - y) * 1.2 + Math.max(0, y + h - Y1) * 1.2) * 0.25
        if (!tg.length) s = Math.hypot(cx - (X0 + X1) / 2, (cy - (Y0 + Y1) / 2) * 1.4) // bağlantısız parça: ortaya yakın, derli toplu
        let al = 0; for (const b of bx) if (b.y1 === y + h || b.y0 === y) al = 14; s -= al // hizalı dur
        if (s < bc) { bc = s; bp = [x, y, rot] }
      }
    }
    c.x = bp[0]; c.y = bp[1]; c.rot = bp[2] as any; c.placed = true
  }
  for (const c of order) { best(c); placed.add(c); applyPlugs(cc) }
  if (order.length < 60) for (let it = 0; it < 2; it++) for (const c of order.slice(1)) { placed.delete(c); best(c); placed.add(c) }
  applyPlugs(cc)
  if (todo.length === cc.comps.length) { let X = 1e9, Y = 1e9; for (const c of cc.comps) { X = Math.min(X, c.x); Y = Math.min(Y, c.y) } for (const c of cc.comps) { c.x += 100 - X; c.y += 100 - Y } }
}
export function bounds(cc: Circuit, routes?: Iterable<Pt[]>) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const a = (x: number, y: number) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }; for (const c of cc.comps) { const b = box(c, cc.defs.get(c.id)!); a(b.x0, b.y0); a(b.x1, b.y1) } for (const r of routes ?? []) for (const [x, y] of r) a(x, y); return x0 > x1 ? { x0: 0, y0: 0, x1: 800, y1: 500 } : { x0, y0, x1, y1 } }
