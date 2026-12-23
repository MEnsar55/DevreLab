import { findPin } from './dsl'
import type { Circuit, Comp, PartDef, PinDef } from './types'
export type Pt = [number, number]
export const size = (d: PartDef, rot: number): Pt => rot % 180 ? [d.h, d.w] : [d.w, d.h]
export function rotPt(x: number, y: number, d: PartDef, rot: number): Pt { return rot === 90 ? [d.h - y, x] : rot === 180 ? [d.w - x, d.h - y] : rot === 270 ? [y, d.w - x] : [x, y] }
export const pinPos = (c: Comp, d: PartDef, p: PinDef): Pt => { const [x, y] = rotPt(p.x, p.y, d, c.rot); return [c.x + x, c.y + y] }
const dirCache = new WeakMap<PinDef, number>()
/** 0=sağ 1=aşağı 2=sol 3=yukarı */
export function pinDir(d: PartDef, p: PinDef, rot: number): number {
  let k = dirCache.get(p)
  if (k === undefined) {
    const e = [d.w - p.x, d.h - p.y, p.x, p.y], m = Math.min(...e), c = [0, 1, 2, 3].filter(i => e[i] === m)
    if (c.length > 1) { const sx = d.pins.filter(q => q.x === p.x).length, sy = d.pins.filter(q => q.y === p.y).length; k = c.find(i => (i % 2 === 1) === (sy >= sx)) ?? c[0] } else k = c[0]
    dirCache.set(p, k)
  }
  return (k + rot / 90) % 4
}
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]
export const box = (c: Comp, d: PartDef) => { const [w, h] = size(d, c.rot); return { x0: c.x, y0: c.y, x1: c.x + w, y1: c.y + h } }
export function applyPlugs(cc: Circuit) {
  const m = new Map(cc.comps.map(c => [c.id, c]))
  for (const c of cc.comps) if (c.plug) { const b = m.get(c.plug.c), d = cc.defs.get(c.id)!, bd = b && cc.defs.get(b.id)!; if (!b || !bd) continue; const h = findPin(bd, c.plug.p); if (!h) continue; const [hx, hy] = pinPos(b, bd, h), [px, py] = rotPt(d.pins[0].x, d.pins[0].y, d, c.rot); c.x = hx - px; c.y = hy - py; c.placed = true }
}
