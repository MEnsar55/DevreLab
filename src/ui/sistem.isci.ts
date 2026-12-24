/** Gövde dosyalarını okur ve çarpışma denetimini arka planda yapar; büyük gövdelerde arayüz donmaz */
import { govdeOku, sinir } from '../core/sistem/ag3'
import { Agac, cisimDenetle, type Cisim } from '../core/sistem/carpisma'
import type { Sistem, Yer } from '../core/sistem/sistem'
const A = new Map<string, Agac>()
onmessage = (e: MessageEvent<{ no: number } & ({ is: 'oku'; anahtar: string; ad: string; birim: string; buf: ArrayBuffer } | { is: 'denetle'; S: Sistem; C: { y: Yer; c: Cisim }[]; aglar: [string, string][] })>) => {
  const d = e.data; try {
    if (d.is === 'oku') { const t = govdeOku(d.ad, d.buf, d.birim), a = new Agac(t); if (A.size > 12) A.clear(); A.set(d.anahtar, a); const k = t.slice(); (postMessage as any)({ no: d.no, tri: k, s: sinir(k) }, [k.buffer]) }
    else postMessage({ no: d.no, r: cisimDenetle(d.S, d.C, new Map(d.aglar.flatMap(([g, k]) => { const a = A.get(k); return a ? [[g, a] as [string, Agac]] : [] }))) })
  } catch (x: any) { postMessage({ no: d.no, err: x.message }) }
}
