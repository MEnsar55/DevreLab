/** Otomatik yerleşim, yol çizimi ve denetim arka planda yapılır; arayüz donmaz */
import { drc, eksikCiz, kartKur, parsePcb, type Foot } from '../core/pcb/pcb'
import type { Net } from '../core/netlist'
onmessage = (e: MessageEvent<{ no: number; feet: Foot[]; nets: Net[]; comps: any[]; metin: string; is: 'kur' | 'eksik' }>) => {
  const { no, feet, nets, comps, metin, is } = e.data, t = performance.now()
  try { const b = kartKur(feet, { nets, of: new Map(), at: () => -1 }, parsePcb(metin), { comps } as any); if (is === 'eksik') { b.elle = true; eksikCiz(b); b.diags = drc(b) } postMessage({ no, b: { ...b, nets: null }, ms: performance.now() - t }) } catch (x: any) { postMessage({ no, err: x.message }) }
}
