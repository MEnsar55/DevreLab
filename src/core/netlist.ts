import type { Circuit, PinDef } from './types'
import { pinPos } from './geom'
export interface Net { id: number; name: string; pins: { c: string; p: PinDef }[]; gnd: boolean; volt?: number; /** Hattın en yüksek akımı (A); PCB kurulurken yazılır */ akim?: number }
export interface Netlist { nets: Net[]; of: Map<string, number>; at: (c: string, p: string) => number }
export function buildNets(cc: Circuit): Netlist {
  const par = new Map<string, string>()
  const find = (a: string): string => { let r = a; while (par.get(r) !== r) r = par.get(r)!; while (par.get(a) !== r) { const n = par.get(a)!; par.set(a, r); a = n } return r }
  const uni = (a: string, b: string) => { a = find(a); b = find(b); if (a !== b) par.set(a, b) }
  for (const c of cc.comps) { const g = new Map<string, string>(); for (const p of cc.defs.get(c.id)!.pins) { const k = c.id + '.' + p.n; par.set(k, k); if (p.g) { const o = g.get(p.g); if (o) uni(k, o); else g.set(p.g, k) } } }
  for (const w of cc.wires) uni(w.a.c + '.' + w.a.p, w.b.c + '.' + w.b.p)
  const bbs = cc.comps.filter(c => c.type === 'breadboard' && c.placed)
  if (bbs.length) { const holes = new Map<string, string>(); for (const b of bbs) { const d = cc.defs.get(b.id)!; for (const p of d.pins) holes.set(pinPos(b, d, p).join(), b.id + '.' + p.n) } for (const c of cc.comps) if (c.type !== 'breadboard' && c.placed) { const d = cc.defs.get(c.id)!; for (const p of d.pins) { const h = holes.get(pinPos(c, d, p).join()); if (h) uni(h, c.id + '.' + p.n) } } }
  const nets: Net[] = [], ix = new Map<string, number>(), of = new Map<string, number>()
  for (const c of cc.comps) for (const p of cc.defs.get(c.id)!.pins) { const k = c.id + '.' + p.n, r = find(k); let i = ix.get(r); if (i === undefined) { i = nets.length; ix.set(r, i); nets.push({ id: i, name: '', pins: [], gnd: false }) } of.set(k, i); nets[i].pins.push({ c: c.id, p }) }
  for (const n of nets) {
    const real = n.pins.filter(q => cc.defs.get(q.c)!.id !== 'breadboard')
    n.gnd = real.some(q => q.p.t === 'gnd'); const pw = real.find(q => q.p.t === 'pwr' && q.p.v); if (pw) n.volt = pw.p.v
    const bat = real.find(q => q.p.t === 'pwr'); if (!pw && bat && !n.gnd) { const c = cc.comps.find(c => c.id === bat.c)!; n.volt = c.props.gerilim }
    const io = real.find(q => q.p.gpio !== undefined) ?? real[0] ?? n.pins[0]
    n.name = n.gnd ? 'GND' : n.volt ? (bat && !pw ? bat.c + '+' : pw!.p.g ?? n.volt + 'V') : io.c + '.' + io.p.n
  }
  return { nets, of, at: (c, p) => of.get(c + '.' + p) ?? -1 }
}
