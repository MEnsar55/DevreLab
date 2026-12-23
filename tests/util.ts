import { readdirSync, readFileSync } from 'node:fs'
import { registry } from '../src/core/registry'
export function kur() { for (const f of readdirSync('public/paketler')) if (f.endsWith('.md')) registry.install(f.slice(0, -3), readFileSync('public/paketler/' + f, 'utf8')); registry.index = JSON.parse(readFileSync('public/paketler/index.json', 'utf8')).paketler }
import { parseCircuit } from '../src/core/dsl'
import { applyPlugs } from '../src/core/geom'
import { World } from '../src/core/sim/world'
export function sim(devre: string, kod = '', inputs: any = {}) { const cc = parseCircuit(devre); if (cc.diags.length) throw Error(JSON.stringify(cc.diags)); applyPlugs(cc); const w = new World(cc, { '': kod }, inputs); for (const [k, c] of w.compiled) if (!c.ok) throw Error(k + JSON.stringify(c.diags)); return w }
export const kodlar = (w: World) => w.diags.map(d => d.kod)
export const dv = (w: World, a: string, b: string) => { const f = (s: string) => { const [c, p] = s.split('.'); return w.s.v(w.nodeOf[w.nl.at(c, p)]) }; return f(a) - f(b) }
