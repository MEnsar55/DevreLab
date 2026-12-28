import { useEffect, useState } from 'react'
import { getS, useS } from './store'
import type { Kontrol } from '../core/pcb/uretim'
import { footprints, kartKur, parsePcb, type Pcb } from '../core/pcb/pcb'
let isci: Worker | null = null, no = 0, mesgul = 0; const bekleyen = new Map<number, { ok: (b: Pcb) => void; red: (e: Error) => void }>()
/** Kartı arka planda kurar. Yeni istek gelince süren eski iş bırakılır. */
export function arkada(metin: string, is: 'kur' | 'eksik' | 'ara' = 'kur'): Promise<Pcb> {
  const { cc, nl } = getS(); if (mesgul && isci) { isci.terminate(); isci = null; for (const p of bekleyen.values()) p.red(Error('iptal')); bekleyen.clear(); mesgul = 0 }
  if (!isci) { isci = new Worker(new URL('./pcb.isci.ts', import.meta.url), { type: 'module' }); const bit = (f: () => void) => { mesgul--; f() }; isci.onmessage = e => { const p = bekleyen.get(e.data.no); if (!p) return; bekleyen.delete(e.data.no); bit(() => e.data.err ? p.red(Error(e.data.err)) : p.ok({ ...e.data.b, nets: p2.get(e.data.no) })); p2.delete(e.data.no) }; isci.onerror = e => { for (const p of bekleyen.values()) p.red(Error(e.message)); bekleyen.clear(); mesgul = 0; isci = null } }
  const n = ++no; mesgul++; p2.set(n, nl); return new Promise((ok, red) => { bekleyen.set(n, { ok, red }); isci!.postMessage({ no: n, feet: footprints(cc, nl), nets: nl.nets.map(q => ({ ...q, pins: [] })), comps: cc.comps.map(c => ({ id: c.id, x: c.x, y: c.y })), metin, is }) })
}
/** Baskı denetimi: kartın son hâli ayrı bir işte incelenir, dosyaları üretilip geri okunur */
export function denetle(b: Pcb): { son: Promise<Kontrol[]>; birak: () => void } { const w = new Worker(new URL('./pcb.isci.ts', import.meta.url), { type: 'module' }); return { birak: () => w.terminate(), son: new Promise((ok, red) => { w.onmessage = e => { w.terminate(); if (e.data.err) red(Error(e.data.err)); else ok(e.data.K) }; w.onerror = e => { w.terminate(); red(Error(e.message)) }; w.postMessage({ no: 0, is: 'denetle', b: { ...b, nets: { nets: b.nets.nets.map(q => ({ ...q, pins: [] })) } } }) }) } }
const p2 = new Map<number, any>()
let son: { cc: any; y: string; b: Pcb } | null = null; const dinle = new Set<() => void>(); let istenen: { cc: any; y: string } | null = null, hata = ''
/** Güncel kart; hesap sürerken eldeki en iyi hâl gösterilir */
export function usePcb(): { b: Pcb; mesgul: boolean; hata: string } {
  const cc = useS(s => s.cc), nl = useS(s => s.nl), y = useS(s => s.doc.pcb), [, yenile] = useState(0)
  useEffect(() => { const f = () => yenile(x => x + 1); dinle.add(f); return () => { dinle.delete(f) } }, [])
  const taze = son?.cc === cc && son.y === y
  useEffect(() => { if (taze || (istenen?.cc === cc && istenen.y === y)) return; istenen = { cc, y }; hata = ''; const k = istenen; arkada(y).then(b => { if (istenen !== k) return; son = { cc, y, b }; istenen = null; dinle.forEach(f => f()) }, e => { if (istenen !== k || e.message === 'iptal') return; istenen = null; hata = e.message; dinle.forEach(f => f()) }) }, [cc, nl, y, taze])
  if (taze) return { b: son!.b, mesgul: false, hata }
  // ara görüntü: yolları metinden ya da son hâlden al, dolgu ve denetim gelince tamamlanır
  if (ara?.cc !== cc || ara.y !== y) { const m = parsePcb(y); let b: Pcb; if (m.size) { b = kartKur(footprints(cc, nl), nl, m, cc, false, true); if (son && son.cc === cc) { if (!m.elle) { b.tracks = son.b.tracks; b.vias = son.b.vias } b.dolgu = son.b.dolgu; b.diags = son.b.diags; b.unrouted = son.b.unrouted } } else b = son?.cc === cc ? son!.b : { ...bosKart(nl), kural: m.kural }; ara = { cc, y, b } }
  return { b: ara!.b, mesgul: true, hata }
}
let ara: { cc: any; y: string; b: Pcb } | null = null
const bosKart = (nets: any): Pcb => ({ w: 60, h: 45, yar: 0, feet: [], tracks: [], vias: [], pads: [], delikler: [], yazilar: [], kural: parsePcb('').kural, genis: new Map(), elle: false, unrouted: [], diags: [], nets, dolgu: [] })
