import { autoLayout } from './layout'
import { DX, DY, pinDir, pinPos, size, type Pt } from './geom'
import { buildNets, type Netlist } from './netlist'
import { routeWires, type Route } from './router'
import type { Circuit, Comp, PartDef, PinDef, Wire } from './types'
/** Devreden otomatik şema üretir: besleme/GND hatları kablo yerine simge olur, yalnız kullanılan pinler çizilir. */
export interface Sema { cc: Circuit; nl: Netlist; routes: Route[]; flags: { c: string; p: string; name: string; gnd: boolean }[] }
const TWO: Record<string, [string, string]> = { direnc: ['1', '2'], kondansator: ['1', '2'], elektrolitik: ['+', '-'], bobin: ['1', '2'], ldr: ['1', '2'], ntc: ['1', '2'], led: ['A', 'K'], diyot: ['A', 'K'], zener: ['A', 'K'], buton: ['1', '2'], 'dc-motor': ['1', '2'], buzzer: ['+', '-'], voltmetre: ['+', '-'], ampermetre: ['+', '-'], 'pil-9v': ['+', '-'], 'pil-aa4': ['+', '-'], lipo: ['+', '-'], 'guc-kaynagi': ['+', '-'], 'sinyal-uretec': ['OUT', 'GND'] }
export const isTwo = (id: string) => !!TWO[id]
export function buildSema(cc: Circuit, nl: Netlist): Sema {
  const defs = new Map<string, PartDef>(), comps: Comp[] = [], flags: Sema['flags'] = [], map = new Map<string, string>()
  for (const c of cc.comps) {
    const d = cc.defs.get(c.id)!; if (d.id === 'breadboard') continue; let pins: PinDef[], w = 40, h = 20; const t = TWO[d.id]
    const rep = (p: PinDef) => p.g ? d.pins.find(q => q.g === p.g)! : p
    if (t) { pins = t.map((n, i) => ({ ...d.pins.find(p => p.n === n)!, x: i * 40, y: 10, g: undefined })); for (const p of d.pins) map.set(c.id + '.' + p.n, t[Math.max(0, t.findIndex(n => d.pins.find(q => q.n === n)!.g !== undefined ? d.pins.find(q => q.n === n)!.g === p.g : n === p.n))]) }
    else {
      const conn = (p: PinDef) => nl.nets[nl.at(c.id, p.n)].pins.some(q => q.c !== c.id && cc.defs.get(q.c)!.id !== 'breadboard')
      const u = [...new Set(d.pins.filter(conn).map(rep))], use = u.length ? u : d.pins.slice(0, 2), rank = (p: PinDef) => p.t === 'pwr' || p.t === 'in' && !p.gpio ? 0 : p.t === 'gnd' ? 2 : 1
      use.sort((a, b) => rank(a) - rank(b) || (a.gpio ?? 0) - (b.gpio ?? 0)); const L = use.filter((_, i) => d.board ? i < use.length / 2 : (_.t !== 'out' || use.length < 3)), Rr = use.filter(p => !L.includes(p)), n = Math.max(L.length, Rr.length)
      h = n * 20 + 20; const len = Math.max(...use.map(p => p.n.length)); w = Math.max(100, Math.ceil(len * 1.6) * 10 + (Rr.length ? 60 : 40)); pins = [...L.map((p, i) => ({ ...p, x: 0, y: 20 + i * 20, g: undefined })), ...Rr.map((p, i) => ({ ...p, x: w, y: 20 + i * 20, g: undefined }))]
      for (const p of d.pins) { const r = rep(p); map.set(c.id + '.' + p.n, r.n) }
    }
    defs.set(c.id, { ...d, w, h, pins, mm: undefined }); comps.push({ ...c, x: 0, y: 0, rot: 0, placed: false, plug: undefined })
  }
  const wires: Wire[] = [], seen = new Set<string>()
  for (const n of nl.nets) { const ps = [...new Set(n.pins.filter(q => defs.has(q.c)).map(q => q.c + '|' + map.get(q.c + '.' + q.p.n)))].map(s => s.split('|')).filter(([c, p]) => defs.get(c)!.pins.some(q => q.n === p)); if (ps.length < 2) continue
    if (n.gnd || n.volt) { for (const [c, p] of ps) flags.push({ c, p, name: n.gnd ? 'GND' : n.volt === 3.3 ? '3V3' : n.volt + 'V', gnd: n.gnd }); continue }
    for (let i = 1; i < ps.length; i++) { const k = ps[i - 1].join('.') + ps[i].join('.'); if (!seen.has(k)) { seen.add(k); wires.push({ a: { c: ps[i - 1][0], p: ps[i - 1][1], fixed: true }, b: { c: ps[i][0], p: ps[i][1], fixed: true }, line: 0 }) } } }
  const sc: Circuit = { comps, wires, diags: [], defs }; autoLayout(sc); const sn = buildNets(sc), av: Pt[] = []
  for (const f of flags) { const c = comps.find(c => c.id === f.c)!, d = defs.get(f.c)!, p = d.pins.find(q => q.n === f.p)!, [x, y] = pinPos(c, d, p), k = pinDir(d, p, c.rot); for (const n of [1, 2]) for (const e of f.gnd ? [0, 10] : [0, -10]) av.push([x + DX[k] * n * 10, y + DY[k] * n * 10 + e]) }
  for (const c of comps) { const [w] = size(defs.get(c.id)!, c.rot); for (let x = 10; x < w; x += 10) av.push([c.x + x, c.y - 10]) }
  return { cc: sc, nl: sn, routes: routeWires(sc, sn, av), flags }
}
