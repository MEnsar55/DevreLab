/** Breadboard kurulumu devre değişince arka planda önceden hazırlanır: sekmeye basınca beklenmez */
import { useEffect, useState } from 'react'
import { buildNets, type Netlist } from '../core/netlist'
import { tahtaKur, type Tahta } from '../core/tahta'
import type { Circuit, PartDef } from '../core/types'
import { getS, useS } from './store'
const bellek = new WeakMap<Netlist, Tahta>(), dinle = new Set<() => void>()
let isci: Worker | null = null, no = 0, suren: { no: number; cc: Circuit; nl: Netlist } | null = null
const bitir = (nl: Netlist, T: Tahta) => { bellek.set(nl, T); dinle.forEach(f => f()) }
/** İşçi çalışamazsa aynı hesap burada yapılır */
const burada = (cc: Circuit, nl: Netlist) => { let T: Tahta; try { T = tahtaKur(cc, nl) } catch (e: any) { T = { cc: { comps: [], wires: [], diags: [], defs: new Map() } as Circuit, nl, routes: [], govde: new Map(), asil: new Map(), tahtalar: [], disari: [], adimlar: [], uclar: { ee: 0, ed: 0, dd: 0 }, notlar: [], hata: 'Breadboard kurulumu hesaplanamadı: ' + e.message } } bitir(nl, T) }
// kartların işlevleri işçiye gönderilemez, orada gerekmez de; dönüşte asılları yerine konur
const yalin = (d: PartDef): PartDef => d.board ? { ...d, board: Object.fromEntries(Object.entries(d.board).filter(([, v]) => typeof v !== 'function')) as any } : d
export function tahtaIste(cc: Circuit, nl: Netlist) {
  if (bellek.has(nl) || suren?.nl === nl) return; if (suren) { isci?.terminate(); isci = null }
  const is = suren = { no: ++no, cc, nl }, dus = () => { isci?.terminate(); isci = null; if (suren === is) { suren = null; burada(cc, nl) } }
  try {
    isci ??= new Worker(new URL('./tahta.isci.ts', import.meta.url), { type: 'module' }); isci.onerror = dus
    isci.onmessage = e => { if (suren !== is || e.data.no !== is.no) return; if (e.data.err) return dus(); suren = null; const T = e.data.T as Tahta; for (const [k, d] of T.cc.defs) if (d.board) d.board = cc.defs.get(k)!.board; for (const [k, a] of T.asil) if (a.d.board) a.d.board = cc.defs.get(k)!.board; bitir(nl, { ...T, nl: buildNets(T.cc) }) }
    isci.postMessage({ no: is.no, cc: { comps: cc.comps, wires: cc.wires, diags: [], defs: new Map([...cc.defs].map(([k, d]) => [k, yalin(d)])) } })
  } catch { dus() }
}
/** Breadboard sekmesi ile 3B görünüm aynı sonucu kullanır */
export function useTahta(ac = true): Tahta | null {
  const cc = useS(s => s.cc), nl = useS(s => s.nl), [, yenile] = useState(0)
  useEffect(() => { const f = () => yenile(x => x + 1); dinle.add(f); return () => { dinle.delete(f) } }, []); useEffect(() => { if (ac) tahtaIste(cc, nl) }, [cc, nl, ac]); return bellek.get(nl) ?? null
}
let bek = 0; const hazirla = () => { clearTimeout(bek); bek = window.setTimeout(() => { const { cc, nl } = getS(); if (cc.comps.some(c => c.type !== 'breadboard')) tahtaIste(cc, nl) }, 700) }
useS.subscribe((a, b) => { if (a.nl !== b.nl) hazirla() }); hazirla()
