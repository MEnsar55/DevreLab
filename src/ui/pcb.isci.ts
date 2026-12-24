/** Otomatik yerleşim, yol çizimi ve denetim arka planda yapılır; arayüz donmaz */
import { drc, eksikCiz, enIyiKart, kartKur, parsePcb, type Foot } from '../core/pcb/pcb'
import type { Net } from '../core/netlist'
onmessage = (e: MessageEvent<{ no: number; feet: Foot[]; nets: Net[]; comps: any[]; metin: string; is: 'kur' | 'eksik' | 'ara' }>) => {
  const { no, feet, nets, comps, metin, is } = e.data, t = performance.now()
  try { const nl = { nets, of: new Map(), at: () => -1 }, m = parsePcb(metin), cc = { comps } as any; let b = kartKur(feet, nl, m, cc); if (is === 'ara') { if (!m.delikler.length) m.size = null; b = enIyiKart(feet, nl, m, cc, 60, 12000, b) } if (is === 'eksik') { b.elle = true; eksikCiz(b); b.diags = drc(b) } postMessage({ no, b: { ...b, nets: null }, ms: performance.now() - t }) } catch (x: any) { postMessage({ no, err: x.message }) }
}
