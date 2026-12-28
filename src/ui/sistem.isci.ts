/** Gövde dosyalarını okur ve çarpışma denetimini arka planda yapar; büyük gövdelerde arayüz donmaz */
import { govdeOku, sinir } from '../core/sistem/ag3'
import { Agac, cisimDenetle, type Cisim, type Tarama } from '../core/sistem/carpisma'
import { kabloDuvar, type KabloYolu } from '../core/sistem/kablo'
import { acikListesi, nesneYap } from '../core/sistem/tarama'
import type { Sistem, Yer } from '../core/sistem/sistem'
import { stepYaz } from '../core/sistem/step'
import { yerBul } from '../core/sistem/montaj'
import type { K3 } from '../core/sistem/dizi'
import { katiYap } from '../core/sistem/kati'
import katiUrl from 'manifold-3d/manifold.wasm?url'
// Gövdeleri arayüz yönetir: kullanılmayanı "unut" iletisiyle bırakır, böylece denetimden sessizce eksilen gövde olmaz
const A = new Map<string, Agac>(), bellek = new Map<string, Tarama>(); let sonIs = 0, sonTaslak = 0
onmessage = (e: MessageEvent<{ no: number } & ({ is: 'oku'; anahtar: string; ad: string; birim: string; buf: ArrayBuffer } | { is: 'sekil'; anahtar: string; ad: string; metin: Record<string, string>; dosya: Record<string, ArrayBuffer>; taslak: boolean } | { is: 'step'; G: { ad: string; sekil?: string; anahtar?: string; r?: number[]; t?: number[] }[]; metin: Record<string, string>; dosya: Record<string, ArrayBuffer> } | { is: 'unut'; anahtar: string } | { is: 'yerbul'; anahtar: string; P: Cisim[]; dolu: K3[] } | { is: 'denetle' | 'acik'; S: Sistem; C: { y: Yer; c: Cisim }[]; aglar: [string, string][]; kablolar: KabloYolu[] })>) => {
  const d = e.data; try {
    if (d.is === 'oku') { const t = govdeOku(d.ad, d.buf, d.birim), a = new Agac(t); A.set(d.anahtar, a); const k = t.slice(); (postMessage as any)({ no: d.no, tri: k, s: sinir(k) }, [k.buffer]) }
    else if (d.is === 'yerbul') { const a = A.get(d.anahtar); postMessage(a ? { no: d.no, r: yerBul(a, d.P, d.dolu) } : { no: d.no, err: 'Hesaplanamadı' }) }
    else if (d.is === 'step') void (async () => { try { const L: { ad: string; tri: Float32Array; kose?: Int32Array }[] = []; for (const g of d.G) { const k = g.sekil ? await katiYap(g.sekil, { metin: d.metin, dosya: d.dosya, sade: 0.01 }, katiUrl) : null, tri = k ? k.tri : A.get(g.anahtar!)?.t.slice(); if (!tri?.length) throw Error(g.ad); if (g.r) for (let i = 0; i < tri.length; i += 3) { const [x, y, z] = [tri[i], tri[i + 1], tri[i + 2]]; for (let k = 0; k < 3; k++) tri[i + k] = g.r[k * 3] * x + g.r[k * 3 + 1] * y + g.r[k * 3 + 2] * z + g.t![k] } L.push({ ad: g.ad, tri, kose: k?.kose }) } postMessage({ no: d.no, r: stepYaz(L, new Date().toISOString().slice(0, 19)) }) } catch (x: any) { postMessage({ no: d.no, err: x.message }) } })()
    else if (d.is === 'unut') { A.delete(d.anahtar); postMessage({ no: d.no }) }
    else if (d.is === 'sekil') { if (d.taslak) sonTaslak = d.no; setTimeout(async () => { if (d.taslak && sonTaslak !== d.no) return postMessage({ no: d.no, eski: true }); try { const k = await katiYap(d.ad, { metin: d.metin, dosya: d.dosya }, katiUrl); if (!d.taslak && k.tri.length) A.set(d.anahtar, new Agac(k.tri.slice())); (postMessage as any)({ no: d.no, k }, [k.tri.buffer, k.sat.buffer]) } catch (x: any) { postMessage({ no: d.no, err: x.message }) } }) }
    else { const aglar = new Map(d.aglar.flatMap(([g, k]) => { const a = A.get(k); return a ? [[g, a] as [string, Agac]] : [] }))
      if (d.is === 'acik') return postMessage({ no: d.no, r: acikListesi(d.S, nesneYap(d.S, d.C, aglar), Date.now() + 60000) })
      // parça sürüklenirken biriken eski istekler hesaplanmaz; değişmeyen çiftlerin sonucu bellekte kalır
      sonIs = d.no; setTimeout(() => { if (sonIs !== d.no) return postMessage({ no: d.no, eski: true }); try { if (bellek.size > 600) bellek.clear(); const r = cisimDenetle(d.S, d.C, aglar, { sure: 15000, bellek }); r.diags.push(...kabloDuvar(d.S, d.kablolar, aglar)); postMessage({ no: d.no, r }) } catch (x: any) { postMessage({ no: d.no, err: x.message }) } }) }
  } catch (x: any) { postMessage({ no: d.no, err: x.message }) }
}
