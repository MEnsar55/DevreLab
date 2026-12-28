import { compText, setLine } from '../dsl'
import { nextId } from '../erc'
import type { Circuit } from '../types'
import { BESLEME } from './dekuplaj'
import type { Kontrol } from './uretim'
import type { Pcb } from './tip'
/** Denetimin önerdiği düzeltmeleri devre ve kart metnine işler. PCB metni yalnız delik ve bakır kalınlığı için değişir. */
export function duzelt(devre: string, pcb: string, cc: Circuit, b: Pcb, K: Kontrol[]): { devre: string; pcb: string } {
  const ek: string[] = [], bag: string[] = []; const c2 = { ...cc, comps: [...cc.comps] }
  for (const { is } of K) { if (!is) continue
    if (is.ne === 'klemens') { const c = cc.comps.find(c => c.id === is.c); if (c) devre = setLine(devre, c.line, compText(c.id, c.type, { ...c.props, kilif: 'klemens' }, cc.defs.get(c.id)!)) }
    else if (is.ne === 'kondansator') { const f = b.feet.find(f => f.c === is.c), v = f?.pads.find(p => BESLEME.test(p.p) && p.net >= 0), g = f?.pads.find(p => p.net >= 0 && b.nets.nets[p.net]?.gnd); if (!f || !v || !g) continue; const id = nextId(c2, 'c'); c2.comps.push({ ...cc.comps[0], id }); ek.push(`${id} = kondansator 100nF${f.sm ? ' 0805' : ''}`); bag.push(`${f.c}.${v.p} > ${id}.1`, `${id}.2 > ${f.c}.${g.p}`) }
    else if (is.ne === 'bakir') { const L = pcb.split('\n'), i = L.findIndex(l => /^\s*kural\s/.test(l)); if (i < 0) pcb = (pcb.trim() ? pcb.trimEnd() + '\n' : '') + 'kural bakir=2'; else { L[i] = L[i].replace(/\s+bakir=\S+/, '') + ' bakir=2'; pcb = L.join('\n') } }
    else if (is.ne === 'delik' && !/^\s*delik\s/m.test(pcb)) pcb = (pcb.trim() ? pcb.trimEnd() + '\n' : '') + 'delik kose 3.2' }
  if (ek.length) { const L = devre.split('\n'), son = Math.max(...cc.comps.map(c => c.line)); L.splice(son, 0, ...ek); devre = L.join('\n').trimEnd() + '\n' + bag.join('\n') } return { devre, pcb }
}
