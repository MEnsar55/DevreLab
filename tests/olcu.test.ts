/** Karta lehimlenen her modülün pinleri kendi gerçek gövdesinin içinde kalmalı; yoksa sipariş edilen karta oturmaz. */
import { beforeAll, expect, it } from 'vitest'
import { kur } from './util'
import { parseCircuit } from '../src/core/dsl'
import { fizikOf } from '../src/core/fizik'
import { buildNets } from '../src/core/netlist'
import { footprints, kartKur, parsePcb } from '../src/core/pcb/pcb'
import { uretimDenetle } from '../src/core/pcb/uretim'
import { registry } from '../src/core/registry'
beforeAll(kur)
const ayak = (s: string) => { const c = parseCircuit(s); expect(c.diags).toEqual([]); return { c, f: footprints(c, buildNets(c))[0] } }, en = (v: number[]) => Math.max(...v) - Math.min(...v)
it('pinler gövdenin içinde', () => { const K: string[] = []; for (const d of registry.all()) { if (d.id === 'breadboard') continue; const { c, f } = ayak('p = ' + d.id), F = fizikOf(d, c.comps[0].props); if (f.ref[0] !== 'J' && (en(f.pads.map(p => p.x)) > F.en + 0.6 || en(f.pads.map(p => p.y)) > F.boy + 0.6)) K.push(`${d.id} ${en(f.pads.map(p => p.x)).toFixed(1)} x ${en(f.pads.map(p => p.y)).toFixed(1)} > ${F.en} x ${F.boy}`) } expect(K).toEqual([]) })
it('sıra aralığı ayarlanır ve denetim ölçmeyi hatırlatır', () => { expect(en(ayak('s = a4988').f.pads.map(p => p.y))).toBeCloseTo(12.7, 2); expect(en(ayak('s = tb6612 sira=12.7').f.pads.map(p => p.y))).toBeCloseTo(12.7, 2); const c = parseCircuit('u = nano\ns = a4988\nu.3 > s.STEP\nu.4 > s.DIR\nu.5V > s.VDD\nu.GND > s.GND'), nl = buildNets(c), K = uretimDenetle(kartKur(footprints(c, nl), nl, parsePcb(''), c)); expect(K.find(k => k.ad === 'Modül yuvası')?.ayrinti).toContain('12,70 mm') })
