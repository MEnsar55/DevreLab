import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit, parseCustoms, parseDoc } from '../src/core/dsl'
import { registry } from '../src/core/registry'
import { autoLayout } from '../src/core/layout'
import { buildNets } from '../src/core/netlist'
import { erc } from '../src/core/erc'
import { derle as compileSketch } from '../src/core/mcu/derle'
import { runSenaryo } from '../src/core/senaryo'
import { buildSema } from '../src/core/sema'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
import { rehber } from '../src/core/rehber'
beforeAll(kur)
describe.each(['public/ornekler/', 'public/ornekler/en/'])('örnek projeler uçtan uca: %s', yer => { for (const f of readdirSync(yer).filter(f => f.endsWith('.md'))) it(f, () => {
  const { doc, diags } = parseDoc(readFileSync(yer + f, 'utf8')); expect(diags).toEqual([]); const cd: any[] = [], c = parseCircuit(doc.devre, registry, parseCustoms(doc, cd)); expect([...cd, ...c.diags]).toEqual([])
  autoLayout(c); const nl = buildNets(c), codes = new Map(); const b = c.comps.find(x => c.defs.get(x.id)!.board); if (b) codes.set(b.id, compileSketch(doc.kod[''], c.defs.get(b.id)!.board!))
  expect([...codes.values()].flatMap(x => x.diags)).toEqual([]); expect(erc(c, nl, codes).filter(d => d.sev !== 'bilgi').map(d => d.msg)).toEqual([])
  const r = runSenaryo(c, doc.kod, doc.senaryo); expect(r.diags).toEqual([]); expect(r.adimlar.filter(a => a.ok === false)).toEqual([]); expect(r.simDiags.map(d => d.msg)).toEqual([])
  const s = buildSema(c, nl); expect(s.cc.comps.length).toBe(c.comps.length); expect(kartKur(footprints(c, nl), nl, parsePcb(''), c).diags.map(d => d.msg)).toEqual([])
}, 120000) })
it('yapay zekâ rehberi: içindeki örnekler geçerli', () => { const g = rehber(registry.all()); mkdirSync('docs', { recursive: true }); writeFileSync('docs/YAPAY_ZEKA_REHBERI.md', g); expect(g).toContain('deneyap-kart'); const ex = g.match(/````md\n([\s\S]*?)\n````/)![1], d = parseDoc(ex).doc, c = parseCircuit(d.devre); expect(c.diags).toEqual([]); expect(runSenaryo(c, d.kod, d.senaryo).ok).toBe(true); const bl = [...g.matchAll(/```(kart|parca)\n([\s\S]*?)```/g)].map(m => m[1] + '\n' + m[2]); const dg: any[] = []; expect(parseCustoms({ ...d, kartlar: bl }, dg).length).toBe(2); expect(dg).toEqual([]) })
