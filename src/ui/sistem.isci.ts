/** Gövde dosyalarını okur ve çarpışma denetimini arka planda yapar; büyük gövdelerde arayüz donmaz */
import { govdeOku, sinir } from '../core/sistem/ag3'
import { Agac, cisimDenetle, type Cisim, type Tarama } from '../core/sistem/carpisma'
import { kabloDuvar, type KabloYolu } from '../core/sistem/kablo'
import { acikListesi, nesneYap } from '../core/sistem/tarama'
import type { Sistem, Yer } from '../core/sistem/sistem'
const A = new Map<string, Agac>(), bellek = new Map<string, Tarama>(); let sonIs = 0
onmessage = (e: MessageEvent<{ no: number } & ({ is: 'oku'; anahtar: string; ad: string; birim: string; buf: ArrayBuffer } | { is: 'denetle' | 'acik'; S: Sistem; C: { y: Yer; c: Cisim }[]; aglar: [string, string][]; kablolar: KabloYolu[] })>) => {
  const d = e.data; try {
    if (d.is === 'oku') { const t = govdeOku(d.ad, d.buf, d.birim), a = new Agac(t); if (A.size > 12) A.clear(); A.set(d.anahtar, a); const k = t.slice(); (postMessage as any)({ no: d.no, tri: k, s: sinir(k) }, [k.buffer]) }
    else { const aglar = new Map(d.aglar.flatMap(([g, k]) => { const a = A.get(k); return a ? [[g, a] as [string, Agac]] : [] }))
      if (d.is === 'acik') return postMessage({ no: d.no, r: acikListesi(d.S, nesneYap(d.S, d.C, aglar), Date.now() + 60000) })
      // parça sürüklenirken biriken eski istekler hesaplanmaz; değişmeyen çiftlerin sonucu bellekte kalır
      sonIs = d.no; setTimeout(() => { if (sonIs !== d.no) return postMessage({ no: d.no, eski: true }); try { if (bellek.size > 600) bellek.clear(); const r = cisimDenetle(d.S, d.C, aglar, { sure: 15000, bellek }); r.diags.push(...kabloDuvar(d.S, d.kablolar, aglar)); postMessage({ no: d.no, r }) } catch (x: any) { postMessage({ no: d.no, err: x.message }) } }) }
  } catch (x: any) { postMessage({ no: d.no, err: x.message }) }
}
