/** Komut satırındaki "goruntu": projeyi açar, istenen sekmenin resmini yerel sunucuya yollar */
import { dizin, getS, openDoc, paketBekle, setS } from './store'
import { svgResim } from './dosya'
import { cek, sistemHazir } from './three/durum'
import { dilUygula } from './dil/dil'
const bekle = async (f: () => unknown, ms = 40000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw Error('Görünüm hazırlanamadı.'); await new Promise(r => setTimeout(r, 120)) } }
export async function goruntuCek() {
  const [g, ...ek] = decodeURIComponent(location.hash).slice('#goruntu='.length).split('&'), al = (k: string) => ek.find(e => e.startsWith(k + '='))?.slice(k.length + 1), boy = al('boyut')?.split('x').map(Number) as [number, number] | undefined; try {
    if (ek.includes('en')) { await dilUygula('en'); setS({ dil: 'en' }) }
    await dizin(); openDoc(await (await fetch('/__proje')).text()); await paketBekle(); const pcb3 = g === '3b' && getS().doc.pcb.trim(); setS({ tab: g as any, bottom: 'sorun' }); await new Promise(r => setTimeout(r, 900)); let b: Blob | string | null
    if (g === '3b' || g === 'sistem') { if (pcb3) (document.querySelectorAll('.ws .seg button')[2] as HTMLElement | undefined)?.click(); if (g === 'sistem') await bekle(sistemHazir); await new Promise(r => setTimeout(r, 1500)); b = await cek(...(boy ?? [1600, 1000]) as [number, number], al('aci')) }
    else { if (g === 'tahta') await bekle(() => document.querySelector('.tahta #sahne')); if (g === 'pcb') await bekle(() => { const d = document.querySelector('.drc'); return d && !d.classList.contains('is') }); const s = document.querySelector<SVGGElement>(g === 'pcb' ? '.pcb > g' : '#sahne'); b = s && await svgResim(s, boy) }
    if (!b || typeof b === 'string') throw Error('Görüntü oluşturulamadı.'); await fetch('/__resim', { method: 'POST', body: b })
  } catch (e: any) { await fetch('/__resim?hata=1', { method: 'POST', body: e.message }) }
}
